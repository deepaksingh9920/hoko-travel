import { chromium } from 'playwright-core'
const API = 'http://localhost:3000/api/v1'
const login = await (await fetch(`${API}/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'owner@hoko-demo.local', password: 'DemoPass@123' }) })).json()
const d = login.data
const H = { Authorization: `Bearer ${d.token}`, 'x-business-id': d.activeBusinessId }
const list = async (p) => { const r = await fetch(`${API}${p}`, { headers: H }); const j = await r.json(); const x = j.data ?? j; return Array.isArray(x) ? x : (x.items ?? []) }
const clients = await list('/clients'); const bookings = await list('/bookings'); const invoices = await list('/invoices')
const browser = await chromium.launch({ executablePath: '/home/amit/.cache/ms-playwright/chromium-1243/chrome-linux64/chrome', headless: true })
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
await page.goto('http://127.0.0.1:5173/login', { waitUntil: 'networkidle' })
await page.getByLabel(/email address/i).fill('owner@hoko-demo.local')
await page.getByLabel(/^password/i).fill('DemoPass@123')
await page.getByRole('button', { name: /sign in to workspace/i }).click()
await page.waitForURL(/\/dashboard/)
const routes = [['dashboard','/dashboard'],['clients','/clients'],['client-detail',`/clients/${clients[0]?.id}`],['bookings','/bookings'],['booking-detail',`/bookings/${bookings[0]?.id}`],['invoices','/invoices'],['invoice-detail',`/invoices/${invoices[0]?.id}`],['payments','/payments'],['reports','/reports'],['profile','/profile'],['team','/team'],['settings','/settings'],['subscription','/subscription']]
const audit = `(() => {
  const cards = [...document.querySelectorAll('[data-slot="card"], section')].filter(el => {
    const cs = getComputedStyle(el);
    return el.hasAttribute('data-slot') || /(^| )bg-card/.test(el.className) || cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && el.tagName==='SECTION';
  });
  const seen = new Set();
  return cards.filter(c => { if (seen.has(c)) return false; seen.add(c); return true; }).map(card => {
    const cs = getComputedStyle(card);
    const cr = card.getBoundingClientRect();
    if (cr.width === 0) return null;
    const padL = parseFloat(cs.paddingLeft), padR = parseFloat(cs.paddingRight);
    const contentL = cr.left + padL, contentR = cr.right - padR;
    const btns = [...card.querySelectorAll('button, a.btn, [data-slot="button"]')].filter(b => b.getBoundingClientRect().width > 0).map(b => {
      const r = b.getBoundingClientRect();
      const name = (b.getAttribute('aria-label') || b.innerText || '').trim().slice(0, 24);
      const leftGap = Math.round(r.left - contentL);
      const rightGap = Math.round(contentR - r.right);
      const align = leftGap <= 2 ? 'FLUSH-LEFT' : rightGap <= 2 ? 'FLUSH-RIGHT' : (r.width >= cr.width - padL - padR - 2 ? 'FULL-WIDTH' : 'inset');
      return align + '(' + name + ')';
    });
    return { label: card.getAttribute('aria-label') || (card.querySelector('h1,h2')?.innerText || '').trim().slice(0,30) || card.tagName, padL, padR, btns: btns.slice(0,6) };
  }).filter(Boolean);
})()`
for (const [name, path] of routes) {
  await page.goto('http://127.0.0.1:5173' + path, { waitUntil: 'networkidle' }).catch(() => {})
  await page.waitForTimeout(1200)
  const cards = await page.evaluate(audit)
  console.log(`\n=== ${name} ===`)
  for (const c of cards) console.log(`  [${c.label}] pad=${c.padL}/${c.padR} btns: ${c.btns.join(' · ') || '(none)'}`)
}
await browser.close()
