import React, { useRef, useEffect, useState } from 'react';
import Hls from 'hls.js';

const VideoPlayer = ({ overlays, rtspUrl = 'http://localhost:8888/mystream/index.m3u8' }) => {
  const videoRef = useRef(null);
  const containerRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(1);
  const [hls, setHls] = useState(null);
  const [videoSize, setVideoSize] = useState({ width: 0, height: 0 });
  const [containerSize, setContainerSize] = useState({ width: 0, height: 0 });
  const [scaleRatio, setScaleRatio] = useState({ x: 1, y: 1 });

  useEffect(() => {
    const video = videoRef.current;
    const container = containerRef.current;
    let newHls;

    const updateSizes = () => {
      if (video && container) {
        const videoWidth = video.videoWidth || 1280;
        const videoHeight = video.videoHeight || 720;
        const containerWidth = container.offsetWidth;
        const containerHeight = container.offsetHeight;

        setVideoSize({ width: videoWidth, height: videoHeight });
        setContainerSize({ width: containerWidth, height: containerHeight });

        const videoAspectRatio = videoWidth / videoHeight;
        const containerAspectRatio = containerWidth / containerHeight;

        let displayWidth, displayHeight;
        
        if (containerAspectRatio > videoAspectRatio) {
          displayHeight = containerHeight;
          displayWidth = displayHeight * videoAspectRatio;
        } else {
          displayWidth = containerWidth;
          displayHeight = displayWidth / videoAspectRatio;
        }

        setScaleRatio({
          x: displayWidth / videoWidth,
          y: displayHeight / videoHeight
        });
      }
    };

    const initPlayer = () => {
      if (Hls.isSupported()) {
        newHls = new Hls({
          debug: false,
          enableWorker: true,
          lowLatencyMode: true,
        });
        
        newHls.loadSource(rtspUrl);
        newHls.attachMedia(video);
        
        newHls.on(Hls.Events.MANIFEST_PARSED, () => {
          updateSizes();
        });
        
        setHls(newHls);
      } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
        video.src = rtspUrl;
        video.addEventListener('loadedmetadata', updateSizes);
      }
    };

    if (video) {
      video.addEventListener('loadedmetadata', updateSizes);
      video.addEventListener('resize', updateSizes);
      initPlayer();
    }

    const handleResize = () => updateSizes();
    window.addEventListener('resize', handleResize);

    return () => {
      if (newHls) {
        newHls.destroy();
      }
      if (video) {
        video.removeEventListener('loadedmetadata', updateSizes);
        video.removeEventListener('resize', updateSizes);
      }
      window.removeEventListener('resize', handleResize);
    };
  }, [rtspUrl]);

  const togglePlay = () => {
    const video = videoRef.current;
    if (isPlaying) {
      video.pause();
    } else {
      video.play().catch(e => console.error('Playback failed:', e));
    }
    setIsPlaying(!isPlaying);
  };

  const handleVolumeChange = (e) => {
    const newVolume = parseFloat(e.target.value);
    videoRef.current.volume = newVolume;
    setVolume(newVolume);
  };

  return (
    <div className="video-player">
      <div 
        ref={containerRef}
        className="video-container"
        style={{
          position: 'relative',
          width: '100%',
          backgroundColor: '#000',
          borderRadius: '8px',
          overflow: 'hidden',
          aspectRatio: '16/9'
        }}
      >
        <video
          ref={videoRef}
          controls={false}
          style={{ 
            width: '100%', 
            height: '100%',
            display: 'block',
            objectFit: 'contain'
          }}
          muted
        />
        
        {overlays.map((overlay, index) => {
          const overlayStyle = {
            position: 'absolute',
            top: `${overlay.y * scaleRatio.y}px`,
            left: `${overlay.x * scaleRatio.x}px`,
            width: `${overlay.width * scaleRatio.x}px`,
            height: `${overlay.height * scaleRatio.y}px`,
            zIndex: 10,
            pointerEvents: 'none',
            transformOrigin: 'top left'
          };

          if (overlay.type === 'text') {
            overlayStyle.backgroundColor = overlay.background || 'rgba(0,0,0,0.7)';
            overlayStyle.color = overlay.color || '#ffffff';
            overlayStyle.display = 'flex';
            overlayStyle.alignItems = 'center';
            overlayStyle.justifyContent = 'center';
            overlayStyle.padding = '4px 8px';
            overlayStyle.fontSize = `min(${overlay.height * scaleRatio.y * 0.5}px, ${overlay.height * scaleRatio.y * 0.8}px)`;
            overlayStyle.fontWeight = 'bold';
            overlayStyle.textShadow = '1px 1px 2px rgba(0,0,0,0.8)';
            overlayStyle.borderRadius = '4px';
            overlayStyle.wordBreak = 'break-word';
            overlayStyle.textAlign = 'center';
            overlayStyle.overflow = 'visible';
            overlayStyle.whiteSpace = 'pre-wrap';
            overlayStyle.lineHeight = '1.2';
          }

          return (
            <div
              key={overlay._id || index}
              className="overlay-element"
              style={overlayStyle}
            >
              {overlay.type === 'text' ? (
                overlay.text
              ) : (
                <img 
                  src={`http://localhost:5000${overlay.image_url}`}
                  alt="Overlay" 
                  style={{ 
                    width: '100%', 
                    height: '100%', 
                    objectFit: 'contain',
                    borderRadius: '4px'
                  }}
                  onError={(e) => {
                    e.target.style.display = 'none';
                  }}
                />
              )}
            </div>
          );
        })}
      </div>

      <div className="player-controls">
        <button onClick={togglePlay} className="btn-control">
          {isPlaying ? '⏸️' : '▶️'}
        </button>
        <div className="volume-control">
          <span>🔊</span>
          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={volume}
            onChange={handleVolumeChange}
          />
          <span>{Math.round(volume * 100)}%</span>
        </div>
        <div className="stream-info">
          {containerSize.width > 0 && (
            <span className="info-text">
              {containerSize.width}×{containerSize.height}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

export default VideoPlayer;