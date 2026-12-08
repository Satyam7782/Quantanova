import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from '../App';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('MRU-QuantaNova Application Shell', () => {
  it('renders official club identity, tagline, and technology domains', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Offline in test'));
    render(<App />);
    expect(screen.getByRole('heading', { name: /MRU–QuantaNova/i })).toBeInTheDocument();
    expect(screen.getAllByText(/INNOVATE\. RESEARCH\. COLLABORATE\. LEAD\./i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Quantum Computing')).toBeInTheDocument();
    expect(screen.getByText('Research and Innovation')).toBeInTheDocument();
    expect(await screen.findAllByText(/\[Sample\]/i)).not.toHaveLength(0);
  });
});
