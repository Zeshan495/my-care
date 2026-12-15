// update.js — app version + "check for update" against GitHub Releases.
// Each CI build sets versionCode = GitHub run number and publishes release tag v1.0.<run>,
// so a release is newer when its last number is greater than this app's build number.
import { esc, openSheet, toast } from './ui.js';
import { icon } from './icons.js';

export const GITHUB_REPO = 'Zeshan495/my-care';
const API = `https://api.github.com/repos/${GITHUB_REPO}/releases/latest`;
const RELEASES_PAGE = `https://github.com/${GITHUB_REPO}/releases/latest`;
const LAST_CHECK_KEY = 'mycare.lastUpdateCheck';
const SKIP_KEY = 'mycare.skipUpdateBuild';

const Cap = () => window.Capacitor;
const isNative = () => !!Cap()?.isNativePlatform?.();

let cachedInfo = null;

/** { version: '1.0.12', build: 12, native: true } — in a browser: { version: 'web preview', build: 0 } */
export async function getAppInfo() {
  if (cachedInfo) return cachedInfo;
  const App = Cap()?.Plugins?.App;
  if (isNative() && App?.getInfo) {
    try {
      const i = await App.getInfo();
      cachedInfo = { version: i.version || '1.0', build: parseInt(i.build, 10) || 0, native: true };
      return cachedInfo;
    } catch (e) { console.warn('getInfo', e); }
  }
  cachedInfo = { version: 'web preview', build: 0, native: false };
  return cachedInfo;
}

function buildFromTag(tag) {
  const m = String(tag || '').match(/(\d+)\s*$/);
  return m ? parseInt(m[1], 10) : 0;
}

/**
 * Returns { status: 'available' | 'latest' | 'error', current, latest?, url?, notes?, message? }
 */
export async function checkForUpdate() {
  const current = await getAppInfo();
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 12000);
    const res = await fetch(API, { headers: { Accept: 'application/vnd.github+json' }, signal: ctrl.signal, cache: 'no-store' });
    clearTimeout(t);
    if (res.status === 404) return { status: 'error', current, message: 'No release published yet.' };
    if (!res.ok) return { status: 'error', current, message: `GitHub answered ${res.status}. Try again later.` };
    const rel = await res.json();
    const latestBuild = buildFromTag(rel.tag_name);
    const asset = (rel.assets || []).find(a => /\.apk$/i.test(a.name));
    try { localStorage.setItem(LAST_CHECK_KEY, String(Date.now())); } catch {}
    const latest = { version: String(rel.tag_name || '').replace(/^v/i, ''), build: latestBuild, date: rel.published_at };
    if (latestBuild > current.build) {
      return { status: 'available', current, latest, url: asset?.browser_download_url || rel.html_url || RELEASES_PAGE, notes: rel.body || '' };
    }
    return { status: 'latest', current, latest };
  } catch (e) {
    return { status: 'error', current, message: 'Could not reach GitHub. Check your internet connection.' };
  }
}

/** Opens the APK download. Android downloads it; she taps the download to install the update. */
export async function downloadUpdate(url) {
  const Browser = Cap()?.Plugins?.Browser;
  try {
    if (isNative() && Browser?.open) { await Browser.open({ url, toolbarColor: '#e0567f' }); return; }
  } catch (e) { console.warn('Browser.open', e); }
  window.open(url, '_blank');
}

export function showUpdateSheet(result) {
  const { current, latest, url } = result;
  openSheet({
    title: 'Update available',
    className: 'update-sheet',
    body: `
      <div class="update-hero">
        <div class="update-badge">${icon('sparkle', '', 30)}</div>
        <h3>My Care ${esc(latest.version)} is ready</h3>
        <p class="muted">You have version ${esc(current.version)}. Your data stays safe on this phone when you update.</p>
      </div>
      <ol class="update-steps tiny">
        <li>Tap <b>Update now</b> — the new version downloads.</li>
        <li>Open the downloaded <b>MyCare.apk</b> and tap <b>Update</b>.</li>
        <li>If asked, allow “Install unknown apps” for your browser.</li>
      </ol>
      <button class="btn btn-primary block" data-update-now>${icon('download', '', 18)} Update now</button>
      <button class="btn btn-soft block" data-update-later>Later</button>`,
    onMount(el, api) {
      el.querySelector('[data-update-now]').addEventListener('click', () => { downloadUpdate(url); api.close(); });
      el.querySelector('[data-update-later]').addEventListener('click', () => {
        try { localStorage.setItem(SKIP_KEY, String(latest.build)); } catch {}
        api.close();
      });
    },
  });
}

/** Silent check on start-up, at most every 12 hours; shows the sheet only when something new exists. */
export async function autoCheckForUpdate() {
  if (!isNative()) return;
  try {
    const last = parseInt(localStorage.getItem(LAST_CHECK_KEY) || '0', 10);
    if (Date.now() - last < 12 * 3600 * 1000) return;
  } catch {}
  const r = await checkForUpdate();
  if (r.status !== 'available') return;
  let skipped = 0;
  try { skipped = parseInt(localStorage.getItem(SKIP_KEY) || '0', 10); } catch {}
  if (skipped >= r.latest.build) { toast(`Update ${r.latest.version} available in Settings`, { icon: 'sparkle' }); return; }
  showUpdateSheet(r);
}
