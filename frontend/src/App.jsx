import React, { useState, useEffect } from 'react';
import VideoPlayer from './components/VideoPlayer';
import OverlayControls from './components/OverlayControls';
import OverlayList from './components/OverlayList';
import { getOverlays, createOverlay, deleteOverlay, updateOverlay, checkHealth } from './services/api';
import './index.css';

const App = () => {
  const [overlays, setOverlays] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [rtspUrl, setRtspUrl] = useState('http://localhost:8888/mystream/index.m3u8');

  useEffect(() => {
    const initializeApp = async () => {
      try {

        const data = await getOverlays();
        setOverlays(data);
        setError(null);
      } catch (err) {
        console.error('Initialization error:', err);
        setError(err.message);
      } finally {
        setIsLoading(false);
      }
    };

    initializeApp();
  }, []);

  const handleAddOverlay = async (formData) => {
    try {
      const newOverlay = await createOverlay(formData);
      setOverlays(prevOverlays => [...prevOverlays, newOverlay]);
      setError(null);
    } catch (err) {
      console.error('Error adding overlay:', err);
      setError(`Failed to add overlay: ${err.message}`);
      throw err;
    }
  };

  const handleUpdateOverlay = async (id, formData) => {
    try {
      await updateOverlay(id, formData);
      const updatedOverlays = await getOverlays();
      setOverlays(updatedOverlays);
      setError(null);
    } catch (err) {
      console.error('Error updating overlay:', err);
      setError(`Failed to update overlay: ${err.message}`);
      throw err;
    }
  };

  const handleDeleteOverlay = async (id) => {
    try {
      await deleteOverlay(id);
      setOverlays(prevOverlays => prevOverlays.filter(overlay => overlay._id !== id));
      setError(null);
    } catch (err) {
      console.error('Error deleting overlay:', err);
      setError(`Failed to delete overlay: ${err.message}`);
    }
  };

  

  if (isLoading) {
    return (
      <div className="loading">
        <div className="loading-spinner"></div>
        <div>Loading application...</div>
      </div>
    );
  }

  return (
    <div className="app">
      <header>
        <h1>RTSP Stream Player with Overlays</h1>
        
        {/* RTSP URL Input */}
        <div className="card" style={{ maxWidth: '600px', margin: '0 auto 20px' }}>
          <div className="card-content">
            <label htmlFor="rtsp-url" style={{ marginBottom: '8px', display: 'block' }}>
              RTSP Stream URL:
            </label>
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
              <input
                id="rtsp-url"
                type="url"
                className="form-control"
                value={rtspUrl}
                onChange={(e) => setRtspUrl(e.target.value)}
                placeholder="Enter RTSP stream URL"
                style={{ flex: 1 }}
              />
              <button 
                onClick={() => window.location.reload()}
                className="btn btn-secondary btn-sm"
              >
                Apply
              </button>
            </div>
          </div>
        </div>


      </header>

      <main className="main-layout">
        {/* Video Section */}
        <section className="video-section">
          <h2>Live Stream</h2>
          <VideoPlayer overlays={overlays} rtspUrl={rtspUrl} />
        </section>

        {/* Controls Section */}
        <section className="controls-section">
          <div className="card">
            <div className="card-content">
              <h3>Add New Overlay</h3>
              <OverlayControls onAddOverlay={handleAddOverlay} />
            </div>
          </div>
          
          <div className="card">
            <div className="card-content">
              <OverlayList 
                overlays={overlays} 
                onDelete={handleDeleteOverlay} 
                onUpdate={handleUpdateOverlay} 
              />
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};

export default App;