export type PageKey =
  | 'dashboard' | 'alerts' | 'incidents' | 'cases' | 'intruder'
  | 'threat-intel' | 'malwarelab' | 'forensics' | 'assets' | 'servers'
  | 'deception' | 'identity' | 'collaboration' | 'calendar' | 'reports'
  | 'audit' | 'files' | 'notifications' | 'settings';

interface MockConfig {
  global: boolean;
  pages: Record<PageKey, boolean>;
}

const ALL_PAGES: PageKey[] = [
  'dashboard', 'alerts', 'incidents', 'cases', 'intruder',
  'threat-intel', 'malwarelab', 'forensics', 'assets', 'servers',
  'deception', 'identity', 'collaboration', 'calendar', 'reports',
  'audit', 'files', 'notifications', 'settings',
];

const DEFAULT_CONFIG: MockConfig = {
  global: true,
  pages: Object.fromEntries(ALL_PAGES.map(p => [p, true])) as Record<PageKey, boolean>,
};

export const mockConfig = {
  get: (): MockConfig => {
    try {
      const stored = localStorage.getItem('eye_mock_config');
      return stored ? { ...DEFAULT_CONFIG, ...JSON.parse(stored) } : DEFAULT_CONFIG;
    } catch {
      return DEFAULT_CONFIG;
    }
  },

  set: (config: Partial<MockConfig>) => {
    const current = mockConfig.get();
    localStorage.setItem('eye_mock_config', JSON.stringify({ ...current, ...config }));
    window.dispatchEvent(new CustomEvent('eye_mock_config_changed'));
  },

  isEnabled: (page: PageKey): boolean => {
    const config = mockConfig.get();
    if (!config.global) return false;
    return config.pages[page] !== false;
  },

  setGlobal: (enabled: boolean) => {
    mockConfig.set({
      global: enabled,
      pages: Object.fromEntries(ALL_PAGES.map(p => [p, enabled])) as Record<PageKey, boolean>,
    });
  },

  setPage: (page: PageKey, enabled: boolean) => {
    const current = mockConfig.get();
    mockConfig.set({ pages: { ...current.pages, [page]: enabled } });
  },

  getSource: (): DataSource => {
    const config = mockConfig.get();
    return config.global ? 'mock' : 'real';
  },
};

export const API_BASE_URL = (import.meta as unknown as { env: { VITE_API_URL?: string } }).env?.VITE_API_URL || 'http://localhost:8000';

export const REAL_HUB_URL = (import.meta as unknown as { env: { VITE_REAL_HUB_URL?: string } }).env?.VITE_REAL_HUB_URL || 'http://localhost:8000';

export type DataSource = 'mock' | 'real';

export const getBaseURL = (_page?: PageKey): string => API_BASE_URL;

export const apiFetch = async <T = unknown>(
  page: PageKey,
  path: string,
  options?: RequestInit,
): Promise<T> => {
  const token = localStorage.getItem('eye_jwt');
  const mockEnabled = mockConfig.isEnabled(page);

  try {
    const res = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        'X-Mock-Mode': mockEnabled ? 'true' : 'false',
        'X-Mock-Page': page,
        'X-Data-Source': mockEnabled ? 'mock' : 'real',
        ...(options?.headers ?? {}),
      },
    });

    if (!res.ok) {
      // Return empty structure instead of throwing
      // so pages show empty state not crash
      if (res.status === 404 || res.status === 503) {
        return { data: [], pagination: { page: 1, pageSize: 25, total: 0, totalPages: 0 } } as T;
      }
      throw new Error(`API error: ${res.status}`);
    }

    return res.json();
  } catch (err) {
    // If LIVE mode fails — return empty, don't crash
    if (!mockEnabled) {
      console.warn(`[EYE] LIVE mode: no data for ${path}`);
      return { data: [], pagination: { page: 1, pageSize: 25, total: 0, totalPages: 0 } } as T;
    }
    throw err;
  }
};
