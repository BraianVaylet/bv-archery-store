import { APP_NAME } from '@bas/shared';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from './App.tsx';

describe('App', () => {
  it('FUN-A16: el nombre sale de @bas/shared, en la página y en la pestaña', () => {
    render(<App />);

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(APP_NAME);
    expect(document.title).toBe(APP_NAME);
  });
});
