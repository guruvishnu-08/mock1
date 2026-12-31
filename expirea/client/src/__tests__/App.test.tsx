import { renderToStaticMarkup } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { APP_DISCLAIMER, APP_NAME } from '@expirea/shared';
import { AppShell } from '../App';

describe('AppShell', () => {
  it('renders the brand name and non-government disclaimer', () => {
    const html = renderToStaticMarkup(
      <StaticRouter location="/">
        <AppShell />
      </StaticRouter>,
    );

    expect(html).toContain(APP_NAME);
    expect(html).toContain(APP_DISCLAIMER);
  });
});
