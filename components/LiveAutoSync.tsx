'use client';
import { useEffect, useRef } from 'react';

export default function LiveAutoSync() {
  const initialBuildId = useRef<string | null>(null);

  useEffect(() => {
    const checkAppVersion = async () => {
      try {
        const res = await fetch('/api/app-version?t=' + Date.now(), { cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json();
        if (!initialBuildId.current) {
          initialBuildId.current = data.version;
        } else if (data.version && initialBuildId.current !== data.version) {
          window.location.reload();
        }
      } catch {}
    };
    checkAppVersion();
    const timer = setInterval(checkAppVersion, 60000);
    return () => clearInterval(timer);
  }, []);

  return null;
}
