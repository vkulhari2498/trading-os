import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Badge } from '../badge';

describe('Badge', () => {
  it('renders its content', () => {
    render(<Badge>LONG</Badge>);
    expect(screen.getByText('LONG')).toBeInTheDocument();
  });

  it('applies profit variant styling', () => {
    render(<Badge variant="profit">+$100</Badge>);
    expect(screen.getByText('+$100').className).toContain('profit');
  });

  it('applies loss variant styling', () => {
    render(<Badge variant="loss">-$50</Badge>);
    expect(screen.getByText('-$50').className).toContain('loss');
  });
});
