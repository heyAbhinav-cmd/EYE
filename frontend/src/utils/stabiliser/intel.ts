// src/utils/stabiliser/intel.ts
import { extractArray, normaliseSeverity, normaliseStatus, safeStr, safeNum, safeArr, normaliseDate, normalisePagination } from './base';

export interface StabilisedIOC {
  id: string;
  indicator: string;
  type: string;
  confidence: number;
  tags: string[];
  source: string;
  firstSeen: string;
  lastSeen: string;
  severity: 'critical' | 'high' | 'medium' | 'low' | 'info';
  tlp: string;
  status: 'active' | 'expired' | 'false_positive' | 'under_review';
}

export interface StabilisedDRP {
  id: string;
  platform: string;
  content: string;
  severity: 'critical' | 'high' | 'medium' | 'low' | 'info';
  status: string;
  detectedAt: string;
  url: string;
}

export interface StabilisedCVE {
  id: string;
  cvss: number;
  severity: 'critical' | 'high' | 'medium' | 'low' | 'info';
  title: string;
  description: string;
  affected: string[];
}

export function normaliseIOC(raw: unknown): StabilisedIOC {
  const r = raw as Record<string, unknown>;
  return {
    id: safeStr(r?.id || r?.ioc_id, `IOC-${Date.now()}`),
    indicator: safeStr(r?.indicator || r?.value || r?.ioc, 'Unknown'),
    type: safeStr(r?.type || r?.ioc_type || r?.indicatorType, 'unknown'),
    confidence: safeNum(r?.confidence || r?.score, 50),
    tags: safeArr<string>(r?.tags || r?.labels || r?.categories),
    source: safeStr(r?.source || r?.origin || r?.feed, 'Unknown'),
    firstSeen: normaliseDate(r?.firstSeen || r?.first_seen || r?.createdAt),
    lastSeen: normaliseDate(r?.lastSeen || r?.last_seen || r?.updatedAt),
    severity: normaliseSeverity(r?.severity || r?.level),
    tlp: safeStr(r?.tlp || r?.traffic_light_protocol, 'WHITE'),
    status: normaliseStatus(r?.status,
      ['active', 'expired', 'false_positive', 'under_review'], 'active'),
  };
}

export function normaliseIOCList(response: unknown) {
  return {
    data: extractArray(response).map(normaliseIOC),
    pagination: normalisePagination(response),
  };
}

export function normaliseDRP(raw: unknown): StabilisedDRP {
  const r = raw as Record<string, unknown>;
  return {
    id: safeStr(r?.id || r?.drp_id, `DRP-${Date.now()}`),
    platform: safeStr(r?.platform || r?.source || r?.channel, 'Unknown'),
    content: safeStr(r?.content || r?.text || r?.body || r?.title, ''),
    severity: normaliseSeverity(r?.severity || r?.level),
    status: safeStr(r?.status, 'new'),
    detectedAt: normaliseDate(r?.detectedAt || r?.detected_at || r?.createdAt),
    url: safeStr(r?.url || r?.link || r?.href, ''),
  };
}

export function normaliseCVE(raw: unknown): StabilisedCVE {
  const r = raw as Record<string, unknown>;
  return {
    id: safeStr(r?.id || r?.cve_id, `CVE-${Date.now()}`),
    cvss: safeNum(r?.cvss || r?.cvss_score || r?.score, 0),
    severity: normaliseSeverity(r?.severity || r?.level),
    title: safeStr(r?.title || r?.name || r?.summary, 'Unknown CVE'),
    description: safeStr(r?.description || r?.details, ''),
    affected: safeArr<string>(r?.affected || r?.affected_products || r?.products),
  };
}

export function normaliseDRPList(response: unknown) {
  return {
    data: extractArray(response).map(normaliseDRP),
    pagination: normalisePagination(response),
  };
}

export function normaliseCVEList(response: unknown) {
  return {
    data: extractArray(response).map(normaliseCVE),
    pagination: normalisePagination(response),
  };
}
