export interface OrgConfig {
  // Identity
  orgName: string;
  orgSlug: string;
  industry: string;
  logoUrl?: string;

  // Digital footprint — for DRP monitoring
  primaryDomain: string;
  additionalDomains: string[];
  socialHandles: {
    twitter?: string;
    linkedin?: string;
    reddit?: string;
  };
  brandKeywords: string[];
  executiveNames: string[];

  // Network
  operationalIPRanges: string[];
  publicIPs: string[];
  cloudProvider?: string;

  // EYE branding (sidebar)
  platformName: string;
  platformTagline: string;
}

const DEFAULT_CONFIG: OrgConfig = {
  orgName: 'Coffee Commercial',
  orgSlug: 'coffee-commercial',
  industry: 'Retail / E-Commerce',
  primaryDomain: 'coffeecommercial.com',
  additionalDomains: [],
  socialHandles: {
    twitter: '@CoffeeCommercial',
    linkedin: 'coffee-commercial',
    reddit: 'r/coffeecommercial',
  },
  brandKeywords: ['Coffee Commercial', 'CoffeeCo', 'CC Shop'],
  executiveNames: ['James Okafor', 'Sarah Chen'],
  operationalIPRanges: ['10.0.0.0/8', '192.168.1.0/24'],
  publicIPs: ['203.0.113.10', '198.51.100.5'],
  platformName: 'EYE',
  platformTagline: 'by Abhinav Kadam',
};

export const orgConfigService = {
  get: (): OrgConfig => {
    const stored = localStorage.getItem('eye_org_config');
    return stored ? { ...DEFAULT_CONFIG, ...JSON.parse(stored) } : DEFAULT_CONFIG;
  },
  set: (config: Partial<OrgConfig>) => {
    const current = orgConfigService.get();
    localStorage.setItem('eye_org_config', JSON.stringify({ ...current, ...config }));
    window.dispatchEvent(new CustomEvent('eye_org_config_changed'));
  },
  isConfigured: (): boolean => {
    return localStorage.getItem('eye_org_config') !== null;
  },
};
