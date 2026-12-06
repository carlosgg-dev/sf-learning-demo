import type { ReactNode } from 'react';

interface MessageAreaProps {
  readonly success?: ReactNode;
  readonly error?: ReactNode;
}

// Both live regions stay in the page so a screen reader announces what appears in them.
// <output> is the status region; it holds phrasing content only, hence the span.
export function MessageArea({ success, error }: MessageAreaProps) {
  return (
    <>
      <output className="message-area">
        {success && <span className="message message--success">{success}</span>}
      </output>
      <div role="alert">{error && <p className="message message--error">{error}</p>}</div>
    </>
  );
}
