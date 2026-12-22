import { render, screen } from '@testing-library/react';
import App from '../src/App.tsx';

describe('App', () => {
  it('renders the title and privacy note', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: 'Interpreter Glossary' })).toBeInTheDocument();
    expect(screen.getByText('Stores and sends no patient data.')).toBeInTheDocument();
  });
});
