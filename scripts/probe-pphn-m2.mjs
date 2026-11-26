#!/usr/bin/env node
/**
 * probe-pphn-m2.mjs — 小氧宝（PPHN）原型 M2/M6 无头浏览器全量探针 + 4 张实渲截图
 *
 * 覆盖：8 条一级路由、390px 窄屏 0 溢出、3D 翻转卡、一图秀 iNO 泳道开关 path[d] 不变、32 号折叠卡。
 */
import http from 'node:http';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '/Users/qinxiaoqiang/Downloads/chictr-mcp/node_modules/playwright/index.mjs';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const PROTO_DIR = join(ROOT, 'prototypes', 'v0.2');
const SHOT_DIR = join(ROOT, 'docs', 'screenshots');
const ROUTES = ['dashboard', 'shunt', 'metrics', 'timeline', 'care', 'clinical', 'mind', 'reports'];
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8'
};

function startServer() {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const urlPath = (req.url || '/').split('?')[0];
      const rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
      const full = join(PROTO_DIR, rel);
      if (!existsSync(full)) { res.writeHead(404); res.end('Not found'); return; }
      res.writeHead(200, { 'content-type': MIME[extname(full)] || 'application/octet-stream' });
      res.end(readFileSync(full));
    });
    srv.listen(0, '127.0.0.1', () => resolve({ srv, url: `http://127.0.0.1:${srv.address().port}/` }));
  });
}

async function main() {
  mkdirSync(SHOT_DIR, { recursive: true });
  const { srv, url } = await startServer();
  const browser = await chromium.launch({
    headless: true,
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    args: ['--no-sandbox']
  });

  const errors = [];
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 860 } });
    page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(`console.error: ${m.text()}`); });

    await page.goto(url, { waitUntil: 'networkidle' });

    for (const r of ROUTES) {
      await page.click(`[data-nav="${r}"]`);
      await page.waitForTimeout(120);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
      if (overflow) errors.push(`desktop overflow on ${r}`);

      if (r === 'dashboard') {
        await page.screenshot({ path: join(SHOT_DIR, 'dashboard.png'), fullPage: false });
      }
      if (r === 'metrics') {
        const card = page.locator('.mcard').first();
        const before = await card.getAttribute('aria-pressed');
        await card.click();
        await page.waitForTimeout(120);
        const after = await card.getAttribute('aria-pressed');
        if (before === after) errors.push('3D flip card aria-pressed did not toggle');
        await card.click();
        await page.waitForTimeout(120);
        await page.screenshot({ path: join(SHOT_DIR, 'metrics.png'), fullPage: false });
      }
      if (r === 'timeline') {
        const beforePaths = await page.evaluate(() => [...document.querySelectorAll('#timeline-svg path.line')].map((p) => p.getAttribute('d')));
        await page.click('#toggle-tx-lane');
        await page.waitForTimeout(100);
        const afterPaths = await page.evaluate(() => [...document.querySelectorAll('#timeline-svg path.line')].map((p) => p.getAttribute('d')));
        if (JSON.stringify(beforePaths) !== JSON.stringify(afterPaths)) errors.push('timeline path[d] changed when toggling tx lane');
        await page.click('#toggle-tx-lane');
        await page.waitForTimeout(100);
        await page.screenshot({ path: join(SHOT_DIR, 'timeline.png'), fullPage: false });
      }
      if (r === 'care') {
        const fold = page.locator('.fold-head').first();
        const exp1 = await fold.getAttribute('aria-expanded');
        await fold.click();
        await page.waitForTimeout(80);
        const exp2 = await fold.getAttribute('aria-expanded');
        if (exp1 === exp2) errors.push('fold-card aria-expanded did not toggle');
      }
    }

    await page.setViewportSize({ width: 390, height: 844 });
    await page.click('[data-nav="dashboard"]');
    await page.waitForTimeout(150);
    const mobOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    if (mobOverflow) errors.push('390px mobile horizontal overflow');
    await page.screenshot({ path: join(SHOT_DIR, 'mobile-390.png'), fullPage: false });

    if (errors.length) {
      console.error('✗ probe-pphn-m2 失败：\n  ' + errors.join('\n  '));
      process.exit(1);
    }
    console.log(`✓ probe-pphn-m2：${ROUTES.length}/8 路由通过 · 390px 0 溢出 · 3D翻转/一图秀path[d]/折叠卡均通过 · 4 张截图已生成`);
  } finally {
    await browser.close();
    srv.close();
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
