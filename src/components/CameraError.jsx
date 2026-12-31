export default function CameraError({ error, onRetry }) {
  const getMessage = () => {
    if (!error) return '';

    const name = error.name || '';
    const message = error.message || String(error);

    if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || /permission denied/i.test(message)) {
      return 'Camera permission denied. Please allow camera access and try again.';
    }
    if (name === 'NotFoundError' || name === 'DevicesNotFoundError' || /not found/i.test(message)) {
      return 'No camera found. Please connect a webcam and try again.';
    }
    if (name === 'CameraDisconnectedError') {
      return 'The camera disconnected. Reconnect it and try again.';
    }
    if (name === 'NotReadableError' || name === 'TrackStartError' || /in use|could not start video source/i.test(message)) {
      return 'Camera is in use by another application. Please close other apps using the camera.';
    }
    if (name === 'SecurityError' || /insecure|https|secure context/i.test(message)) {
      return 'Camera access requires a secure connection (HTTPS). Use localhost or HTTPS.';
    }

    return `Camera error: ${message}`;
  };

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#111827',
    }}>
      <div style={{ textAlign: 'center', padding: '24px', maxWidth: '28rem' }}>
        <div style={{ color: '#ef4444', fontSize: '60px', marginBottom: '16px' }}>⚠</div>
        <h2 style={{ fontSize: '20px', fontWeight: '600', color: 'white', marginBottom: '12px' }}>
          Camera Error
        </h2>
        <p style={{ color: '#d1d5db', marginBottom: '24px' }}>
          {getMessage()}
        </p>
        {onRetry && (
          <button
            onClick={onRetry}
            style={{
              padding: '12px 24px',
              backgroundColor: '#2563eb',
              color: 'white',
              borderRadius: '8px',
              border: 'none',
              cursor: 'pointer',
            }}
          >
            Retry
          </button>
        )}
      </div>
    </div>
  );
}
