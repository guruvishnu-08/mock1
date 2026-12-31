import { render, screen, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import axe from 'axe-core';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { APP_DISCLAIMER, APP_NAME } from '@expirea/shared';
import { AppProviders } from '../App';
import { Layout } from '../components/Layout';
import StyleguidePage from '../pages/StyleguidePage';
import { Badge } from '../components/ui/Badge';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function mockFetch() {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => ({
      ok: true,
      json: async () => ({ user: null }),
    })),
  );
}

describe('Client shell & WCAG checks', () => {
  it('renders brand name and non-government disclaimer in Layout', async () => {
    mockFetch();
    render(
      <MemoryRouter>
        <AppProviders>
          <Layout>
            <h1>Main heading</h1>
          </Layout>
        </AppProviders>
      </MemoryRouter>,
    );

    expect(screen.getAllByText(APP_NAME).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(APP_DISCLAIMER)).toBeTruthy();
  });

  it('renders all status badges with text labels', () => {
    render(
      <div>
        <Badge status="expired" />
        <Badge status="urgent" />
        <Badge status="upcoming" />
        <Badge status="valid" />
        <Badge status="unverified" />
      </div>,
    );

    expect(screen.getByText('Expired')).toBeTruthy();
    expect(screen.getByText('Urgent')).toBeTruthy();
    expect(screen.getByText('Upcoming')).toBeTruthy();
    expect(screen.getByText('Valid')).toBeTruthy();
    expect(screen.getByText('Unverified')).toBeTruthy();
  });

  it('passes axe-core checks on the styleguide in both light and dark themes', async () => {
    mockFetch();
    const { container } = render(
      <MemoryRouter>
        <AppProviders>
          <StyleguidePage />
        </AppProviders>
      </MemoryRouter>,
    );

    const results = await axe.run(container, {
      rules: {
        // jsdom does not compute real stylesheet colors for color-contrast
        'color-contrast': { enabled: false },
      },
    });
    expect(results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);
  });
});
