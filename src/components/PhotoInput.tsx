import { useRef } from 'react';
import type { ChangeEvent } from 'react';
import { useObjectUrl } from '../hooks/useObjectUrl';

interface PhotoInputProps {
  photo: Blob | null;
  onChange: (photo: Blob) => void;
}

export function PhotoInput({ photo, onChange }: PhotoInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const previewUrl = useObjectUrl(photo);

  const handleFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onChange(file);
  };

  return (
    <div className="photo-input">
      {previewUrl ? (
        <button
          type="button"
          className="photo-preview-button"
          onClick={() => inputRef.current?.click()}
        >
          <img src={previewUrl} alt="Receipt preview" className="photo-preview" />
          <span className="photo-preview-overlay">Retake</span>
        </button>
      ) : (
        <button
          type="button"
          className="photo-placeholder"
          onClick={() => inputRef.current?.click()}
        >
          <span className="photo-placeholder-icon">📷</span>
          <span>Take or choose a photo</span>
        </button>
      )}
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFile}
        className="photo-input-hidden"
      />
    </div>
  );
}
