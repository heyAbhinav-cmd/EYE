import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import ThreatScore from '@/components/ThreatScore';

describe('ThreatScore widget', () => {
  it('renders score value and labels', () => {
    render(
      <ThreatScore
        score={73}
        trend="up"
        criticalAlerts={7}
        totalAlerts24h={142}
      />
    );
    expect(screen.getByText('73')).toBeInTheDocument();
    expect(screen.getByText('7')).toBeInTheDocument();
    expect(screen.getByText('142')).toBeInTheDocument();
  });

  it('shows loading spinner when loading=true', () => {
    const { container } = render(
      <ThreatScore score={0} trend="stable" criticalAlerts={0} totalAlerts24h={0} loading />
    );
    // Spinner div has animate-spin class
    expect(container.querySelector('.animate-spin')).toBeInTheDocument();
    expect(screen.queryByText('0')).toBeNull();
  });

  it('shows error message when error is set', () => {
    render(
      <ThreatScore
        score={0}
        trend="stable"
        criticalAlerts={0}
        totalAlerts24h={0}
        error="Network error"
      />
    );
    expect(screen.getByText('Network error')).toBeInTheDocument();
  });
});
