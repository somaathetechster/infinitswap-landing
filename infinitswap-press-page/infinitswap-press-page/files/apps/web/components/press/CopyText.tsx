'use client';
import { useState } from 'react';

export default function CopyText({ title, text }: { title: string; text: string }) {
  const [said, setSaid] = useState('');
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setSaid('Copied');
    } catch {
      setSaid('Select the text and copy it');
    }
    setTimeout(() => setSaid(''), 2500);
  };
  return (
    <div className="copy">
      <div>
        <h3>{title}</h3>
        <button type="button" onClick={copy} aria-label={`Copy: ${title}`}>
          <span role="status">{said || 'Copy'}</span>
        </button>
      </div>
      <p>{text}</p>
    </div>
  );
}
