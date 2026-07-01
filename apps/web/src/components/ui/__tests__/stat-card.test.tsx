import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { StatCard } from '../stat-card';

describe('StatCard', () => {
  it('renders title and value', () => {
    render(<StatCard title="Net P&L" value="$1,234" />);
    expect(screen.getByText('Net P&L')).toBeInTheDocument();
    expect(screen.getByText('$1,234')).toBeInTheDocument();
  });

  it('renders subtitle when provided', () => {
    render(<StatCard title="Win Rate" value="65%" subtitle="32 trades" />);
    expect(screen.getByText('32 trades')).toBeInTheDocument();
  });

  it('applies profit color for up trend', () => {
    render(<StatCard title="P&L" value="$500" trend="up" />);
    expect(screen.getByText('$500').className).toContain('profit');
  });

  it('applies loss color for down trend', () => {
    render(<StatCard title="P&L" value="-$200" trend="down" />);
    expect(screen.getByText('-$200').className).toContain('loss');
  });

  it('renders delta when provided', () => {
    render(<StatCard title="Score" value="78" trend="up" delta="+4" />);
    expect(screen.getByText('+4')).toBeInTheDocument();
  });
});
