// Every dialogue tree of every villager: links between nodes, and every node shown (three
// times, for the random lines) without blanks, "undefined" or exceptions. In the browser:
//   const D = await import('/tests/dialogues.js'); JSON.stringify(D.checkDialogues())
import { G } from '/src/game.js';
import { DIALOGUES } from '/src/data/dialogues.js';

export function checkDialogues(ids = null) {
  const errs = [];
  let nNodes = 0, nTexts = 0;
  const seen = new Set();
  const npcs = (ids ? ids.map((id) => G.npcById(id)) : G.npcs).filter(Boolean);
  for (const n of npcs) {
    const tree = n.dialogue;
    const T = DIALOGUES[tree];
    if (!T) { if (!n.def.fallbackLine) errs.push(`${n.id}: no tree "${tree}" and no fallback line`); continue; }
    const key = tree + ':' + n.id;
    if (seen.has(key)) continue;
    seen.add(key);
    for (const [k, node] of Object.entries(T.nodes)) {
      if (typeof node.next === 'string' && !T.nodes[node.next]) errs.push(`${tree}.${k} next→${node.next}`);
      if (typeof node.redirect === 'string' && !T.nodes[node.redirect]) errs.push(`${tree}.${k} redirect→${node.redirect}`);
      if (Array.isArray(node.options)) for (const o of node.options) if (typeof o.next === 'string' && !T.nodes[o.next]) errs.push(`${tree}.${k} option→${o.next}`);
    }
    if (typeof T.start === 'string' && !T.nodes[T.start]) errs.push(`${tree} start→${T.start}`);
    if (!T.nodes.bye && Object.values(T.nodes).some((x) => x.hub)) errs.push(`${tree}: a hub but no bye`);
    for (const k of Object.keys(T.nodes)) {
      for (let rep = 0; rep < 3; rep++) {
        try {
          G.dialogue.start(n, k);
          if (G.dialogue.npc) {
            nTexts++;
            const t = document.querySelector('.panel.dialogue .text')?.innerText || '';
            if (!t.trim() || /undefined|NaN|\[object/.test(t)) errs.push(`${tree}.${k} (${n.id}) text: ${JSON.stringify(t).slice(0, 80)}`);
            const opts = [...document.querySelectorAll('.panel.dialogue .opt')].map((o) => o.innerText);
            if (!opts.length) errs.push(`${tree}.${k} (${n.id}): no options`);
            for (const o of opts) if (/undefined|NaN|\[object/.test(o)) errs.push(`${tree}.${k} (${n.id}) option: ${o}`);
          }
          G.dialogue.end();
        } catch (e) {
          errs.push(`${tree}.${k} (${n.id}) THROWS ${e.message}`);
          try { G.dialogue.end(); } catch (_) { /* already closed */ }
        }
      }
      nNodes++;
    }
  }
  return { nNodes, nTexts, errs: [...new Set(errs)] };
}
