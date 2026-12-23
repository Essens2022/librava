import { OF_STYLES, ofStyleOf } from './offerstyles.js?v=20261223142630';
import { CONFIG } from './config.js?v=20261223142630';
import { SOCIAL_PATHS } from './social.js?v=20261223142630';
import { t, money, getLang, setLang, LANGS, langName } from './i18n.js?v=20261223142630';
import { esc, store, $, $$ } from './util.js?v=20261223142630';

// ---------------- theme: light by default, the visitor can switch ----------------
export const THEMES = ['light', 'dark', 'auto'];
export function getTheme() { const v = store.get('theme'); return THEMES.includes(v) ? v : 'light'; }
export function applyTheme(v = getTheme()) {
  const root = document.documentElement;
  if (v === 'auto') root.removeAttribute('data-theme'); else root.setAttribute('data-theme', v);
  const dark = v === 'dark' || (v === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#111C1D' : '#1C2B2D');
}
export const themePills = () => `<div class="lang-pills">${THEMES.map(v => `<button class="pill ${v === getTheme() ? 'on' : ''}" data-theme-set="${v}">${esc(t('theme.' + v))}</button>`).join('')}</div>`;
import { legalText, LEGAL_VERSION } from './legal.js?v=20261223142630';
import { smartSuggest, highlight, cutWords, cleanQuery } from './search.js?v=20261223142630';
import { track, trackPage } from './track.js?v=20261223142630';
import { initGA, applyConsent } from './ga.js?v=20261223142630';
import { consentStrings } from './consent-i18n.js?v=20261223142630';
import { PTYPES, ptypeOf, isDigital, isPub, pubSold, kindLabel, hasDigital } from './ptypes.js?v=20261223142630';
import { api } from './api.js?v=20261223142630';
import { describeOffer, offersForBook, offerRunning } from './offers.js?v=20261223142630';

// ---------------- icons ----------------
const P = {
  pt_calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  pt_planner: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h3"/>',
  pt_organizer: '<rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="8" rx="1.5"/><rect x="3" y="13" width="8" height="8" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/>',
  pt_spreadsheet: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M9 4v16"/>',
  pt_game: '<rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8.5" cy="8.5" r="1.3"/><circle cx="15.5" cy="8.5" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="8.5" cy="15.5" r="1.3"/><circle cx="15.5" cy="15.5" r="1.3"/>',
  pt_coloring: '<path d="M12 3a9 9 0 1 0 0 18c1.4 0 2-.9 2-1.8 0-1.3-1-1.6-1-2.7 0-1 .8-1.5 1.8-1.5H17a4 4 0 0 0 4-4C21 6.6 17 3 12 3Z"/><circle cx="7.5" cy="11" r="1.2"/><circle cx="10" cy="7" r="1.2"/><circle cx="15" cy="7" r="1.2"/>',
  pt_kids: '<path d="M4 20 18 6l2.5 2.5L6.5 22.5 3 23z" transform="translate(0 -3)"/><path d="M15.5 6.5 18 9"/><path d="M4 4h6M4 8h4"/>',
  pt_wallart: '<rect x="4" y="3" width="16" height="18" rx="1.5"/><rect x="7" y="6" width="10" height="12" rx=".8"/><path d="m8 16 3-4 2 2.5 1.5-2L17 16"/>',
  pt_cards: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/><path d="M12 17.2c-1.8-1.2-3-2-3-3.1a1.5 1.5 0 0 1 3-.3 1.5 1.5 0 0 1 3 .3c0 1.1-1.2 1.9-3 3.1Z" transform="translate(0 -.5) scale(.9) translate(1.3 1.2)"/>',
  pt_template: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M4 9h16M10 9v12"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M16.5 16.5L21 21"/>',
  cart: '<path d="M2.5 4h2.2l2.3 10.3a1 1 0 0 0 1 .8h9.2a1 1 0 0 0 1-.8L20.5 7H6"/><circle cx="9.5" cy="19.5" r="1.4"/><circle cx="17" cy="19.5" r="1.4"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
  thumbUp: '<path d="M7 11v9H4a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1zm0 0 4-8a2 2 0 0 1 2 2v4h6a2 2 0 0 1 2 2.3l-1.2 7A2 2 0 0 1 17.8 21H7"/>',
  thumbDown: '<path d="M7 13V4H4a1 1 0 0 0-1 1v7a1 1 0 0 0 1 1zm0 0 4 8a2 2 0 0 0 2-2v-4h6a2 2 0 0 0 2-2.3l-1.2-7A2 2 0 0 0 17.8 3H7"/>',
  tag: '<path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9z"/><circle cx="8" cy="8" r="1.6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  book: '<path d="M3 5.5C5 4.5 8 4.3 12 6c4-1.7 7-1.5 9-.5V19c-2-1-5-1.2-9 .5-4-1.7-7-1.5-9-.5Z"/><path d="M12 6v13.5"/>',
  library: '<rect x="3" y="4" width="4" height="16" rx="1"/><rect x="8.5" y="4" width="4" height="16" rx="1"/><path d="M14.5 5.2l3.8-1 3.7 15-3.8 1z"/>',
  chevL: '<path d="M15 18l-6-6 6-6"/>', home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>', chevR: '<path d="M9 6l6 6-6 6"/>', chevD: '<path d="M6 9l6 6 6-6"/>',
  bookmark: '<path d="M6 3h12v18l-6-4.5L6 21z"/>',
  toc: '<path d="M9 6h12M9 12h12M9 18h12"/><circle cx="4.5" cy="6" r=".6"/><circle cx="4.5" cy="12" r=".6"/><circle cx="4.5" cy="18" r=".6"/>',
  type: '<path d="M3 19L8.5 5 14 19M5 14h7"/><path d="M15.5 12.2c.6-1 1.6-1.5 2.8-1.5 1.7 0 2.7 1 2.7 2.8V19M21 15.6c-.7-.3-1.5-.4-2.3-.4-1.7 0-2.9.8-2.9 2 0 1.1.9 1.9 2.2 1.9 1.4 0 2.6-.9 3-2"/>',
  full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  zoomIn: '<circle cx="11" cy="11" r="7"/><path d="M16.5 16.5L21 21M8 11h6M11 8v6"/>',
  zoomOut: '<circle cx="11" cy="11" r="7"/><path d="M16.5 16.5L21 21M8 11h6"/>',
  download: '<path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  dproduct: '<path d="M9 3h6.5L20 7.5V17H9z"/><path d="M15.5 3v4.5H20"/><path d="M5 7v14h11"/><path d="M12 11.5h5M12 14.5h5"/>',
  print: '<path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/>',
  shield: '<path d="M12 3l8 3v6c0 4.5-3.4 8.2-8 9-4.6-.8-8-4.5-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
  devices: '<rect x="2" y="5" width="13" height="10" rx="1.5"/><path d="M5 19h7"/><rect x="16" y="8" width="6" height="12" rx="1.5"/>',
  upload: '<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  filter: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17.2v.1"/>',
  logout: '<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/>',
  box: '<path d="M3 7.5L12 3l9 4.5v9L12 21l-9-4.5z"/><path d="M3 7.5L12 12l9-4.5M12 12v9"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.1"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.7 5.6 3.7 9s-1.2 6.4-3.7 9c-2.5-2.6-3.7-5.6-3.7-9s1.2-6.4 3.7-9z"/>',
  file: '<path d="M14 3H6v18h12V7z"/><path d="M14 3v4h4"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>',
  shield: '<path d="M12 3l8 3v6c0 4.6-3.3 8.3-8 9-4.7-.7-8-4.4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.2-4 4.3-6 8-6s6.8 2 8 6"/>',
  palette: '<path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.6-.8 1.6-1.6 0-1-.8-1.4-.8-2.3 0-1 .8-1.6 1.8-1.6H17a4 4 0 0 0 4-4C21 6.6 17 3 12 3z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="15" cy="7.5" r="1"/>',
  share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/>',
  bell: '<path d="M6 9a6 6 0 1 1 12 0c0 5 2 6.5 2 6.5H4S6 14 6 9z"/><path d="M10 19a2 2 0 0 0 4 0"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
};
export function icon(name, cls = 'ico') {
  return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name] || ''}</svg>`;
}
const STAR = '<path d="M12 2.8l2.8 6.1 6.6.7-4.9 4.5 1.4 6.6L12 17.3l-5.9 3.4 1.4-6.6-4.9-4.5 6.6-.7z"/>';
export function stars(v) {
  let s = '<span class="stars" aria-label="' + (v || 0) + ' / 5">';
  for (let i = 1; i <= 5; i++) {
    const fill = v >= i ? 1 : v >= i - 0.5 ? 0.5 : 0;
    const id = 'g' + Math.random().toString(36).slice(2, 8);
    s += fill === 0.5
      ? `<svg viewBox="0 0 24 24"><defs><linearGradient id="${id}"><stop offset="50%" stop-color="currentColor"/><stop offset="50%" stop-color="transparent"/></linearGradient></defs><path d="${STAR.match(/d="([^"]+)"/)[1]}" fill="url(#${id})" stroke="currentColor" stroke-width="1.4"/></svg>`
      : `<svg viewBox="0 0 24 24"><path d="${STAR.match(/d="([^"]+)"/)[1]}" fill="${fill ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.4"/></svg>`;
  }
  return s + '</span>';
}
export const starPath = STAR;

export const LOGO_MARK = `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M3 8.5c3.8-1.6 8-1.4 13 1.2v17.6c-5-2.6-9.2-2.8-13-1.2z" fill="#93C572"/><path d="M29 8.5c-3.8-1.6-8-1.4-13 1.2v17.6c5-2.6 9.2-2.8 13-1.2z" fill="#C9E4AE"/><path d="M16 9.7V27.3" stroke="#1C2B2D" stroke-width="1.2"/><circle cx="16" cy="5" r="2.4" fill="#F2A541"/></svg>`;
export function logoHTML() {
  const n = CONFIG.siteName;
  return `${LOGO_MARK}<span class="logo-word">${esc(n.slice(0, -2))}<i>${esc(n.slice(-2))}</i></span>`;
}

// categories like the Amazon Kindle store; the first ones are shown in the top bar
export const CATS = ['fiction', 'mystery', 'romance', 'scifi', 'kids', 'teen', 'selfhelp', 'health', 'business', 'cooking', 'education', 'hobby',
  'biography', 'history', 'religion', 'parenting', 'science', 'computers', 'arts', 'comics', 'humor', 'travel', 'sports', 'languages',
  'reference', 'politics', 'engineering', 'medical', 'law', 'lgbtq'];
// address of a category page, the same as tools/book-pages.mjs writes: /<lang>/<name-in-that-language>/
export function catSlug(c) { const s = String(t('cat.' + c)).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/&/g, ' ').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, ''); return s.length >= 3 ? s : c; }
// the order of the categories chosen in Admin → Settings (setting "home_cats"): first = shown first, on the home page and in the top bar
let catOrder = null;
try { const c = JSON.parse(localStorage.getItem('librava:catorder') || 'null'); if (Array.isArray(c)) catOrder = c; } catch { }
export function applyCatOrder(list) {
  if (!catOrder || !catOrder.length) return list;
  const rank = c => { const i = catOrder.indexOf(c); return i < 0 ? 1e3 + list.indexOf(c) : i; };
  return [...list].sort((a, b) => rank(a) - rank(b));
}
export async function loadCatOrder() {
  try {
    const v = await api.getSetting('home_cats');
    const o = Array.isArray(v?.order) ? v.order.filter(c => CATS.includes(c)) : null;
    if (JSON.stringify(o) === JSON.stringify(catOrder)) return false;
    catOrder = o; try { localStorage.setItem('librava:catorder', JSON.stringify(o)); } catch { }
    const box = document.querySelector('[data-topcats]'); if (box) { box.innerHTML = topCatLinks(); fixLinks(box); }
    return true;
  } catch { return false; }
}
export const MAIN_CATS = ['fiction', 'mystery', 'romance', 'scifi', 'kids', 'selfhelp', 'health', 'business', 'cooking', 'education'];
// the top bar shows the categories that really have books, the fullest first (counted once per title, all formats together)
let topCatsCache = null;
function topCats() {
  if (!topCatsCache) { try { const c = JSON.parse(localStorage.getItem('librava:topcats') || 'null'); if (Array.isArray(c) && c.length) topCatsCache = c; } catch { } }
  return applyCatOrder(topCatsCache || MAIN_CATS);
}
const digitalKnown = () => { try { return localStorage.getItem('librava:hasdigital') === '1'; } catch { return false; } };
function showDigital(on) {
  try { localStorage.setItem('librava:hasdigital', on ? '1' : '0'); } catch { }
  document.querySelectorAll('[data-digital],[data-digital-drawer]').forEach(e => { e.hidden = !on; });
}
function refreshTopCats() {
  loadCatOrder(); loadLabels();
  api.listBooks({ limit: 1 }).then(() => {
    const all = api._catalog || [], seen = new Map();
    if (all && all.length) showDigital(hasDigital(all.filter(b => b.language === getLang())));   // the menu entry exists only when this language has digital products
    for (const b of all) { if ((b.status && b.status !== 'published') || b.deleted_at) continue; for (const c of new Set([b.category, ...(b.categories || [])].filter(Boolean))) { const k = c + '|' + (b.work_id || b.id); seen.set(k, c); } }
    const n = {}; for (const c of seen.values()) n[c] = (n[c] || 0) + 1;
    const list = CATS.filter(c => n[c] >= 3).sort((a, b) => n[b] - n[a]).slice(0, 12);
    if (list.length < 4) return;
    if (JSON.stringify(list) === JSON.stringify(topCatsCache)) return;
    topCatsCache = list; try { localStorage.setItem('librava:topcats', JSON.stringify(list)); } catch { }
    const box = document.querySelector('[data-topcats]'); if (box) { box.innerHTML = topCatLinks(); fixLinks(box); }
  }, () => { });
}
const topCatLinks = () => topCats().map(c => `<a href="#/search?cat=${c}" data-nav="cat-${c}">${esc(t('cat.' + c))}</a>`).join('');

// ---------------- cart ----------------
export const cart = {
  get() { return store.get('cart', []); },
  has(id) { return this.get().includes(id); },
  add(id) { const c = this.get(); if (!c.includes(id)) { c.push(id); store.set('cart', c); track('add_cart', { book_id: id }); } updateCartCount(); },
  remove(id) { store.set('cart', this.get().filter(x => x !== id)); track('remove_cart', { book_id: id }); updateCartCount(); },
  set(ids) { store.set('cart', ids); updateCartCount(); },
  clear() { store.set('cart', []); updateCartCount(); },
};
export function updateCartCount() { $$('.cart-count').forEach(el => el.textContent = cart.get().length); try { window.dispatchEvent(new Event('librava:cart')); } catch { } }

// ---------------- navigation ----------------
// Two address styles: "#/book/x" (static hosting, e.g. GitHub Pages) or clean "/book/x" (own server).
export let pathMode = false;
export function setPathMode(v) { pathMode = !!v; }
export function currentPath() {
  if (pathMode) return location.pathname + location.search;
  if (location.hash.length > 1) return location.hash.slice(1);
  return /^\/go\/./.test(location.pathname) ? location.pathname.slice(3) + location.search : '/';   // /go/search?price=free
}
export function go(path) {
  if (pathMode) {
    if (location.pathname + location.search !== path) history.pushState(null, '', path);
    window.dispatchEvent(new Event('librava:navigate'));
    return;
  }
  if (location.hash === '#' + path) window.dispatchEvent(new HashChangeEvent('hashchange'));
  else location.hash = path;
}
export function link(path) { return pathMode ? path : '#' + path; }

// "All books": a small menu with the books in the site's language or in every language
function allBooksMenu(btn) {
  const old = document.querySelector('.allbooks-menu'); if (old) { old.remove(); return; }
  const r = btn.getBoundingClientRect();
  const m = document.createElement('div');
  m.className = 'allbooks-menu'; m.setAttribute('role', 'menu');
  m.style.left = Math.max(8, Math.min(r.left, innerWidth - 248)) + 'px'; m.style.top = (r.bottom + 4) + 'px';
  m.innerHTML = `<a role="menuitem" href="#/search">${icon('globe')} ${esc(t('nav.inSiteLang', { lang: langName(getLang(), true) }))}</a>
    <a role="menuitem" href="#/search?lang=all">${icon('book')} ${esc(t('nav.inAllLangs'))}</a>`;
  m.addEventListener('click', () => setTimeout(() => m.remove(), 0));
  document.body.appendChild(m);
  // it also closes when the visitor taps anywhere else, opens the side menu or changes page (before, it stayed floating over the menu)
  const close = () => { m.remove(); removeEventListener('scroll', close); document.removeEventListener('pointerdown', out, true); removeEventListener('hashchange', close); };
  const out = e => { if (!m.contains(e.target) && !btn.contains(e.target)) close(); };
  addEventListener('scroll', close, { once: true, passive: true });
  addEventListener('hashchange', close, { once: true });
  setTimeout(() => document.addEventListener('pointerdown', out, true), 0);
}

// ---------------- the visitor's way through the site (for "Back" like Amazon) ----------------
// every page visited in this tab, so "Back" returns to the page before instead of opening a new one
const NAV_KEY = 'librava:nav';
export function navStack() { try { return JSON.parse(sessionStorage.getItem(NAV_KEY)) || []; } catch { return []; } }
export function saveNav(st) { try { sessionStorage.setItem(NAV_KEY, JSON.stringify(st.slice(-60))); } catch { } }
// back to the previous page of the site; with nothing before it (opened from a link), go to `fallback`
export function goBack(fallback = '/') {
  if (navStack().length >= 2) history.back(); else go(fallback);
}
// to `path`: if it is the page we just came from, step back to it (so the phone's Back doesn't loop)
export function backOr(path) {
  const st = navStack();
  if (st.length >= 2 && st[st.length - 2].split('?')[0] === path) history.back(); else go(path);
}
// in clean-address mode every "#/x" link printed by the views becomes "/x"
export function fixLinks(root = document) {
  if (!pathMode) return;
  root.querySelectorAll('a[href^="#/"]').forEach(a => a.setAttribute('href', a.getAttribute('href').slice(1) || '/'));
}

// ---------------- header / drawer / footer ----------------
export function renderChrome() {
  setTimeout(refreshTopCats, 0);
  const u = api.user();
  const hello = u ? t('nav.hello', { name: esc(u.name.split(' ')[0]) }) : t('nav.helloGuest');
  const catOpts = CATS.map(c => `<option value="${c}">${esc(t('cat.' + c))}</option>`).join('');
  const searchForm = (id) => `<form class="search" role="search" data-search>
      <select aria-label="${esc(t('search.category'))}" name="cat" id="${id}-cat"><option value="">${esc(t('nav.all'))}</option>${catOpts}</select>
      <input type="search" name="q" id="${id}-q" placeholder="${esc(t('nav.searchPlaceholder'))}" aria-label="${esc(t('nav.searchPlaceholder'))}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="search">
      <button type="button" class="search-clear" hidden aria-label="${esc(t('sugg.clear'))}">${icon('close')}</button>
      <button type="submit" aria-label="${esc(t('nav.searchPlaceholder'))}">${icon('search')}</button></form>`;
  $('#hdr').innerHTML = `
  <div class="hdr-main"><div class="wrap hdr-row">
    <button class="hdr-btn menu-icon-only" data-drawer aria-label="${esc(t('nav.menu'))}">${icon('menu')}</button>
    <a class="logo" href="#/" aria-label="${esc(CONFIG.siteName)}">${logoHTML()}</a>
    <span class="spacer"></span>
    ${searchForm('s1')}
    ${langBtn('hdr-btn')}
    <a class="hdr-btn hdr-account" href="#/account"><span><small>${hello}</small><b class="acc-label">${u ? esc(t('nav.account')) : esc(t('acc.signIn'))}</b></span><span class="menu-icon-only">${icon('user')}</span></a>
    <a class="hdr-btn hdr-lib" href="#/library"><span><small>${esc(t('nav.libraryShort'))}</small><b>${esc(t('nav.library'))}</b></span></a>
    <button class="hdr-btn bell-btn" data-bell aria-label="${esc(t('ntf.title'))}">${icon('bell')}<span class="bell-count" hidden></span></button>
    <a class="hdr-btn cart-btn" href="#/cart" aria-label="${esc(t('nav.cart'))}">${icon('cart')}<span class="cart-count">0</span><b class="cart-label">${esc(t('nav.cart'))}</b></a>
  </div>
  <div class="wrap hdr-mobile-search">${searchForm('s2')}</div></div>
  <div class="hdr-sub"><nav class="wrap subnav" aria-label="${esc(t('nav.browse'))}">
    <button class="menu-btn" data-drawer>${icon('menu')} ${esc(t('nav.all'))}</button>
    <button type="button" class="allbooks-btn" data-allbooks aria-haspopup="true">${esc(t('nav.allBooks'))} ${icon('chevD', 'ico chev')}</button>
    <a href="#/publisher" data-nav="publisher" class="nav-pub">${esc(t('pub.nav'))}</a>
    <a href="#/search?sort=newest" data-nav="new">${esc(t('nav.new'))}</a>
    <a href="#/search?deals=1" data-nav="deals">${esc(t('nav.deals'))}</a>
    <a href="#/search?price=free" data-nav="free">${esc(t('nav.free'))}</a>
    <a href="#/digital" data-nav="digital" data-digital${digitalKnown() ? '' : ' hidden'}>${esc(t('nav.digital'))}</a>
    <span class="subnav-cats" data-topcats>${topCatLinks()}</span>
    <a href="#/library" data-nav="library">${esc(t('nav.library'))}</a>
    ${u?.isAdmin ? `<a href="#/admin" data-nav="admin">${icon('gear')} ${esc(t('nav.admin'))}</a>` : ''}
  </nav></div>`;

  $('#drawer').innerHTML = `
    <div class="drawer-head"><span class="drawer-hello">${icon('user')} ${hello}</span>${langBtn('drawer-lang')}</div>
    <div class="drawer-body">
      <h3>${esc(t('nav.browse'))}</h3>
      <button type="button" class="dlink drawer-all-toggle" aria-expanded="false" data-drawer-all>${esc(t('ptype.ebook'))} ${icon('chevD', 'ico chev')}</button>
      <div class="drawer-subs" hidden>
        <a href="#/search" class="drawer-sub drawer-sub-main">${esc(t('nav.inSiteLang', { lang: langName(getLang(), true) }))} ${icon('chevR')}</a>
        <a href="#/search?lang=all" class="drawer-sub">${esc(t('nav.inAllLangs'))} ${icon('chevR')}</a>
        ${CATS.map(c => `<a href="#/search?cat=${c}" class="drawer-sub">${esc(t('cat.' + c))} ${icon('chevR')}</a>`).join('')}</div>
      <div data-digital-drawer${digitalKnown() ? '' : ' hidden'}>
        <button type="button" class="dlink drawer-all-toggle" aria-expanded="false" data-drawer-all>${esc(t('nav.digital'))} ${icon('chevD', 'ico chev')}</button>
        <div class="drawer-subs" hidden>
          <a href="#/digital" class="drawer-sub drawer-sub-main">${esc(t('home.seeAll'))} ${icon('chevR')}</a>
          ${PTYPES.filter(p => p !== 'ebook').map(p => `<a href="#/search?type=${p}" class="drawer-sub">${esc(t('ptype.' + p))} ${icon('chevR')}</a>`).join('')}</div></div>
      <hr>
      <a href="#/search?sort=newest">${esc(t('nav.new'))}</a>
      <a href="#/search?deals=1">${esc(t('nav.deals'))}</a>
      <a href="#/search?price=free">${esc(t('nav.free'))}</a>
      <hr>
      <a href="#/library">${esc(t('nav.library'))} ${icon('library')}</a>
      <a href="#/account">${esc(u ? t('acc.title') : t('acc.signIn'))} ${icon('user')}</a>
      ${u?.isAdmin ? `<a href="#/admin">${esc(t('nav.admin'))} ${icon('gear')}</a>` : ''}
      <a href="#/help">${esc(t('nav.help'))} ${icon('help')}</a>
      <hr>
      <h3>${esc(t('nav.theme'))}</h3>
      ${themePills()}
      ${u ? `<hr><button class="dlink" data-signout>${esc(t('acc.signOut'))} ${icon('logout')}</button>` : ''}
    </div>`;

  const year = new Date().getFullYear();
  $('#foot').innerHTML = `
    <button class="to-top" data-top>${esc(t('common.backToTop'))}</button>
    <footer class="foot"><div class="wrap">
      <div class="foot-cols">
        <div><h4>${esc(t('foot.about'))}</h4><p>${esc(t('foot.aboutText', { site: CONFIG.siteName }))}</p></div>
        <div><h4>${esc(t('foot.help'))}</h4><a href="#/help">${esc(t('foot.howRead'))}</a><a href="#/help">${esc(t('foot.payments'))}</a><a href="#/legal/withdrawal">${esc(legalText(getLang()).title.withdrawal)}</a></div>
        <div><h4>${esc(t('foot.legal'))}</h4>${['terms', 'privacy', 'cookies', 'imprint'].map(p => `<a href="#/legal/${p}">${esc(['ro', 'it'].includes(getLang()) || p === 'imprint' ? legalText(getLang()).title[p] : consentStrings(getLang())[p])}</a>`).join('')}<a href="javascript:void 0" data-cookie-settings>${esc(['ro', 'it'].includes(getLang()) ? legalText(getLang()).consentSettings : consentStrings(getLang()).cookies + ': ' + consentStrings(getLang()).manage)}</a></div>
        <div><h4>${esc(t('nav.browse'))}</h4>${CATS.slice(0, 5).map(c => `<a href="#/search?cat=${c}">${esc(t('cat.' + c))}</a>`).join('')}</div>
        <div><h4>${esc(t('foot.contact'))}</h4><p style="user-select:all">${esc(CONFIG.supportEmail)}</p><a href="#/contact">${esc(t('contact.title'))}</a>
          <h4 class="foot-follow">${esc(t('foot.follow'))}</h4><div class="soc">${(CONFIG.social || []).map(([n, u]) => { const k = n.toLowerCase(); return SOCIAL_PATHS[k] ? `<a class="soc-b soc-${k}" href="${esc(u)}" target="_blank" rel="noopener me" aria-label="${esc(n)}" title="${esc(n)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${SOCIAL_PATHS[k]}"/></svg></a>` : `<a href="${esc(u)}" target="_blank" rel="noopener me">${esc(n)}</a>`; }).join('')}</div></div>
      </div>
      <div class="foot-bottom">
        ${langBtn('foot-lang')}
        ${themePills()}
        <a class="logo" href="#/">${logoHTML()}</a>
        <span>${esc(t('foot.rights', { year, site: CONFIG.siteName }))}</span>
      </div>
    </div></footer>`;
  updateCartCount();
  refreshBell();
}

// ---------------- language button & picker ----------------
export function langBtn(cls) {
  const l = getLang();
  return `<button class="lang-btn ${cls}" data-lang-open aria-label="${esc(t('nav.chooseLanguage'))}: ${esc(langName(l))}">${icon('globe')}<b>${l.toUpperCase()}</b>${icon('chevD', 'ico chev')}</button>`;
}
export function openLangPicker() {
  const cur = getLang();
  modal(`<div class="lang-head"><h2>${icon('globe')} ${esc(t('nav.chooseLanguage'))}</h2><button class="rd-btn" data-close aria-label="${esc(t('nav.close'))}">${icon('close')}</button></div>
    <div class="lang-list" role="listbox" aria-label="${esc(t('nav.chooseLanguage'))}">
      ${LANGS.map(([code, native]) => `<button role="option" aria-selected="${code === cur}" class="lang-opt ${code === cur ? 'on' : ''}" data-lang="${code}" lang="${code}">
        <span class="lang-code">${code.toUpperCase()}</span><span class="lang-native">${esc(native)}</span>${code === cur ? icon('check') : ''}</button>`).join('')}
    </div>`, { onMount(m) { m.classList.add('lang-modal'); m.querySelector('.lang-opt.on')?.focus(); } });
}

export function openDrawer(open) {
  if (open) document.querySelector('.allbooks-menu')?.remove();
  $('#drawer').classList.toggle('open', open);
  $('#scrim').hidden = !open;
  requestAnimationFrame(() => $('#scrim').classList.toggle('open', open));
  $('#drawer-close').classList.toggle('open', open);
}

// ---------------- book card ----------------
// "From the author" (A+) modules shown on the book page
export function aplusHTML(mods = []) {
  const img = im => im && (im.url || im.ref) ? `<img src="${esc(im.url || im.ref)}" alt="" loading="lazy">` : '';
  const txt = (title, text, tag = 'h3') => `${title ? `<${tag}>${esc(title)}</${tag}>` : ''}${text ? `<p>${esc(text).replace(/\n/g, '<br>')}</p>` : ''}`;
  const filled = m => (m.imgs || []).some(i => i && (i.url || i.ref)) || m.title || m.text || (m.caps || []).some(c => c && (c.title || c.text));
  return `<div class="aplus">${mods.filter(filled).map(m => {
    if (m.type === 'banner') return `<div class="ap-banner">${img(m.imgs?.[0])}${m.title ? `<h3>${esc(m.title)}</h3>` : ''}</div>`;
    if (m.type === 'header') return `<div class="ap-header">${img(m.imgs?.[0])}${txt(m.title, m.text)}</div>`;
    if (m.type === 'image_text') return `<div class="ap-it-view ${m.side === 'right' ? 'right' : ''}">${img(m.imgs?.[0])}<div>${txt(m.title, m.text)}</div></div>`;
    if (m.type === 'three') return `<div class="ap-three-view">${[0, 1, 2].map(k => `<div>${img(m.imgs?.[k])}${txt(m.caps?.[k]?.title, m.caps?.[k]?.text, 'h4')}</div>`).join('')}</div>`;
    if (m.type === 'text') return `<div class="ap-text-view">${txt(m.title, m.text)}</div>`;
    return '';
  }).join('')}</div>`;
}
// Amazon-style labels the owner puts on books by hand (Best Seller, New release, Staff pick…): stored in site_settings → book_labels
export const BOOK_LABELS = ['bestseller', 'new', 'editor', 'deal', 'top', 'trending', 'mustread', 'gift', 'quick', 'popular'];
let LABELS = (() => { try { return JSON.parse(localStorage.getItem('librava:labels') || '{}') || {}; } catch { return {}; } })(), lblObs = false;
export const labelOf = id => BOOK_LABELS.includes(LABELS[id]) ? LABELS[id] : '';
const lblHTML = id => { const l = labelOf(id); return l ? `<span class="lbl lbl-${l}">${esc(t('lbl.' + l))}</span>` : ''; };
// Language flags on the cover (top-left ribbon). Owner sets them per book in the admin (site_settings → book_flags);
// without an override, English books show US + UK, other languages their own flag (IT, DE, ES, FR, PT, RO).
export const FLAG_CODES = ['us', 'gb', 'ca', 'au', 'ie', 'it', 'ro', 'fr', 'de', 'es', 'pt', 'nl', 'pl', 'cz', 'se', 'dk', 'no', 'fi', 'gr', 'hu', 'hr', 'sk', 'si', 'bg', 'lt', 'lv', 'ee', 'ua'];
const FLAG_LANG = { us: 'en', gb: 'en', ca: 'en', au: 'en', ie: 'en', it: 'it', ro: 'ro', fr: 'fr', de: 'de', es: 'es', pt: 'pt', nl: 'nl', pl: 'pl', cz: 'cs', se: 'sv', dk: 'da', no: 'no', fi: 'fi', gr: 'el', hu: 'hu', hr: 'hr', sk: 'sk', si: 'sl', bg: 'bg', lt: 'lt', lv: 'lv', ee: 'et', ua: 'uk' };
const FLAG_DEFAULT = { en: ['us', 'gb'], it: ['it'], de: ['de'], es: ['es'], fr: ['fr'], pt: ['pt'], ro: ['ro'] };
let FLAGS = (() => { try { return JSON.parse(localStorage.getItem('librava:flags') || '{}') || {}; } catch { return {}; } })();
export const flagsOf = (id, lang) => Array.isArray(FLAGS[id]) ? FLAGS[id].filter(c => FLAG_CODES.includes(c)) : (FLAG_DEFAULT[lang] || []);
const flagsHTML = (id, lang) => { const f = flagsOf(id, lang); return f.length ? `<span class="flg" aria-hidden="true">${f.map(c => `<img src="/assets/img/flags/${c}.svg" alt="" width="20" height="15" title="${esc(langName(FLAG_LANG[c]))}" draggable="false">`).join('')}</span>` : ''; };
export function setFlags(map) { FLAGS = map || {}; try { localStorage.setItem('librava:flags', JSON.stringify(FLAGS)); } catch { } applyFlags(document); }
export function applyFlags(root = document) {
  root.querySelectorAll('.cover[data-lg]').forEach(c => {
    const html = flagsHTML(c.dataset.b || c.dataset.id || '', c.dataset.lg), old = c.querySelector(':scope > .flg');
    c.classList.toggle('has-flg', !!html);
    if (old && (!html || old.outerHTML !== html)) old.remove();
    if (html && !c.querySelector(':scope > .flg')) c.insertAdjacentHTML('afterbegin', html);
  });
}
export function applyLabels(root = document) {
  const put = (host, id) => {
    const l = labelOf(id), old = host.querySelector(':scope > .lbl');
    if (!l) { old && old.remove(); return; }
    if (old && old.classList.contains('lbl-' + l)) return;
    old && old.remove(); host.insertAdjacentHTML('afterbegin', lblHTML(id));
  };
  root.querySelectorAll('.cover[data-b]').forEach(c => put(c, c.dataset.b));
  applyFlags(root);
  root.querySelectorAll('a.promo-one[data-bk] .promo-cover').forEach(c => put(c, c.closest('[data-bk]').dataset.bk));
  root.querySelectorAll('.promo-books .pb[href]').forEach(c => { const m = /\/book\/([^/?#]+)/.exec(c.getAttribute('href') || ''); if (m) put(c, decodeURIComponent(m[1])); });
}
export function setLabels(map) { LABELS = map || {}; try { localStorage.setItem('librava:labels', JSON.stringify(LABELS)); } catch { } applyLabels(document); }
export async function loadLabels() {
  try {
    if (!lblObs && typeof MutationObserver !== 'undefined') { lblObs = true; let q = false; new MutationObserver(() => { if (q) return; q = true; requestAnimationFrame(() => { q = false; applyLabels(document); }); }).observe(document.body, { childList: true, subtree: true }); }
    const v = await api.getSetting('book_labels'), m = v && typeof v === 'object' && v.map && typeof v.map === 'object' ? v.map : {};
    if (JSON.stringify(m) !== JSON.stringify(LABELS)) setLabels(m); else applyLabels(document);
    const fv = await api.getSetting('book_flags'), fm = fv && typeof fv === 'object' && fv.map && typeof fv.map === 'object' ? fv.map : {};
    if (JSON.stringify(fm) !== JSON.stringify(FLAGS)) setFlags(fm);
  } catch { }
}
// Covers that already include the rounded-spine effect in the image itself
const SPINE_BAKED = new Set(['928c1e7a-431a-424f-a03d-f4a96e527c53','a2ab3b56-888c-44da-87f9-a3598079ef13','c198d4e5-efae-48de-8c11-ef9c64013423','edb5d3a2-9aa0-4ceb-84cd-985f4ddf0b5b','1e36aa6b-3ea0-4134-b61f-914e1af906bb','f838a7f8-04c1-4cd4-bcf3-0f5fbe1721a1']);
export const isBakedCover = id => SPINE_BAKED.has(id);
// cover picture: lists use the small copy the site keeps next to each book page (/book/<id>/thumb.webp, ~20 KB, served
// from the site's own fast host); a product page shows the 600 px copy at once and swaps in the full picture once it has
// arrived (data-hi), so the cover is there instantly and still sharp. If a copy is missing (a brand-new product) the
// full picture is used instead (data-full, see the error handler below).
function coverImg(b, size, alt) {
  if (!b.cover_url) return '';
  const base = '/book/' + esc(b.id) + '/';
  if (size === 'page') return `<img src="${base}cover.jpg" data-full="${esc(b.cover_url)}" data-hi="${esc(b.cover_url)}" alt="${alt}" loading="eager" fetchpriority="high" decoding="async">`;
  if (size === 'thumb') return `<img src="${base}thumb.webp" data-full="${esc(b.cover_url)}" alt="${alt}" loading="lazy" decoding="async">`;
  return `<img src="${esc(b.cover_url)}" alt="${alt}" loading="lazy" decoding="async">`;
}
// digital products (planners, calendars, spreadsheets...) never look like books: wide product picture, no spine, no flag ribbon, a clear type tag
export function pcoverHTML(b, { badge = true, size = 'thumb' } = {}) {
  const ty = ptypeOf(b), disc = b.list_price_cents && b.list_price_cents > b.price_cents ? Math.round((1 - b.price_cents / b.list_price_cents) * 100) : 0;
  const bd = !badge ? '' : !b.price_cents ? `<span class="pbadge free">${esc(t('book.free'))}</span>` : disc ? `<span class="pbadge">-${disc}%</span>` : '';
  const img = b.cover_url ? coverImg(b, size, esc(b.title)) : `<span class="ph">${esc(b.title)}</span>`;
  return `<div class="pcover pc-${ty}" data-id="${esc(b.id)}"><span class="ptag ptag-${ty}">${icon('pt_' + ty, 'ico')}${esc(t('ptype1.' + ty))}</span>${bd}${img}<span class="pfmt">${esc(t('book.formatShort.' + b.format))}</span></div>`;
}
export function coverHTML(b, { badge = true, thumb = false, size = thumb ? 'thumb' : 'full' } = {}) {
  if (isDigital(b) && !isPub(b)) return pcoverHTML(b, { badge, size: size === 'full' ? 'thumb' : size });
  const disc = b.list_price_cents && b.list_price_cents > b.price_cents ? Math.round((1 - b.price_cents / b.list_price_cents) * 100) : 0;
  const bd = !badge ? '' : !b.price_cents ? `<span class="badge free">${esc(t('book.free'))}</span>` : disc ? `<span class="badge">-${disc}%</span>` : '';
  const img = b.cover_url ? coverImg(b, size, esc(b.title)) : `<span class="ph">${esc(b.title)}</span>`;
  const ptb = isDigital(b) && !isPub(b) ? `<span class="ptb ptb-${ptypeOf(b)}">${esc(t('ptype1.' + ptypeOf(b)))}</span>` : '';
  const baked = SPINE_BAKED.has(b.id) ? ' baked' : '';
  const fl = flagsHTML(b.id, b.language);
  return `<div class="cover${baked}${fl ? ' has-flg' : ''}"${badge ? ` data-b="${esc(b.id)}"` : ` data-id="${esc(b.id)}"`} data-lg="${esc(b.language || '')}">${fl}${badge ? lblHTML(b.id) : ''}${bd}${ptb}${img}</div>`;
}
export function priceHTML(b) {
  if (!b.price_cents) return `<span class="price price-free">${esc(t('book.free'))}</span>`;
  const old = b.list_price_cents && b.list_price_cents > b.price_cents ? `<span class="price-old">${money(b.list_price_cents)}</span>` : '';
  return `<span class="price">${money(b.price_cents)}</span>${old}`;
}
export function ratingHTML(b) {
  if (!b.rating_count) return '';
  return `<div class="rating-line">${stars(b.rating_avg)} <span class="muted">${b.rating_count}</span></div>`;
}
// books the signed-in customer owns, remembered on the device so the covers are right from the very first paint
const OWN_KEY = 'librava:owned';
let _ownRaw = null, _ownSet = new Set();
const ownCache = () => { try { const raw = localStorage.getItem(OWN_KEY) || ''; const uid = api.user?.()?.id; if (raw !== _ownRaw || !uid) { _ownRaw = raw; const o = raw ? JSON.parse(raw) : null; _ownSet = o && uid && o.uid === uid ? new Set(o.ids) : new Set(); } return _ownSet; } catch { return new Set(); } };
const ownSave = (uid, set) => { try { localStorage.setItem(OWN_KEY, JSON.stringify({ uid, ids: [...set] })); } catch { } };
const qaIcon = k => `<svg viewBox="1.5 2.4 20 20" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 4h2.2l2.3 10.3a1 1 0 0 0 1 .8h9.2a1 1 0 0 0 1-.8L20.5 7H6"/><circle cx="9.5" cy="19.5" r="1.3"/><circle cx="17" cy="19.5" r="1.3"/>${k === 'in' ? '<path d="M10.3 9.6l2 2 3.6-4"/>' : '<path d="M13 4.2v8M9 8.2h8" stroke-width="3"/>'}</svg>`;
const quickAdd = (b, wide = false) => {
  const own = ownCache().has(b.id), inC = !own && cart.has(b.id);
  const lab = t(own ? 'cart.owned' : inC ? 'book.inCart' : 'book.addToCart');
  // wide = the big digital cards: the button shows its words next to the icon (the small round one on the home strip hides them)
  return `<button type="button" class="quick-add ${wide ? 'qa-wide ' : ''}${own ? 'owned' : inC ? 'in' : ''}" data-quick-add="${esc(b.id)}" aria-label="${esc(t(own ? 'cart.owned' : 'book.addToCart'))}" title="${esc(t(own ? 'cart.owned' : 'book.addToCart'))}">${own ? '✓' : qaIcon(inC ? 'in' : 'add')}${wide && !own ? `<span class="qa-l">${esc(lab)}</span>` : ''}</button>`;
};
// "Title: Subtitle", like Amazon (no double colon when the title already ends with punctuation)
export function fullTitle(b) {
  const tt = String(b.title || '').trim(), st = String(b.subtitle || '').trim();
  if (!st) return tt;
  return /[:.?!—–-]$/.test(tt) || /^[—–-]/.test(st) ? `${tt} ${st}` : `${tt}: ${st}`;
}
export function cardHTML(b) {
  if (isDigital(b)) return `<a class="card pcard" href="#/book/${encodeURIComponent(b.id)}">
    <div class="cover-wrap">${coverHTML(b)}</div>
    <div class="card-title" title="${esc(fullTitle(b))}">${esc(b.title)}</div>
    ${b.subtitle ? `<div class="pcard-sub">${esc(String(b.subtitle).replace(/^\s*[:—–-]\s*/, ''))}</div>` : ''}
    ${ratingHTML(b)}
    <div class="pcard-use"><span>${icon('devices', 'ico')}${esc(t('digital.anyDevice'))}</span><span>${icon('print', 'ico')}${esc(t('digital.printA4'))}</span></div>
    <div class="pcard-foot"><div class="pf-price">${priceHTML(b)}</div><div class="pf-buy">${quickAdd(b, true)}<span class="pcard-inst">${icon('bolt', 'ico')}${esc(t('book.tile1'))}</span></div></div>
  </a>`;
  return `<a class="card" href="#/book/${encodeURIComponent(b.id)}">
    <div class="cover-wrap">${coverHTML(b, { thumb: true })}${quickAdd(b)}</div>
    <div class="card-title" title="${esc(fullTitle(b))}">${esc(fullTitle(b))}</div>
    <div class="card-author">${esc(b.author)}</div>
    ${ratingHTML(b)}
    <div class="card-meta"><span class="fmt">${isDigital(b) ? esc(kindLabel(b)) : `${esc(t('book.color.' + (b.color === 'bw' ? 'bw' : 'color')))} · ${esc((b._fmts || [b.format]).map(f => t('book.formatShort.' + f)).join(' · '))}`}</span></div>
    <div>${priceHTML(b)}</div>
  </a>`;
}
// home page: a small digital-product card (picture, title, price) so the digital band stays light and does not crowd the book shelves
export function miniCardHTML(b) {
  return `<a class="card dmini" href="#/book/${encodeURIComponent(b.id)}">
    <div class="cover-wrap">${coverHTML(b)}</div>
    <div class="card-title" title="${esc(fullTitle(b))}">${esc(b.title)}</div>
    <div class="dmini-price">${priceHTML(b)}</div>
  </a>`;
}
// Publisher package: a normal Librava list card (same cover, cart button and discount badge), plus what the package includes
export function pubCardHTML(b) {
  const sold = pubSold(b);
  return `<a class="rcard pub-card${sold ? ' is-sold' : ''}" href="#/book/${encodeURIComponent(b.id)}">
    <div class="cover-wrap">${coverHTML(b, { thumb: true })}${sold ? `<span class="pub-sold">${esc(t('pub.soldTag'))}</span>` : quickAdd(b)}</div>
    <div class="rinfo">
      <div class="card-title" title="${esc(fullTitle(b))}">${esc(fullTitle(b))}</div>
      <div class="card-author">${esc(t('pub.forPublisher'))}</div>
      ${ratingHTML(b)}
      <div class="card-meta"><span class="fmt">ZIP · DOCX · PDF · A+</span>${b.pages ? `<span>${b.pages} p.</span>` : ''}</div>
      <div>${priceHTML(b)}</div>
      <div class="pub-tags"><span class="pub-rights">© ${esc(t('pub.rightsYours'))}</span><span class="pub-one">★ ${esc(t('pub.oneBuyer'))}</span></div>
    </div>
  </a>`;
}
export function rcardHTML(b) {
  if (isPub(b)) return pubCardHTML(b);
  if (isDigital(b)) return `<a class="rcard prcard" href="#/book/${encodeURIComponent(b.id)}">
    <div class="cover-wrap">${coverHTML(b)}</div>
    <div class="rinfo">
      <div class="card-title" title="${esc(fullTitle(b))}">${esc(b.title)}</div>
      ${b.subtitle ? `<div class="pcard-sub">${esc(String(b.subtitle).replace(/^\s*[:—–-]\s*/, ''))}</div>` : ''}
      ${ratingHTML(b)}
      <div class="pcard-use"><span>${icon('devices', 'ico')}${esc(t('digital.anyDevice'))}</span><span>${icon('print', 'ico')}${esc(t('digital.printA4'))}</span></div>
      <div class="pcard-foot"><div class="pf-price">${priceHTML(b)}</div><div class="pf-buy">${quickAdd(b, true)}<span class="pcard-inst">${icon('bolt', 'ico')}${esc(t('book.tile1'))}</span></div></div>
    </div>
  </a>`;
  return `<a class="rcard" href="#/book/${encodeURIComponent(b.id)}">
    <div class="cover-wrap">${coverHTML(b, { thumb: true })}${quickAdd(b)}</div>
    <div class="rinfo">
      <div class="card-title" title="${esc(fullTitle(b))}">${esc(fullTitle(b))}</div>
      <div class="card-author">${esc(t('book.by', { author: b.author }))}</div>
      ${ratingHTML(b)}
      <div class="card-meta"><span class="fmt">${isDigital(b) ? esc(kindLabel(b)) : `${esc(t('book.color.' + (b.color === 'bw' ? 'bw' : 'color')))} · ${esc((b._fmts || [b.format]).map(f => t('book.formatShort.' + f)).join(' · '))}`}</span>${b.pages ? `<span>${b.pages} p.</span>` : ''}</div>
      <div>${priceHTML(b)}</div>
      <div class="muted" style="font-size:12px">${esc(t('cart.digital'))}</div>
    </div>
  </a>`;
}

// ---------------- toast & modal ----------------
export function toast(msg, { error = false, ms = 3200 } = {}) {
  const box = $('#toasts');
  const el = document.createElement('div');
  el.className = 'toast' + (error ? ' err' : '');
  el.setAttribute('role', 'status');
  el.innerHTML = icon(error ? 'info' : 'check') + `<span>${esc(msg)}</span>`;
  box.appendChild(el);
  setTimeout(() => { el.style.transition = 'opacity .3s'; el.style.opacity = '0'; setTimeout(() => el.remove(), 320); }, ms);
}
// "added to cart": a round check mark in the middle of the screen (no words, so it reads the same in every language) that fades out by itself
export function addedPop() {
  const old = document.querySelector('.added-pop'); if (old) old.remove();
  const el = document.createElement('div');
  el.className = 'added-pop';
  el.setAttribute('role', 'status');
  el.innerHTML = `<span class="added-glow"></span>${[[-84,-30,.12],[78,-44,.18],[-52,-76,.1],[58,70,.22],[-70,50,.16],[22,-90,.2],[92,18,.14],[-20,88,.24]].map(([x, y, d]) => `<i class="added-spark" style="--x:${x}px;--y:${y}px;--d:${d}s"></i>`).join('')}<span class="added-ring">${icon('check')}</span><span class="sr-only">${esc(t('cart.added'))}</span>`;
  document.body.appendChild(el);
  setTimeout(() => el.classList.add('out'), 900);
  setTimeout(() => el.remove(), 1600);
}
// while a window is open the page behind it does not move (also on iPhone, where overflow:hidden alone is not enough)
let locks = 0, lockY = 0;
function lockScroll(on) {
  const b = document.body;
  if (on) { if (locks++) return; lockY = scrollY; Object.assign(b.style, { position: 'fixed', top: -lockY + 'px', left: '0', right: '0', width: '100%', overflow: 'hidden' }); }
  else { if (!locks || --locks) return; Object.assign(b.style, { position: '', top: '', left: '', right: '', width: '', overflow: '' }); scrollTo(0, lockY); }
}
export function modal(html, { onMount } = {}) {
  const wrap = document.createElement('div');
  wrap.className = 'modal-wrap';
  wrap.innerHTML = `<div class="modal" role="dialog" aria-modal="true">${html}</div>`;
  document.body.appendChild(wrap);
  lockScroll(true);
  let done = false;
  const close = () => { if (done) return; done = true; wrap.remove(); lockScroll(false); };
  // removed some other way (route change etc.): still give the page its scroll back
  const mo = new MutationObserver(() => { if (!wrap.isConnected) { mo.disconnect(); if (!done) { done = true; lockScroll(false); } } }); mo.observe(document.body, { childList: true });
  wrap.addEventListener('click', e => { if (e.target === wrap || e.target.closest('[data-close]')) close(); });
  onMount && onMount(wrap.querySelector('.modal'), close);
  return close;
}
export function confirmBox(text, { ok = t('common.confirm'), danger = false } = {}) {
  return new Promise(res => {
    modal(`<p style="margin:0;font-size:16px">${esc(text)}</p>
      <div class="actions"><button class="btn btn-ghost" data-close data-no>${esc(t('admin.cancel'))}</button>
      <button class="btn ${danger ? 'btn-dark' : 'btn-buy'}" data-yes>${esc(ok)}</button></div>`, {
      onMount(m, close) {
        m.querySelector('[data-yes]').onclick = () => { close(); res(true); };
        m.querySelector('[data-no]').onclick = () => { close(); res(false); };
      }
    });
  });
}

export function errText(e) {
  const m = e && e.message ? e.message : String(e);
  return /^[a-z]+\.[a-zA-Z.]+$/.test(m) ? t(m) : m;
}

// Drag & drop for every upload box on the site: drop a file (or photo) on any file field and it is
// picked exactly as if chosen with the button. Boxes that already handle dropping keep their own way.
let dropsReady = false;
export function setupDropZones() {
  if (dropsReady) return; dropsReady = true;
  const hasFiles = e => [...(e.dataTransfer?.types || [])].includes('Files');
  const zoneOf = el => {
    if (!(el instanceof Element)) return null;
    if (el.matches('input[type=file]')) return { zone: el.closest('label, .field') || el, input: el };
    const z = el.closest('label, .drop, .field, [data-dropzone]');
    const input = z && (z.querySelector('input[type=file]') || (z.htmlFor && document.getElementById(z.htmlFor)?.matches('input[type=file]') && document.getElementById(z.htmlFor)));
    return input && !input.disabled ? { zone: z, input } : null;
  };
  const accepts = (input, f) => {
    const acc = (input.accept || '').split(',').map(x => x.trim().toLowerCase()).filter(Boolean);
    if (!acc.length) return true;
    const name = f.name.toLowerCase(), type = (f.type || '').toLowerCase();
    return acc.some(a => a.startsWith('.') ? name.endsWith(a) : a.endsWith('/*') ? type.startsWith(a.slice(0, -1)) : type === a);
  };
  let lit = null;
  const light = z => { if (lit && lit !== z) lit.classList.remove('drag-over', 'over'); lit = z; z?.classList.add(z.classList.contains('drop') ? 'over' : 'drag-over'); };
  document.addEventListener('dragover', e => {
    if (!hasFiles(e)) return;
    e.preventDefault();                         // never let the browser open the file and leave the page
    const hit = zoneOf(e.target);
    e.dataTransfer.dropEffect = hit ? 'copy' : 'none';
    light(hit && !hit.zone.dataset.drop ? hit.zone : null);
  });
  document.addEventListener('dragleave', e => { if (!e.relatedTarget) light(null); });
  document.addEventListener('drop', e => {
    if (!hasFiles(e)) return;
    e.preventDefault(); light(null);
    const hit = zoneOf(e.target); if (!hit) return;
    // boxes with their own drop handling already took the file
    if (hit.zone.classList.contains('drop') && hit.zone.dataset.drop) return;
    const files = [...e.dataTransfer.files].filter(f => accepts(hit.input, f));
    if (!files.length) { toast(t('drop.wrongType'), { error: true }); return; }
    const dt = new DataTransfer(); (hit.input.multiple ? files : files.slice(0, 1)).forEach(f => dt.items.add(f));
    hit.input.files = dt.files;
    hit.input.dispatchEvent(new Event('input', { bubbles: true }));
    hit.input.dispatchEvent(new Event('change', { bubbles: true }));
  });
}

export function bindGlobal() {
  if (pathMode) {
    fixLinks();
    let pending = false;
    new MutationObserver(() => { if (pending) return; pending = true; queueMicrotask(() => { pending = false; fixLinks(); }); })
      .observe(document.body, { childList: true, subtree: true });
    document.addEventListener('click', e => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      let a = e.target.closest('a[href]');
      if (!a || a.target || a.hasAttribute('download')) return;
      let href = a.getAttribute('href');
      if (href.startsWith('#/')) href = href.slice(1) || '/';
      if (!href.startsWith('/') || href.startsWith('//') || href.startsWith('/api/')) return;
      e.preventDefault();
      go(href);
    });
  } else {
    // hash links stay in the same page even when the address bar shows /it/ or /book/<id>/
    document.addEventListener('click', e => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target.closest('a[href^="#/"]');
      if (!a || a.target) return;
      e.preventDefault();
      const h = a.getAttribute('href');
      if (location.hash === h) window.dispatchEvent(new Event('librava:navigate')); else location.hash = h;
    });
  }
  // book pages open at once: the full book is read as soon as the mouse rests on a card (or a finger touches it)
  const bookIdOf = a => { const m = /(?:^|#)\/book\/([^/?#]+)/.exec(a.getAttribute('href') || ''); return m ? decodeURIComponent(m[1]) : null; };
  let hoverT = null;
  document.addEventListener('pointerover', e => {
    const a = e.target.closest?.('a[href*="/book/"]'); clearTimeout(hoverT); if (!a) return;
    hoverT = setTimeout(() => { const id = bookIdOf(a); if (id) api.getBook(id).catch(() => { }); }, 90);
  }, { passive: true });
  document.addEventListener('touchstart', e => { const a = e.target.closest?.('a[href*="/book/"]'); const id = a && bookIdOf(a); if (id) api.getBook(id).catch(() => { }); }, { passive: true });
  document.addEventListener('submit', e => {
    const f = e.target.closest('[data-search]');
    if (!f) return;
    e.preventDefault();
    const q = f.q.value.trim(), cat = f.cat.value;
    rememberSearch(q);
    const p = new URLSearchParams(); if (q) p.set('q', q); if (cat) p.set('cat', cat);
    f.q.blur();
    go('/search?' + p.toString());
  });
  // the “+” on book covers: add to cart without opening the book
  // the logo always takes you to the home page, from any page and any address form (a plain "#/" link was sometimes ignored)
  document.addEventListener('click', e => {
    const lg = e.target.closest?.('a.logo');
    if (!lg || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
    e.preventDefault();
    openDrawer(false);
    const cur = document.querySelector('#app > .route')?.dataset.route;
    if (cur === '/') { window.scrollTo({ top: 0, behavior: 'smooth' }); setTimeout(() => { if (window.scrollY > 4) window.scrollTo(0, 0); }, 450); return; }   // if the smooth scroll gets interrupted (images loading), jump to the top
    if (!pathMode && location.hash === '#/') window.dispatchEvent(new Event('librava:navigate'));
    else go('/');
  });
  document.addEventListener('click', async e => {
    const qa = e.target.closest('[data-quick-add]');
    if (qa) {
      e.preventDefault(); e.stopPropagation();
      const id = qa.dataset.quickAdd;
      if (await api.owns(id).catch(() => null)) { toast(t('cart.owned')); return; }
      if (cart.has(id)) { toast(t('book.inCart')); return; }
      cart.add(id); addedPop();
      $$(`[data-quick-add="${CSS.escape(id)}"]`).forEach(b => { b.classList.add('in', 'pop'); b.innerHTML = qaIcon('in') + (b.classList.contains('qa-wide') ? `<span class="qa-l">${esc(t('book.inCart'))}</span>` : ''); });
      return;
    }
  }, true);
  document.addEventListener('click', async e => {
    if (e.target.closest('[data-drawer]')) { openDrawer(true); return; }
    if (e.target.closest('#scrim') || e.target.closest('#drawer-close')) { openDrawer(false); return; }
    if (e.target.closest('#drawer a')) openDrawer(false);
    const tb = e.target.closest('[data-theme-set]');
    if (e.target.closest('[data-bell]')) { openBell(); return; }
    if (tb) { store.set('theme', tb.dataset.themeSet); applyTheme(); openDrawer(false); renderChrome(); window.dispatchEvent(new Event('librava:themechange')); return; }
    if (e.target.closest('[data-lang-open]')) { openLangPicker(); return; }
    const lb = e.target.closest('.lang-opt[data-lang]');   // only the language picker (other lists also carry data-lang)
    if (lb) {
      lb.closest('.modal-wrap')?.remove();
      await setLang(lb.dataset.lang);
      openDrawer(false);
      window.dispatchEvent(new Event('librava:rerender'));
      return;
    }
    if (e.target.closest('[data-cookie-settings]')) { e.preventDefault(); showConsent(true); return; }
    const da = e.target.closest('[data-drawer-all]');
    if (da) { const open = da.getAttribute('aria-expanded') !== 'true'; document.querySelectorAll('#drawer [data-drawer-all]').forEach(b => { b.setAttribute('aria-expanded', 'false'); b.nextElementSibling.hidden = true; }); da.setAttribute('aria-expanded', open); da.nextElementSibling.hidden = !open; return; }
    const ab = e.target.closest('[data-allbooks]');
    if (ab) { e.preventDefault(); allBooksMenu(ab); return; }
    if (!e.target.closest('.allbooks-menu')) document.querySelector('.allbooks-menu')?.remove();
    if (e.target.closest('[data-goback]')) { e.preventDefault(); goBack('/'); return; }
    if (e.target.closest('[data-top]')) { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    if (e.target.closest('[data-signout]')) { openDrawer(false); await api.signOut(); go('/'); }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { openDrawer(false); document.querySelector('.lang-modal')?.closest('.modal-wrap')?.remove(); } });
}

// ---------------------------------------------------------------- consent on the first visit
export function showConsent(force) {
  if (!force && store.get('consent') === LEGAL_VERSION) { initGA(); return; }
  if (document.querySelector('.consent')) return;
  const C = consentStrings(getLang());
  const had = store.get('consent') === LEGAL_VERSION;   // reopened from "Cookie settings": show the current choices
  const on = k => had && store.get(k) === 'granted';
  const row = (key, title, desc, checked) => `<label class="cc-row"><span><b>${esc(title)}</b><small>${esc(desc)}</small></span><input type="checkbox" class="cc-sw" data-cc="${key}" ${checked ? 'checked' : ''}></label>`;
  const box = document.createElement('div');
  box.className = 'consent'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', C.title);
  box.innerHTML = `<div class="consent-in"><div class="consent-main"><b>${esc(C.title)}</b><p>${esc(C.text)}</p>
      <p class="consent-links"><a href="#/legal/terms">${esc(C.terms)}</a> · <a href="#/legal/privacy">${esc(C.privacy)}</a> · <a href="#/legal/cookies">${esc(C.cookies)}</a></p>
      <div class="consent-panel" hidden>
        <div class="cc-row"><span><b>${esc(C.catN)}</b><small>${esc(C.catNd)}</small></span><span class="cc-always">${esc(C.always)}</span></div>
        ${row('analytics', C.catA, C.catAd, on('analytics'))}
        ${row('ads', C.catP, C.catPd, on('ads'))}
        <button class="btn btn-ghost cc-save" data-consent-save>${esc(C.save)}</button>
      </div></div>
    <div class="consent-btns"><button class="btn btn-buy" data-consent-ok>${esc(C.ok)}</button>
      <p class="consent-alt"><a href="#" data-consent-min>${esc(C.necessary)}</a><span aria-hidden="true">·</span><a href="#" data-consent-manage>${esc(C.manage)}</a></p></div></div>`;
  document.body.appendChild(box);
  const save = (analytics, ads) => {
    store.set('consent', LEGAL_VERSION); store.set('consent_at', new Date().toISOString());
    store.set('analytics', analytics ? 'granted' : 'denied'); store.set('ads', ads ? 'granted' : 'denied');
    box.remove(); applyConsent(); if (analytics || ads) trackPage(true);
  };
  const q = s => box.querySelector(s);
  q('[data-consent-ok]').onclick = () => save(true, true);
  q('[data-consent-min]').onclick = e => { e.preventDefault(); save(false, false); };
  q('[data-consent-save]').onclick = () => save(q('[data-cc="analytics"]').checked, q('[data-cc="ads"]').checked);
  q('[data-consent-manage]').onclick = e => { e.preventDefault(); q('.consent-panel').hidden = false; const alt = e.target.closest('.consent-alt'); alt.querySelector('[data-consent-manage]').hidden = true; alt.querySelector('span').hidden = true; q('.consent-panel').scrollIntoView({ block: 'nearest' }); };
  if (had) q('[data-consent-manage]').click();
}

// ---------------------------------------------------------------- notifications from Librava (bell in the header)
let notifCache = null;
export const GIFT_SVG = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7M7.5 8a2.5 2.5 0 0 1 0-5C11 3 12 8 12 8s1-5 4.5-5a2.5 2.5 0 0 1 0 5"/></svg>';
// the first time someone sees a book they received as a gift: a festive window with congratulations
async function celebrateGifts(gn) {
  const seen = new Set(store.get('gift:seen', [])), fresh = gn.filter(g => !seen.has(g.id));
  if (!fresh.length || document.querySelector('.gift-modal')) return;
  store.set('gift:seen', [...seen, ...fresh.map(g => g.id)].slice(-100));
  const books = (await Promise.all(fresh.map(g => api.getBook(g.book_ids[0]).catch(() => null)))).filter(Boolean);
  if (!books.length) return;
  const one = books.length === 1, b = books[0];
  const conf = Array.from({ length: 28 }, (_, i) => `<i style="--x:${(i * 37) % 100}%;--d:${(i % 7) * .18}s;--c:${['#F4A340', '#E85D75', '#4FA3D9', '#7BC47F', '#B48CE0'][i % 5]}"></i>`).join('');
  modal(`<div class="gift-confetti" aria-hidden="true">${conf}</div>
    <div class="gift-hero">${GIFT_SVG.replace('width="20" height="20"', 'width="44" height="44"')}</div>
    <h2>${esc(t('ntf.giftHi'))}</h2>
    <p class="gift-lead">${esc(one ? t(isDigital(b) ? 'ntf.giftLeadD' : 'ntf.giftLead', { book: b.title }) : t('ntf.giftLeadMany', { n: books.length }))}</p>
    <div class="gift-books">${books.slice(0, 4).map(x => `<a href="#/read/${encodeURIComponent(x.id)}" data-close>${x.cover_url ? `<img${isDigital(x) ? ' class="wide"' : ''} src="${esc(x.cover_url)}" alt="${esc(x.title)}">` : `<span class="ph">${esc(x.title)}</span>`}</a>`).join('')}</div>
    <p class="muted gift-note">${esc(t(isDigital(b) ? 'ntf.giftNoteD' : 'ntf.giftNote'))}</p>
    <div class="actions" style="justify-content:center"><a class="btn btn-ghost" href="#/library" data-close>${esc(t('nav.library'))}</a><a class="btn btn-buy" href="#/${isDigital(b) ? 'library' : 'read/' + encodeURIComponent(b.id)}" data-close>${esc(t(isDigital(b) ? 'off.download' : 'book.readNow'))}</a></div>`,
    { onMount: m => m.classList.add('gift-modal') });
}
let notifWho = null;
export async function refreshBell(force) {
  try {
    const who = api.user?.()?.id || '';
    if (!notifCache || force || notifWho !== who) {
      notifWho = who;
      const [gen, gifts] = await Promise.all([api.notifications?.().catch(() => []), api.myGifts?.().catch(() => [])]);
      // a book received as a gift: a personal notification, shown first
      const gn = (gifts || []).map(g => ({ id: 'gift_' + g.id, kind: 'gift', created_at: g.created_at, title: t('ntf.giftTitle'), body: t('ntf.giftBody'), book_ids: [g.book_id], gift: true }));
      notifCache = [...gn, ...(gen || [])];
      celebrateGifts(gn);
    }
    const lang = getLang(), read = new Set(store.get('notif:read', []));
    const mine = notifCache.filter(n => !n.lang || n.lang === lang).sort((a, b) => new Date(b.created_at) - new Date(a.created_at)); // newest first
    const unread = mine.filter(n => !read.has(n.id)).length;
    $$('.bell-count').forEach(b => { b.textContent = unread > 9 ? '9+' : unread; b.hidden = !unread; });
    // the bell is always visible (also on phones); the red number shows only when there is something new
    return mine;
  } catch { return []; }
}
// one notification, Amazon-style: icon, time, title, text and the books it is about (cover, price, button)
const NTF_ICON = { gift: 'bolt', new_book: 'book', price_drop: 'tag', free_book: 'bolt', sale: 'tag', coupon: 'tag', series: 'library', picks: 'bookmark', new_week: 'bell' };
function ago(d) {
  const s = Math.max(1, (Date.now() - new Date(d)) / 1000), rtf = new Intl.RelativeTimeFormat(getLang(), { numeric: 'auto' });
  return s < 3600 ? rtf.format(-Math.round(s / 60), 'minute') : s < 86400 ? rtf.format(-Math.round(s / 3600), 'hour') : s < 86400 * 30 ? rtf.format(-Math.round(s / 86400), 'day') : new Date(d).toLocaleDateString(getLang());
}
// **word** in a notification text is shown highlighted
export const ntfRich = txt => esc(txt)
  .replace(/\*\*([^*\n][^*]*?)\*\*/g, '<strong class="ntf-hl">$1</strong>')   // **highlighted**
  .replace(/\+{4}([^+\n][^+]*?)\+{4}/g, '<span class="ntf-big s4">$1</span>')   // ++++huge++++
  .replace(/\+{3}([^+\n][^+]*?)\+{3}/g, '<span class="ntf-big s3">$1</span>')   // +++very big+++
  .replace(/\+\+([^+\n][^+]*?)\+\+/g, '<span class="ntf-big s2">$1</span>')    // ++big++
  .replace(/(\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic}|\p{Emoji_Modifier})*)/gu, '<span class="ntf-emo">$1</span>'); // emoji: larger
export function ntfCardHTML(n, books = [], { preview = false } = {}) {
  const bs = books.filter(Boolean);
  const link = safeLink(n.link) || (bs.length === 1 ? `#/book/${encodeURIComponent(bs[0].id)}` : '');
  const priceOf = b => { const d = b.list_price_cents > b.price_cents ? Math.round((1 - b.price_cents / b.list_price_cents) * 100) : 0;
    return b.price_cents ? `<b>${money(b.price_cents)}</b>${d ? ` <s>${money(b.list_price_cents)}</s> <span class="badge">-${d}%</span>` : ''}` : `<b>${esc(t('book.free'))}</b>`; };
  const one = bs.length === 1 ? `<div class="ntf-book"><a href="#/book/${encodeURIComponent(bs[0].id)}" data-close>${bs[0].cover_url ? `<img src="${esc(bs[0].cover_url)}" alt="">` : ''}</a>
      <div><a href="#/book/${encodeURIComponent(bs[0].id)}" data-close class="ntf-bt">${esc(bs[0].title)}</a><span class="muted">${esc(isDigital(bs[0]) ? kindLabel(bs[0]) : t('book.by', { author: bs[0].author }))}</span><span class="ntf-price">${priceOf(bs[0])}</span>
      <a class="btn btn-buy btn-sm" href="#/book/${encodeURIComponent(bs[0].id)}" data-close>${esc(t(isDigital(bs[0]) ? 'promo.cta' : 'promo.ctaBook'))}</a></div></div>` : '';
  const many = bs.length > 1 ? `<div class="ntf-books">${bs.map(b => `<a href="#/book/${encodeURIComponent(b.id)}" data-close title="${esc(b.title)}">${b.cover_url ? `<img src="${esc(b.cover_url)}" alt="${esc(b.title)}">` : `<span class="ph">${esc(b.title)}</span>`}<span class="ntf-price">${priceOf(b)}</span></a>`).join('')}</div>` : '';
  if (n.kind === 'gift' && bs.length === 1) {
    const b = bs[0];
    return `<article class="ntf2 ntf-gift ${n.unread ? 'unread' : ''} ${n.old ? 'old' : ''}"><span class="ntf-ico">${GIFT_SVG}</span><div class="ntf-main">
    <div class="ntf-top"><span class="ntf-brand">${logoHTML()}</span><small class="muted">${esc(ago(n.created_at))}</small></div>
    <div class="ntf-title">${esc(t('ntf.giftTitle'))}</div><p>${ntfRich(t('ntf.giftBody'))}</p>
    <div class="ntf-book"><a href="#/read/${encodeURIComponent(b.id)}" data-close>${b.cover_url ? `<img src="${esc(b.cover_url)}" alt="">` : ''}</a>
      <div><span class="ntf-bt">${esc(b.title)}</span><span class="muted">${esc(isDigital(b) ? kindLabel(b) : t('book.by', { author: b.author }))}</span><span class="gift-tag">${esc(t('ntf.giftTag'))}</span>
      <a class="btn btn-buy btn-sm" href="#/${isDigital(b) ? 'library' : 'read/' + encodeURIComponent(b.id)}" data-close>${esc(t(isDigital(b) ? 'off.download' : 'book.readNow'))}</a></div></div></div></article>`;
  }
  return `<article class="ntf2 ${n.unread ? 'unread' : ''} ${n.old ? 'old' : ''}"><span class="ntf-ico">${icon(NTF_ICON[n.kind] || 'bell')}</span><div class="ntf-main">
    <div class="ntf-top"><span class="ntf-brand" aria-label="${esc(CONFIG.siteName)}">${logoHTML()}</span><small class="muted">${preview ? esc(t('ntf.now')) : esc(ago(n.created_at))}</small></div>
    <div class="ntf-title">${esc(n.title)}</div>${n.body ? `<p>${ntfRich(n.body)}</p>` : ''}${one}${many}
    ${link && bs.length !== 1 ? `<a class="ntf-more" href="${esc(link)}" data-close>${esc(t('ntf.open'))} →</a>` : ''}</div></article>`;
}
export async function openBell() {
  const list = await refreshBell(true);
  const read = new Set(store.get('notif:read', []));
  const ids = [...new Set(list.flatMap(n => n.book_ids || []))];
  const books = Object.fromEntries((await Promise.all(ids.map(id => api.getBook(id).catch(() => null)))).filter(Boolean).map(b => [b.id, b]));
  store.set('notif:read', [...new Set([...store.get('notif:read', []), ...list.map(n => n.id)])].slice(-300));
  refreshBell();
  modal(`<div class="ntf-head"><h2 style="margin:0">${esc(t('ntf.title'))}</h2><button class="btn btn-ghost btn-sm" data-close>✕</button></div>
    ${list.length ? `<div class="ntf-list">${list.map(n => ntfCardHTML({ ...n, unread: !read.has(n.id), old: Date.now() - new Date(n.created_at) > 3 * 3600e3 }, (n.book_ids || []).map(id => books[id]))).join('')}</div>`
      : `<div class="ntf-empty">${icon('bell')}<p class="muted">${esc(t('ntf.empty'))}</p></div>`}`, { onMount: m => { m.classList.add('ntf-modal');
      // notifications older than 3 hours are folded (icon, title, date); a tap opens or folds them
      m.addEventListener('click', e => { const c = e.target.closest('.ntf2.old'); if (c && !e.target.closest('a,button')) c.classList.toggle('open'); });
    } });
}

// ---------------------------------------------------------------- promotions (banners chosen by the shop owner)
export const PROMO_THEMES = ['forest', 'night', 'sunset', 'berry', 'ocean', 'sand', 'store', 'midnight', 'orange', 'coral', 'wine', 'gold', 'emerald', 'royal', 'slate', 'mint', 'sky', 'blush', 'lavender', 'cream', 'aurora', 'glass', 'neon', 'spotlight', 'sunrise', 'peach', 'carbon', 'tropic'];
// light backgrounds get dark text
export const PROMO_STYLES = ['classic', 'flash', 'spotlight', 'ticker', 'fan', 'poster', 'split', 'glass', 'neon', 'editorial', 'sticker', 'gold', 'duo', 'mesh', 'minimal', 'steps', 'savings', 'devices', 'bookshelf', 'stars', 'book3d', 'pastel', 'retro', 'comic', 'blueprint', 'paper', 'cinema', 'wave', 'circle', 'bold', 'bf'];
export const STRIP_STYLES = ["s_bf", "s_aurora", "s_mint", "s_sunset", "s_midnight", "s_candy", "s_lime", "s_ocean", "s_coral", "s_slate", "s_cream", "s_gold", "s_royal", "s_forest", "s_rose", "s_sky", "s_ember", "s_mono", "s_neon_pink", "s_neon_cyan", "s_sticker", "s_comic", "s_stripes", "s_ticker", "s_countdown", "s_sale_tag", "s_ribbon", "s_split2", "s_glass", "s_spotlight", "s_duotone", "s_retro", "s_blueprint", "s_paper", "s_cinema", "s_wave", "s_bubbles", "s_confetti", "s_gradborder", "s_shine", "s_emerald", "s_sand", "s_lavender", "s_peach", "s_charcoal", "s_teal", "s_burgundy", "s_ice", "s_progress", "s_arrows", "s_gift"];
export const LIGHT_THEMES = ['sand', 'mint', 'sky', 'blush', 'lavender', 'cream', 'sunrise', 'peach'];
// title fonts for banners: Literata is Librava's own; Inter/Figtree are close to Amazon's clean sans
export const PROMO_FONTS = [['literata', "'Literata', Georgia, serif"], ['figtree', "'Figtree', system-ui, sans-serif"], ['inter', "'Inter', system-ui, sans-serif"], ['montserrat', "'Montserrat', system-ui, sans-serif"],
  ['oswald', "'Oswald', 'Arial Narrow', sans-serif"], ['bebas', "'Bebas Neue', 'Oswald', sans-serif"], ['playfair', "'Playfair Display', Georgia, serif"], ['merriweather', "'Merriweather', Georgia, serif"],
  ['dmserif', "'DM Serif Display', Georgia, serif"], ['nunito', "'Nunito', system-ui, sans-serif"]];
const hexOk = c => /^#[0-9a-f]{6}$/i.test(c || '');
const lum = c => { const n = parseInt(c.slice(1), 16), f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(n >> 16) + .7152 * f((n >> 8) & 255) + .0722 * f(n & 255); };
// class + inline style for a banner: a ready theme, or two colours chosen by the owner, plus the title font
const styleOf = p => { const x = String(p.theme || '').split('~')[1] || p.style; return PROMO_STYLES.includes(x) && x !== 'classic' ? x : ''; };
const stripOf = p => { const x = String(p.theme || '').split('~')[1] || p.style; return STRIP_STYLES.includes(x) ? x : ''; };
const stCls = p => (p.kind === 'book' || !p.kind) && styleOf(p) ? 'tp tp-' + styleOf(p) : '';
export function promoLook(p0) {
  const [thB, stB] = String(p0.theme || '').split('~'), p = { ...p0, theme: thB, style: p0.style || stB };
  const font = PROMO_FONTS.find(f => f[0] === p.font);
  if (p.theme === 'custom' && hexOk(p.bg_from) && hexOk(p.bg_to)) {
    const light = (lum(p.bg_from) + lum(p.bg_to)) / 2 > 0.45;
    return { cls: `theme-custom ${light ? 'theme-light' : ''} ${font ? 'font-' + font[0] : ''} ${stCls(p)}`, style: `--bg:linear-gradient(115deg,${p.bg_from},${p.bg_to});${font ? `--pfont:${font[1]};` : ''}` };
  }
  const th = PROMO_THEMES.includes(p.theme) ? p.theme : 'forest';
  return { cls: `theme-${th} ${LIGHT_THEMES.includes(th) ? 'theme-light' : ''} ${font ? 'font-' + font[0] : ''} ${stCls(p)}`, style: font ? `--pfont:${font[1]};` : '' };
}
export const safeLink = l => { const s = String(l || '').trim(); return /^#\//.test(s) || /^https:\/\//i.test(s) ? s : ''; };
const promoLink = (p, b) => safeLink(p.link) || (b ? `#/book/${encodeURIComponent(b.id)}` : '#/search');

// ---- "Black Friday" ready-made banner (hero + strip): big words, up to 3 chosen covers, discount badge (kicker), live countdown to ends_at
const isBF = p => p.kind !== 'offers' && p.kind !== 'image' && /^(s_)?bf$/.test(String(p.theme || '').split('~')[1] || p.style || '');
const cdParts = end => { let s = Math.max(0, Math.floor((end - Date.now()) / 1000)); const d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60); s %= 60; return [d, h, m, s].map(n => String(n).padStart(2, '0')); };
function promoBF(p, b, list, placement) {
  const books = (p.kind === 'book' ? [b] : list).filter(Boolean).slice(0, placement === 'hero' ? 5 : 3);
  const link = safeLink(p.link) || '#/search?deals=1', ext = /^https:/i.test(link) ? ' target="_blank" rel="noopener"' : '';
  const hexs = c => /^#[0-9a-f]{6}$/i.test(c || '') ? c : '', custom = String(p.theme || '').startsWith('custom');
  const bg = (custom && hexs(p.bg_from)) || '#12072b', ac = (custom && hexs(p.bg_to)) || '#ff2f7d';
  const keepCur = x => String(x).replace(/\s+([€$£])/g, '\u00A0$1').replace(/([€$£])\s+(\d)/g, '$1\u00A0$2').replace(/(\d)\s+(?=[%])/g, '$1\u00A0');
  const title = p.title || 'Black Friday', sub = keepCur(p.subtitle || ''), cta = p.cta || t('promo.cta');
  const i = sub.search(/[\d€$£]/), pre = i > 0 ? sub.slice(0, i).trim() : '', num = i >= 0 ? sub.slice(i).trim() : sub;
  const e = p.ends_at && new Date(p.ends_at) > new Date() ? new Date(p.ends_at) : null, c = e ? cdParts(e) : null;
  const units = [t('bf.d'), t('bf.h'), t('bf.m'), t('bf.s')];
  const attrs = `class="promo promo-${placement} promo-bf" style="--bfbg:${bg};--bfac:${ac}" data-promo="${esc(p.id)}" data-sec="${+p.seconds || 7}" data-tr="${esc(p.transition || 'fade')}"`;
  if (placement === 'strip') return `<div ${attrs}><a class="bf-s" href="${esc(link)}"${ext}><b class="bf-sh">${esc(title)}${sub ? ` <em>${esc(sub)}</em>` : ''}</b>${c ? `<span class="bf-sc" data-end="${e.getTime()}"><i>${+c[0]}</i> ${esc(units[0])} <i>${c[1]}</i>:<i>${c[2]}</i>:<i>${c[3]}</i></span>` : ''}<span class="bf-sgo">${esc(cta)}</span></a></div>`;
  const cov = books.map((x, k) => x.cover_url ? `<img class="bf-c${k + 1}" src="/book/${esc(x.id)}/thumb.webp" alt="${esc(x.title)}" ${placement === 'hero' && k < 2 ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">` : '').join('');
  return `<div ${attrs}><a class="bf-a" href="${esc(link)}"${ext}><span class="bf-bgc"></span><span class="bf-grid"><span class="bf-tx"><span class="bf-h">${esc(title)}</span>${sub ? `<span class="bf-pr">${pre ? `<span>${esc(pre)}</span>` : ''}<b>${esc(num)}</b></span>` : ''}
    ${c ? `<span class="bf-cd" data-end="${e.getTime()}">${c.map((v, k) => `<span><b>${v}</b><i>${esc(units[k])}</i></span>`).join('')}</span>` : ''}<span class="bf-btn">${esc(cta)}</span></span>
    <span class="bf-st">${p.kicker ? `<span class="bf-off">${esc(p.kicker)}</span>` : ''}${cov}</span></span></a></div>`;
}
// one slide; `b` is the book when the banner promotes a book
// extra pieces that make each ready-made design different (timer, stickers, ticker, floating chips…)
const cdLeft = end => { let s = Math.max(0, Math.floor((end - Date.now()) / 1000)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); s %= 60; return [h, m, s].map(n => String(n).padStart(2, '0')); };
const endOf = p => { const e = p.ends_at ? new Date(p.ends_at) : null; if (e && e > new Date()) return e; const d = new Date(); d.setHours(23, 59, 59, 999); return d; };
function tpExtras(sty, p, b, disc, rating) {
  const off = disc ? `-${disc}%` : '', cov = b && b.cover_url ? esc(b.cover_url) : '';
  const chip = (cl, ic, tx) => `<span class="tp-x tp-chip ${cl}">${icon(ic)} ${esc(tx)}</span>`;
  const word = esc(p.kicker || t('book.instant'));
  const blob = n => Array.from({ length: n }, (_, i) => `<span class="tp-x tp-blob b${i + 1}"></span>`).join('');
  switch (sty) {
    case 'flash': { const e = endOf(p), c = cdLeft(e); return { cover: '', tail: `${off ? `<span class="tp-x tp-burst"><b>${off}</b></span>` : ''}<span class="tp-x tp-count" data-end="${e.getTime()}"><em>${esc(t('promo.endsIn'))}</em><i>${c[0]}</i>:<i>${c[1]}</i>:<i>${c[2]}</i></span>` }; }
    case 'spotlight': return { cover: '', tail: chip('c1', 'bolt', t('book.instant')) + chip('c2', 'devices', t('home.trust3')) };
    case 'ticker': { const it = `<span>${word}</span><span>${off || '★'}</span><span>${esc(t('book.instant'))}</span><span>${esc(p.title || (b ? b.title : ''))}</span>`; return { cover: '', tail: `<span class="tp-x tp-band"><span class="tp-run">${it.repeat(8)}</span></span>` }; }
    case 'fan': return { cover: cov ? `<img class="tp-f1" src="${cov}" alt=""><img class="tp-f2" src="${cov}" alt="">` : '', tail: '' };
    case 'glass': case 'mesh': return { cover: '', tail: blob(3) };
    case 'sticker': return { cover: '', tail: `${off ? `<span class="tp-x tp-st1">${off}</span>` : ''}<span class="tp-x tp-st2">★ ${word}</span>` };
    case 'gold': return { cover: '', tail: `<span class="tp-x tp-medal">${b && b.rating_count ? `<b>${(+b.rating_avg).toFixed(1)}</b><i>★★★★★</i>` : `<b>${off || '★'}</b><i>${esc(t('book.instant'))}</i>`}</span>` };
    case 'duo': return { cover: '', tail: disc ? `<span class="tp-x tp-big">${disc}%</span>` : '' };
    case 'steps': return { cover: '', tail: `<span class="tp-x tp-steps"><span><b>1</b>${esc(t('book.tile3'))}</span><span><b>2</b>${esc(t('book.tile1'))}</span><span><b>3</b>${esc(t('book.tile2'))}</span></span>` };
    case 'savings': return { cover: '', tail: b && disc ? `<span class="tp-x tp-save"><i>${esc(t('book.save', { amount: '', pct: disc }).replace(/\(.*\)/, '').trim())}</i><b>${money(b.list_price_cents - b.price_cents)}</b></span>` : '' };
    case 'devices': return { cover: '', tail: `<span class="tp-x tp-dev" style="--c:url('${cov}')"><span class="d-pc"><i></i></span><span class="d-tab"><i></i></span><span class="d-ph"><i></i></span></span>` };
    case 'bookshelf': return { cover: '', tail: '<span class="tp-x tp-plank"></span><span class="tp-x tp-plant"></span>' };
    case 'stars': return { cover: '', tail: `<span class="tp-x tp-rate">${b && b.rating_count ? `<b>${(+b.rating_avg).toFixed(1)}</b><i>★★★★★</i><em>${b.rating_count}</em>` : `<b>${off || '★'}</b><i>★★★★★</i>`}</span>` };
    case 'pastel': return { cover: '', tail: `${blob(2)}${chip('c1', 'bolt', t('book.tile1'))}${chip('c2', 'shield', t('book.tile3'))}` };
    case 'retro': return { cover: '', tail: '<span class="tp-x tp-sun"></span><span class="tp-x tp-grid"></span>' };
    case 'comic': return { cover: '', tail: `<span class="tp-x tp-pow">${off ? esc(off) : '★'}!</span>` };
    case 'blueprint': return { cover: '', tail: `<span class="tp-x tp-call a">${esc(t('book.tile1'))}</span><span class="tp-x tp-call b">${esc(t('book.tile2'))}</span>` };
    case 'paper': return { cover: '', tail: '<span class="tp-x tp-tape t1"></span><span class="tp-x tp-tape t2"></span>' };
    case 'cinema': return { cover: '', tail: `<span class="tp-x tp-now">${word}</span>` };
    case 'wave': return { cover: '', tail: '<svg class="tp-x tp-sea" viewBox="0 0 1200 120" preserveAspectRatio="none"><path d="M0 60 C200 0 400 120 600 60 S1000 0 1200 60 V120 H0Z"/></svg><svg class="tp-x tp-sea w2" viewBox="0 0 1200 120" preserveAspectRatio="none"><path d="M0 70 C200 120 400 10 600 70 S1000 120 1200 70 V120 H0Z"/></svg>' };
    default: return { cover: '', tail: '' };
  }
}
if (typeof document !== 'undefined') setInterval(() => { document.querySelectorAll('.bf-cd').forEach(el => { const c = cdParts(+el.dataset.end), n = el.querySelectorAll('b'); c.forEach((v, k) => { if (n[k] && n[k].textContent !== v) n[k].textContent = v; }); }); document.querySelectorAll('.bf-sc').forEach(el => { const c = cdParts(+el.dataset.end), n = el.querySelectorAll('i'); [+c[0], c[1], c[2], c[3]].forEach((v, k) => { if (n[k] && n[k].textContent !== String(v)) n[k].textContent = v; }); }); }, 1000);
if (typeof document !== 'undefined') setInterval(() => document.querySelectorAll('.tp-count,.sp-count').forEach(el => { const c = cdLeft(+el.dataset.end), n = el.querySelectorAll('i'); c.forEach((v, k) => { if (n[k] && n[k].textContent !== v) n[k].textContent = v; }); }), 1000);
export function promoHTML(p, b, placement = p.placement, list = []) {
  if (isBF(p)) return promoBF(p, b, list, placement);
  if (p.kind === 'offers') return promoOffersHTML(p, list, placement);
  if (p.kind === 'books') return promoBooksHTML(p, list, placement);
  const link = promoLink(p, b), ext = /^https:/i.test(link) ? ' target="_blank" rel="noopener"' : '';
  const dig = !!(b && isDigital(b));   // a digital product in a banner: short name, product type, no author line, no "see the book"
  const title = p.title || (b ? (dig ? String(b.title).split(/\s*[,|–—]\s*|\s-\s/)[0].trim() || b.title : b.title) : ''), sub = p.subtitle ?? (b ? b.subtitle || '' : '');
  const cta = p.cta || t(b && !dig ? 'promo.ctaBook' : 'promo.cta');
  const look = promoLook(p), sty = placement === 'hero' && p.kind !== 'image' ? styleOf(p) : '';
  if (!sty) look.cls = look.cls.replace(/\btp(-\w+)?\b/g, '');
  const ssty = placement === 'strip' && p.kind !== 'image' && (b || p.kind === 'book') ? stripOf(p) : '';
  if (ssty) look.cls += ' sp sp-' + ssty.slice(2);
  const attrs = `class="promo promo-${placement} promo-${p.kind}${dig ? ' promo-dig' : ''} ${look.cls}" style="${esc(look.style)}" data-promo="${esc(p.id)}" data-bk="${esc(b ? b.id : '')}" data-sec="${+p.seconds || 7}" data-tr="${esc(p.transition || 'fade')}" href="${esc(link)}"${ext}`;
  if (p.kind === 'image' && p.image_url) {
    return `<a ${attrs} aria-label="${esc(title || cta)}"><picture>${p.image_mobile_url ? `<source media="(max-width: 700px)" srcset="${esc(p.image_mobile_url)}">` : ''}<img src="${esc(p.image_url)}" alt="${esc(title)}" decoding="async"></picture>
      ${title || p.kicker ? `<span class="promo-over"><span class="wrap">${p.kicker ? `<span class="promo-kicker">${esc(p.kicker)}</span>` : ''}${title ? `<b>${esc(title)}</b>` : ''}${sub ? `<span class="promo-sub">${esc(sub)}</span>` : ''}${p.cta ? `<span class="btn btn-buy">${esc(p.cta)}</span>` : ''}</span></span>` : ''}</a>`;
  }
  const disc = b && b.list_price_cents > b.price_cents ? Math.round((1 - b.price_cents / b.list_price_cents) * 100) : 0;
  const price = b ? (b.price_cents ? `<span class="promo-price"><b>${money(b.price_cents)}</b>${disc ? ` <s>${money(b.list_price_cents)}</s> <span class="badge">-${disc}%</span>` : ''}</span>` : `<span class="promo-price"><b>${esc(t('book.free'))}</b></span>`) : '';
  const save = b && disc ? `<span class="promo-save">${esc(t('book.save', { amount: money(b.list_price_cents - b.price_cents), pct: disc }))}</span>` : '';
  const rating = b?.rating_count ? `<span class="promo-rating">${stars(b.rating_avg)} <span>${b.rating_count}</span></span>` : '';
  let X = sty ? tpExtras(sty, p, b, disc, rating) : { cover: '', tail: '' };
  if (ssty) { const e = endOf(p), c = cdLeft(e), w = esc(p.kicker || t('book.instant')), it = `<span>${w}</span><span>${disc ? '-' + disc + '%' : '★'}</span><span>${esc(t('book.instant'))}</span><span>${esc(dig ? kindLabel(b) : title)}</span>`;
    X = { cover: '', tail: `<span class="tp-x sp-d1"></span><span class="tp-x sp-d2"></span>${disc ? `<span class="tp-x sp-off">-${disc}%</span>` : ''}<span class="tp-x sp-count" data-end="${e.getTime()}"><i>${c[0]}</i>:<i>${c[1]}</i>:<i>${c[2]}</i></span><span class="tp-x sp-run"><span>${it.repeat(10)}</span></span>` }; }
  return `<a ${attrs.replace('class="promo ', 'class="promo promo-one ')}>${b?.cover_url ? `<span class="promo-bg" style="background-image:url('/book/${esc(b.id)}/thumb.webp')"></span>` : ''}<span class="wrap promo-in">
      <span class="promo-text">${p.kicker ? `<span class="promo-kicker">${esc(p.kicker)}</span>` : ''}<span class="promo-title">${esc(title)}</span>
        ${sub ? `<span class="promo-sub">${esc(sub)}</span>` : ''}${b && !dig ? `<span class="promo-by">${esc(t('book.by', { author: b.author }))}</span>` : (dig ? `<span class="promo-by">${esc(kindLabel(b))}</span>` : '')}${rating}</span>
      ${b?.cover_url ? `<span class="promo-cover">${X.cover}<img src="/book/${esc(b.id)}/thumb.webp" srcset="/book/${esc(b.id)}/thumb.webp 320w, ${esc(b.cover_url)} 640w" sizes="(max-width: 760px) 170px, 260px" onerror="this.onerror=null;this.removeAttribute('srcset');this.src='${esc(b.cover_url)}'" alt="${esc(b.title)}" ${placement === 'hero' ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"></span>` : ''}
      <span class="promo-act">${price}${save}<span class="btn btn-buy promo-cta">${esc(cta)}</span><span class="promo-note">${icon('bolt')} ${esc(t('book.instant'))}</span></span>${X.tail}
    </span></a>`;
}

// ---- one banner that plays every live offer in turn (small to big) and ends on the biggest one
export function offerSlides(offers) {
  let wl = false; try { wl = Number(localStorage.getItem('librava:welcome-until')) > Date.now(); } catch { }
  const score = o => { const c = o.config || {}; if (o.kind === 'bxgy') return c.percent == null || +c.percent >= 100 ? 100 : +c.percent; if (o.kind === 'qty') return Math.max(0, ...(c.tiers || []).map(x => +x.percent || 0)); return +c.percent || 0; };
  return (offers || []).filter(o => offerRunning(o) && o.kind !== 'coupon' && o.show_badge !== false && (!o.config?.welcome || wl))
    .map(o => ({ o, s: score(o) })).filter(x => x.s > 0).sort((a, b) => a.s - b.s).slice(-8);
}
const hexRgb = h => { const m = /#([0-9a-f]{3,6})\b/i.exec(h || ''); if (!m) return null; let x = m[1]; if (x.length === 3) x = [...x].map(c => c + c).join(''); return [0, 2, 4].map(k => parseInt(x.slice(k, k + 2), 16)); };
const lumOf = h => { const c = hexRgb(h); return c ? (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255 : 0.3; };
const OF_BK = ['d1', 'd2'];
function promoOffersHTML(p, data, placement) {
  const offers = Array.isArray(data) ? data : (data && data.offers) || [], books = Array.isArray(data) ? [] : (data && data.books) || [];
  const only = p.book_ids || []; let sl = offerSlides(offers); if (only.length) sl = sl.filter(x => only.includes(x.o.id));
  const n = sl.length, st = ofStyleOf(p), flags = String(p.theme || '').split('~')[2] || '', withBooks = !/nb/.test(flags) && books.length > 0, still = n === 1;
  const link = safeLink(p.link) || '#/search?deals=1', ext = /^https:/i.test(link) ? ' target="_blank" rel="noopener"' : '';
  const cat = c => t('cat.' + c), sec = still ? Math.min(30, Math.max(5, +p.seconds || 8)) : Math.min(30, Math.max(6, Math.round(n * 3.4) + 1));
  const idx = Math.max(0, OF_STYLES.indexOf(st));
  const catF = (/c-([\w-]+)/.exec(flags) || [])[1], pickIds = (String(p.theme || '').split('~')[3] || '').split(',').filter(Boolean);
  const covers = (o, i) => { const mine = pickIds.map(id => books.find(b => b.id === id && b.cover_url)).filter(Boolean); if (mine.length) return mine.slice(0, 3); const withCov = books.filter(b => b.cover_url), topic = catF ? withCov.filter(b => b.category === catF || (b.categories || []).includes(catF)) : [], rel = withCov.filter(b => offersForBook(b, [o]).length), pool = topic.length >= 2 ? topic : rel.length >= 3 ? rel : withCov; const out = []; for (let k = 0; k < 3 && pool.length; k++) out.push(pool[(i * 2 + k) % pool.length]); return [...new Set(out)]; };
  const parts = (i) => { if (!st.pt && st.dc !== 'D7') return ''; const cf = st.dc === 'D7', cols = ['#fff', '#ffd23f', '#ff4fa3', '#22d3ee'], N = cf ? 22 : 12, em = st.pt || []; return `<span class="of-pt ${cf ? 'cf' : st.mode || 'fall'}" aria-hidden="true">${Array.from({ length: N }, (_, k) => `<b style="--x:${(k * 37 + i * 11) % 96}%;--y:${(k * 53 + 8) % 76}%;--sz:${18 + (k * 7) % 22}px;--dur:${5 + (k * 3) % 5}s;--dl:-${(k * 7) % 9}s;--c:${cols[k % 4]}">${cf ? '' : em[k % em.length]}</b>`).join('')}</span>`; };
  const shapes = '<i class="of-sh a"></i><i class="of-sh b"></i><i class="of-sh c"></i><i class="of-sh d"></i>';
  const slide = (x, i) => {
    const pal = st.pal[i % st.pal.length], bg = pal[0], solid = /^#/.test(bg), tx = pal[4] || st.tx || (lumOf(bg) > 0.62 ? '#1b1340' : '#fff'), ink = lumOf(pal[1]) > 0.5 ? '#1b1340' : '#ffffff', key = [pal[1], pal[2], bg, pal[3]].find(c => /^#/.test(c) && lumOf(c) < 0.45) || '#1b1340';
    const lay = st.lay[i % st.lay.length], an = (st.an + i) % 8, bkm = withBooks ? OF_BK[(idx + i) % OF_BK.length] : '', cv = bkm ? covers(x.o, i) : [];
    const ln = '<u></u><u></u><u></u><u></u><u></u><u></u><u></u><u></u>', th = b => `/book/${esc(b.id)}/thumb.webp`, sz = 'sizes="(max-width: 760px) 130px, 210px"',
      im = b => i ? `<img data-src="${th(b)}" data-srcset="${th(b)} 320w, ${esc(b.cover_url)} 640w" ${sz} data-full="${esc(b.cover_url)}" alt="" decoding="async">` : `<img src="${th(b)}" srcset="${th(b)} 320w, ${esc(b.cover_url)} 640w" ${sz} data-full="${esc(b.cover_url)}" alt="" loading="lazy" decoding="async">`;
    const bk = cv.length ? `<span class="of-bk bk-${bkm}" aria-hidden="true">
      <span class="dvx dvx-lap"><i class="dvx-scr"><span class="pg">${im(cv[0])}</span><span class="pg tx"><b></b>${ln}</span></i><i class="dvx-base"></i><em class="dvx-tag">PDF</em></span>
      <span class="dvx dvx-tab"><i class="dvx-scr">${im(cv[1] || cv[0])}</i></span>
      <span class="dvx dvx-ph"><i class="dvx-scr"><span class="th">${im(cv[2] || cv[0])}</span><span class="tx"><b></b>${ln}</span></i><em class="dvx-tag">EPUB</em></span></span>` : '';
    return `<span class="of-s lay-${lay} an-${an} dc-${st.dc}${cv.length ? ' has-bk' : ''}${i ? '' : ' cur'}" style="--bgc:${bg};--a:${pal[1]};--s1:${pal[2]};--s2:${pal[3]};--tx:${tx};--ink:${ink};--k:${key}" aria-hidden="${i ? 'true' : 'false'}"><i class="of-bg"></i>${shapes}${parts(i)}${bk}
      <span class="wrap of-in"><span class="of-k"><i></i>${esc((p.kicker || t('nav.deals')).toUpperCase())}${n > 1 ? ` <small>${i + 1}/${n}</small>` : ''}</span>
        <span class="of-big">${x.s >= 100 ? esc(t('book.free')).toUpperCase() : '−' + x.s + '%'}</span>
        <span class="of-t">${esc(describeOffer(x.o, t, cat))}</span>
        <span class="of-cta">${esc(p.cta || t('promo.cta'))} →</span></span></span>`;
  };
  return `<a class="promo promo-${placement} promo-offers ofs-${st.id}${st.serif ? ' of-serif' : ''}${st.mono ? ' of-mono' : ''}" data-promo="${esc(p.id)}" data-bk="" data-sec="${sec}" data-tr="${esc(p.transition || 'fade')}" data-w="${st.w}" data-n="${n}" href="${esc(link)}"${ext}>
    ${sl.map(slide).join('')}${n > 1 ? `<span class="of-dots" aria-hidden="true">${sl.map((_, i) => `<i${i ? '' : ' class="on"'}></i>`).join('')}</span>` : ''}</a>`;
}
// steps through the offers while the banner is on screen; restarts from the first one each time it comes back
export function offersBanners(root) {
  root.querySelectorAll('.promo-offers').forEach(el => {
    if (el._of) return; el._of = 1;
    const ss = [...el.querySelectorAll('.of-s')], ds = [...el.querySelectorAll('.of-dots i')]; if (ss.length < 1) return;
    let idx = 0, was = false, next = 0, firstDone = false;
    const loadImgs = i => { [i, (i + 1) % ss.length].forEach(k => ss[k] && ss[k].querySelectorAll('img[data-src]').forEach(im => { if (im.dataset.srcset) { im.srcset = im.dataset.srcset; im.removeAttribute('data-srcset'); } im.src = im.dataset.src; im.removeAttribute('data-src'); })); };
    const rot = i => { const sl = ss[i], ims = sl ? [...sl.querySelectorAll('.dvx img')] : []; if (ims.length < 2) return; ims.forEach(m => { if (!m._c) m._c = { src: m.dataset.src || m.getAttribute('src'), srcset: m.dataset.srcset || m.getAttribute('srcset') }; }); const cs = ims.map(m => m._c), n = new Set(cs.map(c => c.src)).size; if (n < 2) return; sl._rot = ((sl._rot ?? -1) + 1) % cs.length; ims.forEach((m, k) => { const c = cs[(k + sl._rot) % cs.length]; if (c.srcset) m.srcset = c.srcset; m.src = c.src; if (m.dataset.src) { m.removeAttribute('data-src'); m.removeAttribute('data-srcset'); } }); };
    const show = (i, first) => { loadImgs(i); rot(i); idx = i; ss.forEach((x, k) => { x.classList.toggle('cur', k === i); x.classList.toggle('out', !first && k === (i + ss.length - 1) % ss.length && ss.length > 1 && k !== i); x.setAttribute('aria-hidden', k === i ? 'false' : 'true'); }); ds.forEach((d, k) => d.classList.toggle('on', k === i)); next = Date.now() + (i === ss.length - 1 ? 3800 : 3300); clearTimeout(el._ot); el._ot = setTimeout(() => ss.forEach(x => x.classList.remove('out')), 1100); };
    const tick = () => {
      if (!el.isConnected) return clearInterval(iv);
      const host = el.closest('.promo-slide'), on = !host || host.classList.contains('on');
      if (!on) { was = false; return; }
      if (!was) { was = true; show(0, true); return; }
      if (ss.length > 1 && Date.now() >= next) show((idx + 1) % ss.length);
    };
    const iv = setInterval(tick, 250); tick();
  });
}
// several books in one banner (like Amazon's "Deals in…" cards): each cover opens its book
function promoBooksHTML(p, list, placement) {
  const books = list.filter(Boolean).slice(0, 8);
  const anyDeal = books.some(b => b.list_price_cents > b.price_cents);
  const link = safeLink(p.link) || (anyDeal ? '#/search?deals=1' : '#/search?sort=newest'), ext = /^https:/i.test(link) ? ' target="_blank" rel="noopener"' : '';
  const look = promoLook(p);
  return `<div class="promo promo-${placement} promo-books ${look.cls}" style="${esc(look.style)}" data-promo="${esc(p.id)}" data-bk="${esc(books.map(x => x.id).join(','))}" data-sec="${+p.seconds || 7}" data-tr="${esc(p.transition || 'fade')}"><div class="wrap promo-in">
    <div class="promo-text">${p.kicker ? `<span class="promo-kicker">${esc(p.kicker)}</span>` : ''}${p.title ? `<span class="promo-title">${esc(p.title)}</span>` : ''}
      ${p.subtitle ? `<span class="promo-sub">${esc(p.subtitle)}</span>` : ''}<a class="btn btn-buy promo-cta" href="${esc(link)}"${ext}>${esc(p.cta || t('promo.ctaBooks'))}</a></div>
    <div class="promo-shelf n${books.length}">${books.map(b => { const d = b.list_price_cents > b.price_cents ? Math.round((1 - b.price_cents / b.list_price_cents) * 100) : 0;
      return `<a class="pb" href="#/book/${encodeURIComponent(b.id)}" title="${esc(b.title)} · ${esc(b.price_cents ? money(b.price_cents) : t('book.free'))}">${b.cover_url ? `<img src="/book/${esc(b.id)}/thumb.webp" data-full="${esc(b.cover_url)}" alt="${esc(b.title)}" ${placement === 'hero' ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">` : `<span class="ph">${esc(b.title)}</span>`}${d ? `<span class="badge">-${d}%</span>` : ''}</a>`; }).join('')}</div>
  </div></div>`;
}
// several slides: fade carousel with arrows, dots, swipe and auto-play (paused on hover, focus or reduced motion)
export function carouselHTML(slides, placement) {
  if (slides.length === 1) return `<div class="promo-carousel single ${placement}">${slides[0]}</div>`;
  return `<div class="promo-carousel ${placement}" role="region" aria-roledescription="carousel" aria-label="${esc(t('promo.label'))}">
    <div class="promo-track">${slides.map((s, i) => `<div class="promo-slide ${i ? '' : 'on'}" role="group" aria-roledescription="slide" aria-label="${i + 1} / ${slides.length}" ${i ? 'aria-hidden="true" inert' : ''}>${s}</div>`).join('')}</div>
    <button type="button" class="promo-nav prev" aria-label="${esc(t('promo.prev'))}">‹</button><button type="button" class="promo-nav next" aria-label="${esc(t('promo.next'))}">›</button>
    <div class="promo-dots">${slides.map((_, i) => `<button type="button" class="${i ? '' : 'on'}" aria-label="${esc(t('promo.go', { n: i + 1 }))}"></button>`).join('')}</div></div>`;
}
// the real offers (Admin → Offers: 2+1 free, bundle, category sale…) shown as an animated chip on the banners of books they apply to
async function offerChips(root) {
  try {
    const els = [...root.querySelectorAll('[data-promo][data-bk]')].filter(a => a.dataset.bk && !a.querySelector('.promo-offer'));
    if (!els.length) return;
    const offers = (await api.offers()).filter(o => o.show_badge !== false);
    if (!offers.length) return;
    const catName = c => t('cat.' + c);
    for (const a of els) {
      const books = (await Promise.all(a.dataset.bk.split(',').map(id => api.getBook(id).catch(() => null)))).filter(Boolean);
      const o = offers.find(x => books.some(b => offersForBook(b, [x]).length));
      const host = a.querySelector('.promo-text');
      if (!o || !host || host.querySelector('.promo-offer')) continue;
      host.insertAdjacentHTML('afterbegin', `<span class="promo-offer">${icon('bolt')} ${esc(describeOffer(o, t, catName))}</span>`);
    }
  } catch { }
}

// ---- places where a banner can be shown (Admin → Advertising → "Where it appears"): empty list = the old fixed places
export const PROMO_SLOTS = ['home-hero', 'home-1', 'home-2', 'home-3', 'home-4', 'home-5', 'home-6', 'home-7', 'search-top', 'search-bottom', 'search-ebooks-top', 'search-ebooks-bottom', 'search-digital-top', 'search-digital-bottom', 'digital-top', 'digital-bottom', 'book-below', 'cart-below'];
export const slotOk = s => PROMO_SLOTS.includes(s) || /^cat:[\w-]+$/.test(s);
const slotMemo = { t: 0, l: '', v: null };
const PCACHE = 'librava:promosNow';
const cachedPromos = L => { try { const j = JSON.parse(localStorage.getItem(PCACHE) || 'null'); if (j && j.l === L && Array.isArray(j.v)) return j.v.filter(p => !p.ends_at || new Date(p.ends_at) > new Date()); } catch { } return null; };
const saveCache = (L, v) => { try { localStorage.setItem(PCACHE, JSON.stringify({ l: L, v })); } catch { } };
// banners in the places chosen in Admin: painted at once from the last copy (no waiting), then checked against the server and repainted only if something changed
export async function fillSlots(root) {
  const els = [...root.querySelectorAll('.promo-slot[data-slot]')];
  if (!els.length) return;
  const L = getLang();
  let every = null; const all = async () => every || (every = await api.listBooks({ allFormats: true }).catch(() => []));
  const paint = (promos, byId, offers) => {
    for (const el of els) {
      const mine = promos.filter(p => (p.slots || []).includes(el.dataset.slot));
      const heroS = [], stripS = [];
      for (const p of mine) {
        try {
          let b = null, list = [];
          if (p.kind === 'books') { list = (p.book_ids || []).map(id => byId[id]).filter(Boolean); if (list.length < 2) continue; }
          else if (p.kind === 'book') { b = p.book_id ? byId[p.book_id] : null; if (!b) continue; }
          else if (p.kind === 'image') { if (!p.image_url) continue; }
          else if (p.kind === 'offers') { if (!offers || !offerSlides(offers).length) continue; list = { offers, books: Object.values(byId) }; }
          (p.placement === 'hero' ? heroS : stripS).push(promoHTML(p, b, p.placement, list));
        } catch { }
      }
      const html = (heroS.length ? `<section class="hero hero-promos">${carouselHTML(heroS, 'hero')}<div class="hero-fade"></div></section>` : '') + (stripS.length ? `<div class="promo-strip-wrap">${carouselHTML(stripS, 'strip')}</div>` : '');
      const sig = html ? mine.map(q => JSON.stringify(q)).join('|') + '#' + (heroS.length + ':' + stripS.length) : '';
      if (sig === el.dataset.sig) continue;
      el.dataset.sig = sig; el.innerHTML = html;
      if (html) mountPromos(el);
    }
  };
  const idMap = list => Object.fromEntries((list || []).map(b => [b.id, b]));
  // 1) instant: last known banners + the books already in memory
  const c0 = cachedPromos(L);
  if (c0 && c0.length && api._catalog) paint(c0, idMap(api._catalog));
  // 2) the real list
  let promos = [];
  try { if (slotMemo.v && slotMemo.l === L && Date.now() - slotMemo.t < 60000) promos = slotMemo.v; else { promos = await api.promos(L); slotMemo.v = promos; slotMemo.l = L; slotMemo.t = Date.now(); } } catch { return; }
  saveCache(L, promos);
  if (!root.isConnected) return;
  const need = promos.filter(p => els.some(el => (p.slots || []).includes(el.dataset.slot)));
  if (!need.length) { els.forEach(el => { if (el.dataset.sig) { el.dataset.sig = ''; el.innerHTML = ''; } }); return; }
  const byId = idMap(await all());
  const ids = [...new Set(need.flatMap(p => [p.book_id, ...(p.book_ids || [])]).filter(Boolean))].filter(id => !byId[id]);
  if (ids.length) (await Promise.all(ids.map(id => api.getBook(id).catch(() => null)))).filter(Boolean).forEach(b => byId[b.id] = b);
  const offers = need.some(p => p.kind === 'offers') ? await api.offers().catch(() => []) : null;
  paint(promos, byId, offers);
}
export function mountPromos(root) {
  offerChips(root); offersBanners(root);
  const seen = new Set(JSON.parse(sessionStorage.getItem('librava:promoSeen') || '[]'));
  const view = el => { const id = el?.querySelector('[data-promo]')?.dataset.promo || el?.dataset?.promo; if (!id || seen.has(id)) return; seen.add(id); try { sessionStorage.setItem('librava:promoSeen', JSON.stringify([...seen])); } catch { } api.promoHit?.(id, 'view'); };
  root.querySelectorAll('[data-promo]').forEach(a => a.addEventListener('click', () => api.promoHit?.(a.dataset.promo, 'click')));
  root.querySelectorAll('.promo-carousel.single, .promo-strip-wrap').forEach(c => view(c.querySelector('[data-promo]')));
  root.querySelectorAll('.promo-carousel:not(.single)').forEach(c => {
    const slides = [...c.querySelectorAll('.promo-slide')], dots = [...c.querySelectorAll('.promo-dots button')];
    let i = 0, timer = null, paused = false;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const go = n => {
      i = (n + slides.length) % slides.length;
      slides.forEach((s, k) => { s.classList.toggle('on', k === i); s.toggleAttribute('inert', k !== i); s.setAttribute('aria-hidden', k === i ? 'false' : 'true'); });
      dots.forEach((d, k) => d.classList.toggle('on', k === i));
      c.style.setProperty('--psec', ((+slides[i].querySelector('[data-sec]')?.dataset.sec || 7)) + 's');
      view(slides[i]);
    };
    slides.forEach(sl => { sl.dataset.tr = sl.querySelector('[data-tr]')?.dataset.tr || 'fade'; });
    // each banner stays as many seconds as it says (default 7), then the next one comes in with its own style
    // with "reduce motion" the banners still change by themselves (just without the sliding effect): the offers must be seen
    const play = () => { clearTimeout(timer); if (paused) return; const sec = +slides[i].querySelector('[data-sec]')?.dataset.sec || 7;
      timer = setTimeout(() => { if (!c.isConnected) return; if (!document.hidden) go(i + 1); play(); }, sec * 1000); };
    c.querySelector('.prev').onclick = () => { go(i - 1); play(); };
    c.querySelector('.next').onclick = () => { go(i + 1); play(); };
    dots.forEach((d, k) => d.onclick = () => { go(k); play(); });
    // pause under a real mouse or keyboard focus only: on a phone a tap leaves "hover" stuck and the banners would stop
    const mouse = matchMedia('(hover: hover) and (pointer: fine)');
    c.addEventListener('mouseenter', () => { if (!mouse.matches) return; paused = true; clearTimeout(timer); c.querySelector('.promo-dots')?.classList.add('paused'); });
    c.addEventListener('mouseleave', () => { paused = false; c.querySelector('.promo-dots')?.classList.remove('paused'); go(i); play(); });
    c.addEventListener('focusin', e => { if (!e.target.matches?.(':focus-visible')) return; paused = true; clearTimeout(timer); });
    c.addEventListener('focusout', () => { paused = false; play(); });
    let x0 = null, moved = false;
    c.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; moved = false; }, { passive: true });
    c.addEventListener('touchmove', e => { if (x0 != null && Math.abs(e.touches[0].clientX - x0) > 10) moved = true; }, { passive: true });
    c.addEventListener('touchend', e => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 45) { go(i + (dx < 0 ? 1 : -1)); play(); } });
    c.addEventListener('click', e => { if (moved) { e.preventDefault(); moved = false; } }, true);
    c.style.setProperty('--psec', ((+slides[0].querySelector('[data-sec]')?.dataset.sec || 7)) + 's');
    view(slides[0]); play();
  });
}

// ---------------------------------------------------------------- search box suggestions (like Amazon)
// Built on the catalogue already in memory (index kept until the catalogue changes). Waits for the catalogue and retries on
// its own: while the books are still arriving it shows a loading line, never "no results".
const RECENT = 'recentSearches';
export function rememberSearch(q) { q = String(q || '').trim(); if (!q) return; const r = store.get(RECENT, []).filter(x => x.toLowerCase() !== q.toLowerCase()); r.unshift(q); store.set(RECENT, r.slice(0, 8)); }
const wantsAllLangsNow = () => /[?&]lang=all\b/.test(location.search + location.hash);
function setupSuggest() {
  let box = null, form = null, items = [], active = -1, timer = null, seq = 0, lastHtml = '', loadT = null, idx = null, loading = null;
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const cached = () => { const raw = api._catalog; return idx && raw && idx.raw === raw ? idx.list : null; };
  // the list of books: from memory, or read (4 tries, each a little later, asking for a fresh copy from the second one)
  const getList = () => {
    const c = cached(); if (c) return Promise.resolve(c);
    return loading || (loading = (async () => {
      let err;
      for (let i = 0; i < 4; i++) {
        try {
          if (i) await api.freshCatalog?.(0);
          const l = await api.listBooks({});
          if (l.length) { idx = { raw: api._catalog || l, list: l }; return l; }
          err = new Error('empty');
        } catch (e) { err = e; }
        await sleep([700, 1500, 3000, 0][i]);
      }
      throw err;
    })().finally(() => { loading = null; }));
  };
  const toggleClear = f => { const x = (f || form)?.querySelector('.search-clear'); if (x) x.hidden = !(f || form).q.value; };
  const close = () => { clearTimeout(loadT); seq++; box?.remove(); box = null; items = []; active = -1; lastHtml = ''; form?.q?.setAttribute('aria-expanded', 'false'); form?.q?.removeAttribute('aria-activedescendant'); };
  const urlFor = (q, extra = {}) => '/search?' + new URLSearchParams({ q, ...(form?.cat?.value ? { cat: form.cat.value } : {}), ...(wantsAllLangsNow() ? { lang: 'all' } : {}), ...extra });
  const choose = it => {
    if (!it) return;
    const typed = form.q.value.trim();
    if (it.type === 'error') { idx = null; api.freshCatalog?.(0)?.catch(() => { }); render(); return; }
    let to;
    if (it.type === 'book') { rememberSearch(typed); to = '/book/' + encodeURIComponent(it.book.id); }
    else if (it.type === 'cat') { rememberSearch(typed); to = '/search?' + new URLSearchParams({ q: cleanQuery(typed), cat: it.cat, ...(wantsAllLangsNow() ? { lang: 'all' } : {}) }); }
    else if (it.type === 'otherlangs') { rememberSearch(typed); to = '/search?' + new URLSearchParams({ q: typed, lang: 'all', ...(form.cat?.value ? { cat: form.cat.value } : {}) }); }
    else { const label = it.type === 'all' ? typed : it.label; rememberSearch(label); form.q.value = label; to = urlFor(label); }
    toggleClear(); close(); form.q.blur(); go(to);
  };
  const mark = (i, scroll) => {
    active = i; const os = box ? [...box.querySelectorAll('[role=option]')] : [];
    os.forEach((o, k) => o.setAttribute('aria-selected', k === i ? 'true' : 'false'));
    const el = i >= 0 ? os[i] : null;
    if (el) form.q.setAttribute('aria-activedescendant', el.id); else form.q.removeAttribute('aria-activedescendant');
    if (el && scroll) el.scrollIntoView({ block: 'nearest' });
  };
  // the box is as tall as its content, but never taller than the space above the keyboard
  const fit = () => {
    if (!box || !form) return;
    const vv = window.visualViewport, bottom = vv ? vv.offsetTop + vv.height : innerHeight;
    box.style.maxHeight = Math.round(Math.min(560, Math.max(150, bottom - form.getBoundingClientRect().bottom - 14))) + 'px';
  };
  const boldQ = (s, q) => esc(s).replace('\u0001', `<b>${esc(q)}</b>`);
  const paint = (list, q) => {
    const L = getLang(), mixed = wantsAllLangsNow();
    const budget = Math.max(30, Math.min(78, Math.floor((window.innerWidth - 150) / 6.4)));
    const hl = s => highlight(s, q, esc);
    const html = (!q ? `<div class="sugg-head" role="presentation">${esc(t('sugg.recent'))}</div>` : '') + list.map((it, i) => {
      const id = `${form.q.id}-list-${i}`;
      if (it.type === 'loading') return `<div class="sugg-note" role="presentation"><span class="sugg-spin" aria-hidden="true"></span>${esc(t('sugg.loading'))}</div>`;
      if (it.type === 'none') return `<div class="sugg-note" role="presentation"><span>${boldQ(t('sugg.none', { q: '\u0001' }), q)}</span></div>`;
      if (it.type === 'book') {
        const b = it.book, foreign = b.language && b.language !== L;
        const fl = foreign ? flagsOf(b.id, b.language) : [];
        const flag = foreign ? `<span class="sugg-flg" title="${esc(langName(b.language))}">${fl.map(c => `<img src="/assets/img/flags/${c}.svg" alt="" width="18" height="13">`).join('')}<small>${esc(String(b.language).toUpperCase())}</small></span>` : '';
        const sub = cutWords(b.subtitle, budget);
        return `<div role="option" id="${id}" class="sugg-item sugg-book" data-i="${i}">${b.cover_url ? `<img src="${esc(b.cover_url)}" alt="" width="40" height="60" decoding="async">` : `<span class="sugg-ph"></span>`}<span class="sugg-txt"><span class="sugg-title">${hl(b.title)}</span>${sub ? `<span class="sugg-sub">${esc(sub)}</span>` : ''}<span class="sugg-by">${esc(t('book.by', { author: b.author }))}${flag}</span></span><span class="sugg-price">${b.price_cents ? money(b.price_cents) : esc(t('book.free'))}</span></div>`;
      }
      if (it.type === 'otherlangs') return `<div role="option" id="${id}" class="sugg-item sugg-warn" data-i="${i}"><span class="sugg-txt">${esc(t('sugg.noneLang', { lang: langName(L, true), n: it.n }))}</span>${icon('chevR')}</div>`;
      if (it.type === 'error') return `<div role="option" id="${id}" class="sugg-item sugg-warn" data-i="${i}"><span class="sugg-txt">${esc(t('sugg.error'))}</span></div>`;
      if (it.type === 'dym') return `<div role="option" id="${id}" class="sugg-item" data-i="${i}">${icon('search')}<span class="sugg-txt">${esc(t('search.dym'))} <b>${esc(it.label)}</b></span></div>`;
      if (it.type === 'all') return `<div role="option" id="${id}" class="sugg-item sugg-all" data-i="${i}">${icon('search')}<span class="sugg-txt">${boldQ(t('sugg.all', { q: '\u0001' }), q)}</span></div>`;
      if (it.type === 'recent') return `<div role="option" id="${id}" class="sugg-item" data-i="${i}">${icon('clock')}<span class="sugg-txt">${esc(it.label)}</span><button type="button" class="sugg-x" data-x="${i}" tabindex="-1" aria-label="${esc(t('sugg.remove'))}: ${esc(it.label)}">${icon('close')}</button></div>`;
      if (it.type === 'query') return `<div role="option" id="${id}" class="sugg-item" data-i="${i}">${icon('search')}<span class="sugg-txt">${highlight(it.label, q, esc, true)}</span></div>`;
      if (it.type === 'cat') return `<div role="option" id="${id}" class="sugg-item" data-i="${i}">${icon('grid')}<span class="sugg-txt">${esc(cleanQuery(q))} <span class="sugg-hint">${esc(t('sugg.inCat', { cat: it.label }))}</span></span></div>`;
      if (it.type === 'author') return `<div role="option" id="${id}" class="sugg-item" data-i="${i}">${icon('user')}<span class="sugg-txt">${hl(it.label)} <span class="sugg-hint">${esc(t('sugg.author'))}</span></span></div>`;
      return '';
    }).join('');
    items = list;
    if (!html) return close();
    if (!box) {
      box = document.createElement('div'); box.className = 'sugg'; box.id = form.q.id + '-list'; box.setAttribute('role', 'listbox'); box.setAttribute('aria-label', t('nav.searchPlaceholder'));
      box.addEventListener('touchmove', () => { if (document.activeElement === form?.q) form.q.blur(); }, { passive: true });   // scrolling the list hides the keyboard, like Amazon
      form.appendChild(box); form.q.setAttribute('aria-controls', box.id); lastHtml = '';
    }
    form.q.setAttribute('aria-expanded', 'true');
    if (html !== lastHtml) { box.innerHTML = html; lastHtml = html; active = -1; }
    fit();
  };
  const render = async () => {
    if (!form) return;
    const my = ++seq; clearTimeout(loadT);
    const q = form.q.value, nq = q.trim();
    toggleClear();
    if (!nq) { const r = store.get(RECENT, []).slice(0, 6); return r.length ? paint(r.map(label => ({ type: 'recent', label })), '') : close(); }
    const cat = form.cat?.value || '';
    let list = cached();
    if (!list) {
      loadT = setTimeout(() => { if (my === seq && form) paint([{ type: 'loading' }], nq); }, 160);
      try { list = await getList(); } catch { clearTimeout(loadT); if (my === seq) paint([{ type: 'error' }], nq); return; }
      clearTimeout(loadT); if (my !== seq) return;
    }
    const inCat = b => b.category === cat || (b.categories || []).includes(cat);
    const mixed = wantsAllLangsNow();
    const run = l => { let r = smartSuggest(nq, cat ? l.filter(inCat) : l, { mixed }); if (cat && !r.rows.some(x => x.type === 'book')) r = smartSuggest(nq, l, { mixed }); return r; };
    let r = run(list);
    if (!r.rows.some(x => x.type === 'book') && nq.length >= 3 && api.catalogIsFromCache?.()) {
      // the copy kept on this phone can be older than the newest books: get the fresh list before saying there is nothing
      paint([{ type: 'loading' }], nq);
      try { await Promise.race([api.freshCatalog(0), sleep(4500)]); } catch { }
      if (my !== seq) return;
      idx = null; try { list = await getList(); } catch { }
      if (my !== seq) return;
      r = run(list);
    }
    const out = [];
    if (r.other && !r.own && !mixed) out.push({ type: 'otherlangs', n: r.other });
    if (r.dym) out.push({ type: 'dym', label: r.dym });
    out.push(...r.rows);
    if (!r.rows.length && !r.dym) out.push({ type: 'none' });
    else out.push({ type: 'all' });
    paint(out, nq);
  };
  const later = ms => { clearTimeout(timer); timer = setTimeout(render, ms); };
  document.addEventListener('input', e => {
    const f = e.target.closest?.('[data-search]'); if (!f || e.target.name !== 'q') return;
    if (form !== f) { close(); form = f; }
    toggleClear(f); later(50);
  });
  document.addEventListener('focusin', e => {
    const f = e.target.closest?.('[data-search]'); if (!f || e.target.name !== 'q') return;
    if (form !== f) close(); form = f;
    const q = f.q; q.setAttribute('role', 'combobox'); q.setAttribute('aria-autocomplete', 'list'); q.setAttribute('aria-haspopup', 'listbox');
    getList().catch(() => { });                                          // builds the index before the first letter
    try { api.freshCatalog?.(15 * 60e3)?.catch(() => { }); } catch { }     // a new book is found even on a page left open for hours
    render();
  });
  document.addEventListener('keydown', e => {
    if (!form || e.target !== form.q) return;
    if (e.key === 'Escape') { if (box) { close(); e.preventDefault(); } return; }
    if (!box) { if (e.key === 'ArrowDown' && form.q.value.trim()) { e.preventDefault(); render(); } return; }
    const sel = items.map((it, i) => it.type === 'loading' || it.type === 'none' ? -1 : i).filter(i => i >= 0), n = sel.length; if (!n) return;
    const pos = sel.indexOf(active);
    if (e.key === 'ArrowDown') { e.preventDefault(); mark(sel[(pos + 1) % n], true); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); mark(sel[pos <= 0 ? n - 1 : pos - 1], true); }
    else if (e.key === 'Enter' && active >= 0) { e.preventDefault(); choose(items[active]); }
  });
  // keep the focus in the field while pressing inside the box (desktop); a finger that scrolls never selects anything
  document.addEventListener('mousedown', e => { if (box && (e.target.closest('.sugg') || e.target.closest('.search-clear'))) e.preventDefault(); });
  document.addEventListener('click', e => {
    const clr = e.target.closest?.('.search-clear');
    if (clr) { const f = clr.closest('[data-search]'); form = f; f.q.value = ''; toggleClear(f); f.q.focus(); render(); return; }   // one tap clears everything, keeps the keyboard, shows the recent searches
    if (!box) return;
    const x = e.target.closest('.sugg-x');
    if (x) { e.preventDefault(); const it = items[+x.dataset.x]; store.set(RECENT, store.get(RECENT, []).filter(r => r !== it.label)); render(); form.q.focus(); return; }
    const o = e.target.closest('.sugg-item');
    if (o && box.contains(o)) { e.preventDefault(); choose(items[+o.dataset.i]); }
  });
  document.addEventListener('pointerdown', e => { if (box && !e.target.closest('[data-search]')) close(); }, true);   // touching outside closes the box
  document.addEventListener('mouseover', e => { const o = e.target.closest?.('.sugg-item'); if (o && box?.contains(o) && !o.getAttribute('aria-selected')?.includes('true')) mark(+o.dataset.i); });
  window.addEventListener('hashchange', close);
  window.addEventListener('popstate', close);
  window.addEventListener('librava:catalog', () => { idx = null; if (box && form) render(); });
  window.addEventListener('librava:lang', () => { close(); idx = null; });
  window.addEventListener('librava:sync', () => $$('[data-search]').forEach(f => toggleClear(f)));
  window.addEventListener('pageshow', () => $$('[data-search]').forEach(f => toggleClear(f)));
  try { window.visualViewport?.addEventListener('resize', fit); window.visualViewport?.addEventListener('scroll', fit); } catch { }
  window.addEventListener('resize', fit);
  document.addEventListener('submit', e => { if (e.target.closest('[data-search]')) close(); }, true);
}
setupSuggest();

// pictures in banners fade in once loaded (no flash of half-drawn images)
const fadeIn = img => { if (img.complete && img.naturalWidth) img.classList.add('ld'); else { img.addEventListener('load', () => img.classList.add('ld'), { once: true }); img.addEventListener('error', () => img.classList.add('ld'), { once: true }); } };
new MutationObserver(() => document.querySelectorAll('.promo-cover img:not(.ld), .pb-cover img:not(.ld), .hero-fan img:not(.ld)').forEach(fadeIn)).observe(document.documentElement, { childList: true, subtree: true });

// multi-book banners: covers get the largest height at which they all fit in one row (computer/tablet);
// on phones they keep a fixed size and scroll sideways
// banners with 5 or more books turn into a slow, endless moving shelf (pauses on hover or touch; still for reduced motion);
// smaller ones float gently
const MARQ_MIN = 5;
function moveShelves() {
  document.querySelectorAll('.promo-books .promo-shelf:not(.marq):not(.floaty)').forEach(sh => {
    const pbs = [...sh.querySelectorAll(':scope > .pb')]; if (!pbs.length) return;
    pbs.forEach((pb, i) => pb.style.setProperty('--i', i));
    if (pbs.length < MARQ_MIN || sh.closest('.pr-live-frame')) { sh.classList.add('floaty'); return; }
    const track = document.createElement('div'); track.className = 'marq-track';
    pbs.forEach(pb => track.appendChild(pb));
    pbs.forEach(pb => { const c = pb.cloneNode(true); c.setAttribute('aria-hidden', 'true'); c.tabIndex = -1; track.appendChild(c); });
    sh.style.setProperty('--dur', pbs.length * 5 + 's');
    sh.style.removeProperty('--fit'); sh.classList.remove('fit');
    sh.appendChild(track); sh.classList.add('marq');
    track.querySelectorAll('img').forEach(im => { im.loading = 'eager'; });
    sh.addEventListener('touchstart', () => sh.classList.add('hold'), { passive: true });
    sh.addEventListener('touchend', () => setTimeout(() => sh.classList.remove('hold'), 2500), { passive: true });
    sh.addEventListener('mouseenter', () => sh.classList.add('hold')); sh.addEventListener('mouseleave', () => sh.classList.remove('hold'));
    // moved by scrolling the box (not a CSS transform): smooth on iPhones, where a moving layer flickered
    const speed = matchMedia('(prefers-reduced-motion: reduce)').matches ? 18 : 30; let last = 0, pos = 0, vis = true, unit = 0, tick = 0;
    try { new IntersectionObserver(es => { vis = es[0].isIntersecting; }).observe(sh); } catch { }
    const step = now => {
      if (!sh.isConnected) return;
      const dt = last ? Math.min(64, now - last) : 0; last = now;
      const slide = sh.closest('.promo-slide');
      if (vis && !document.hidden && !sh.classList.contains('hold') && (!slide || slide.classList.contains('on'))) {
        // one "round" = the distance between a book and its first copy; on wide screens a round can be narrower than the shelf, so copies are added until the shelf is always full
        if (++tick % 30 === 1 || !unit) {
          const a = track.children[0], c = track.children[pbs.length];
          unit = a && c ? c.offsetLeft - a.offsetLeft : 0;
          if (unit > 0) { const need = Math.ceil(sh.clientWidth / unit) + 1; let have = Math.floor(track.children.length / pbs.length);
            while (have < need && have < 12) { pbs.forEach(pb => { const k = pb.cloneNode(true); k.setAttribute('aria-hidden', 'true'); k.tabIndex = -1; track.appendChild(k); }); have++; } }
        }
        if (unit > 0) { pos = (pos + speed * dt / 1000) % unit; sh.scrollLeft = pos; }
      } else pos = sh.scrollLeft;
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}
function fitShelves() {
  moveShelves();
  document.querySelectorAll('.promo-books .promo-shelf:not(.marq)').forEach(sh => {
    if (innerWidth <= 760 || sh.closest('.pr-live-frame.phone')) { sh.style.removeProperty('--fit'); sh.classList.remove('fit'); return; }
    const pbs = [...sh.querySelectorAll('.pb')]; if (!pbs.length) return;
    const gap = parseFloat(getComputedStyle(sh).columnGap) || 16;
    const max = parseFloat(getComputedStyle(sh).getPropertyValue('--h')) || 250;
    const ratio = pbs.reduce((a, pb) => { const im = pb.querySelector('img'); return a + (im && im.naturalWidth ? im.naturalWidth / im.naturalHeight : 0.625); }, 0);
    const room = sh.clientWidth - 12 - gap * (pbs.length - 1);
    sh.style.setProperty('--fit', Math.max(110, Math.min(max, Math.floor(room / ratio))) + 'px'); sh.classList.add('fit');
  });
}
let shelfW = innerWidth;   // shelves depend on the width only: skip the height-only resizes of Safari's sliding toolbars
addEventListener('resize', () => { if (innerWidth !== shelfW) { shelfW = innerWidth; requestAnimationFrame(fitShelves); } });
document.addEventListener('load', e => { if (e.target.closest?.('.promo-books')) fitShelves(); }, true);
new MutationObserver(() => { if (document.querySelector('.promo-books .promo-shelf:not(.fit):not(.marq)')) requestAnimationFrame(fitShelves); }).observe(document.documentElement, { childList: true, subtree: true });

// the “+” on covers: a book the customer already owns shows a "in your library" tick instead (checked once per account)
{
  let busy = false, again = false;
  const mark = async () => {
    if (busy) { again = true; return; }
    busy = true;
    try {
      const uid = api.user?.()?.id || '-';
      const set = ownCache(); let changed = false;
      const btns = [...document.querySelectorAll('.quick-add')].filter(b => b.dataset.ownChk !== uid);
      for (const b of btns) {
        b.dataset.ownChk = uid;
        const own = uid !== '-' && await api.owns(b.dataset.quickAdd).catch(() => null);
        if (uid !== '-') { const id = b.dataset.quickAdd; if (own && !set.has(id)) { set.add(id); changed = true; } else if (!own && set.has(id)) { set.delete(id); changed = true; } }
        b.classList.toggle('owned', !!own);
        if (own) { b.classList.remove('in'); b.textContent = '✓'; b.title = b.ariaLabel = t('cart.owned'); }
      }
      if (changed && uid !== '-') ownSave(uid, set);
    } finally { busy = false; if (again) { again = false; mark(); } }
  };
  let q = false;
  new MutationObserver(ms => { if (q) return; if (!ms.some(m => [...m.addedNodes].some(n => n.nodeType === 1 && (n.matches?.('.quick-add') || n.querySelector?.('.quick-add'))))) return; q = true; setTimeout(() => { q = false; mark(); }, 150); }).observe(document.body, { childList: true, subtree: true });
}

// covers fade in softly when they arrive; if a small copy is not there yet, the full cover is used
// the offers banner shows book covers on a laptop, tablet and phone: pressing a device opens THAT book (the rest of the banner opens the deals)
document.addEventListener('click', e => {
  const d = e.target.closest?.('.promo-offers .of-s.cur .dvx'); if (!d) return;
  const im = d.querySelector('img'), m = im && /\/book\/([^/?#]+)\/thumb\.webp/.exec(im.getAttribute('src') || im.currentSrc || '');
  if (!m) return;
  e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); go('/book/' + decodeURIComponent(m[1]));
}, true);
document.addEventListener('load', e => { const i = e.target; if (i.tagName === 'IMG' && i.closest?.('.cover, .guide-card')) i.classList.add('ld'); }, true);
// a cover that no longer exists (the product was updated since this phone saved its list): read the fresh list once and use the new cover
let coverHeal = null;
document.addEventListener('error', async e => {
  const i = e.target; if (i.tagName !== 'IMG' || i.dataset.healed || i.dataset.full) return;
  const box = i.closest?.('.pcover, .cover'), id = box && (box.dataset.id || box.dataset.b); if (!id) return;
  i.dataset.healed = '1';
  try {
    coverHeal = coverHeal || (api.freshCatalog ? api.freshCatalog(0) : Promise.resolve()).catch(() => { });
    await coverHeal; setTimeout(() => { coverHeal = null; }, 30000);
    const b = (await api.listBooks({})).find(x => x.id === id);
    if (b?.cover_url && b.cover_url !== i.src) i.src = b.cover_url;
  } catch { }
}, true);
document.addEventListener('error', e => { const i = e.target; if (i.tagName === 'IMG' && i.dataset?.full && i.src !== i.dataset.full) { i.removeAttribute('srcset'); delete i.dataset.hi; i.src = i.dataset.full; } }, true);
// product page cover: once the 600 px copy shows, fetch the full picture quietly and swap it in when ready (no blank moment)
document.addEventListener('load', e => { const i = e.target; if (i.tagName !== 'IMG' || !i.dataset?.hi || i.src === i.dataset.hi) return;
  const hi = i.dataset.hi; delete i.dataset.hi; const n = new Image(); n.src = hi; (n.decode ? n.decode() : Promise.resolve()).then(() => { if (i.isConnected) i.src = hi; }).catch(() => { }); }, true);
