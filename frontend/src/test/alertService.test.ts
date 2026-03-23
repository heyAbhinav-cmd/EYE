import { describe, it, expect, beforeEach } from 'vitest';
import { alertService } from '@/services/alertService';
import { auditService } from '@/services/auditService';

// auth mock — set level A by default
beforeEach(() => {
  localStorage.setItem('eye_jwt', 'eye-jwt-level-A');
  auditService._reset();
});

describe('alertService.list', () => {
  it('returns all 20 alerts with default filters', () => {
    const result = alertService.list({ pageSize: 25 });
    expect(result.pagination.total).toBe(20);
  });

  it('paginates — page 1 returns 10, page 2 returns remainder', () => {
    const p1 = alertService.list({ page: 1, pageSize: 10 });
    const p2 = alertService.list({ page: 2, pageSize: 10 });
    expect(p1.data.length).toBe(10);
    expect(p2.data.length).toBe(10);
    expect(p1.pagination.totalPages).toBe(2);
    // No overlap
    const ids1 = new Set(p1.data.map(a => a.id));
    p2.data.forEach(a => expect(ids1.has(a.id)).toBe(false));
  });

  it('filters by severity correctly', () => {
    const result = alertService.list({ severity: 'critical', pageSize: 25 });
    expect(result.data.every(a => a.severity === 'critical')).toBe(true);
    expect(result.pagination.total).toBeGreaterThan(0);
  });

  it('filters by source correctly', () => {
    const result = alertService.list({ source: 'Decoy', pageSize: 25 });
    expect(result.data.every(a => a.source === 'Decoy')).toBe(true);
    expect(result.pagination.total).toBeGreaterThan(0);
  });

  it('full-text search matches title', () => {
    const result = alertService.list({ q: 'powershell', pageSize: 25 });
    expect(result.data.length).toBeGreaterThan(0);
    result.data.forEach(a =>
      expect(a.title.toLowerCase() + a.description.toLowerCase() + a.asset.toLowerCase()).toContain('powershell')
    );
  });

  it('default sort is timestamp desc', () => {
    const result = alertService.list({ pageSize: 25 });
    const timestamps = result.data.map(a => a.timestamp);
    for (let i = 1; i < timestamps.length; i++) {
      expect(timestamps[i - 1] >= timestamps[i]).toBe(true);
    }
  });

  it('returns empty for Level E (no access)', () => {
    localStorage.setItem('eye_jwt', 'eye-jwt-level-E');
    const result = alertService.list();
    expect(result.data.length).toBe(0);
    expect(result.pagination.total).toBe(0);
  });
});

describe('alertService.updateStatus', () => {
  it('happy path — Level C+ can change status and emits audit log', () => {
    localStorage.setItem('eye_jwt', 'eye-jwt-level-C');
    const result = alertService.updateStatus('AL-3015', 'resolved');
    expect(result.ok).toBe(true);
    const logs = auditService.getAll();
    expect(logs.length).toBe(1);
    expect(logs[0].action).toBe('alert.status_change');
    expect(logs[0].result).toBe('success');
    expect(logs[0].actorRole).toBe('C');
    expect(logs[0].metadata?.to).toBe('resolved');
  });

  it('auth failure — Level D cannot change status, emits denied audit log', () => {
    localStorage.setItem('eye_jwt', 'eye-jwt-level-D');
    const result = alertService.updateStatus('AL-3015', 'triaged');
    expect(result.ok).toBe(false);
    expect(result.error).toMatch(/insufficient clearance/i);
    const logs = auditService.getAll();
    expect(logs.length).toBe(1);
    expect(logs[0].result).toBe('denied');
  });
});
