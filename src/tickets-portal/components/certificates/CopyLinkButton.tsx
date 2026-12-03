'use client';

import { useState } from 'react';

export function CopyLinkButton({ url }: { url: string }) {
  const [message, setMessage] = useState('Copy link');

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setMessage('Copied');
    } catch {
      setMessage('Copy failed: select the link instead');
    }
  }

  return (
    <button type="button" onClick={() => void copy()} className="rounded-md bg-stone-900 px-4 py-2 text-sm font-medium text-white">
      <span aria-live="polite">{message}</span>
    </button>
  );
}
