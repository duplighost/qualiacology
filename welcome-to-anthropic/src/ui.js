// What's on the glass: captions, the dot, one word about what a click would do, the title, the pause, the end.
import { G } from './g.js';
const $ = (s) => document.querySelector(s);
export class UI {
  constructor() { this.cap = $('#cap'); this.cueE = $('#cue'); this.dot = $('#dot'); this.lines = []; this.menu = null; this.last = ''; }
  caption(text, s, dist = 0, who = 'Claude') {
    if (!G.captions) return; const e = document.createElement('div'); e.className = 'line'; e.innerHTML = '<b></b><span></span>'; e.firstChild.textContent = who; e.lastChild.textContent = text; const far = Math.min(1, Math.max(0, (dist - 7) / 16)); e.style.opacity = 0; this.cap.appendChild(e); requestAnimationFrame(() => { e.style.opacity = 'var(--legibility, ' + (1 - far * .55) + ')'; }); const q = { e, t: G.time + Math.max(1.3, s) }; this.lines.push(q); while (this.lines.length > 4) this.drop(this.lines.shift()); return q;
  }
  // Leave a little time to read after the sound stops, unless the next line has begun.
  spoken(q,text,s,dist) {
    for(let i=this.lines.length-1;i>=0;i--){
      const old=this.lines[i];
      if(old.voice?.over) { old.e.remove(); this.lines.splice(i,1); }
    }
    q.cap=this.caption(text,s,dist);
    if(q.cap)q.cap.voice=q;
  }
  // words of your own: a thought, a note read
  note(text, s = 3) { const e = document.createElement('div'); e.className = 'line mine'; e.textContent = text; this.cap.appendChild(e); requestAnimationFrame(() => { e.style.opacity = 1; }); this.lines.push({ e, t: G.time + s }); }
  drop(q) { q.e.style.opacity = 0; setTimeout(() => q.e.remove(), 260); }
  cue(w, person = false) { if (w === this.last && this.person===person) return; this.last = w; this.person=person; this.cueE.classList.toggle('person',person); this.cueE.textContent = w || ''; this.cueE.classList.toggle('on', !!w); this.dot.classList.toggle('on', !!w); }
  tick() { const up = !!G.talk?.open; const phone=!!(G.hands?.ph.want || G.hands?.ph.k>.26); if(phone!==this.handset){this.handset=phone;this.cap.classList.toggle('handset',phone);} if (up !== this.up) { this.up = up; this.cap.classList.toggle('aside', up); } while (this.lines.length && this.lines[0].t <= G.time) this.drop(this.lines.shift()); for (let i = this.lines.length - 1; i > 0; i--) if (this.lines[i].t <= G.time) this.drop(this.lines.splice(i, 1)[0]); }
  clear() { for (const q of this.lines) q.e.remove(); this.lines = []; }
  show(id, on = true) { $('#' + id).classList.toggle('on', on); }
}
