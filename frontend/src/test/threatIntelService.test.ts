import { describe, it, expect, beforeEach } from 'vitest';
import { threatIntelService } from '@/services/threatIntelService';
import { auditService } from '@/services/auditService';

beforeEach(() => {
  localStorage.setItem('eye_jwt', 'eye-jwt-level-A');
  threatIntelService._reset();
  auditService._reset();
});

describe('threatIntelService.list', () => {
  it('returns all 15 seed IOCs by default', () => {
    const res = threatIntelService.list({ pageSize: 50 });
    expect(res.pagination.total).toBe(15);
  });

  it('newest lastSeen comes first', () => {
    const res = threatIntelService.list({ pageSize: 50 });
    const ts = res.data.map(i => i.lastSeen);
    for (let j = 1; j < ts.length; j++) {
      expect(ts[j - 1] >= ts[j]).toBe(true);
    }
  });

  it('filters by type=ip', () => {
    const res = threatIntelService.list({ type: 'ip', pageSize: 50 });
    expect(res.pagination.total).toBeGreaterThan(0);
    res.data.forEach(i => expect(i.type).toBe('ip'));
  });

  it('filters by type=cve', () => {
    const res = threatIntelService.list({ type: 'cve', pageSize: 50 });
    expect(res.pagination.total).toBeGreaterThan(0);
    res.data.forEach(i => expect(i.type).toBe('cve'));
  });

  it('search matches indicator value', () => {
    const res = threatIntelService.list({ q: '185.220', pageSize: 50 });
    expect(res.pagination.total).toBeGreaterThan(0);
    res.data.forEach(i => expect(i.indicator).toContain('185.220'));
  });

  it('search matches tag', () => {
    const res = threatIntelService.list({ q: 'mimikatz', pageSize: 50 });
    expect(res.pagination.total).toBeGreaterThan(0);
    res.data.forEach(i => expect(i.tags.some(t => t.includes('mimikatz'))).toBe(true));
  });

  it('paginates correctly', () => {
    const p1 = threatIntelService.list({ page: 1, pageSize: 5 });
    const p2 = threatIntelService.list({ page: 2, pageSize: 5 });
    expect(p1.data.length).toBe(5);
    expect(p1.data[0].id).not.toBe(p2.data[0].id);
  });
});

describe('threatIntelService.getById', () => {
  it('returns the correct IOC', () => {
    const ioc = threatIntelService.getById('IOC-001');
    expect(ioc).toBeDefined();
    expect(ioc?.indicator).toBe('185.220.101.45');
  });

  it('returns undefined for unknown ID', () => {
    expect(threatIntelService.getById('NOPE')).toBeUndefined();
  });
});

describe('threatIntelService.addTag', () => {
  it('Level A can add a tag and it persists', () => {
    const res = threatIntelService.addTag('IOC-001', 'test-tag');
    expect(res.ok).toBe(true);
    const ioc = threatIntelService.getById('IOC-001');
    expect(ioc?.tags).toContain('test-tag');
  });

  it('emits ioc.tag success audit log', () => {
    threatIntelService.addTag('IOC-001', 'my-tag');
    const logs = auditService.getAll();
    expect(logs[0].action).toBe('ioc.tag');
    expect(logs[0].result).toBe('success');
    expect(logs[0].metadata?.tag).toBe('my-tag');
  });

  it('Level B can add tags', () => {
    localStorage.setItem('eye_jwt', 'eye-jwt-level-B');
    const res = threatIntelService.addTag('IOC-002', 'b-tag');
    expect(res.ok).toBe(true);
  });

  it('Level C cannot add tags — emits denied log', () => {
    localStorage.setItem('eye_jwt', 'eye-jwt-level-C');
    const res = threatIntelService.addTag('IOC-001', 'should-fail');
    expect(res.ok).toBe(false);
    expect(res.error).toMatch(/Level B\+/i);
    const logs = auditService.getAll();
    expect(logs[0].result).toBe('denied');
  });

  it('does not add duplicate tags', () => {
    const ioc = threatIntelService.getById('IOC-001')!;
    const existingTag = ioc.tags[0];
    const before = ioc.tags.length;
    threatIntelService.addTag('IOC-001', existingTag);
    const after = threatIntelService.getById('IOC-001')!.tags.length;
    expect(after).toBe(before);
  });
});
