import { useEffect, useRef, useState } from 'react';
import { CameraCapture } from '../components/CameraCapture';
import { CropView, type CropRect } from '../components/CropView';
import { Icon } from '../components/Icon';
import { useImagePicker } from '../components/useImagePicker';
import { cropLocalImage, releaseLocalImage } from '../services/image/localImages';
import type { LocalImage } from '../types';

type Phase = 'choose' | 'camera' | 'crop';

export function PortraitScreen({ onDone }: { onDone: (img: LocalImage) => void }) {
  const [phase, setPhase] = useState<Phase>('choose');
  const [raw, setRaw] = useState<LocalImage | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const picker = useImagePicker((img) => {
    setRaw(img);
    setPhase('crop');
  });

  // Release an uncropped photo if the visitor leaves this screen mid-way.
  const rawRef = useRef<LocalImage | null>(null);
  useEffect(() => {
    rawRef.current = raw;
  }, [raw]);
  useEffect(() => () => releaseLocalImage(rawRef.current?.key), []);

  const discardRaw = () => {
    releaseLocalImage(raw?.key);
    setRaw(null);
  };

  const finishCrop = async (rect: CropRect) => {
    if (!raw) return;
    setBusy(true);
    setError('');
    try {
      const cropped = await cropLocalImage(raw, rect);
      discardRaw();
      onDone(cropped);
    } catch {
      setError('We could not crop that photo. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="fade-in" aria-labelledby="portrait-title" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {picker.input}
      <header>
        <h1 id="portrait-title" className="screen-title">
          {phase === 'crop' ? 'Frame your close-up' : 'Your star portrait'}
        </h1>
        <p className="screen-sub">
          {phase === 'crop' ? 'Drag to reposition and zoom so your face sits nicely in the frame.' : 'Take a new photo or pick one from your phone.'}
        </p>
      </header>

      {phase === 'choose' && (
        <div className="choice-grid">
          <button type="button" className="choice" onClick={() => setPhase('camera')}>
            <Icon name="camera" />
            <strong>Take a Photo</strong>
            <span>Use your phone’s camera</span>
          </button>
          <button type="button" className="choice" onClick={picker.open} disabled={picker.busy}>
            <Icon name="upload" />
            <strong>Upload a Photo</strong>
            <span>JPEG, PNG or WebP, up to 15 MB</span>
          </button>
        </div>
      )}
      {picker.busy && (
        <p className="notice" role="status">
          <span className="spinner" aria-hidden="true" /> Checking your photo…
        </p>
      )}
      {(picker.error || error) && (
        <p className="notice" data-tone="error" role="alert">
          {picker.error || error}
        </p>
      )}

      {phase === 'camera' && (
        <CameraCapture
          initialFacing="user"
          purpose="portrait"
          onAccept={(img) => {
            setRaw(img);
            setPhase('crop');
          }}
          onCancel={() => setPhase('choose')}
          onUploadInstead={() => {
            setPhase('choose');
            picker.open();
          }}
        />
      )}

      {phase === 'crop' && raw && (
        <CropView
          image={raw}
          busy={busy}
          onCancel={() => {
            discardRaw();
            setPhase('choose');
          }}
          onDone={(r) => void finishCrop(r)}
        />
      )}
    </section>
  );
}
