// Who can start which quest, and whether anybody still offers a quest that is finished.
// In the browser (tests/shot.cjs, "eval"):
//   const Q = await import('/tests/questGivers.js');
//   JSON.stringify(Q.startSites())          every place in every dialogue tree that starts a quest,
//                                            with the ways in and whether each way in is guarded
//   JSON.stringify(Q.offeredAfter('fence'))  with the quest finished (and then failed): every option
//                                            any villager or telephone line still shows that would
//                                            start it, walked from each tree's start node
//   JSON.stringify(Q.offeredAfterAll())      the same for every quest
import { G } from '/src/game.js';
import { DIALOGUES } from '/src/data/dialogues.js';
import { QUESTS } from '/src/data/quests.js';

const src = (f) => (typeof f === 'function' ? f.toString() : typeof f === 'string' ? f : '');
const STARTS = /(?:startQuest|\.start)\(\s*'([A-Za-z0-9]+)'/g;
const LOOPS = /for \(const \w+ of \[([^\]]*)\]\)[^;]*\.start\(/g;
// the quests a piece of code starts
function started(code) {
  const out = new Set();
  for (const m of code.matchAll(STARTS)) if (QUESTS[m[1]]) out.add(m[1]);
  for (const m of code.matchAll(LOOPS)) for (const q of m[1].matchAll(/'([A-Za-z0-9]+)'/g)) if (QUESTS[q[1]]) out.add(q[1]);
  return out;
}
// does a condition look at this quest's state?
function guards(code, q) {
  return new RegExp(`(done|active|quest|isDone|isActive|isFailed|stage|failed)\\(\\s*'${q}'|state\\.${q}\\b|state\\[\\s*'${q}'`).test(code);
}

// every start site with the conditions on the way in, up to `depth` steps back (for reading)
export function startSitesVerbose(depth = 3) {
  const out = [];
  for (const site of startSites()) {
    const T = DIALOGUES[site.tree], nodes = T.nodes || {};
    const lines = [];
    const back = (nid, d, pad) => {
      if (d > depth) return;
      if (T.start === nid) lines.push(`${pad}<= tree start`);
      if (typeof T.start === 'function' && src(T.start).includes(`'${nid}'`)) lines.push(`${pad}<= start(): ${src(T.start).replace(/\s+/g, ' ').slice(0, 300)}`);
      for (const [k, n] of Object.entries(nodes)) {
        if (n.next === nid) { lines.push(`${pad}<= ${k}.next`); back(k, d + 1, pad + '   '); }
        if (typeof n.redirect === 'function' && src(n.redirect).includes(`'${nid}'`)) { lines.push(`${pad}<= ${k}.redirect: ${src(n.redirect).replace(/\s+/g, ' ').slice(0, 200)}`); back(k, d + 1, pad + '   '); }
        for (const o of (Array.isArray(n.options) ? n.options : [])) {
          if (o.next === nid || o.fail === nid || (typeof o.next === 'function' && src(o.next).includes(`'${nid}'`))) {
            lines.push(`${pad}<= ${k}: «${String(typeof o.text === 'function' ? '[fn]' : o.text).slice(0, 50)}» cond: ${src(o.cond).replace(/\s+/g, ' ').slice(0, 220) || '-'}`);
            if (!guards(src(o.cond), site.quest)) back(k, d + 1, pad + '   ');
          }
        }
      }
    };
    if (site.by === 'node.action') back(site.node, 1, '  ');
    else {
      const o = (nodes[site.node].options || []).find((x) => site.by.includes(String(x.text).slice(0, 30)));
      lines.push(`  option cond: ${src(o?.cond).replace(/\s+/g, ' ').slice(0, 220) || '-'}`);
      back(site.node, 2, '     ');
    }
    out.push(`${site.quest} @ ${site.tree}.${site.node} [${site.by}]\n${lines.join('\n')}`);
  }
  return out;
}

export function startSites() {
  const out = [];
  for (const [tid, T] of Object.entries(DIALOGUES)) {
    const nodes = T.nodes || {};
    // every way into a node: [description, condition code]
    const ways = (nid) => {
      const w = [];
      if (T.start === nid) w.push(['start', '']);
      if (typeof T.start === 'function' && src(T.start).includes(`'${nid}'`)) w.push(['start()', src(T.start)]);
      for (const [k, n] of Object.entries(nodes)) {
        if (n.next === nid || (typeof n.next === 'function' && src(n.next).includes(`'${nid}'`))) w.push([`${k}.next`, '']);
        if (n.redirect === nid || (typeof n.redirect === 'function' && src(n.redirect).includes(`'${nid}'`))) w.push([`${k}.redirect`, src(n.redirect)]);
        const opts = Array.isArray(n.options) ? n.options : [];
        for (const o of opts) {
          if (o.next === nid || o.fail === nid || (typeof o.next === 'function' && src(o.next).includes(`'${nid}'`))) w.push([`${k}: «${String(typeof o.text === 'function' ? '[fn]' : o.text).slice(0, 60)}»`, src(o.cond) + ' ' + src(o.next)]);
        }
        if (typeof n.options === 'function' && src(n.options).includes(`'${nid}'`)) w.push([`${k}.options()`, src(n.options)]);
      }
      return w;
    };
    for (const [nid, n] of Object.entries(nodes)) {
      for (const q of started(src(n.action))) {
        out.push({ tree: tid, node: nid, quest: q, by: 'node.action', guardedInAction: guards(src(n.action), q), ways: ways(nid).map(([d, c]) => ({ way: d, guarded: guards(c, q) })) });
      }
      const opts = Array.isArray(n.options) ? n.options : [];
      for (const o of opts) {
        for (const q of started(src(o.action))) out.push({ tree: tid, node: nid, quest: q, by: `option «${String(typeof o.text === 'function' ? '[fn]' : o.text).slice(0, 60)}»`, guardedInAction: guards(src(o.action), q), ways: [{ way: 'the option itself', guarded: guards(src(o.cond), q) }] });
      }
    }
  }
  return out;
}

// ------------------------------------------------------------ walking the trees in a given state
function ctxFor(tid) {
  const npc = G.npcs.find((n) => n.dialogue === tid) || { id: tid, dialogue: tid, def: {}, st: {}, cell: G.cells.get('exterior'), pos: G.player.pos.clone(), slot: {} };
  return { npc, c: G.dialogue.makeCtx(npc) };
}
function safe(f, c, dflt) { try { return f(c); } catch (e) { return dflt; } }

// every option shown, from every tree's start node, in the current state:
//   [{tree, node, text, next, starts:[…], incidental:[…]}]
// `starts`: the quests the option offers. `incidental`: quests an option about something else
// starts on the side, behind a check of their own state, so only if they were never taken
// (telling Floarea about Iuga also starts the Battle and the cooking lessons, if not yet begun).
export function reachable() {
  const out = [];
  for (const [tid, T] of Object.entries(DIALOGUES)) {
    const { c } = ctxFor(tid);
    const nodes = T.nodes || {};
    const first = typeof T.start === 'function' ? safe(T.start, c, 'hub') : T.start || 'hub';
    const seen = new Set();
    const queue = [first];
    while (queue.length) {
      const nid = queue.shift();
      if (!nid || seen.has(nid) || !nodes[nid]) continue;
      seen.add(nid);
      const n = nodes[nid];
      if (n.redirect) { const r = typeof n.redirect === 'function' ? safe(n.redirect, c, null) : n.redirect; if (r) { queue.push(r); continue; } }
      if (n.next) { queue.push(typeof n.next === 'function' ? safe(n.next, c, null) : n.next); continue; }
      const opts = typeof n.options === 'function' ? safe(n.options, c, []) : n.options || [];
      for (const o of opts) {
        if (o.cond && !safe(o.cond, c, false)) continue;
        const nxt = typeof o.next === 'function' ? safe(o.next, c, null) : o.next;
        const tgt = nodes[nxt];
        let acts = src(o.action) + '\n' + (tgt ? src(tgt.action) : '');
        // a redirect node: where it would send you
        if (tgt?.redirect) { const r = typeof tgt.redirect === 'function' ? safe(tgt.redirect, c, null) : tgt.redirect; if (nodes[r]) acts += '\n' + src(nodes[r].action); }
        const all = [...started(acts)];
        const cond = src(o.cond);
        // shown for a reason of its own (a condition that does not look at the quest), and the
        // start itself checked: a side-start. Without a condition of its own it is a pitch.
        const incidental = all.filter((q) => cond && !guards(cond, q) && guards(acts, q));
        out.push({ tree: tid, node: nid, text: String(typeof o.text === 'function' ? safe(o.text, c, '[fn]') : o.text).slice(0, 90), next: nxt, starts: all.filter((q) => !incidental.includes(q)), incidental });
        if (nxt) queue.push(nxt);
        if (o.fail) queue.push(o.fail);
      }
    }
  }
  return out;
}

// the quest finished, then failed: who still offers to start it?
// (`incidental`: options about something else, on show, that would have started it on the side
// had it never been taken; listed for reading, they start nothing)
export function offeredAfter(q) {
  const Q = G.quests;
  const saved = Q.state[q], flags = structuredClone(G.flags);
  const res = {}, inc = new Set();
  const fmt = (o) => `${o.tree}.${o.node}: «${o.text}»`;
  for (const how of ['done', 'failed']) {
    Q.state[q] = { stage: 100, done: true, failed: how === 'failed', log: [10, 100], order: 0 };
    const r = reachable();
    res[how] = r.filter((o) => o.starts.includes(q)).map(fmt);
    for (const o of r) if (o.incidental.includes(q)) inc.add(fmt(o));
  }
  if (inc.size) res.incidental = [...inc];
  if (saved) Q.state[q] = saved; else delete Q.state[q];
  for (const k of Object.keys(G.flags)) delete G.flags[k];
  Object.assign(G.flags, flags);
  return res;
}
// every quest something still offers after it is finished or failed (empty is right)
export function offeredAfterAll() {
  const out = {};
  for (const q of Object.keys(QUESTS)) {
    const r = offeredAfter(q);
    if (r.done.length || r.failed.length) out[q] = { done: r.done, failed: r.failed };
  }
  return out;
}
// for reading: the side-starts on show in the current state, per quest
export function incidentalAfterAll() {
  const out = {};
  for (const q of Object.keys(QUESTS)) {
    const r = offeredAfter(q);
    if (r.incidental) out[q] = r.incidental;
  }
  return out;
}

// for reading: each quest's givers, what each giver's hub says (code), and their barks
export function giversReport() {
  const by = {};
  for (const s of startSites()) (by[s.quest] ||= new Set()).add(s.tree);
  const out = [];
  for (const q of Object.keys(QUESTS)) {
    const trees = [...(by[q] || [])];
    const lines = [`### ${q} — ${QUESTS[q].title} (${QUESTS[q].kind}) — givers: ${trees.join(', ') || '(none in dialogue)'}`];
    for (const t of trees) {
      const T = DIALOGUES[t];
      const hub = T.nodes.hub;
      const npc = G.npcs.find((n) => n.dialogue === t);
      lines.push(`  [${t}] start: ${src(T.start).replace(/\s+/g, ' ').slice(0, 160)}`);
      if (hub) lines.push(`  [${t}] hub.text: ${(typeof hub.text === 'function' ? src(hub.text) : JSON.stringify(hub.text)).replace(/\s+/g, ' ').slice(0, 400)}`);
      if (npc) lines.push(`  [${t}] title: ${npc.title} | barks: ${JSON.stringify(npc.barks).slice(0, 300)}`);
    }
    out.push(lines.join('\n'));
  }
  return out.join('\n\n');
}

// in the current state: every option on show that would start a quest already in the journal
// (running, finished or failed) — a pitch for something the player has already taken on
export function stalePitches() {
  const Q = G.quests, st = (q) => (Q.isFailed(q) ? 'failed' : Q.isDone(q) ? 'done' : 'active');
  return reachable()
    .filter((o) => o.starts.some((q) => Q.state[q]))
    .map((o) => `${o.tree}.${o.node}: «${o.text}» → ${o.starts.filter((q) => Q.state[q]).map((q) => `${q} (${st(q)})`).join(', ')}`);
}
