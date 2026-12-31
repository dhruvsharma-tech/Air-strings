import { useEffect, useRef, useState } from 'react';
import { config } from './config.js';
import CameraError from './components/CameraError.jsx';
import { videoToStage } from './tracking/coordinates.js';
import { createHandLandmarker } from './tracking/handLandmarker.js';
import { createHandIdState, updateHandIds } from './tracking/handIds.js';
import { createLandmarkSmoother } from './tracking/oneEuroFilter.js';
import { resizeCanvas } from './tracking/renderer.js';
import { startFrameLoop } from './tracking/frameLoop.js';
import { createInteractionRuntime } from './interactionRuntime.js';
import { playString, soundState, startSoundEngine } from './audio/soundEngine.js';

function readHelpDismissed() {
  try {
    return window.localStorage.getItem('airstrings-help-dismissed') === 'yes';
  } catch {
    return false;
  }
}

export default function App() {
  const [started, setStarted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [trackingStatus, setTrackingStatus] = useState('idle');
  const [trackingError, setTrackingError] = useState(null);
  const [trackingRetry, setTrackingRetry] = useState(0);
  const [audioStarting, setAudioStarting] = useState(false);
  const [audioError, setAudioError] = useState(null);
  const [debugVisible, setDebugVisible] = useState(false);
  const [debugStats, setDebugStats] = useState({
    fps: 0,
    handIds: [],
    averageDetectionMs: 0,
    averageRenderMs: 0,
    strikes: 0,
    lastNote: 'none',
    audioState: 'suspended',
  });
  const [stringCount, setStringCount] = useState(0);
  const [hint, setHint] = useState('Show your hands');
  const [helpOpen, setHelpOpen] = useState(() => !readHelpDismissed());
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const endedHandlerRef = useRef(null);
  const landmarkerRef = useRef(null);
  const loopStopRef = useRef(null);
  const runtimeRef = useRef(null);
  const handsRef = useRef([]);
  const strikeCountRef = useRef(0);
  const lastNoteRef = useRef('none');

  const stopCamera = () => {
    loopStopRef.current?.();
    loopStopRef.current = null;
    if (landmarkerRef.current) {
      landmarkerRef.current.close();
      landmarkerRef.current = null;
    }
    const stream = streamRef.current;
    if (stream) {
      if (endedHandlerRef.current) {
        for (const track of stream.getTracks()) track.removeEventListener('ended', endedHandlerRef.current);
      }
      stream.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    endedHandlerRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  };

  const startCamera = async () => {
    const soundReady = startSoundEngine();
    setLoading(true);
    setError(null);
    setTrackingError(null);
    let acquiredStream = null;

    try {
      await soundReady;
      setDebugStats(previous => ({ ...previous, audioState: soundState() }));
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
      acquiredStream = stream;

      const video = videoRef.current;
      if (!video) throw new Error('The camera preview is not ready. Please retry.');
      streamRef.current = stream;
      video.srcObject = stream;
      await video.play();

      const track = stream.getVideoTracks()[0];
      if (track) {
        const handleEnded = () => {
          if (streamRef.current !== stream) return;
          stopCamera();
          setStarted(false);
          const disconnected = new Error('The camera disconnected. Reconnect it and retry.');
          disconnected.name = 'CameraDisconnectedError';
          setError(disconnected);
        };
        endedHandlerRef.current = handleEnded;
        track.addEventListener('ended', handleEnded);
      }

      setStarted(true);
    } catch (cameraError) {
      acquiredStream?.getTracks().forEach(track => track.stop());
      streamRef.current?.getTracks().forEach(track => track.stop());
      streamRef.current = null;
      setError(cameraError);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!started) return undefined;
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    resizeCanvas(canvas);
    const handleResize = () => resizeCanvas(canvas);
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      runtimeRef.current?.resetTracking();
      runtimeRef.current = null;
      handsRef.current = [];
      stopCamera();
    };
  }, [started]);

  useEffect(() => {
    if (!started) return undefined;

    let cancelled = false;
    let localLandmarker = null;
    let stopLoop = null;
    const idState = createHandIdState();
    const smoother = createLandmarkSmoother(config.tracking.oneEuro);
    const runtime = createInteractionRuntime({
      onHint: setHint,
      onStringCount: setStringCount,
      onPlay: note => {
        if (!playString(note)) return;
        strikeCountRef.current += 1;
        lastNoteRef.current = note;
        setDebugStats(previous => ({
          ...previous,
          strikes: strikeCountRef.current,
          lastNote: lastNoteRef.current,
          audioState: soundState(),
        }));
      },
    });
    runtimeRef.current = runtime;

    setTrackingStatus('loading');
    setTrackingError(null);

    createHandLandmarker()
      .then(landmarker => {
        if (cancelled) {
          landmarker.close();
          return;
        }

        localLandmarker = landmarker;
        landmarkerRef.current = landmarker;
        setTrackingStatus('ready');

        const video = videoRef.current;
        const canvas = canvasRef.current;
        if (!video || !canvas) throw new Error('The camera preview is not available.');

        stopLoop = startFrameLoop({
          video,
          landmarker,
          onResults: (normalizedHands, timestampMs) => {
            const rect = canvas.getBoundingClientRect();
            if (rect.width <= 0 || rect.height <= 0 || video.videoWidth <= 0 || video.videoHeight <= 0) return;

            const coverScale = Math.max(rect.width / video.videoWidth, rect.height / video.videoHeight);
            const stageHands = normalizedHands.map(landmarks => landmarks.map(landmark => {
              const point = videoToStage(
                landmark.x,
                landmark.y,
                video.videoWidth,
                video.videoHeight,
                rect.width,
                rect.height,
              );
              return {
                x: point.x * rect.width,
                y: point.y * rect.height,
                z: (landmark.z ?? 0) * video.videoWidth * coverScale,
              };
            }));

            const matched = updateHandIds(idState, stageHands, timestampMs);
            Object.assign(idState, matched.state);
            const current = matched.hands.map(hand => ({
              id: hand.id,
              landmarks: smoother.update(hand.id, hand.landmarks, timestampMs / 1000),
            }));
            const currentIds = new Set(current.map(hand => hand.id));
            for (const previousId of handsRef.current.map(hand => hand.id)) {
              if (!currentIds.has(previousId)) smoother.resetHand(previousId);
            }
            handsRef.current = current;
            runtime.processHands(current, timestampMs, rect.width, rect.height);
          },
          onFrame: now => {
            const rect = canvas.getBoundingClientRect();
            runtime.draw(canvas.getContext('2d'), rect.width, rect.height, now);
          },
          onFps: metrics => {
            setDebugStats({
              fps: Math.round(metrics.fps),
              handIds: handsRef.current.map(hand => hand.id),
              averageDetectionMs: metrics.averageDetectionMs,
              averageRenderMs: metrics.averageRenderMs,
              strikes: strikeCountRef.current,
              lastNote: lastNoteRef.current,
              audioState: soundState(),
            });
          },
          onResume: () => {
            smoother.reset();
            Object.assign(idState, createHandIdState());
            handsRef.current = [];
            runtime.resetTracking();
          },
          onError: frameError => {
            setTrackingError(frameError);
            setTrackingStatus('error');
          },
        });
        loopStopRef.current = stopLoop;
      })
      .catch(initError => {
        if (!cancelled) {
          setTrackingError(initError);
          setTrackingStatus('error');
        }
      });

    return () => {
      cancelled = true;
      stopLoop?.();
      if (loopStopRef.current === stopLoop) loopStopRef.current = null;
      if (localLandmarker && landmarkerRef.current === localLandmarker) {
        landmarkerRef.current = null;
        localLandmarker.close();
      }
      smoother.reset();
      runtime.resetTracking();
      if (runtimeRef.current === runtime) runtimeRef.current = null;
      handsRef.current = [];
    };
  }, [started, trackingRetry]);

  useEffect(() => {
    const handleKeyDown = event => {
      const target = event.target;
      const typing = target instanceof HTMLElement
        && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));
      if (!typing && event.key.toLowerCase() === 'd' && !event.ctrlKey && !event.metaKey && !event.altKey) {
        setDebugVisible(visible => !visible);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const dismissHelp = () => {
    setHelpOpen(false);
    try {
      window.localStorage.setItem('airstrings-help-dismissed', 'yes');
    } catch {
      // The help overlay still dismisses when storage is unavailable.
    }
  };

  const clearAll = () => {
    runtimeRef.current?.clearAll();
    setClearConfirmOpen(false);
  };

  const enableAudio = async () => {
    setAudioStarting(true);
    setAudioError(null);
    try {
      await startSoundEngine();
      const state = soundState();
      setDebugStats(previous => ({ ...previous, audioState: state }));
      if (state !== 'running') setAudioError('Audio is still paused. Check the browser tab or device volume, then try again.');
    } catch {
      setAudioError('Audio could not start. Check the browser audio permission and try again.');
    } finally {
      setAudioStarting(false);
    }
  };

  if (error) return <CameraError error={error} onRetry={startCamera} />;

  return (
    <main className="app-stage">
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className="camera-video"
        style={{ opacity: config.canvas.dimOpacity, visibility: started ? 'visible' : 'hidden' }}
      />
      <canvas
        ref={canvasRef}
        className="stage-canvas"
        style={{ visibility: started ? 'visible' : 'hidden' }}
      />

      {!started && (
        <section className="start-screen">
          <div className="start-card">
            <div className="brand-mark" aria-hidden="true">A</div>
            <h1>AirStrings</h1>
            <p>Create music in the air with your hands</p>
            <button className="primary-button" onClick={startCamera} disabled={loading}>
              {loading ? 'Starting camera…' : 'Start playing'}
            </button>
            <small>Camera and audio access are needed to play.</small>
          </div>
        </section>
      )}

      {started && trackingStatus === 'loading' && (
        <div className="status-panel" role="status">Loading hand tracking…</div>
      )}

      {started && trackingStatus === 'error' && (
        <div className="status-panel tracking-error" role="alert">
          <strong>Hand tracking could not start.</strong>
          <p>{trackingError?.message || 'Check that the local model and WASM files are available.'}</p>
          <button className="secondary-button" onClick={() => setTrackingRetry(retry => retry + 1)}>
            Retry hand tracking
          </button>
        </div>
      )}

      {started && (
        <>
          <header className="control-bar">
            <div className="live-mark"><span /> AirStrings</div>
            <div className="control-actions">
              {debugStats.audioState !== 'running' && (
                <button className="secondary-button" onClick={enableAudio} disabled={audioStarting}>
                  {audioStarting ? 'Enabling sound…' : 'Enable sound'}
                </button>
              )}
              <button className="secondary-button" onClick={() => setClearConfirmOpen(true)}>
                Clear all <span className="count-badge">{stringCount}</span>
              </button>
              <button className="secondary-button" onClick={() => setHelpOpen(true)}>Help</button>
            </div>
          </header>
          {audioError && <div className="status-panel" role="alert">{audioError}</div>}
          <div className="hint-panel" aria-live="polite">{hint}</div>
          {trackingStatus === 'ready' && debugVisible && (
            <aside className="debug-panel" aria-label="Tracking debug information">
              <div>FPS <strong>{debugStats.fps}</strong></div>
              <div>Hands <strong>{debugStats.handIds.join(', ') || 'none'}</strong></div>
              <div>Detection <strong>{debugStats.averageDetectionMs.toFixed(1)} ms</strong></div>
              <div>Render <strong>{debugStats.averageRenderMs.toFixed(1)} ms</strong></div>
              <div>Strikes <strong>{debugStats.strikes}</strong></div>
              <div>Last note <strong>{debugStats.lastNote}</strong></div>
              <div>Audio <strong>{debugStats.audioState}</strong></div>
            </aside>
          )}
        </>
      )}

      {helpOpen && (
        <div className="modal-backdrop" role="presentation">
          <section className="help-dialog" role="dialog" aria-modal="true" aria-labelledby="help-title">
            <button className="dialog-close" onClick={dismissHelp} aria-label="Close help">×</button>
            <p className="eyebrow">QUICK GUIDE</p>
            <h2 id="help-title">Play the strings in the air</h2>
            <ul>
              <li><strong>Create:</strong> pinch with both hands, stretch, then release both hands.</li>
              <li><strong>Move:</strong> pinch near the middle of a string and move your hand.</li>
              <li><strong>Resize:</strong> pinch an endpoint and move it.</li>
              <li><strong>Play:</strong> move an open fingertip across a string.</li>
              <li><strong>Delete:</strong> hold rock horns over a string, or drag the whole string to Trash.</li>
            </ul>
            <button className="primary-button" onClick={dismissHelp}>Got it</button>
          </section>
        </div>
      )}

      {clearConfirmOpen && (
        <div className="modal-backdrop" role="presentation">
          <section className="confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="clear-title">
            <p className="eyebrow">CLEAR STRINGS</p>
            <h2 id="clear-title">Remove all {stringCount} strings?</h2>
            <p>You can create new strings right away.</p>
            <div className="dialog-actions">
              <button className="secondary-button" onClick={() => setClearConfirmOpen(false)}>Cancel</button>
              <button className="danger-button" onClick={clearAll}>Clear all</button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
