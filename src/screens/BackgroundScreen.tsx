import { useEffect, useState } from 'react';
import { CameraCapture } from '../components/CameraCapture';
import { Icon } from '../components/Icon';
import { useImagePicker } from '../components/useImagePicker';
import { assetUrl } from '../config';
import { getLocalImage } from '../services/image/localImages';
import type { AssetLibrary, BackgroundState, LocalImage } from '../types';

interface Props {
  library: AssetLibrary;
  current: BackgroundState['source'];
  onSelect: (source: BackgroundState['source']) => void;
}

function LocalThumb({ img }: { img: LocalImage }) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    let revoked = false;
    let u = '';
    const c = document.createElement('canvas');
    const k = 400 / Math.max(img.width, img.height);
    c.width = Math.round(img.width * k);
    c.height = Math.round(img.height * k);
    c.getContext('2d')?.drawImage(img.bitmap, 0, 0, c.width, c.height);
    c.toBlob((b) => {
      if (b && !revoked) {
        u = URL.createObjectURL(b);
        setUrl(u);
      }
    }, 'image/jpeg', 0.8);
    return () => {
      revoked = true;
      if (u) URL.revokeObjectURL(u);
    };
  }, [img]);
  return url ? <img src={url} alt="" /> : <div style={{ aspectRatio: 1 }} />;
}

export function BackgroundScreen({ library, current, onSelect }: Props) {
  const [category, setCategory] = useState<string>('all');
  const [camera, setCamera] = useState(false);
  const picker = useImagePicker((img) => onSelect({ type: 'local', key: img.key }));
  const local = current?.type === 'local' ? getLocalImage(current.key) : undefined;
  const list = library.backgrounds.filter((b) => category === 'all' || b.category === category);
  const usedCats = library.categories.filter((c) => library.backgrounds.some((b) => b.category === c.id));

  return (
    <section className="fade-in" aria-labelledby="bg-title" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {picker.input}
      <header>
        <h1 id="bg-title" className="screen-title">
          Pick your scene
        </h1>
        <p className="screen-sub">Choose a FILMYVERSE set, or use your own background photo.</p>
      </header>

      {camera ? (
        <CameraCapture
          initialFacing="environment"
          purpose="background"
          onAccept={(img) => {
            onSelect({ type: 'local', key: img.key });
            setCamera(false);
          }}
          onCancel={() => setCamera(false)}
          onUploadInstead={() => {
            setCamera(false);
            picker.open();
          }}
        />
      ) : (
        <>
          <div className="tool-row">
            <button type="button" className="btn btn-sm" onClick={picker.open} disabled={picker.busy}>
              <Icon name="upload" /> Upload background
            </button>
            <button type="button" className="btn btn-sm" onClick={() => setCamera(true)}>
              <Icon name="camera" /> Photograph a background
            </button>
          </div>
          {picker.busy && (
            <p className="notice" role="status">
              <span className="spinner" aria-hidden="true" /> Checking your image…
            </p>
          )}
          {picker.error && (
            <p className="notice" data-tone="error" role="alert">
              {picker.error}
            </p>
          )}
          {local && (
            <div className="thumb-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))' }}>
              <button type="button" className="thumb" aria-pressed="true" aria-label="Your background (selected)">
                <LocalThumb img={local} />
                <span className="tick" aria-hidden="true">
                  ✓
                </span>
                <span className="thumb-label">Your background</span>
              </button>
            </div>
          )}

          <div className="chips" role="toolbar" aria-label="Filter scenes by universe">
            <button type="button" className="chip" aria-pressed={category === 'all'} onClick={() => setCategory('all')}>
              All scenes
            </button>
            {usedCats.map((c) => (
              <button key={c.id} type="button" className="chip" aria-pressed={category === c.id} onClick={() => setCategory(c.id)}>
                {c.name}
              </button>
            ))}
          </div>
          <div className="thumb-grid">
            {list.map((b) => {
              const selected = current?.type === 'library' && current.id === b.id;
              return (
                <button key={b.id} type="button" className="thumb" aria-pressed={selected} onClick={() => onSelect({ type: 'library', id: b.id })}>
                  <img src={assetUrl(b.thumbnail)} alt="" loading="lazy" width={400} height={400} />
                  {selected && (
                    <span className="tick" aria-hidden="true">
                      ✓
                    </span>
                  )}
                  <span className="thumb-label">{b.name}</span>
                </button>
              );
            })}
          </div>
          {list.length === 0 && <p className="muted">No scenes in this universe yet.</p>}
        </>
      )}
    </section>
  );
}
