import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Identity from '@/pages/Identity';
import { identityService } from '@/services/identityService';
import { auditService } from '@/services/auditService';

beforeEach(() => {
  localStorage.setItem('eye_jwt', 'eye-jwt-level-A');
  identityService._reset();
  auditService._reset();
});

function renderPage() {
  return render(<MemoryRouter><Identity /></MemoryRouter>);
}

describe('Identity page', () => {
  it('renders table headers for Level A', () => {
    renderPage();
    expect(screen.getByText('Name')).toBeInTheDocument();
    expect(screen.getByText('Email')).toBeInTheDocument();
    expect(screen.getByText('Role')).toBeInTheDocument();
    expect(screen.getByText('MFA')).toBeInTheDocument();
  });

  it('renders all seed users', () => {
    renderPage();
    expect(screen.getByText('Abhinav Kadam')).toBeInTheDocument();
    expect(screen.getByText('Sarah Chen')).toBeInTheDocument();
    expect(screen.getByText('Marcus Rowe')).toBeInTheDocument();
  });

  it('Level A sees Lock buttons', () => {
    renderPage();
    const lockBtns = screen.getAllByRole('button', { name: /^lock /i });
    expect(lockBtns.length).toBeGreaterThan(0);
  });

  it('Level A sees Unlock button for locked user', () => {
    renderPage();
    // James Okafor (user-005) is locked
    expect(screen.getByRole('button', { name: /unlock james okafor/i })).toBeInTheDocument();
  });

  it('Level B sees user table but NO lock buttons', () => {
    localStorage.setItem('eye_jwt', 'eye-jwt-level-B');
    renderPage();
    expect(screen.getByText('Abhinav Kadam')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^lock /i })).toBeNull();
  });

  it('Level C sees access denied', () => {
    localStorage.setItem('eye_jwt', 'eye-jwt-level-C');
    renderPage();
    expect(screen.getByText('Access Denied')).toBeInTheDocument();
    expect(screen.getByText(/Level B\+ \(Senior Analyst\)/i)).toBeInTheDocument();
  });

  it('Level D sees access denied', () => {
    localStorage.setItem('eye_jwt', 'eye-jwt-level-D');
    renderPage();
    expect(screen.getByText('Access Denied')).toBeInTheDocument();
  });

  it('Lock button locks an active user', () => {
    renderPage();
    const lockBtn = screen.getByRole('button', { name: /lock sarah chen/i });
    fireEvent.click(lockBtn);
    // After locking, button should now say "Unlock"
    expect(screen.getByRole('button', { name: /unlock sarah chen/i })).toBeInTheDocument();
  });

  it('Lock emits audit log', () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: /lock sarah chen/i }));
    const logs = auditService.getAll();
    expect(logs[0].action).toBe('identity.lock_toggle');
    expect(logs[0].result).toBe('success');
  });

  it('search filters by name', () => {
    renderPage();
    fireEvent.change(screen.getByPlaceholderText(/search name/i), { target: { value: 'fatima' } });
    expect(screen.getByText('Fatima Al-Hassan')).toBeInTheDocument();
    expect(screen.queryByText('Sarah Chen')).toBeNull();
  });

  it('shows stats: total / active / locked / MFA', () => {
    renderPage();
    expect(screen.getByText('Total')).toBeInTheDocument();
    // 'Active' and 'Locked' also appear in the status column — use getAllByText
    expect(screen.getAllByText('Active').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Locked').length).toBeGreaterThan(0);
    expect(screen.getByText('MFA On')).toBeInTheDocument();
  });
});
