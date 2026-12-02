// Mac App Store screenshots (2880×1800) from compose.html. Needs a static server on the repo root:
//   python3 -m http.server 4351 --bind 127.0.0.1   (from the repo root)   then   node store/safari/shots.mjs   (from bench/, for Playwright)
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
const out = fileURLToPath(new URL('.', import.meta.url));
// Stub of the extension APIs the popup reads, showing a page where the settings route was used
const stub = () => {
  if (!location.pathname.startsWith('/popup/')) return;
  const local = { enabled: true, deepReject: true, fallback: 'leave', stats: { bannersHandled: 1284 } };
  const session = { 'tab:1': { state: 'handled', kind: 'settings', toggles: 3, cmp: 'OneTrust' } };
  const get = store => async keys => Object.fromEntries([].concat(keys).filter(k => k in store).map(k => [k, store[k]]));
  window.chrome = {
    tabs: { query: async () => [{ id: 1, url: 'https://shop.example.com/' }], create() {}, sendMessage: async () => {}, reload() {} },
    storage: { local: { get: get(local), set: async () => {} }, session: { get: get(session), remove: async () => {} }, onChanged: { addListener() {} } },
    runtime: { getManifest: () => ({ version: '4.2.10' }), openOptionsPage() {} },
    action: { setBadgeText: async () => {} },
  };
};
const b = await chromium.launch();
const kill = setTimeout(() => { b.close(); process.exit(1); }, 60000);
const p = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
await p.addInitScript(stub);
for (const s of [1, 2, 3, 4]) {
  await p.goto(`http://127.0.0.1:4351/store/safari/compose.html?s=${s}`, { timeout: 15000 });
  await p.waitForTimeout(800);
  await p.screenshot({ path: `${out}mac-${s}.png`, timeout: 10000 });
}
clearTimeout(kill); await b.close();
console.log('done');
