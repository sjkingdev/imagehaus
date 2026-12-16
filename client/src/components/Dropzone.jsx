import { useRef, useState } from 'react';

const TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];

export default function Dropzone({ onFiles, busy, compact = false }) {
  const input = useRef(null);
  const [over, setOver] = useState(false);

  const handle = (list) => {
    const files = [...list].filter((f) => TYPES.includes(f.type));
    if (files.length) onFiles(files);
  };

  return (
    <div
      className={`dropzone${over ? ' dropzone--over' : ''}${compact ? ' dropzone--compact' : ''}${busy ? ' dropzone--busy' : ''}`}
      onDragOver={(e) => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); if (!busy) handle(e.dataTransfer.files); }}
    >
      <input
        ref={input}
        className="dropzone__input"
        type="file"
        accept={TYPES.join(',')}
        multiple
        onChange={(e) => { handle(e.target.files); e.target.value = ''; }}
      />
      <p className="dropzone__text">
        {busy ? 'Uploading…' : compact ? 'Drop images here or' : 'Drop images here, or choose them from your device.'}
      </p>
      <button type="button" className="button" onClick={() => input.current.click()} disabled={busy}>
        Choose images
      </button>
      {!compact && <p className="dropzone__hint">JPEG, PNG, WebP or AVIF. Up to 12 images at a time, 10 MB each.</p>}
    </div>
  );
}
