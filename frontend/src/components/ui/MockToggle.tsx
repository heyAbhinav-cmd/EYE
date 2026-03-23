import { useState, useEffect } from 'react';
import { mockConfig } from '@/utils/mockConfig';
import type { PageKey } from '@/utils/mockConfig';

interface MockToggleProps {
  page?: PageKey;
}

export default function MockToggle({ page = 'dashboard' }: MockToggleProps) {
  const [enabled, setEnabled] = useState(() => mockConfig.isEnabled(page));

  useEffect(() => {
    const handler = () => setEnabled(mockConfig.isEnabled(page));
    window.addEventListener('eye_mock_config_changed', handler);
    return () => window.removeEventListener('eye_mock_config_changed', handler);
  }, [page]);

  const handleToggle = () => {
    mockConfig.setGlobal(!enabled);
  };

  return (
    <div className="flex items-center gap-2">
      <span className={`text-[10px] font-mono font-semibold tracking-widest ${
        enabled ? 'text-red-400' : 'text-zinc-600'
      }`}>
        {enabled ? '● MOCK' : '○ LIVE'}
      </span>
      <button
        onClick={handleToggle}
        className={`relative w-9 h-5 rounded-full transition-colors duration-200 border ${
          enabled
            ? 'bg-red-900/60 border-red-500/40'
            : 'bg-zinc-800 border-zinc-700'
        }`}
      >
        <span className={`absolute top-0.5 w-4 h-4 rounded-full shadow transition-transform duration-200 ${
          enabled
            ? 'bg-red-400 translate-x-4'
            : 'bg-zinc-600 translate-x-0.5'
        }`} />
      </button>
    </div>
  );
}
