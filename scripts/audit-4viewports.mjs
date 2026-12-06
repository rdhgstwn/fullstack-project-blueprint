#!/usr/bin/env node
/**
 * 4-Viewport Live Responsive & Runtime Audit Script (Playwright)
 *
 * Verifies every route across 4 standard device viewports:
 *   - Mobile  (390x844)
 *   - Tablet  (768x1024)
 *   - Desktop (1440x900)
 *   - TV / 4K (1920x1080)
 *
 * Checks per route x viewport:
 *   1. Zero horizontal overflow: document.documentElement.scrollWidth <= window.innerWidth
 *   2. Zero uncaught page errors and zero console.error messages
 *   3. Zero unexpected HTTP >= 400 responses on document/API assets
 *
 * Usage:
 *   node scripts/audit-4viewports.mjs --base-url=http://localhost:8000 --routes=/,/login
 *   node scripts/audit-4viewports.mjs --base-url=http://localhost:3000 --routes=/dashboard,/reports --storage-state=./auth.json --screenshots=./tmp/audit
 */

import fs from 'node:fs';
import path from 'node:path';

const VIEWPORTS = [
  { name: 'mobile',  width: 390,  height: 844 },
  { name: 'tablet',  width: 768,  height: 1024 },
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'tv-hd',   width: 1920, height: 1080 },
];

function parseArgs(argv) {
  const opts = {
    baseUrl: 'http://localhost:8000',
    routes: ['/'],
    storageState: null,
    screenshots: null,
    timeout: 20000,
    allow4xx: false,
  };
  for (const arg of argv) {
    if (arg.startsWith('--base-url=')) opts.baseUrl = arg.slice('--base-url='.length).replace(/\/$/, '');
    else if (arg.startsWith('--routes=')) opts.routes = arg.slice('--routes='.length).split(',').map((r) => r.trim()).filter(Boolean);
    else if (arg.startsWith('--storage-state=')) opts.storageState = arg.slice('--storage-state='.length);
    else if (arg.startsWith('--screenshots=')) opts.screenshots = arg.slice('--screenshots='.length);
    else if (arg.startsWith('--timeout=')) opts.timeout = Number(arg.slice('--timeout='.length)) || 20000;
    else if (arg === '--allow-4xx') opts.allow4xx = true;
    else if (arg === '--help' || arg === '-h') {
      console.log('Usage: node scripts/audit-4viewports.mjs --base-url=http://localhost:8000 --routes=/,/dashboard [--storage-state=auth.json] [--screenshots=./tmp/shots]');
      process.exit(0);
    }
  }
  return opts;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));

  let playwright;
  try {
    playwright = await import('playwright');
  } catch {
    console.error('Error: "playwright" package not found. Install it in your project with: npm i -D playwright && npx playwright install chromium');
    process.exit(2);
  }

  if (opts.screenshots) {
    fs.mkdirSync(opts.screenshots, { recursive: true });
  }

  const browser = await playwright.chromium.launch({ headless: true });
  const failures = [];
  let totalChecks = 0;

  try {
    for (const vp of VIEWPORTS) {
      const contextOpts = { viewport: { width: vp.width, height: vp.height } };
      if (opts.storageState) contextOpts.storageState = opts.storageState;

      const context = await browser.newContext(contextOpts);
      const page = await context.newPage();

      for (const route of opts.routes) {
        totalChecks += 1;
        const normalizedRoute = route.startsWith('/') ? route : `/${route}`;
        const url = `${opts.baseUrl}${normalizedRoute}`;
        const consoleErrors = [];
        const pageErrors = [];
        const badResponses = [];

        const onConsole = (msg) => {
          if (msg.type() === 'error') consoleErrors.push(msg.text());
        };
        const onPageError = (err) => pageErrors.push(err.message);
        const onResponse = (res) => {
          const status = res.status();
          if (status >= 500 || (!opts.allow4xx && status >= 400)) {
            badResponses.push(`${status} ${res.url()}`);
          }
        };

        page.on('console', onConsole);
        page.on('pageerror', onPageError);
        page.on('response', onResponse);

        try {
          await page.goto(url, { waitUntil: 'networkidle', timeout: opts.timeout });
          await page.waitForTimeout(300);

          const layoutCheck = await page.evaluate(() => {
            const innerW = window.innerWidth;
            const scrollW = document.documentElement.scrollWidth;
            const overflowPx = Math.max(0, scrollW - innerW);
            const offenders = [];
            if (overflowPx > 0) {
              for (const el of document.querySelectorAll('body *')) {
                const rect = el.getBoundingClientRect();
                if (rect.width > 0 && rect.right > innerW + 1) {
                  offenders.push({
                    tag: el.tagName.toLowerCase(),
                    cls: typeof el.className === 'string' ? el.className.slice(0, 80) : '',
                    right: Math.round(rect.right),
                    width: Math.round(rect.width),
                  });
                }
              }
              offenders.sort((a, b) => b.right - a.right);
            }
            return { innerW, scrollW, overflowPx, offenders: offenders.slice(0, 5) };
          });

          if (opts.screenshots) {
            const slug = normalizedRoute === '/' ? 'home' : normalizedRoute.replace(/[^a-zA-Z0-9_-]+/g, '_').replace(/^_+|_+$/g, '');
            await page.screenshot({
              path: path.join(opts.screenshots, `${slug}_${vp.name}_${vp.width}x${vp.height}.png`),
              fullPage: true,
            });
          }

          const hasFail = layoutCheck.overflowPx > 0 || consoleErrors.length > 0 || pageErrors.length > 0 || badResponses.length > 0;
          const badge = hasFail ? 'FAIL' : 'PASS';
          console.log(`[${badge}] ${vp.name.padEnd(7)} (${vp.width}x${vp.height}) ${normalizedRoute} | overflow=${layoutCheck.overflowPx}px | consoleErr=${consoleErrors.length} | pageErr=${pageErrors.length} | httpErr=${badResponses.length}`);

          if (hasFail) {
            failures.push({ viewport: vp.name, route: normalizedRoute, layoutCheck, consoleErrors, pageErrors, badResponses });
            if (layoutCheck.offenders.length > 0) {
              console.log('   Offending DOM elements:', JSON.stringify(layoutCheck.offenders));
            }
            if (consoleErrors.length > 0) console.log('   Console errors:', consoleErrors.slice(0, 3));
            if (pageErrors.length > 0) console.log('   Page errors:', pageErrors.slice(0, 3));
            if (badResponses.length > 0) console.log('   HTTP errors:', badResponses.slice(0, 3));
          }
        } catch (err) {
          console.log(`[FAIL] ${vp.name.padEnd(7)} (${vp.width}x${vp.height}) ${normalizedRoute} | navigation error: ${err.message}`);
          failures.push({ viewport: vp.name, route: normalizedRoute, error: err.message });
        } finally {
          page.off('console', onConsole);
          page.off('pageerror', onPageError);
          page.off('response', onResponse);
        }
      }

      await context.close();
    }
  } finally {
    await browser.close();
  }

  console.log(`\nSummary: ${totalChecks - failures.length}/${totalChecks} checks passed.`);
  process.exit(failures.length > 0 ? 1 : 0);
}

main();
