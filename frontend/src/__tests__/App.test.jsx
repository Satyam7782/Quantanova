import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import App from '../App';

describe('MRU-QuantaNova Frontend Foundation', () => {
  it('renders official club identity and tagline', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: /MRU–QuantaNova/i })).toBeInTheDocument();
    expect(screen.getByText(/INNOVATE\. RESEARCH\. COLLABORATE\. LEAD\./i)).toBeInTheDocument();
  });
});
