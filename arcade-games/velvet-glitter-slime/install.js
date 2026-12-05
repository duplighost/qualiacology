// Installation stays inside Settings. The game itself never interrupts play
// with a prompt: only the user's button press can open the browser's installer.
let installPrompt = null;
let installed = false;
const subscribers = new Set();
const emit = () => { for (const render of subscribers) render(); };

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    installPrompt = event;
    installed = false;
    emit();
  });
  window.addEventListener('appinstalled', () => {
    installPrompt = null;
    installed = true;
    emit();
  });
}

function isStandalone() {
  return installed || window.matchMedia?.('(display-mode: standalone)').matches ||
    window.matchMedia?.('(display-mode: fullscreen)').matches || navigator.standalone === true;
}
function isDownloaded() {
  return window.__VELVET_OFFLINE__ === true || ['file:', 'content:'].includes(location.protocol);
}
function manualInstructions() {
  const agent = navigator.userAgent || '';
  if (/iPhone|iPad|iPod/.test(agent) || (/Mac/.test(agent) && navigator.maxTouchPoints > 1)) {
    return 'Open this page in Safari. Tap Share, then Add to Home Screen.';
  }
  if (/Android/i.test(agent)) {
    return 'Open this page in Chrome. Open its menu, then choose Add to Home screen or Install app.';
  }
  return 'Open your browser menu and choose Install Velvet Garden or Add to Home screen. You can also keep the downloaded game file.';
}

export function setupInstall({
  button = document.getElementById('installButton'),
  download = document.getElementById('downloadButton'),
  note = document.getElementById('installNote')
} = {}) {
  let busy = false, requested = false, message = '';
  const say = text => { message = text; if (note) note.textContent = text; };
  const render = () => {
    const offline = isDownloaded(), standalone = isStandalone();
    if (button) {
      button.hidden = offline;
      button.disabled = busy || standalone || requested;
      button.textContent = standalone ? 'Installed' : requested ? 'Installation requested' : 'Install on phone';
    }
    if (download) {
      download.hidden = offline;
      if (!offline) {
        download.setAttribute('href', './downloads/velvet-garden.html');
        download.setAttribute('download', 'Velvet-Garden.html');
      } else download.removeAttribute('href');
    }
    if (!note) return;
    if (offline) note.textContent = 'Downloaded copy. Everything needed to play is inside this file.';
    else if (standalone) note.textContent = 'Installed on this device. You can keep a separate game file below.';
    else if (!message) note.textContent = 'Add a home-screen icon, or keep a copy of the game as one file.';
  };
  const onInstall = async () => {
    if (busy || requested || isDownloaded() || isStandalone()) return;
    const prompt = installPrompt;
    if (!prompt) { say(manualInstructions()); return; }
    // A BeforeInstallPromptEvent can be used once. Clear it before awaiting so
    // a second tap cannot try to reuse an in-flight event.
    installPrompt = null; busy = true; render();
    try {
      const result = await prompt.prompt();
      const choice = prompt.userChoice ? await prompt.userChoice : result;
      if (choice?.outcome === 'accepted') {
        requested = true;
        say('Installation requested. Your browser will add Velvet Garden to your apps.');
      } else {
        say('Installation dismissed. You can try the browser menu or download a copy below.');
      }
    } catch {
      say(manualInstructions());
    } finally {
      busy = false; render();
    }
  };
  const onDownload = () => {
    say('Downloading Velvet-Garden.html. Open the file in a browser with 3D graphics to play.');
  };
  const onAvailable = () => { requested = false; message = ''; render(); };
  button?.addEventListener('click', onInstall);
  download?.addEventListener('click', onDownload);
  subscribers.add(onAvailable);
  const display = window.matchMedia?.('(display-mode: standalone)');
  display?.addEventListener?.('change', render);
  render();
  return {
    refresh: render,
    dispose() {
      button?.removeEventListener('click', onInstall);
      download?.removeEventListener('click', onDownload);
      display?.removeEventListener?.('change', render);
      subscribers.delete(onAvailable);
    }
  };
}
