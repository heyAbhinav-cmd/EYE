import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ThreatIntel from '@/pages/ThreatIntel';
import { threatIntelService } from '@/services/threatIntelService';
import { auditService } from '@/services/auditService';

beforeEach(() => {
  localStorage.setItem('eye_jwt', 'eye-jwt-level-A');
  threatIntelService._reset();
  auditService._reset();
});

function renderPage() {
  return render(<MemoryRouter><ThreatIntel /></MemoryRouter>);
}

describe('ThreatIntel page', () => {
  it('renders table headers for Level A', () => {
    renderPage();
    expect(screen.getByText('Indicator')).toBeInTheDocument();
    expect(screen.getByText('Type')).toBeInTheDocument();
    expect(screen.getByText('Confidence')).toBeInTheDocument();
    expect(screen.getByText('Tags')).toBeInTheDocument();
    expect(screen.getByText('Source')).toBeInTheDocument();
  });

  it('renders seed IOC entries', () => {
    renderPage();
    expect(screen.getByText('185.220.101.45')).toBeInTheDocument();
    expect(screen.getByText('evil-corp-cdn.ru')).toBeInTheDocument();
  });

  it('type filter chips render', () => {
    renderPage();
    expect(screen.getByRole('button', { name: /^IP$/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^CVE$/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Domain$/i })).toBeInTheDocument();
  });

  it('type chip filters table', () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: /^CVE$/i }));
    expect(screen.getByText('CVE-2024-21413')).toBeInTheDocument();
    expect(screen.queryByText('185.220.101.45')).toBeNull();
  });

  it('search filters by indicator', () => {
    renderPage();
    fireEvent.change(screen.getByPlaceholderText(/search indicator/i), { target: { value: '185.220' } });
    expect(screen.getByText('185.220.101.45')).toBeInTheDocument();
    expect(screen.queryByText('evil-corp-cdn.ru')).toBeNull();
  });

  it('row click opens detail panel', () => {
    renderPage();
    fireEvent.click(screen.getByText('185.220.101.45'));
    // "Indicator" now appears in table header + detail panel — check description instead
    expect(screen.getByText(/Known Tor exit node/i)).toBeInTheDocument();
  });

  it('Level A sees add-tag form in detail panel', () => {
    renderPage();
    fireEvent.click(screen.getByText('185.220.101.45'));
    expect(screen.getByLabelText('New tag input')).toBeInTheDocument();
    expect(screen.getByLabelText('Add tag')).toBeInTheDocument();
  });

  it('Level C sees "Level B+ required" in detail panel', () => {
    localStorage.setItem('eye_jwt', 'eye-jwt-level-C');
    renderPage();
    fireEvent.click(screen.getByText('185.220.101.45'));
    expect(screen.getByText(/Level B\+ required/i)).toBeInTheDocument();
  });

  it('Level D sees access denied', () => {
    localStorage.setItem('eye_jwt', 'eye-jwt-level-D');
    renderPage();
    expect(screen.getByText('Access Denied')).toBeInTheDocument();
    expect(screen.getByText(/Level C\+ \(Analyst\)/i)).toBeInTheDocument();
  });

  it('Level E sees access denied', () => {
    localStorage.setItem('eye_jwt', 'eye-jwt-level-E');
    renderPage();
    expect(screen.getByText('Access Denied')).toBeInTheDocument();
  });

  it('close button removes detail panel', () => {
    renderPage();
    fireEvent.click(screen.getByText('185.220.101.45'));
    expect(screen.getByLabelText('Close IOC detail')).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('Close IOC detail'));
    expect(screen.queryByLabelText('Close IOC detail')).toBeNull();
  });
});
