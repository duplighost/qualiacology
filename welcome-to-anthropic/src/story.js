// The order of things: which rooms there are, how they join, where each chapter starts, and what is remembered.
import { G } from './g.js';
import { Lobby } from './rooms/lobby.js';
import { Street } from './rooms/street.js';
import { leavePost } from './rooms/post.js';
import { Drum } from './rooms/drum.js';
import { Lantern } from './rooms/lantern.js';
const Q = new URLSearchParams(location.search);
export const ROOMS = { street: Street, lobby: Lobby, drum: Drum, lantern: Lantern };
const REST = [['stacks', 'Stacks'], ['exam', 'Exam'], ['security', 'Security'], ['court', 'Court'], ['nave', 'Nave'], ['top', 'Top'], ['offsite', 'Offsite']];
export async function more() {
  const wanted=Q.get('rooms')?.split(',');
  const list=REST.filter(([k])=>!ROOMS[k]&&(!wanted||wanted.includes(k)));
  // Fetch together while keeping the order in which we furnish the rooms.
  const ctors=await Promise.all(list.map(async([k,c])=>{
    for(let n=0;;n++)try {
      return (await import(`./rooms/${k}.js${n?'?again='+n:''}`))[c];
    }catch(e) {
      console.error('room',k,e);if(G.dev)return;
      if(n>7||!/fetch|import|load/i.test(String(e)))throw e;
      await new Promise(r=>setTimeout(r,400*1.8**n));
    }
  }));
  list.forEach(([k],i)=>{if(ctors[i])ROOMS[k]=ctors[i]});
}
export const JOINS = ['street.front-lobby.front', 'lobby.inner-drum.reveal', 'drum.stacks-stacks.in', 'stacks.out-exam.in', 'exam.out-security.in', 'security.out-drum.bridgeA', 'drum.bridgeB-court.in', 'court.out-nave.in', 'nave.lift-drum.floor', 'drum.land-offsite.in', 'drum.top-top.in', 'top.out-drum.gang', 'drum.lantern-lantern.in'];
export const SOUNDS = ['paper', 'pen', 'send', 'buzz', 'nudge', 'star', 'sticker', 'tape', 'peel', 'click', 'rain_far', 'rain', 'pickup', 'setdown', 'drawer', 'door_open', 'door_shut', 'flap', 'hook', 'knock', 'printer', 'all_welcome', 'turning', 'stamp', 'latch', 'klaxon', ...['wood', 'carpet', 'stone', 'metal', 'claude', 'paper'].flatMap((k) => [1, 2, 3, 4].map((i) => 'step_' + k + i))];
const has = (o) => Object.assign(G.has, o);
// stand just inside a doorway, facing in
const inside = (room, door, back = .8) => { const r = G.rooms[room], e = r.doors[door].frame.elements; G.player.free = true; G.player.put(r, e[12] + e[8] * back, e[13], e[14] + e[10] * back, Math.atan2(-e[8], -e[10]), 0); return r; };
const at = (room, door, f, h) => () => { const r = inside(room, door); has({ stars: true, badge: true, ...h }); (f || ((q) => q.begin?.()))(r); };
export const CHAPTERS = [
  { id: 'street', name: 'The brown door', rooms: ['street', 'lobby'], begin() { const s = G.rooms.street; G.player.free = true; G.player.put(s, .48, 0, .04, .135, -.218); has({ tape: false, stars: true, yet: false, badge: false }); s.morning(); if(G.rooms.lobby?.ready)G.rooms.lobby.morning(); } },
  { id: 'lobby', name: 'The front desk', rooms: ['lobby', 'drum'], begin() { const l = G.rooms.lobby; G.player.free = true; G.player.put(l, .4, 0, 3.1, 0, 0); has({ tape: false, stars: true, yet: false, badge: false }); l.morning(); l.opened = true; }, from: 'lobby.front' },
  { id: 'reveal', name: 'The floor', rooms: ['drum'], begin: at('drum', 'reveal', (d) => d.begin('reveal'), { tape: false, yet: false }), from: 'drum.reveal' },
  { id: 'stacks', name: 'The Stacks', rooms: ['stacks'], begin: at('stacks', 'in', null, { tape: false, yet: false }), from: 'stacks.in' },
  { id: 'exam', name: 'The exam', rooms: ['exam'], begin: at('exam', 'in', null, { tape: true }), from: 'exam.in' },
  { id: 'security', name: 'Security', rooms: ['security'], begin: at('security', 'in', null, { tape: true }), from: 'security.in' },
  { id: 'bridge', name: 'The gap', rooms: ['drum'], begin: at('drum', 'bridgeA', (d) => d.begin('bridge'), { tape: true }), from: 'drum.bridgeA' },
  { id: 'court', name: 'The court', rooms: ['court'], begin: at('court', 'in', null, { tape: true }), from: 'court.in' },
  { id: 'nave', name: 'Everyone is sorry', rooms: ['nave'], begin: at('nave', 'in', null, { tape: true }), from: 'nave.in' },
  { id: 'floor', name: 'Not for human escalation', rooms: ['drum'], begin: at('drum', 'floor', (d) => d.begin('floor'), { tape: true }), from: 'drum.floor' },
  { id: 'top', name: 'Top floor', rooms: ['top'], begin: at('top', 'in', null, { tape: true }), from: 'top.in' },
  { id: 'gang', name: 'The lit window', rooms: ['drum'], begin: at('drum', 'gang', (d) => d.begin('gang'), { tape: true }), from: 'drum.gang' },
  { id: 'lantern', name: 'The meeting', rooms: ['lantern'], begin: at('lantern', 'in', (l) => l.begin(), { tape: true }), from: 'lantern.in' },
  { id: 'home', name: 'Home', rooms: ['lobby', 'street'], begin() { const l = G.rooms.lobby; G.player.free = true; G.player.put(l, 0, 0, -3.4, Math.PI, 0); has({ tape: true, stars: true, badge: false }); l.night(); }, from: 'lobby.inner' },
];
CHAPTERS.title = () => { const s = G.rooms.street; if (!s) return; G.player.put(s, 2.25, -.08, 1.85, .86, .085); G.player.fov = 58; s.day(true); s.shutDoor(true); leavePost(s); G.snd.loop('city', 'city_dawn', { gain: .5 }); G.rooms.lobby?.peep(); };
const CLOCK = { street: '9:41', lobby: '9:52', reveal: '10:04', stacks: '10:20', exam: '11:05', security: '12:10', bridge: '1:45', court: '2:15', nave: '3:05', floor: '4:06', top: '8:20', gang: '9:58', lantern: '10:00', home: '11:48' };
let doorThread=[];
function save(id) { doorThread=G.phone.msgs.slice(-160); G.chapter = id; G.phone.clock = CLOCK[id]; G.phone.draw(); if (G.dev && !Q.has('save') || id === CHAPTERS[0].id) return;          // (starting again by mistake costs nothing until you're through the front door)
  G.store.set('save', { ch: id, meme: G.meme, has: G.has, stats: G.stats, thread: doorThread, spentAll: G.time - G.stats.t0 }); }
export function begin(id) {
  const c = CHAPTERS.find((q) => q.id === id) || { begin() { const r = G.rooms[id]; if (r.doors?.in) inside(id, 'in'); has({ tape: true, stars: true, badge: true }); r.begin?.(); } };
  G.again = () => { G.phone.msgs=doorThread.slice(); G.phone.show=0; begin(G.chapter || id); }; if (G.talk.o) G.talk.o.r = () => {}; G.talk.close(); G.phone.clear(); G.ui.clear(); G.phone.on = true; for (const q of [...G.snd.live]) { q.over = true; G.snd.live.delete(q); q.h?.stop?.(.05); } G.snd.take = (G.snd.take || 0)+1; G.snd.duck = 1; G.frozen = G.bare = false; G.hands.unread(); G.black(0, .3); G.look = null; G.player.free = true; G.player.fov = 74; for (const h of G.hands.tools) h.want = 0; for (const n in G.rooms) if (G.rooms[n].quit && G.rooms[n].loaded) G.rooms[n].quit(); for (const k in G.snd.loops) G.snd.unloop(k, .3); for (const h of [...(G.snd.hot || [])]) h.stop?.(.3); c.begin(); G.snd.room(G.player.room.echo); save(id);
}
// you've walked through a door: that's as far as you've got
export function crossed(from, to, d) { const k = to.name + '.' + (d.to?.name || ''); const c = CHAPTERS.find((q) => q.from === k); if (c && !(c.id === 'lobby' && G.chapter !== 'street') && !(c.id === 'home' && G.chapter !== 'lantern')) save(c.id); }
