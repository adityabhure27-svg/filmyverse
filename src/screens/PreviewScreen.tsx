import { useEffect, useRef, useState } from 'react';
import { Icon } from '../components/Icon';
import { exportComposition, suggestedQuality, type ExportResult, type Quality } from '../services/export/exportImage';
import { canvasSize, renderComposition } from '../services/rendering/render';
import { ensureFonts, resolveResources } from '../services/rendering/resources';
import type { AssetLibrary, Composition } from '../types';

interface Props {
  comp: Composition;
  library: AssetLibrary;
  onEdit: () => void;
  onChangePortrait: () => void;
  onChangeBackground: () => void;
  onChangeCast: () => void;
  onGenerated: (r: ExportResult) => void;
}

export function PreviewScreen({ comp, library, onEdit, onChangePortrait, onChangeBackground, onChangeCast, onGenerated }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [quality, setQuality] = useState<Quality>(suggestedQuality);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const full = canvasSize(comp, 1);
  const small = canvasSize(comp, 0.6);

  // Preview is drawn by the same renderer as the export, at a reduced size.
  useEffect(() => {
    let alive = true;
    void (async () => {
      await ensureFonts();
      const { res } = await resolveResources(comp, library);
      const c = canvasRef.current;
      if (!alive || !c) return;
      const { width, height } = canvasSize(comp, 0.5);
      c.width = width;
      c.height = height;
      const ctx = c.getContext('2d');
      if (ctx) renderComposition(ctx, comp, res, width, height);
    })();
    return () => {
      alive = false;
    };
  }, [comp, library]);

  const generate = async () => {
    if (busy) return; // prevent duplicate exports
    setBusy(true);
    setError('');
    try {
      onGenerated(await exportComposition(comp, library, quality));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The photo could not be generated. Please try again.');
      setBusy(false);
    }
  };

  return (
    <section className="fade-in" aria-labelledby="preview-title" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <header>
        <h1 id="preview-title" className="screen-title">
          Final cut
        </h1>
        <p className="screen-sub">This is exactly how your photo will look. Happy with it?</p>
      </header>
      <div className="final">
        <canvas ref={canvasRef} role="img" aria-label="Preview of your finished poster" />
      </div>
      <div className="edit-links">
        <button type="button" className="btn btn-sm" onClick={onEdit}>
          Edit again
        </button>
        <button type="button" className="btn btn-sm" onClick={onChangePortrait}>
          <Icon name="camera" /> Retake photo
        </button>
        <button type="button" className="btn btn-sm" onClick={onChangeBackground}>
          <Icon name="image" /> Change scene
        </button>
        <button type="button" className="btn btn-sm" onClick={onChangeCast}>
          <Icon name="star" /> Change characters
        </button>
      </div>
      <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <span className="tool-label">Photo size</span>
        <div className="seg" role="group" aria-label="Photo size">
          <button type="button" aria-pressed={quality === 'high'} onClick={() => setQuality('high')}>
            High ({full.width}×{full.height})
          </button>
          <button type="button" aria-pressed={quality === 'standard'} onClick={() => setQuality('standard')}>
            Standard ({small.width}×{small.height})
          </button>
        </div>
        <p className="small muted">Choose Standard if your phone is low on memory.</p>
      </div>
      {error && (
        <div className="notice" data-tone="error" role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn-sm" onClick={() => void generate()}>
            Retry
          </button>
        </div>
      )}
      <div className="actionbar" style={{ marginInline: -16 }}>
        <button type="button" className="btn btn-primary" onClick={() => void generate()} disabled={busy} data-testid="generate">
          {busy ? <span className="spinner" aria-hidden="true" /> : <Icon name="star" />}
          {busy ? 'Generating…' : 'Generate Photo'}
        </button>
      </div>
    </section>
  );
}
