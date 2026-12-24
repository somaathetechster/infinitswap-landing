'use client';
// Loads the moving parts after the page is readable, and stops them when the page goes away.
import { useEffect } from 'react';

export default function SiteEngine() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>('.ix-day');
    if (!root) return;
    let stop: (() => void) | undefined;
    let gone = false;
    import('./engine/index.js')
      .then((m) => {
        if (!gone) stop = m.startSite(root);
      })
      .catch(() => root.classList.add('ready'));
    return () => {
      gone = true;
      stop?.();
    };
  }, []);
  return null;
}
