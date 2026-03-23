import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import IntruderLive from '@/pages/IntruderLive';
import { intruderService } from '@/services/intruderService';
import { auditService } from '@/services/auditService';

beforeEach(() => {
  localStorage.setItem('eye_jwt', 'eye-jwt-level-A');
  intruderService._reset();
  auditService._reset();
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

function renderPage() {
  return render(<MemoryRouter><IntruderLive /></MemoryRouter>);
}

describe('IntruderLive page', () => {
  it('renders table headers', () => {
    renderPage();
    expect(screen.getByText('Session ID')).toBeInTheDocument();
    expect(screen.getByText('Endpoint')).toBeInTheDocument();
    expect(screen.getByText('Action')).toBeInTheDocument();
    expect(screen.getByText('Severity')).toBeInTheDocument();
    expect(screen.getByText('Status')).toBeInTheDocument();
  });

  it('shows LIVE badge', () => {
    renderPage();
    expect(screen.getByText('LIVE')).toBeInTheDocument();
  });

  it('renders seed sessions', () => {
    renderPage();
    // ws-001 appears in multiple rows — use getAllByText
    expect(screen.getAllByText('ws-001').length).toBeGreaterThan(0);
    expect(screen.getAllByText('srv-db-01').length).toBeGreaterThan(0);
  });

  it('shows active session count', () => {
    renderPage();
    // 8 active sessions in seed data
    expect(screen.getByText(/8 active session/i)).toBeInTheDocument();
  });

  it('Level B+ sees Kill buttons for active sessions', () => {
    renderPage();
    const killButtons = screen.getAllByRole('button', { name: /Terminate session/i });
    expect(killButtons.length).toBeGreaterThan(0);
  });

  it('Level C does NOT see Kill buttons', () => {
    localStorage.setItem('eye_jwt', 'eye-jwt-level-C');
    renderPage();
    expect(screen.queryByRole('button', { name: /Terminate session/i })).toBeNull();
  });

  it('Kill button terminates session and updates row', () => {
    renderPage();
    // First row Kill button (SES-001 is active)
    const killBtns = screen.getAllByRole('button', { name: /Terminate session SES-001/i });
    fireEvent.click(killBtns[0]);
    // After termination, button should be gone for that session
    expect(screen.queryByRole('button', { name: /Terminate session SES-001/i })).toBeNull();
  });

  it('Kill button emits audit log', () => {
    renderPage();
    const killBtn = screen.getByRole('button', { name: /Terminate session SES-001/i });
    fireEvent.click(killBtn);
    const logs = auditService.getAll();
    expect(logs[0].action).toBe('session.terminate');
    expect(logs[0].result).toBe('success');
  });

  it('severity filter chips render', () => {
    renderPage();
    expect(screen.getByRole('button', { name: /Critical/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /High/i })).toBeInTheDocument();
  });
});
