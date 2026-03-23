import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Deception from '@/pages/Deception';
import { deceptionService } from '@/services/deceptionService';
import { auditService } from '@/services/auditService';

beforeEach(() => {
  localStorage.setItem('eye_jwt', 'eye-jwt-level-A');
  deceptionService._reset();
  auditService._reset();
});

function renderPage() {
  return render(<MemoryRouter><Deception /></MemoryRouter>);
}

describe('Deception page', () => {
  it('renders table headers for Level A', () => {
    renderPage();
    expect(screen.getByText('Name')).toBeInTheDocument();
    expect(screen.getByText('Type')).toBeInTheDocument();
    expect(screen.getByText('Status')).toBeInTheDocument();
    expect(screen.getByText('Triggers')).toBeInTheDocument();
  });

  it('shows seed deception assets', () => {
    renderPage();
    expect(screen.getByText('Canary — DB Admin Credentials')).toBeInTheDocument();
    expect(screen.getByText('Honeypot — Legacy FTP Server')).toBeInTheDocument();
  });

  it('Level B+ sees Deploy button', () => {
    renderPage();
    expect(screen.getByRole('button', { name: /deploy/i })).toBeInTheDocument();
  });

  it('Level C does NOT see Deploy button', () => {
    localStorage.setItem('eye_jwt', 'eye-jwt-level-C');
    renderPage();
    expect(screen.queryByRole('button', { name: /^deploy$/i })).toBeNull();
  });

  it('Level D sees access denied', () => {
    localStorage.setItem('eye_jwt', 'eye-jwt-level-D');
    renderPage();
    expect(screen.getByText('Access Denied')).toBeInTheDocument();
    expect(screen.getByText(/Level C\+ \(Analyst\)/i)).toBeInTheDocument();
  });

  it('row click opens detail panel with trigger history', () => {
    renderPage();
    fireEvent.click(screen.getByText('Canary — DB Admin Credentials'));
    expect(screen.getByLabelText('Close deception detail')).toBeInTheDocument();
    expect(screen.getByText('Trigger History (2)')).toBeInTheDocument();
  });

  it('close button hides detail panel', () => {
    renderPage();
    fireEvent.click(screen.getByText('Canary — DB Admin Credentials'));
    fireEvent.click(screen.getByLabelText('Close deception detail'));
    expect(screen.queryByLabelText('Close deception detail')).toBeNull();
  });

  it('Deploy button opens modal', () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: /deploy/i }));
    expect(screen.getByText('Deploy Deception Asset')).toBeInTheDocument();
  });

  it('deploying adds asset to list', () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: /deploy/i }));
    fireEvent.change(screen.getAllByPlaceholderText(/Canary — SSH Keys/i)[0], { target: { value: 'New Trap' } });
    fireEvent.change(screen.getByPlaceholderText(/srv-db-01 or/i), { target: { value: 'ws-004' } });
    fireEvent.click(screen.getByLabelText('Confirm deploy'));
    expect(screen.getByText('New Trap')).toBeInTheDocument();
  });
});
