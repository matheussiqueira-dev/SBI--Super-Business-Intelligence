import { test as base, expect } from '@playwright/test';

const READ_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);
const BACKEND_HOST = 'sbi-api-puk8.onrender.com';
const SESSION_PATH = /^(?:\/api\/backend)?\/auth\/(?:login|logout)$/;

export const test = base.extend({
  page: async ({ page }, use) => {
    const blockedWrites: string[] = [];
    await page.context().route(
      url => url.pathname === '/api/backend' || url.pathname.startsWith('/api/backend/') || url.hostname === BACKEND_HOST,
      async route => {
        const request = route.request();
        const method = request.method();
        const { pathname } = new URL(request.url());
        const isSessionRequest = method === 'POST' && SESSION_PATH.test(pathname);

        if (READ_METHODS.has(method) || isSessionRequest) {
          await route.continue();
          return;
        }

        blockedWrites.push(`${method} ${pathname}`);
        await route.abort('blockedbyclient');
      },
    );

    await use(page);
    expect(blockedWrites).toEqual([]);
  },
});
