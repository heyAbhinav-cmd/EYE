import { describe, it, expect } from 'vitest';
import { serverService } from '@/services/serverService';

describe('serverService.list', () => {
  it('returns all 10 seed servers', () => {
    const res = serverService.list({ pageSize: 50 });
    expect(res.pagination.total).toBe(10);
  });

  it('default sort is hostname asc', () => {
    const res = serverService.list({ pageSize: 50 });
    const names = res.data.map(s => s.hostname);
    expect(names).toEqual([...names].sort());
  });

  it('filters by status=online', () => {
    const res = serverService.list({ status: 'online', pageSize: 50 });
    expect(res.pagination.total).toBeGreaterThan(0);
    res.data.forEach(s => expect(s.status).toBe('online'));
  });

  it('filters by status=degraded', () => {
    const res = serverService.list({ status: 'degraded', pageSize: 50 });
    expect(res.pagination.total).toBeGreaterThan(0);
    res.data.forEach(s => expect(s.status).toBe('degraded'));
  });

  it('filters by status=offline', () => {
    const res = serverService.list({ status: 'offline', pageSize: 50 });
    expect(res.pagination.total).toBeGreaterThan(0);
    res.data.forEach(s => expect(s.status).toBe('offline'));
  });

  it('filters by role=database', () => {
    const res = serverService.list({ role: 'database', pageSize: 50 });
    expect(res.pagination.total).toBe(2);
    res.data.forEach(s => expect(s.role).toBe('database'));
  });

  it('search matches hostname', () => {
    const res = serverService.list({ q: 'srv-web', pageSize: 50 });
    expect(res.pagination.total).toBe(2);
    res.data.forEach(s => expect(s.hostname).toContain('srv-web'));
  });

  it('search matches IP', () => {
    const res = serverService.list({ q: '10.0.2', pageSize: 50 });
    expect(res.pagination.total).toBeGreaterThan(0);
    res.data.forEach(s => expect(s.ip).toContain('10.0.2'));
  });

  it('sort by cpu desc', () => {
    const res = serverService.list({ sortBy: 'cpu', sortOrder: 'desc', pageSize: 50 });
    const cpus = res.data.map(s => s.cpu);
    for (let i = 1; i < cpus.length; i++) expect(cpus[i - 1]).toBeGreaterThanOrEqual(cpus[i]);
  });

  it('paginates correctly', () => {
    const p1 = serverService.list({ page: 1, pageSize: 5 });
    const p2 = serverService.list({ page: 2, pageSize: 5 });
    expect(p1.data.length).toBe(5);
    expect(p1.data[0].id).not.toBe(p2.data[0].id);
  });
});

describe('serverService.getById', () => {
  it('returns correct server', () => {
    const s = serverService.getById('srv-001');
    expect(s?.hostname).toBe('srv-web-01');
  });

  it('returns undefined for unknown id', () => {
    expect(serverService.getById('NOPE')).toBeUndefined();
  });
});
