/* MenuControls owns focus/navigation only; it never changes game mode.
 * const menus = new MenuControls();
 * Every frame: menus.update(standardGamepad, activePanelOrNull,
 *   { trapFocus: isModal, onBack: () => closeCurrentMenu() });
 * Pass null during riding, even if no pad is connected, to clear active state.
 * update() returns whether a menu owns controller input, including held menu
 * input until release on exit. Pass null to gameplay polling while true;
 * leave existing Start/Escape logic. Keyboard gameplay is not intercepted.
 * dispose() removes listeners. Held buttons never activate a newly opened menu.
 */
export class MenuControls {
  constructor(doc = document) {
    this.doc = doc; this.panel = null; this.trapFocus = false; this.previous = []; this.blocked = false;
    this.onKey = e => {
      this.doc.documentElement.classList.remove('menu-gamepad');
      if (e.key !== 'Tab' || !this.trapFocus || !this.visible(this.panel)) return;
      const items = this.controls(), index = items.indexOf(this.doc.activeElement);
      if (!items.length) { e.preventDefault(); return; }
      if (index < 0 || (e.shiftKey ? index === 0 : index === items.length - 1)) {
        e.preventDefault(); this.focus(items[e.shiftKey ? items.length - 1 : 0]);
      }
    };
    this.onPointer = () => this.doc.documentElement.classList.remove('menu-gamepad');
    doc.addEventListener('keydown', this.onKey);
    doc.addEventListener('pointerdown', this.onPointer);
  }
  visible(el) { return !!el?.isConnected && el.getClientRects().length > 0; }
  controls() {
    return Array.from(this.panel?.querySelectorAll('button,a[href],input,select,textarea,[tabindex]') || [])
      .filter(el => el.tabIndex >= 0 && !el.matches(':disabled,[aria-disabled="true"]') &&
        !el.closest('[inert]') && this.visible(el));
  }
  focus(el, gamepad = false) {
    if (!el) return;
    if (gamepad) this.doc.documentElement.classList.add('menu-gamepad');
    el.focus({ preventScroll: true });
    el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  adjust(el, direction) {
    if (!el) return false;
    const old = el.value;
    if (el.matches('input[type="range"]')) {
      const min = Number(el.min || 0), max = Number(el.max || 100);
      const step = el.step === 'any' ? (max - min) / 100 : Number(el.step || 1);
      el.value = String(Math.max(min, Math.min(max, Number((Number(old) + direction * step).toPrecision(12)))));
    } else if (el.matches('select')) {
      const choices = Array.from(el.options).filter(o => !o.disabled && !o.parentElement?.disabled);
      const index = choices.indexOf(el.options[el.selectedIndex]);
      const next = choices[Math.max(0, Math.min(choices.length - 1, index + direction))];
      if (next) el.value = next.value;
    } else return false;
    if (el.value !== old) {
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }
    return true;
  }
  update(gamepad, panel, { trapFocus = false, onBack = null } = {}) {
    const gp = gamepad?.mapping === 'standard' && gamepad.connected !== false ? gamepad : null;
    const pressed = n => !!gp?.buttons[n]?.pressed;
    const state = [pressed(0), pressed(1), pressed(12) || (gp?.axes[1] || 0) < -.55,
      pressed(13) || (gp?.axes[1] || 0) > .55, pressed(14) || (gp?.axes[0] || 0) < -.55,
      pressed(15) || (gp?.axes[0] || 0) > .55];
    const edges = state.map((held, i) => held && !this.previous[i]); this.previous = state;
    panel = this.visible(panel) ? panel : null;
    const changed = panel !== this.panel; this.panel = panel; this.trapFocus = !!panel && trapFocus;
    if (!panel) {
      this.doc.documentElement.classList.remove('menu-gamepad');
      this.blocked = this.blocked && state.some(Boolean); return this.blocked;
    }
    this.blocked = state.some(Boolean);
    if (changed) {
      if (!panel.contains(this.doc.activeElement)) this.focus(this.controls()[0], !!gp);
      return true;
    }
    if (edges[1]) { onBack?.(); return true; }
    const items = this.controls(); if (!items.length) return true;
    let index = items.indexOf(this.doc.activeElement);
    const move = direction => {
      index = index < 0 ? (direction > 0 ? 0 : items.length - 1) : (index + direction + items.length) % items.length;
      this.focus(items[index], true);
    };
    if (edges[2] || edges[3]) move(edges[2] ? -1 : 1);
    else if (edges[4] || edges[5]) {
      const direction = edges[4] ? -1 : 1;
      if (this.adjust(items[index], direction)) this.focus(items[index], true); else move(direction);
    } else if (edges[0]) {
      if (index < 0) { this.focus(items[0], true); return true; }
      const el = items[index]; this.focus(el, true);
      if (el.matches('button,a[href],input[type="checkbox"],input[type="radio"],[role="button"]')) el.click();
    }
    return true;
  }
  dispose() {
    this.doc.removeEventListener('keydown', this.onKey);
    this.doc.removeEventListener('pointerdown', this.onPointer);
    this.doc.documentElement.classList.remove('menu-gamepad');
    this.panel = null; this.previous = []; this.trapFocus = false; this.blocked = false;
  }
}
