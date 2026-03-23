// src/utils/dataHub.ts

/**
 * EYE DATA HUB
 *
 * When Mock Mode is OFF — frontend connects to real data sources.
 * Each plug connects to a real sensor/integration.
 * All data still passes through Stabiliser before reaching frontend.
 *
 * CURRENT STATUS: Plugs defined, connections pending backend Phase 2+
 */

export interface DataHubPlug {
  name: string;
  source: string;
  status: 'connected' | 'disconnected' | 'pending';
  endpoint: string;
}

export const DATA_HUB_PLUGS: DataHubPlug[] = [
  { name: 'Wazuh SIEM',        source: 'wazuh',      status: 'pending',   endpoint: '/api/v1/hub/wazuh' },
  { name: 'Suricata IDS',      source: 'suricata',   status: 'pending',   endpoint: '/api/v1/hub/suricata' },
  { name: 'Zeek Network',      source: 'zeek',       status: 'pending',   endpoint: '/api/v1/hub/zeek' },
  { name: 'MISP Threat Intel', source: 'misp',       status: 'pending',   endpoint: '/api/v1/hub/misp' },
  { name: 'VirusTotal',        source: 'virustotal', status: 'pending',   endpoint: '/api/v1/hub/virustotal' },
  { name: 'NVD CVE Feed',      source: 'nvd',        status: 'pending',   endpoint: '/api/v1/hub/nvd' },
  { name: 'NERD IP Reputation',source: 'nerd',       status: 'pending',   endpoint: '/api/v1/hub/nerd' },
  { name: 'Mock Engine',       source: 'mock',       status: 'connected', endpoint: '/api/v1' },
];

export function getActivePlugs(): DataHubPlug[] {
  return DATA_HUB_PLUGS.filter(p => p.status === 'connected');
}

export function isHubConnected(): boolean {
  return DATA_HUB_PLUGS.some(p => p.status === 'connected' && p.source !== 'mock');
}
