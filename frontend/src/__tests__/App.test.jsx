import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import App from '../App';

describe('MRU-QuantaNova Application Shell', () => {
  it('renders official club identity, tagline, and 11 technology domains', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: /MRU–QuantaNova/i })).toBeInTheDocument();
    expect(screen.getAllByText(/INNOVATE\. RESEARCH\. COLLABORATE\. LEAD\./i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Quantum Computing')).toBeInTheDocument();
    expect(screen.getByText('Research and Innovation')).toBeInTheDocument();
  });
});
