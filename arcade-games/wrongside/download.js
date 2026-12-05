import { LEVELS } from './levels.js';

const FILENAME = 'WRONGSIDE.html';
const BOOLEAN_SETTINGS = ['reducedMotion', 'touch', 'muted', 'guides', 'showTimer', 'haptics'];
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

/** Only game progress and preferences travel with a saved copy. */
export function portableSave(source = {}) {
  if (!source || typeof source !== 'object') source = {};
  const save = { version: 1, unlocked: 0, best: {}, completed: source.completed === true, settings: {} };
  if (Number.isFinite(source.unlocked)) save.unlocked = clamp(Math.floor(source.unlocked), 0, LEVELS.length - 1);
  for (const level of LEVELS) {
    const seconds = source.best?.[level.id];
    if (Number.isFinite(seconds) && seconds > 0) save.best[level.id] = seconds;
  }
  const settings = source.settings || {};
  for (const key of ['volume', 'music']) {
    if (Number.isFinite(settings[key])) save.settings[key] = clamp(settings[key], 0, 1);
  }
  if (['auto', 'high', 'low'].includes(settings.quality)) save.settings.quality = settings.quality;
  for (const key of BOOLEAN_SETTINGS) if (typeof settings[key] === 'boolean') save.settings[key] = settings[key];
  return save;
}

export function scriptSafeJSON(value) {
  return JSON.stringify(value).replace(/[<>&\u2028\u2029]/g, character =>
    '\\u' + character.charCodeAt(0).toString(16).padStart(4, '0'));
}

export function isOfflineDocument(root) {
  return root.querySelector('meta[name="wrongside-offline"]')?.getAttribute('content') === 'true';
}

/** Reset a detached document; the live run is never changed by downloading. */
export function normalizePortableDocument(root) {
  // Development hosts and browser extensions may append their own scripts.
  // Only the game's four known embedded blocks belong in a portable copy.
  const ownedScripts = new Set(['offline-game','offline-routes','offline-licenses','portable-save']);
  for (const script of root.querySelectorAll('script')) if (!ownedScripts.has(script.id)) script.remove();
  for (const link of root.querySelectorAll('link')) {
    const href = link.getAttribute('href') || '';
    if (href && !href.startsWith('data:') && !href.startsWith('#')) link.remove();
  }
  const body = root.querySelector('body');
  if (body) {
    body.dataset.mode = 'loading';
    body.removeAttribute('data-motion');
    body.classList.remove('touch-visible');
  }
  for (const screen of root.querySelectorAll('.screen')) screen.hidden = true;
  for (const id of ['hud', 'touch', 'qa-badge', 'diagnostics', 'toast', 'pause-next', 'run-time']) {
    const element = root.querySelector('#' + id);
    if (element) element.hidden = true;
  }
  const loading = root.querySelector('#loading');
  if (loading) { loading.hidden = false; loading.removeAttribute('style'); }
  for (const id of ['diagnostics', 'toast', 'hint', 'chapter-list']) {
    const element = root.querySelector('#' + id);
    if (element) element.textContent = '';
  }
  for (const element of root.querySelectorAll('.held')) element.classList.remove('held');
  root.querySelector('#hint')?.classList.remove('urgent');
  root.querySelector('#toast')?.removeAttribute('data-kind');
  const progress = root.querySelector('#route-progress-fill');
  if (progress) progress.style.width = '0%';
  const timer = root.querySelector('#run-time');
  if (timer) timer.textContent = '0.00s';
  const turn = root.querySelector('[data-touch="flip"]');
  if (turn) {turn.textContent = 'TURN';turn.removeAttribute('data-combo');turn.setAttribute('aria-label','Turn through the shell');}
  for (const [id, label] of [['download-button', 'Download & play offline'], ['pause-download', 'Download offline copy']]) {
    const button = root.querySelector('#' + id);
    if (button) { button.disabled = false; button.removeAttribute('aria-busy'); button.textContent = label; }
  }
  for (const canvas of root.querySelectorAll('canvas')) {
    for (const attribute of ['width', 'height', 'style', 'data-engine']) canvas.removeAttribute(attribute);
  }
  for (const base of root.querySelectorAll('base')) base.remove();
  return root;
}

export function serializePortableDocument(source, save) {
  const element = source.documentElement || source;
  if (!isOfflineDocument(element)) throw new Error('The offline copy is not ready yet. Please try again shortly.');
  const copy = element.cloneNode(true);
  normalizePortableDocument(copy);
  for (const old of copy.querySelectorAll('#portable-save')) old.remove();
  const data = copy.ownerDocument.createElement('script');
  data.id = 'portable-save';
  data.type = 'application/json';
  data.textContent = scriptSafeJSON(portableSave(save));
  copy.querySelector('head').append(data);
  return '<!doctype html>\n' + copy.outerHTML;
}

/** Save the complete game, carrying only the player's progress and settings. */
export async function downloadGame(save) {
  let source = document;
  if (!isOfflineDocument(document)) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);
    try {
      const response = await fetch(new URL('./downloads/' + FILENAME, document.baseURI), {
        cache: 'no-cache', credentials: 'same-origin', signal: controller.signal,
      });
      if (!response.ok) throw new Error('The offline copy could not be downloaded. Please try again shortly.');
      source = new DOMParser().parseFromString(await response.text(), 'text/html');
      if (!isOfflineDocument(source)) throw new Error('The offline copy is not ready yet. Please try again shortly.');
    } finally { clearTimeout(timeout); }
  }
  const html = serializePortableDocument(source, save);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url; link.download = FILENAME; link.hidden = true;
  document.body.append(link);
  try { link.click(); }
  finally {
    link.remove();
    // Give the browser time to consume the Blob, including Safari's save flow.
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  return { filename: FILENAME, bytes: blob.size, portable: true };
}
