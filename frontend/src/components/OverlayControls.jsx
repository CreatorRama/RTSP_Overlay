import React, { useState } from 'react';
import PropTypes from 'prop-types';

const OverlayControls = ({ onAddOverlay }) => {
  const [overlay, setOverlay] = useState({
    type: 'text',
    text: '',
    x: 0,
    y: 0,
    width: 100,
    height: 50,
    color: '#ffffff',
    background: 'rgba(0,0,0,0.7)'
  });
  const [imagePreview, setImagePreview] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setOverlay(prev => ({
      ...prev,
      [name]: name === 'x' || name === 'y' || name === 'width' || name === 'height' 
        ? parseInt(value) || 0 
        : value
    }));
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        alert('Please select a valid image file');
        return;
      }
      
      if (file.size > 5 * 1024 * 1024) {
        alert('File size must be less than 5MB');
        return;
      }

      setImagePreview(URL.createObjectURL(file));
      setOverlay(prev => ({
        ...prev,
        original_filename: file.name
      }));
    }
  };

  const hexToRgba = (hex, alpha = 0.7) => {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (isSubmitting) return;
    setIsSubmitting(true);

    try {
      const formData = new FormData();
      
      Object.entries(overlay).forEach(([key, value]) => {
        if (key !== 'original_filename') {
          formData.append(key, value);
        }
      });
      
      if (overlay.type === 'image') {
        const fileInput = e.target.image;
        if (fileInput && fileInput.files[0]) {
          formData.append('image', fileInput.files[0]);
        } else {
          alert('Please select an image file');
          return;
        }
      }

      await onAddOverlay(formData);

      setOverlay({
        type: 'text',
        text: '',
        x: 0,
        y: 0,
        width: 100,
        height: 50,
        color: '#ffffff',
        background: 'rgba(0,0,0,0.7)'
      });
      setImagePreview(null);
      
      if (e.target.image) {
        e.target.image.value = '';
      }
      
    } catch (error) {
      console.error('Error creating overlay:', error);
      alert(`Error creating overlay: ${error.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="overlay-form">
      <div className="form-group">
        <label htmlFor="overlay-type">Overlay Type</label>
        <select 
          id="overlay-type"
          name="type" 
          value={overlay.type} 
          onChange={handleChange}
          className="form-control"
        >
          <option value="text">Text</option>
          <option value="image">Image</option>
        </select>
      </div>

      {overlay.type === 'text' ? (
        <>
          <div className="form-group">
            <label htmlFor="text-content">Text Content</label>
            <input
              id="text-content"
              type="text"
              name="text"
              value={overlay.text}
              onChange={handleChange}
              placeholder="Enter your text..."
              className="form-control"
              required
            />
          </div>
          
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="text-color">Text Color</label>
              <input
                id="text-color"
                type="color"
                name="color"
                value={overlay.color}
                onChange={handleChange}
                className="form-control"
              />
            </div>
            <div className="form-group">
              <label htmlFor="background-color">Background</label>
              <div style={{ display: 'flex', gap: '10px' }}>
                <input
                  id="background-color"
                  type="color"
                  name="background"
                  value={overlay.background.startsWith('#') ? overlay.background : '#000000'}
                  onChange={(e) => {
                    handleChange({
                      target: {
                        name: 'background',
                        value: hexToRgba(e.target.value, overlay.background.includes('rgba') ? 
                          parseFloat(overlay.background.split(',')[3].replace(')', '').trim()) : 0.7)
                      }
                    });
                  }}
                  className="form-control"
                  style={{ flex: 1, padding: '2px' }}
                />
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.1"
                  value={overlay.background.includes('rgba') ? 
                    parseFloat(overlay.background.split(',')[3].replace(')', '').trim()) : 0.7}
                  onChange={(e) => {
                    const currentColor = overlay.background;
                    if (currentColor.includes('rgba')) {
                      const parts = currentColor.split(',');
                      const newValue = `rgba(${parts[0].split('(')[1]},${parts[1]},${parts[2]},${e.target.value})`;
                      handleChange({
                        target: {
                          name: 'background',
                          value: newValue
                        }
                      });
                    }
                  }}
                  style={{ flex: 2 }}
                />
              </div>
            </div>
          </div>
        </>
      ) : (
        <div className="form-group">
          <label htmlFor="image-file">Image File</label>
          <input
            id="image-file"
            type="file"
            name="image"
            accept="image/*"
            onChange={handleImageChange}
            className="form-control"
            required={overlay.type === 'image'}
          />
          {imagePreview && (
            <div className="image-preview">
              <img
                src={imagePreview}
                alt="Preview"
                style={{ 
                  maxWidth: '200px', 
                  maxHeight: '150px', 
                  borderRadius: '8px',
                  objectFit: 'contain'
                }}
              />
              <p className="image-preview-text">Preview</p>
            </div>
          )}
        </div>
      )}

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="x-position">X Position (px)</label>
          <input
            id="x-position"
            type="number"
            name="x"
            value={overlay.x}
            onChange={handleChange}
            min="0"
            className="form-control"
            required
          />
        </div>
        <div className="form-group">
          <label htmlFor="y-position">Y Position (px)</label>
          <input
            id="y-position"
            type="number"
            name="y"
            value={overlay.y}
            onChange={handleChange}
            min="0"
            className="form-control"
            required
          />
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="overlay-width">Width (px)</label>
          <input
            id="overlay-width"
            type="number"
            name="width"
            value={overlay.width}
            onChange={handleChange}
            min="10"
            className="form-control"
            required
          />
        </div>
        <div className="form-group">
          <label htmlFor="overlay-height">Height (px)</label>
          <input
            id="overlay-height"
            type="number"
            name="height"
            value={overlay.height}
            onChange={handleChange}
            min="10"
            className="form-control"
            required
          />
        </div>
      </div>

      <button 
        type="submit" 
        disabled={isSubmitting}
        className="btn btn-primary"
        style={{ width: '100%' }}
      >
        {isSubmitting ? '⏳ Creating...' : '➕ Add Overlay'}
      </button>
    </form>
  );
};

OverlayControls.propTypes = {
  onAddOverlay: PropTypes.func.isRequired
};

export default OverlayControls;