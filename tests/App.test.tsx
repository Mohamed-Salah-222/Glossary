import { fireEvent, render, screen, within } from '@testing-library/react';
import App from '../src/App.tsx';

describe('App', () => {
  beforeEach(() => localStorage.clear());

  it('renders the title, the placeholder card and the footer', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: 'Interpreter Glossary' })).toBeInTheDocument();
    expect(screen.getByText('Dialect lookup: coming in a later phase')).toBeInTheDocument();
    expect(
      screen.getByText('Works offline. Stores and sends no patient data.'),
    ).toBeInTheDocument();
  });

  it('focuses the call type picker with Alt+D and picks the first match with Enter', () => {
    render(<App />);
    fireEvent.keyDown(window, { key: 'd', code: 'KeyD', altKey: true });
    const input = screen.getByRole('combobox', { name: /call type/i });
    expect(input).toHaveFocus();
    fireEvent.change(input, { target: { value: 'den' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(screen.getByTestId('term-count')).toHaveTextContent(/^Dental · \d+ terms$/);
    expect(localStorage.getItem('ig:callType')).toBe('"dental"');
  });

  it('renders Arabic with dir="rtl" and marks unreviewed rows', () => {
    render(<App />);
    const row = document.querySelector('.term-row');
    expect(row?.querySelector('[lang="ar"]')).toHaveAttribute('dir', 'rtl');
    expect(
      within(row as HTMLElement).getByRole('img', { name: 'Not reviewed yet' }),
    ).toHaveAttribute('title', 'Not reviewed yet');
  });

  it('highlights a row on click and clears it on a second click', () => {
    render(<App />);
    const row = document.querySelector('.term-row') as HTMLElement;
    fireEvent.click(row);
    expect(row).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(row);
    expect(row).toHaveAttribute('aria-pressed', 'false');
  });

  it('changes text size within 15 to 30px and remembers it', () => {
    render(<App />);
    const bigger = screen.getByRole('button', { name: 'Larger text' });
    for (let i = 0; i < 10; i++) fireEvent.click(bigger);
    expect(bigger).toBeDisabled();
    expect(localStorage.getItem('ig:fontSize')).toBe('30');
    const smaller = screen.getByRole('button', { name: 'Smaller text' });
    for (let i = 0; i < 10; i++) fireEvent.click(smaller);
    expect(localStorage.getItem('ig:fontSize')).toBe('15');
  });
});
