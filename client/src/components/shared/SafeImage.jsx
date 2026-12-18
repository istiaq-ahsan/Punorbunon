import { useState } from 'react';

export default function SafeImage({
  alt,
  className = '',
  decoding = 'async',
  loading = 'lazy',
  src,
}) {
  const [failedSrc, setFailedSrc] = useState(null);
  const hasSource = typeof src === 'string' && src.trim().length > 0;

  if (!hasSource || failedSrc === src) {
    return (
      <div
        aria-label={alt}
        className={`flex items-center justify-center bg-surface-muted ${className}`.trim()}
        role="img"
      >
        <svg
          aria-hidden="true"
          className="h-10 w-10 text-ink-muted"
          fill="none"
          viewBox="0 0 24 24"
        >
          <path
            d="M4 5.75A1.75 1.75 0 0 1 5.75 4h12.5A1.75 1.75 0 0 1 20 5.75v12.5A1.75 1.75 0 0 1 18.25 20H5.75A1.75 1.75 0 0 1 4 18.25V5.75Z"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <path
            d="m5 16 4-4 3 3 2-2 5 5M8.5 8.5h.01"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.5"
          />
        </svg>
      </div>
    );
  }

  return (
    <img
      alt={alt}
      className={className}
      decoding={decoding}
      loading={loading}
      onError={() => setFailedSrc(src)}
      src={src}
    />
  );
}
