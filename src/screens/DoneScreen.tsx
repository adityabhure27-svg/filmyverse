import { useEffect, useMemo, useState } from 'react';
import { Icon } from '../components/Icon';
import { canShareFile, downloadBlob, shareBlob, type ExportResult } from '../services/export/exportImage';

interface Props {
  result: ExportResult;
  onSaved: () => void;
  onCreateAnother: () => void;
}

const isIOS = typeof navigator !== 'undefined' && /iPad|iPhone|iPod/.test(navigator.userAgent);

export function DoneScreen({ result, onSaved, onCreateAnother }: Props) {
  const url = useMemo(() => URL.createObjectURL(result.blob), [result]);
  useEffect(() => () => URL.revokeObjectURL(url), [url]);
  const shareable = useMemo(() => canShareFile(result.blob, result.filename), [result]);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  const download = () => {
    setError('');
    downloadBlob(result.blob, result.filename);
    onSaved();
    // We cannot observe whether the browser saved the file, so we say what we did.
    setStatus(isIOS ? 'Download requested. On iPhone, look in Files › Downloads, or press and hold the poster to save it to Photos.' : 'Download requested. Check your browser’s downloads.');
  };

  const share = async () => {
    setError('');
    try {
      const r = await shareBlob(result.blob, result.filename);
      if (r === 'shared') {
        onSaved();
        setStatus('Shared.');
      }
    } catch {
      setError('Sharing did not work on this device. Please use Download instead.');
    }
  };

  return (
    <section className="fade-in" aria-labelledby="done-title" style={{ display: 'flex', flexDirection: 'column', gap: 16, textAlign: 'center' }}>
      <header>
        <h1 id="done-title" className="screen-title">
          That’s a wrap, superstar!
        </h1>
        <p className="screen-sub">Your FILMYVERSE poster is ready.</p>
      </header>
      <div className="final">
        <img src={url} alt="Your finished FILMYVERSE poster" data-testid="result" width={result.width} height={result.height} />
      </div>
      <div className="tool-row" style={{ justifyContent: 'center' }}>
        <button type="button" className="btn btn-primary" onClick={download} data-testid="download">
          <Icon name="download" /> Download
        </button>
        {shareable && (
          <button type="button" className="btn" onClick={() => void share()}>
            <Icon name="share" /> Share
          </button>
        )}
      </div>
      <p className="small muted">
        {result.width}×{result.height} JPEG · {(result.blob.size / 1024 / 1024).toFixed(1)} MB
      </p>
      {status && (
        <p className="notice" role="status" style={{ textAlign: 'left' }}>
          {status}
        </p>
      )}
      {error && (
        <p className="notice" data-tone="error" role="alert" style={{ textAlign: 'left' }}>
          {error}
        </p>
      )}
      <button type="button" className="btn" onClick={onCreateAnother} style={{ alignSelf: 'center', minWidth: 220 }}>
        <Icon name="reset" /> Create Another
      </button>
    </section>
  );
}
