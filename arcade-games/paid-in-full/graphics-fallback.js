(function () {
  'use strict';
  var script = document.currentScript;
  var title = script && script.dataset.title || 'This game';
  var cover = script && script.dataset.cover || '';
  var shown = false;

  function graphicsUnavailable(error) {
    var message = String(error && error.message || error || '');
    return /error creating webgl context|(?:webgl|graphics)\s*2?\s*context\s*(?:cannot|could not|can't|failed|is unavailable)|webgl\s*2?\s*(?:is )?(?:unavailable|disabled|not supported)/i.test(message);
  }

  function showFailure(error) {
    if (shown || !graphicsUnavailable(error)) return;
    shown = true;
    function mount() {
      document.documentElement.dataset.arcadeStartup = 'graphics-unavailable';
      var panel = document.createElement('main');
      panel.id = 'arcade-graphics-unavailable';
      panel.setAttribute('role', 'alert');
      panel.style.cssText = 'position:fixed;inset:0;z-index:2147483647;display:grid;place-items:center;overflow:auto;padding:28px;box-sizing:border-box;background:#080a0f;color:#f3ead7;font-family:system-ui,sans-serif;';
      var content = document.createElement('section');
      content.style.cssText = 'width:min(100%,680px);text-align:center;padding:20px 0;';
      if (cover) {
        var image = document.createElement('img');
        image.src = cover;
        image.alt = title + ' — supplied cover artwork';
        image.style.cssText = 'display:block;width:100%;height:auto;max-height:38vh;object-fit:contain;border-radius:12px;margin:0 auto 24px;';
        content.appendChild(image);
      }
      var name = document.createElement('p');
      name.textContent = title;
      name.style.cssText = 'margin:0 0 10px;color:#e4c36a;font-size:15px;letter-spacing:.08em;';
      var heading = document.createElement('h1');
      heading.textContent = 'Graphics unavailable';
      heading.style.cssText = 'margin:0 0 16px;font-size:clamp(28px,5vw,40px);line-height:1.1;';
      var explanation = document.createElement('p');
      explanation.textContent = "This browser couldn't create the WebGL graphics context this game needs. Open the game in a browser with graphics acceleration available, or reload after enabling it.";
      explanation.style.cssText = 'margin:0 auto 24px;max-width:54ch;font-size:17px;line-height:1.6;color:#d2c9b8;';
      var reload = document.createElement('button');
      reload.type = 'button';
      reload.textContent = 'Reload game';
      reload.style.cssText = 'border:1px solid #e4c36a;border-radius:8px;background:#e4c36a;color:#111219;padding:12px 22px;font:600 16px system-ui,sans-serif;cursor:pointer;';
      reload.addEventListener('click', function () { window.location.reload(); });
      content.append(name, heading, explanation, reload);
      panel.appendChild(content);
      document.body.appendChild(panel);
    }
    if (document.body) mount();
    else document.addEventListener('DOMContentLoaded', mount, { once: true });
  }

  // Observe actual startup failure; do not probe or reserve a second GPU context.
  // Keep the original error visible in the browser's diagnostics.
  window.addEventListener('unhandledrejection', function (event) { showFailure(event.reason); });
  window.addEventListener('error', function (event) { showFailure(event.error || event.message); });
})();
