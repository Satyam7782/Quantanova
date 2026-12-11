import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from '../App';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('MRU-QuantaNova Application Shell', () => {
  it('renders official club identity, hero emblem, core pillars, tagline, and technology domains', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Offline in test'));
    render(<App />);
    expect(screen.getByRole('heading', { name: /MRU-QUANTANOVA CLUB/i })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /MRU-QUANTANOVA CLUB circular gold quantum emblem/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /OUR CORE PILLARS/i })).toBeInTheDocument();
    expect(screen.getAllByText(/BUILDING THE FUTURE, TOGETHER\./i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/INNOVATE\. RESEARCH\. COLLABORATE\. LEAD\./i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Quantum Computing')).toBeInTheDocument();
    expect(screen.getByText('Research and Innovation')).toBeInTheDocument();
    expect(await screen.findAllByText(/\[Sample\]/i)).not.toHaveLength(0);
  });
});
