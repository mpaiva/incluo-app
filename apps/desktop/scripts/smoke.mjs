// Smoke test: opens the app, checks the bridge, and scans a site. Usage: node scripts/smoke.mjs [url]
import { _electron as electron } from 'playwright';
const url = process.argv[2] || 'https://example.com/';
const appWin = await electron.launch({ executablePath: process.env.RC_EXE || undefined, args: process.env.RC_EXE ? ['--no-sandbox'] : ['.'], cwd: new URL('..', import.meta.url).pathname, env: { ...process.env } });
const page = await appWin.firstWindow();
await page.waitForLoadState('domcontentloaded');
await page.waitForTimeout(1500);
console.log('title:', await page.title());
console.log('bridge:', await page.evaluate(() => Object.keys(window.rollcall || {}).join(',')));
console.log('node in page:', await page.evaluate(() => typeof require + ' ' + typeof process));
console.log('status:', await page.textContent('#runstat'));
await page.fill('#url', url);
await page.fill('#maxp', '3');
await page.click('#runbtn');
await page.waitForFunction(() => /Scan finished|could not|No pages/i.test(document.querySelector('#runstat').textContent), null, { timeout: 120000 });
console.log('after scan:', await page.textContent('#runstat'));
console.log('report pages:', await page.evaluate(() => window.__a11y.last?.pages));
await page.screenshot({ path: process.env.SHOT || '/tmp/rc-app.png' });
await appWin.close();
