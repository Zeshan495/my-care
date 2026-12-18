// update.js — app version + updates from GitHub Releases.
//
// Two kinds of update:
//  • LIVE (in-app): only the app's screens/logic (the web part) changed. The new bundle is
//    downloaded and swapped inside the app — no APK, no reinstall, data untouched.
//  • APK: the Android part changed (new plugin, alarm sound files, icon …). Android requires
//    installing the new APK for that (it installs over the old app, data kept).
//
// Each CI build publishes release v1.0.<run> with MyCare.apk + web-bundle.zip and a marker
// "<!-- mycare-native:XXXX -->" — the fingerprint of the native part. A live update is used
// when that fingerprint equals the one this app was built with.
import { esc, openSheet, toast } from './ui.js';
import { icon } from './icons.js';
import { BUILD } from './build-info.js';

export const GITHUB_REPO = 'Zeshan495/my-care';
const API = `https://api.github.com/repos/${GITHUB_REPO}/releases/latest`;
const RELEASES_PAGE = `https://github.com/${GITHUB_REPO}/releases/latest`;
const LAST_CHECK_KEY = 'mycare.lastUpdateCheck';
const SKIP_KEY = 'mycare.skipUpdateBuild';
const PENDING_KEY = 'mycare.pendingLiveVersion';

const Cap = () => window.Capacitor;
const isNative = () => !!Cap()?.isNativePlatform?.();
const Updater = () => Cap()?.Plugins?.CapacitorUpdater;
const canLive = () => isNative() && !!Updater() && BUILD.native !== 'dev';

let cachedInfo = null;

/** Must run early on every start: confirms the current bundle works (otherwise the plugin rolls back). */
export async function initUpdater() {
  if (!isNative() || !Updater()) return;
  try { await Updater().notifyAppReady(); } catch (e) { console.warn('notifyAppReady', e); }
  try {
    const pending = localStorage.getItem(PENDING_KEY);
    if (pending && pending === BUILD.version) {
      localStorage.removeItem(PENDING_KEY);
      setTimeout(() => {
        toast(`Updated to version ${BUILD.version} 💗`, { icon: 'sparkle', ms: 4000 });
        import('./sound.js').then(s => s.sfx.success()).catch(() => {});
      }, 900);
    }
  } catch {}
}

/** { version, build, native, apkVersion } */
export async function getAppInfo() {
  if (cachedInfo) return cachedInfo;
  let apkVersion = null;
  const App = Cap()?.Plugins?.App;
  if (isNative() && App?.getInfo) {
    try { apkVersion = (await App.getInfo()).version || null; } catch {}
  }
  cachedInfo = { version: BUILD.version, build: BUILD.build, native: isNative(), apkVersion };
  return cachedInfo;
}

const buildFromTag = (tag) => { const m = String(tag || '').match(/(\d+)\s*$/); return m ? parseInt(m[1], 10) : 0; };
const nativeFromBody = (body) => (String(body || '').match(/mycare-native:([a-z0-9]+)/i) || [])[1] || null;

/**
 * Returns { status: 'available' | 'latest' | 'error', kind: 'live' | 'apk', current, latest, apkUrl, bundleUrl, message }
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
    try { localStorage.setItem(LAST_CHECK_KEY, String(Date.now())); } catch {}
    const assets = rel.assets || [];
    const apk = assets.find(a => /\.apk$/i.test(a.name));
    const zip = assets.find(a => a.name === 'web-bundle.zip');
    const latest = { version: String(rel.tag_name || '').replace(/^v/i, ''), build: buildFromTag(rel.tag_name), native: nativeFromBody(rel.body), date: rel.published_at };
    if (latest.build <= current.build) return { status: 'latest', current, latest };
    const kind = canLive() && zip && latest.native && latest.native === BUILD.native ? 'live' : 'apk';
    return { status: 'available', kind, current, latest, apkUrl: apk?.browser_download_url || rel.html_url || RELEASES_PAGE, bundleUrl: zip?.browser_download_url };
  } catch (e) {
    return { status: 'error', current, message: 'Could not reach GitHub. Check your internet connection.' };
  }
}

// ---------- live (in-app) update ----------
let liveBusy = false;
/** Downloads the new web bundle. mode 'now' restarts the app straight away; 'next' applies on next open. */
export async function applyLiveUpdate(result, { mode = 'now', onProgress } = {}) {
  if (liveBusy) return false;
  liveBusy = true;
  const U = Updater();
  let sub = null;
  try {
    if (onProgress) sub = await U.addListener('download', (e) => onProgress(Math.round(e?.percent ?? 0)));
    const bundle = await U.download({ url: result.bundleUrl, version: result.latest.version });
    try { localStorage.setItem(PENDING_KEY, result.latest.version); } catch {}
    if (mode === 'now') { await U.set({ id: bundle.id }); } // the app reloads here
    else { await U.next({ id: bundle.id }); }
    return true;
  } catch (e) {
    console.warn('live update failed', e);
    try { localStorage.removeItem(PENDING_KEY); } catch {}
    return false;
  } finally {
    liveBusy = false;
    try { sub?.remove(); } catch {}
  }
}

// ---------- APK update ----------
/** Opens the APK download. Android downloads it; she taps the download to install the update. */
export async function downloadUpdate(url) {
  const Browser = Cap()?.Plugins?.Browser;
  try {
    if (isNative() && Browser?.open) { await Browser.open({ url, toolbarColor: '#e0567f' }); return; }
  } catch (e) { console.warn('Browser.open', e); }
  window.open(url, '_blank');
}

// ---------- UI ----------
export function showUpdateSheet(result) {
  const live = result.kind === 'live';
  const { current, latest } = result;
  openSheet({
    title: 'Update available',
    className: 'update-sheet',
    body: `
      <div class="update-hero">
        <div class="update-badge">${icon('sparkle', '', 30)}</div>
        <h3>My Care ${esc(latest.version)} is ready</h3>
        <p class="muted">You have version ${esc(String(current.version))}. ${live
          ? 'This update installs right here in the app in a few seconds — nothing to download or reinstall.'
          : 'This one includes changes to the Android app itself, so Android needs to install it.'} Your data stays safe.</p>
      </div>
      ${live ? `
      <div class="update-progress" data-prog hidden><div class="bar"><i data-bar></i></div><small data-prog-txt>Downloading…</small></div>` : `
      <ol class="update-steps tiny">
        <li>Tap <b>Update now</b> — the new version downloads.</li>
        <li>Open the downloaded <b>MyCare.apk</b> and tap <b>Update</b>.</li>
        <li>If asked, allow “Install unknown apps” for your browser.</li>
      </ol>`}
      <button class="btn btn-primary block" data-update-now>${icon(live ? 'sparkle' : 'download', '', 18)} Update now</button>
      <button class="btn btn-soft block" data-update-later>Later</button>`,
    onMount(el, api) {
      const now = el.querySelector('[data-update-now]');
      let failed = false;
      now.addEventListener('click', async () => {
        if (!live || failed) { downloadUpdate(result.apkUrl); api.close(); return; }
        now.disabled = true; now.textContent = 'Updating…';
        el.querySelector('[data-update-later]').hidden = true;
        const prog = el.querySelector('[data-prog]'); prog.hidden = false;
        const bar = el.querySelector('[data-bar]'), txt = el.querySelector('[data-prog-txt]');
        const ok = await applyLiveUpdate(result, {
          mode: 'now',
          onProgress: (p) => { bar.style.width = p + '%'; txt.textContent = p < 100 ? `Downloading… ${p}%` : 'Restarting My Care…'; },
        });
        if (!ok) {
          // fall back to the APK if the in-app update could not be applied
          txt.textContent = 'In-app update didn’t work — you can install the full update instead.';
          failed = true;
          now.disabled = false; now.innerHTML = `${icon('download', '', 18)} Download full update`;
        }
      });
      el.querySelector('[data-update-later]').addEventListener('click', () => {
        try { localStorage.setItem(SKIP_KEY, String(latest.build)); } catch {}
        api.close();
      });
    },
  });
}

/** Quiet check on start-up (at most every 12 h). Live updates download in the background and apply on next open. */
export async function autoCheckForUpdate() {
  if (!isNative()) return;
  try {
    const last = parseInt(localStorage.getItem(LAST_CHECK_KEY) || '0', 10);
    if (Date.now() - last < 12 * 3600 * 1000) return;
  } catch {}
  const r = await checkForUpdate();
  if (r.status !== 'available') return;
  if (r.kind === 'live') {
    const ok = await applyLiveUpdate(r, { mode: 'next' });
    if (ok) { toast(`Version ${r.latest.version} is ready — it’ll appear next time you open My Care ✨`, { icon: 'sparkle', ms: 4500 }); return; }
  }
  let skipped = 0;
  try { skipped = parseInt(localStorage.getItem(SKIP_KEY) || '0', 10); } catch {}
  if (skipped >= r.latest.build) { toast(`Update ${r.latest.version} available in Settings`, { icon: 'sparkle' }); return; }
  showUpdateSheet(r);
}
