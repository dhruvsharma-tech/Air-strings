import { useState, useRef, useEffect } from 'react';
import { config } from './config.js';
import CameraError from './components/CameraError.jsx';

export default function App() {
  const [started, setStarted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const animationFrameRef = useRef(null);

  const startCamera = async () => {
    setLoading(true);
    setError(null);

    try {
      console.log('Starting camera...');

      // Check for secure context
      if (window.location.protocol !== 'https:' && window.location.hostname !== 'localhost') {
        throw new Error('Camera access requires HTTPS or localhost');
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: config.camera.idealWidth },
          height: { ideal: config.camera.idealHeight },
        },
        audio: false,
      });

      console.log('Camera stream obtained:', stream);
      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        console.log('Video srcObject set');
        await videoRef.current.play();
        console.log('Video playing');
      }

      setStarted(true);
      setLoading(false);
      console.log('Camera started successfully');
    } catch (err) {
      console.error('Camera error:', err);
      stopCamera();
      setError(err);
      setLoading(false);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
  };

  const setupCanvas = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    // Set canvas size to match container
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;

    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;

    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
  };

  const animate = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();

    // Clear canvas
    ctx.clearRect(0, 0, rect.width, rect.height);

    // Animation loop continues
    animationFrameRef.current = requestAnimationFrame(animate);
  };

  useEffect(() => {
    if (!started) return;

    setupCanvas();

    // Handle window resize
    const handleResize = () => setupCanvas();
    window.addEventListener('resize', handleResize);

    // Start animation loop
    animate();

    return () => {
      window.removeEventListener('resize', handleResize);
      stopCamera();
    };
  }, [started]);

  if (error) {
    return <CameraError error={error} onRetry={startCamera} />;
  }

  return (
    <div style={{ position: 'fixed', inset: 0, backgroundColor: 'black' }}>
      {/* Video feed */}
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          transform: 'scaleX(-1)',
          opacity: config.canvas.dimOpacity,
          visibility: started ? 'visible' : 'hidden',
        }}
      />

      {/* Canvas for drawing */}
      <canvas
        ref={canvasRef}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          visibility: started ? 'visible' : 'hidden',
        }}
      />

      {!started && (
        <div style={{
          position: 'absolute',
          inset: 0,
          zIndex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(to bottom right, #581c87, #1e3a8a, #312e81)',
        }}>
          <div style={{ textAlign: 'center', padding: '24px' }}>
            <h1 style={{ fontSize: '48px', fontWeight: 'bold', color: 'white', marginBottom: '16px' }}>
              AirStrings
            </h1>
            <p style={{ fontSize: '20px', color: '#d1d5db', marginBottom: '32px' }}>
              Create music in the air with your hands
            </p>
            <button
              onClick={startCamera}
              disabled={loading}
              style={{
                padding: '16px 32px',
                backgroundColor: loading ? '#93c5fd' : '#2563eb',
                color: 'white',
                fontSize: '18px',
                fontWeight: '600',
                borderRadius: '8px',
                border: 'none',
                cursor: loading ? 'not-allowed' : 'pointer',
              }}
            >
              {loading ? 'Starting...' : 'Start'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
