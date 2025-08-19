from flask import Flask, request, jsonify, send_from_directory
from flask_pymongo import PyMongo
from flask_cors import CORS
from datetime import datetime
import os
from dotenv import load_dotenv
from werkzeug.utils import secure_filename
from bson.objectid import ObjectId
import pymongo
import uuid

load_dotenv()

app = Flask(__name__)


CORS(app, resources={
    r"/api/*": {
        "origins": ["http://localhost:3000", "http://localhost:5173", "http://127.0.0.1:5173"],
        "methods": ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        "allow_headers": ["Content-Type", "Authorization"]
    },
    r"/static/*": {
        "origins": "*"
    }
})


app.config["MONGO_URI"] = os.getenv("MONGO_URI", "mongodb://localhost:27017/stream_overlays")
app.config['UPLOAD_FOLDER'] = os.path.join(os.path.dirname(__file__), 'static', 'uploads')
os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)


try:
    mongo = PyMongo(app)
    
    mongo.db.command('ping')
    print("MongoDB connection successful!")
except Exception as e:
    print(f"MongoDB connection failed: {e}")
    mongo = None

class OverlayManager:
    def __init__(self, mongo, upload_folder):
        self.mongo = mongo
        self.upload_folder = upload_folder

    def create_overlay(self, data, file=None):
        if not self.mongo:
            raise Exception("Database connection not available")
            
        now = datetime.utcnow()
        overlay = {
            'type': data['type'],
            'x': int(data['x']),
            'y': int(data['y']),
            'width': int(data.get('width', 100)),
            'height': int(data.get('height', 50)),
            'created_at': now,
            'updated_at': now
        }

        if data['type'] == 'text':
            overlay.update({
                'text': data['text'],
                'color': data.get('color', '#FFFFFF'),
                'background': data.get('background', 'transparent')
            })
        elif data['type'] == 'image' and file:
            filename = secure_filename(file.filename)
            unique_filename = f"{uuid.uuid4()}_{filename}"
            filepath = os.path.join(self.upload_folder, unique_filename)
            
            try:
                file.save(filepath)
                overlay.update({
                    'image_url': f'/static/uploads/{unique_filename}',
                    'original_filename': unique_filename
                })
            except Exception as e:
                raise Exception(f"Failed to save file: {str(e)}")

        return self.mongo.db.overlays.insert_one(overlay)

    def update_overlay(self, overlay_id, data, file=None):
        if not self.mongo:
            raise Exception("Database connection not available")
            
        try:
            overlay_id = ObjectId(overlay_id)
        except:
            raise ValueError("Invalid overlay ID")

        # Get the existing overlay
        existing_overlay = self.mongo.db.overlays.find_one({'_id': overlay_id})
        if not existing_overlay:
            raise ValueError("Overlay not found")

        # Start with basic update data
        update_data = {
            'type': data['type'],
            'x': int(data['x']),
            'y': int(data['y']),
            'width': int(data.get('width', 100)),
            'height': int(data.get('height', 50)),
            'updated_at': datetime.utcnow()
        }

        # Handle different overlay types
        if data['type'] == 'text':
            # Add text-specific fields
            update_data.update({
                'text': data['text'],
                'color': data.get('color', '#FFFFFF'),
                'background': data.get('background', 'transparent')
            })
            
            # Remove image-specific fields if converting from image to text
            if existing_overlay.get('type') == 'image':
                # Clean up old image file
                if existing_overlay.get('original_filename'):
                    try:
                        old_path = os.path.join(self.upload_folder, existing_overlay['original_filename'])
                        if os.path.exists(old_path):
                            os.remove(old_path)
                    except:
                        pass
                
                # Remove image fields from document
                self.mongo.db.overlays.update_one(
                    {'_id': overlay_id},
                    {'$unset': {'image_url': '', 'original_filename': ''}}
                )
                
        elif data['type'] == 'image':
            # Handle image updates
            if file:
                # Clean up old image file if it exists
                if existing_overlay.get('original_filename'):
                    try:
                        old_path = os.path.join(self.upload_folder, existing_overlay['original_filename'])
                        if os.path.exists(old_path):
                            os.remove(old_path)
                    except:
                        pass

                # Save new image
                filename = secure_filename(file.filename)
                unique_filename = f"{uuid.uuid4()}_{filename}"
                filepath = os.path.join(self.upload_folder, unique_filename)
                file.save(filepath)
                
                update_data.update({
                    'image_url': f'/static/uploads/{unique_filename}',
                    'original_filename': unique_filename
                })
            else:
                # Keep existing image data if no new file provided
                if existing_overlay.get('image_url'):
                    update_data['image_url'] = existing_overlay['image_url']
                if existing_overlay.get('original_filename'):
                    update_data['original_filename'] = existing_overlay['original_filename']
            
            # Remove text-specific fields if converting from text to image
            if existing_overlay.get('type') == 'text':
                self.mongo.db.overlays.update_one(
                    {'_id': overlay_id},
                    {'$unset': {'text': '', 'color': '', 'background': ''}}
                )

        # Perform the update
        result = self.mongo.db.overlays.update_one(
            {'_id': overlay_id},
            {'$set': update_data}
        )
        
        return result

    def delete_overlay(self, overlay_id):
        if not self.mongo:
            raise Exception("Database connection not available")
            
        try:
            overlay_id = ObjectId(overlay_id)
        except:
            raise ValueError("Invalid overlay ID")

        overlay = self.mongo.db.overlays.find_one({'_id': overlay_id})
        if overlay and overlay.get('type') == 'image' and overlay.get('original_filename'):
            try:
                filepath = os.path.join(self.upload_folder, overlay['original_filename'])
                if os.path.exists(filepath):
                    os.remove(filepath)
            except:
                pass
        return self.mongo.db.overlays.delete_one({'_id': overlay_id})

overlay_manager = OverlayManager(mongo, app.config['UPLOAD_FOLDER'])


if mongo:
    try:
        # Just ensure the collection exists
        mongo.db.overlays.create_index([("created_at", -1)])
        print("Overlays collection ready (no schema validation)")
    except Exception as e:
        print(f"Collection setup warning: {e}")

# Routes
@app.route('/static/uploads/<filename>')
def uploaded_file(filename):
    return send_from_directory(app.config['UPLOAD_FOLDER'], filename)

@app.route('/api/overlays', methods=['GET'])
def get_overlays():
    try:
        if not mongo:
            return jsonify({'error': 'Database connection not available'}), 500
            
        overlays = list(mongo.db.overlays.find({}).sort('created_at', -1))
        for overlay in overlays:
            overlay['_id'] = str(overlay['_id'])
        return jsonify(overlays)
    except Exception as e:
        print(f"Error in get_overlays: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/overlays', methods=['POST'])
def create_overlay():
    try:
        print("Received POST request:", request.method)
        print("Form data:", dict(request.form))
        print("Files:", list(request.files.keys()))
        
        if 'type' not in request.form:
            return jsonify({'error': 'Overlay type is required'}), 400

        data = request.form.to_dict()
        file = request.files.get('image') if 'image' in request.files else None
        
        if data['type'] not in ['text', 'image']:
            return jsonify({'error': 'Invalid overlay type'}), 400

        # Validation
        if data['type'] == 'text' and not data.get('text'):
            return jsonify({'error': 'Text content is required for text overlays'}), 400
        if data['type'] == 'image' and not file:
            return jsonify({'error': 'Image file is required for image overlays'}), 400

        result = overlay_manager.create_overlay(data, file)
        
        # Return the created overlay
        created_overlay = mongo.db.overlays.find_one({'_id': result.inserted_id})
        created_overlay['_id'] = str(created_overlay['_id'])
        
        return jsonify(created_overlay), 201
    except Exception as e:
        print(f"Error in create_overlay: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/overlays/<overlay_id>', methods=['PUT'])
def update_overlay(overlay_id):
    try:
        print(f"Received PUT request for overlay: {overlay_id}")
        print("Form data:", dict(request.form))
        print("Files:", list(request.files.keys()))
        
        if 'type' not in request.form:
            return jsonify({'error': 'Overlay type is required'}), 400

        data = request.form.to_dict()
        file = request.files.get('image') if 'image' in request.files else None
        
        if data['type'] not in ['text', 'image']:
            return jsonify({'error': 'Invalid overlay type'}), 400

        result = overlay_manager.update_overlay(overlay_id, data, file)
        if result.matched_count == 0:
            return jsonify({'error': 'Overlay not found'}), 404
            
        return jsonify({'message': 'Overlay updated successfully'})
    except ValueError as e:
        print(f"Validation error in update_overlay: {e}")
        return jsonify({'error': str(e)}), 400
    except Exception as e:
        print(f"Error in update_overlay: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/overlays/<overlay_id>', methods=['DELETE'])
def delete_overlay(overlay_id):
    try:
        result = overlay_manager.delete_overlay(overlay_id)
        if result.deleted_count == 0:
            return jsonify({'error': 'Overlay not found'}), 404
        return jsonify({'message': 'Overlay deleted successfully'})
    except ValueError as e:
        return jsonify({'error': str(e)}), 400
    except Exception as e:
        print(f"Error in delete_overlay: {e}")
        return jsonify({'error': str(e)}), 500

# Health check endpoint
@app.route('/api/health', methods=['GET'])
def health_check():
    return jsonify({
        'status': 'ok',
        'mongodb': 'connected' if mongo else 'disconnected',
        'upload_folder': app.config['UPLOAD_FOLDER'],
        'overlays_count': mongo.db.overlays.count_documents({}) if mongo else 0
    })

if __name__ == '__main__':
    print(f"Upload folder: {app.config['UPLOAD_FOLDER']}")
    print(f"MongoDB connection: {'OK' if mongo else 'FAILED'}")
    app.run(debug=True, host='0.0.0.0', port=5000)