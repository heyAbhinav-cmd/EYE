import { apiFetch } from '@/utils/mockConfig';
import { normaliseAssetList, normaliseAsset, extractArray } from '@/utils/stabiliser';

const PAGE = 'assets' as const;

export const assetService = {
  async list() {
    const raw = await apiFetch<unknown>(PAGE, '/api/v1/assets');
    return normaliseAssetList(raw);
  },

  async getById(id: string) {
    const raw = await apiFetch<unknown>(PAGE, `/api/v1/assets/${id}`);
    return normaliseAsset(raw);
  },

  async getIncidentAssets(id: string) {
    const raw = await apiFetch<unknown>(PAGE, `/api/v1/incidents/${id}/assets`);
    return extractArray(raw);
  },
};
