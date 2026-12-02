import { useRef, useState } from 'react';
import { UploadError } from '../services/image/fileValidation';
import { importFile } from '../services/image/localImages';
import type { LocalImage } from '../types';

/** A hidden, validated file input. Only JPEG/PNG/WebP are offered, and the
 *  bytes are checked again after selection (the `accept` hint is not trusted). */
export function useImagePicker(onImage: (img: LocalImage) => void) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const input = (
    <input
      ref={inputRef}
      type="file"
      accept="image/jpeg,image/png,image/webp"
      hidden
      data-testid="file-input"
      onChange={async (e) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (!file) return;
        setBusy(true);
        setError('');
        try {
          onImage(await importFile(file));
        } catch (err) {
          setError(err instanceof UploadError ? err.message : 'We could not use that file. Please try another photo.');
        } finally {
          setBusy(false);
        }
      }}
    />
  );

  return { input, open: () => inputRef.current?.click(), error, busy, clearError: () => setError('') };
}
