import { useCallback, useEffect, useRef, useState } from 'react';
import { CameraError, hasMultipleCameras, openCamera, stopStream, type Facing } from '../services/camera/camera';
import { importVideoFrame, releaseLocalImage } from '../services/image/localImages';
import type { LocalImage } from '../types';
import { Icon } from './Icon';

interface Props {
  initialFacing: Facing;
  purpose: 'portrait' | 'background';
  onAccept: (img: LocalImage) => void;
  onCancel: () => void;
  onUploadInstead: () => void;
}

type Phase = 'intro' | 'starting' | 'live' | 'review' | 'error';

export function CameraCapture({ initialFacing, purpose, onAccept, onCancel, onUploadInstead }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [phase, setPhase] = useState<Phase>('intro');
  const [facing, setFacing] = useState<Facing>(initialFacing);
  const [error, setError] = useState('');
  const [multi, setMulti] = useState(false);
  const [shot, setShot] = useState<{ img: LocalImage; url: string } | null>(null);
  const shotRef = useRef(shot);
  useEffect(() => {
    shotRef.current = shot;
  }, [shot]);

  const stop = useCallback(() => {
    stopStream(streamRef.current);
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  const start = useCallback(
    async (f: Facing) => {
      stop();
      setPhase('starting');
      setError('');
      try {
        const stream = await openCamera(f);
        streamRef.current = stream;
        const v = videoRef.current;
        if (v) {
          v.srcObject = stream;
          await v.play().catch(() => undefined);
        }
        setPhase('live');
        setMulti(await hasMultipleCameras());
      } catch (e) {
        setError(e instanceof CameraError ? e.message : 'The camera could not be started. You can upload a photo instead.');
        setPhase('error');
      }
    },
    [stop],
  );

  // Always release the camera and any unaccepted shot when this view goes away.
  useEffect(
    () => () => {
      stop();
      const s = shotRef.current;
      if (s) {
        URL.revokeObjectURL(s.url);
        releaseLocalImage(s.img.key);
      }
    },
    [stop],
  );

  const capture = async () => {
    const v = videoRef.current;
    if (!v) return;
    try {
      const img = await importVideoFrame(v, facing === 'user');
      const c = document.createElement('canvas');
      c.width = img.width;
      c.height = img.height;
      c.getContext('2d')?.drawImage(img.bitmap, 0, 0);
      const blob = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/jpeg', 0.85));
      c.width = 0;
      if (!blob) throw new Error('capture failed');
      stop();
      setShot({ img, url: URL.createObjectURL(blob) });
      setPhase('review');
    } catch {
      setError('The photo could not be captured. Please try again.');
    }
  };

  const retake = () => {
    if (shot) {
      URL.revokeObjectURL(shot.url);
      releaseLocalImage(shot.img.key);
      shotRef.current = null;
      setShot(null);
    }
    void start(facing);
  };

  const accept = () => {
    if (!shot) return;
    URL.revokeObjectURL(shot.url);
    const img = shot.img;
    // Hand ownership to the parent: clear the ref now so unmount cleanup does not release it.
    shotRef.current = null;
    setShot(null);
    onAccept(img);
  };

  const flip = () => {
    const f: Facing = facing === 'user' ? 'environment' : 'user';
    setFacing(f);
    void start(f);
  };

  const what = purpose === 'portrait' ? 'your photo' : 'a background photo';

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="camera">
        <video
          ref={videoRef}
          className={facing === 'user' ? 'mirror' : undefined}
          playsInline
          muted
          aria-label="Live camera preview"
          hidden={phase !== 'live' && phase !== 'starting'}
        />
        {phase === 'review' && shot && <img src={shot.url} alt="The photo you just took" />}
        {phase === 'intro' && (
          <div className="camera-status" style={{ padding: 24, textAlign: 'center' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14, alignItems: 'center', color: 'var(--c-ivory)' }}>
              <Icon name="camera" />
              <p>
                Your browser will ask for permission to use the camera so you can take {what}. The video stays on this device
                and the camera switches off when you leave this view.
              </p>
              <button type="button" className="btn btn-primary" onClick={() => void start(facing)}>
                Turn on camera
              </button>
            </div>
          </div>
        )}
        {phase === 'starting' && (
          <div className="camera-status" role="status">
            <span className="spinner" aria-hidden="true" />
            <span className="sr-only">Starting camera</span>
          </div>
        )}
        {phase === 'error' && (
          <div className="camera-status" style={{ padding: 24 }}>
            <div className="notice" data-tone="error" role="alert">
              {error}
            </div>
          </div>
        )}
      </div>

      {phase === 'live' && (
        <div className="camera-controls">
          <button type="button" className="btn icon-btn" onClick={onCancel} aria-label="Close camera">
            <Icon name="close" />
          </button>
          <button type="button" className="shutter" onClick={() => void capture()} aria-label="Take photo" />
          {multi ? (
            <button type="button" className="btn icon-btn" onClick={flip} aria-label="Switch camera">
              <Icon name="switch" />
            </button>
          ) : (
            <span style={{ width: 48 }} />
          )}
        </div>
      )}
      {error && phase === 'live' && (
        <p className="notice" data-tone="error" role="alert">
          {error}
        </p>
      )}
      {phase === 'review' && (
        <div className="tool-row" style={{ justifyContent: 'center' }}>
          <button type="button" className="btn" onClick={retake}>
            Retake
          </button>
          <button type="button" className="btn btn-primary" onClick={accept}>
            <Icon name="check" /> Use this photo
          </button>
        </div>
      )}
      {(phase === 'error' || phase === 'intro') && (
        <div className="tool-row" style={{ justifyContent: 'center' }}>
          <button type="button" className="btn" onClick={onCancel}>
            Back
          </button>
          <button type="button" className="btn" onClick={onUploadInstead}>
            <Icon name="upload" /> Upload a photo instead
          </button>
          {phase === 'error' && (
            <button type="button" className="btn" onClick={() => void start(facing)}>
              Try again
            </button>
          )}
        </div>
      )}
    </div>
  );
}
