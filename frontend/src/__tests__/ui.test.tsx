import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { Badge, Button, EmptyState, Pagination, ScoreRing, Switch, statusTone } from '@/components/ui/primitives';
import { fmtDate, inr, mmss, salaryRange, timeAgo } from '@/utils/format';
import Login from '@/pages/Login';

describe('UI primitives', () => {
  it('Button fires onClick and is disabled while loading', () => {
    const fn = vi.fn();
    const { rerender } = render(<Button onClick={fn}>Save</Button>);
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(fn).toHaveBeenCalledTimes(1);
    rerender(<Button onClick={fn} loading>Save</Button>);
    expect(screen.getByRole('button')).toBeDisabled();
  });
  it('Switch toggles with accessible role', () => {
    const fn = vi.fn();
    render(<Switch checked={false} onChange={fn} label="Auto apply" />);
    fireEvent.click(screen.getByRole('switch', { name: 'Auto apply' }));
    expect(fn).toHaveBeenCalledWith(true);
  });
  it('Pagination calls onChange', () => {
    const fn = vi.fn();
    render(<Pagination page={1} pages={3} onChange={fn} />);
    fireEvent.click(screen.getByRole('button', { name: /next/i }));
    expect(fn).toHaveBeenCalledWith(2);
  });
  it('EmptyState and ScoreRing render content', () => {
    render(<><EmptyState title="Nothing here" text="Try again" /><ScoreRing value={86} label="86%" /><Badge tone="green">OK</Badge></>);
    expect(screen.getByText('Nothing here')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /86 out of 100/ })).toBeInTheDocument();
  });
  it('statusTone maps statuses', () => { expect(statusTone('Selected')).toBe('green'); expect(statusTone('Not Selected')).toBe('red'); expect(statusTone('???')).toBe('gray'); });
});

describe('formatters', () => {
  it('formats rupees, durations, dates and salary ranges', () => {
    expect(inr(1200000)).toBe('₹12,00,000');
    expect(mmss(125)).toBe('02:05');
    expect(fmtDate('2026-12-05T00:00:00Z')).toMatch(/05 Dec 2026/);
    expect(salaryRange({ min: 1200000, max: 1800000, currency: 'INR' })).toContain('12');
    expect(timeAgo(new Date().toISOString())).toBeTruthy();
  });
});

describe('Login page', () => {
  it('shows validation errors for empty submit', async () => {
    render(<MemoryRouter><Login /></MemoryRouter>);
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));
    expect(await screen.findByText('Enter your password')).toBeInTheDocument();
    expect(screen.getByText(/Enter your email/)).toBeInTheDocument();
  });
});
