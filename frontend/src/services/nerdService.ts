import { orgConfigService } from './orgConfigService';
import { apiFetch } from '@/utils/mockConfig';

export interface NERDResult {
  ip: string;
  reputationScore: number;   // 0-1 (NERD scale, higher = worse)
  tags: string[];
  lastSeen: string;
  reportCount: number;
  sources: string[];
  isOperationalIP: boolean;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
}

function ipInRange(_ip: string, _range: string): boolean {
  // Simplified stub — full CIDR matching would require a utility library
  return false;
}

export const nerdService = {
  checkIP: async (ip: string): Promise<NERDResult | null> => {
    try {
      // Try mock engine first (if mock mode enabled for threat-intel page)
      return await apiFetch<NERDResult>('threat-intel', `/api/v1/nerd/ip/${ip}`);
    } catch {
      // Fall back to real NERD API
      try {
        const apiKey = localStorage.getItem('eye_nerd_api_key');
        if (!apiKey) throw new Error('NERD API key not configured');

        const response = await fetch(`https://nerd.cesnet.cz/nerd/api/v1/ip/${ip}`, {
          headers: {
            'Authorization': `token ${apiKey}`,
            'Content-Type': 'application/json',
          },
        });

        if (!response.ok) throw new Error(`NERD API error: ${response.status}`);
        const data = await response.json();

        return {
          ip,
          reputationScore: data.rep || 0,
          tags: data.tags || [],
          lastSeen: data.last_activity || '',
          reportCount: data.rep_count || 0,
          sources: ['NERD'],
          isOperationalIP: orgConfigService.get().operationalIPRanges.some(
            range => ipInRange(ip, range)
          ),
          severity: data.rep > 0.8 ? 'CRITICAL' : data.rep > 0.6 ? 'HIGH' : data.rep > 0.4 ? 'MEDIUM' : 'LOW',
        };
      } catch (err) {
        console.error('NERD API call failed:', err);
        return null;
      }
    }
  },

  scanOrganisationIPs: async (): Promise<NERDResult[]> => {
    const config = orgConfigService.get();
    const results = await Promise.all(
      config.publicIPs.map(ip => nerdService.checkIP(ip))
    );
    return results.filter(Boolean) as NERDResult[];
  },
};
