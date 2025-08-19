import React, { useState } from 'react';
import PropTypes from 'prop-types';

const OverlayList = ({ overlays, onDelete, onUpdate }) => {
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [imagePreview, setImagePreview] = useState(null);
  const [isUpdating, setIsUpdating] = useState(false);

  const startEditing = (overlay) => {
    setEditingId(overlay._id);
    setEditForm({
      type: overlay.type,
      text: overlay.text || '',
      x: overlay.x,
      y: overlay.y,
      width: overlay.width,
      height: overlay.height,
      color: overlay.color || '#ffffff',
      background: overlay.background || 'rgba(0,0,0,0.7)'
    });
    setImagePreview(null);
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditForm({});
    setImagePreview(null);
  };

  const handleEditChange = (e) => {
    const { name, value } = e.target;
    setEditForm(prev => ({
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
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();

    if (isUpdating) return;
    setIsUpdating(true);

    try {
      const formData = new FormData();

      Object.entries(editForm).forEach(([key, value]) => {
        formData.append(key, value);
      });

      if (editForm.type === 'image') {
        const fileInput = e.target.image;
        if (fileInput && fileInput.files[0]) {
          formData.append('image', fileInput.files[0]);
        }
      }

      await onUpdate(editingId, formData);
      setEditingId(null);
      setEditForm({});
      setImagePreview(null);

    } catch (error) {
      console.error('Error updating overlay:', error);
      alert(`Error updating overlay: ${error.message}`);
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div>
      <h3>Saved Overlays ({overlays.length})</h3>

      {overlays.length === 0 ? (
        <div className="empty-state">
          <p>No overlays created yet. Add your first overlay above!</p>
        </div>
      ) : (
        <div className="overlay-list">
          {overlays.map(overlay => (
            <div
              key={overlay._id}
              className={`overlay-item ${editingId === overlay._id ? 'editing' : ''}`}
            >
              {editingId === overlay._id ? (
                // Edit Form
                <form onSubmit={handleUpdate}>
                  <div className="edit-form-header">
                    ✏️ Editing Overlay
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label>Type</label>
                      <select
                        name="type"
                        value={editForm.type}
                        onChange={handleEditChange}
                        className="form-control"
                      >
                        <option value="text">Text</option>
                        <option value="image">Image</option>
                      </select>
                    </div>

                    {editForm.type === 'text' ? (
                      <div className="form-group">
                        <label>Text Content</label>
                        <input
                          type="text"
                          name="text"
                          value={editForm.text}
                          onChange={handleEditChange}
                          className="form-control"
                          required
                        />
                      </div>
                    ) : (
                      <div className="form-group">
                        <label>Image File</label>
                        <input
                          type="file"
                          name="image"
                          accept="image/*"
                          onChange={handleImageChange}
                          className="form-control"
                        />
                        {imagePreview && (
                          <img
                            src={imagePreview}
                            alt="Preview"
                            style={{
                              maxWidth: '100px',
                              maxHeight: '60px',
                              marginTop: '8px',
                              borderRadius: '4px'
                            }}
                          />
                        )}
                      </div>
                    )}
                  </div>

                  {editForm.type === 'text' && (
                    <div className="form-row">
                      <div className="form-group">
                        <label>Text Color</label>
                        <input
                          type="color"
                          name="color"
                          value={editForm.color}
                          onChange={handleEditChange}
                          className="form-control"
                        />
                      </div>
                      <div className="form-group">
                        <label>Background</label>
                        <div style={{ display: 'flex', gap: '10px' }}>
                          <input
                            type="color"
                            name="background"
                            value={editForm.background.startsWith('#') ? editForm.background : '#000000'}
                            onChange={(e) => {
                              const hexToRgba = (hex, alpha = 0.7) => {
                                const r = parseInt(hex.slice(1, 3), 16);
                                const g = parseInt(hex.slice(3, 5), 16);
                                const b = parseInt(hex.slice(5, 7), 16);
                                return `rgba(${r}, ${g}, ${b}, ${alpha})`;
                              };
                              handleEditChange({
                                target: {
                                  name: 'background',
                                  value: hexToRgba(e.target.value)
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
                            value={editForm.background.includes('rgba') ?
                              parseFloat(editForm.background.split(',')[3].replace(')', '').trim()) : 0.7}
                            onChange={(e) => {
                              const currentColor = editForm.background;
                              if (currentColor.includes('rgba')) {
                                const parts = currentColor.split(',');
                                const newValue = `rgba(${parts[0].split('(')[1]},${parts[1]},${parts[2]},${e.target.value})`;
                                handleEditChange({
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
                  )}

                  <div className="edit-form-grid">
                    <div className="form-group">
                      <label>X</label>
                      <input
                        type="number"
                        name="x"
                        value={editForm.x}
                        onChange={handleEditChange}
                        min="0"
                        className="form-control"
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label>Y</label>
                      <input
                        type="number"
                        name="y"
                        value={editForm.y}
                        onChange={handleEditChange}
                        min="0"
                        className="form-control"
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label>Width</label>
                      <input
                        type="number"
                        name="width"
                        value={editForm.width}
                        onChange={handleEditChange}
                        min="10"
                        className="form-control"
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label>Height</label>
                      <input
                        type="number"
                        name="height"
                        value={editForm.height}
                        onChange={handleEditChange}
                        min="10"
                        className="form-control"
                        required
                      />
                    </div>
                  </div>

                  <div className="edit-form-actions">
                    <button
                      type="submit"
                      disabled={isUpdating}
                      className="btn btn-success"
                    >
                      {isUpdating ? '⏳ Saving...' : '💾 Save Changes'}
                    </button>
                    <button
                      type="button"
                      onClick={cancelEditing}
                      className="btn btn-secondary"
                    >
                      ❌ Cancel
                    </button>
                  </div>
                </form>
              ) : (
                // Display Mode
                <div>
                  <div className="overlay-header">
                    <div className="overlay-info">
                      <div style={{ marginBottom: '8px' }}>
                        <span className={`overlay-type-badge overlay-type-${overlay.type}`}>
                          {overlay.type}
                        </span>
                      </div>

                      <div className="overlay-content">
                        {overlay.type === 'text' ? (
                          <span style={{
                            color: overlay.color,
                            backgroundColor: overlay.background,
                            padding: '4px 8px',
                            borderRadius: '4px',
                            fontSize: '14px'
                          }}>
                            "{overlay.text}"
                          </span>
                        ) : (
                          <span>
                            📁 {overlay.original_filename}
                          </span>
                        )}
                      </div>

                      <div className="overlay-details">
                        <strong>Position:</strong> ({overlay.x}, {overlay.y})px<br />
                        <strong>Size:</strong> {overlay.width} × {overlay.height}px
                        {overlay.type === 'text' && (
                          <>
                            <br /><strong>Style:</strong> {overlay.color} on {overlay.background}
                          </>
                        )}
                      </div>

                      {overlay.type === 'image' && overlay.image_url && (
                        <img
                          src={`http://localhost:5000${overlay.image_url}`}
                          alt="Overlay preview"
                          className="overlay-preview-image"
                          style={{
                            width: '80px',
                            height: '50px',
                            objectFit: 'cover',
                            marginTop: '8px'
                          }}
                          onError={(e) => {
                            e.target.style.display = 'none';
                          }}
                        />
                      )}
                    </div>

                    <div className="overlay-actions">
                      <button
                        onClick={() => startEditing(overlay)}
                        className="btn btn-warning btn-sm"
                      >
                        ✏️ Edit
                      </button>
                      <button
                        onClick={() => {
                          if (window.confirm('Are you sure you want to delete this overlay?')) {
                            onDelete(overlay._id);
                          }
                        }}
                        className="btn btn-danger btn-sm"
                      >
                        🗑️ Delete
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

OverlayList.propTypes = {
  overlays: PropTypes.array.isRequired,
  onDelete: PropTypes.func.isRequired,
  onUpdate: PropTypes.func.isRequired
};

export default OverlayList;