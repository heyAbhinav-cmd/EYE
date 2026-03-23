import { mockConfig, PageKey } from '../../utils/mockConfig';

export const LiveEmptyState = ({ page }: { page: PageKey }) => {
  if (mockConfig.isEnabled(page)) return null; // don't show in mock mode

  return (
    <div className="flex flex-col items-center justify-center py-24 text-center">
      <div className="w-12 h-12 rounded-full border border-zinc-700 flex items-center justify-center mb-4">
        <span className="text-zinc-600 text-xl">○</span>
      </div>
      <p className="text-zinc-500 text-sm font-medium">No live data</p>
      <p className="text-zinc-600 text-xs mt-1 max-w-xs">
        Enable Mock mode to use demo data, or connect real data sources in Settings.
      </p>
      <button
        onClick={() => mockConfig.setPage(page, true)}
        className="mt-4 text-xs text-red-400 hover:text-red-300 border border-red-500/30 px-3 py-1.5 rounded transition"
      >
        Enable Mock Mode
      </button>
    </div>
  );
};
