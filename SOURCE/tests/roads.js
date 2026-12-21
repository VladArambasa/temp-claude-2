// The roads of 1.1.0: does every villager have a part on every road? A part is an option tagged with
// one of the road's quests (or one of the quests every road has) in the villager's own dialogue tree
// — for a tree several villagers share, an option without `who` counts for all of them — or a place in
// a quest's `cast` (the ones who are in its evening, or are its target, without a line of their own).
// In the browser (tests/shot.cjs, "eval"):
//   const R = await import('/tests/roads.js'); JSON.stringify(R.coverage())
import { DIALOGUES } from '/src/data/dialogues.js';
import { QUESTS } from '/src/data/quests.js';
import { NPCS } from '/src/data/npcs.js';
import { SERVICE_NPCS } from '/src/data/npcsServices.js';
import { ROADS, NEUTRAL_QUESTS, roadQuests, CHAIR_IDS } from '/src/data/roads.js';

// the people of the valley: everybody but the crews who come when you telephone, and the hospital
export function villagers() {
  const away = new Set(SERVICE_NPCS.map((n) => n.id));
  return NPCS.filter((n) => !away.has(n.id)).map((n) => ({ id: n.id, tree: n.dialogue || n.id }));
}

// every option of every node of a tree (with its node), the ones in arrays
function optionsOf(T) {
  const out = [];
  for (const [k, node] of Object.entries(T?.nodes || {})) if (Array.isArray(node.options)) for (const o of node.options) out.push({ node: k, o });
  return out;
}

export function coverage() {
  const V = villagers();
  const res = {};
  for (const r of Object.keys(ROADS)) {
    const qs = new Set([...roadQuests(r), ...NEUTRAL_QUESTS]);
    const talk = {}, cast = {};
    for (const v of V) {
      for (const { o } of optionsOf(DIALOGUES[v.tree])) {
        if (!o.q || !qs.has(o.q)) continue;
        if (o.who && !o.who.includes(v.id)) continue;
        (talk[v.id] = talk[v.id] || new Set()).add(o.q);
      }
    }
    for (const q of qs) for (const id of QUESTS[q]?.cast || []) (cast[id] = cast[id] || new Set()).add(q);
    const missing = V.filter((v) => !talk[v.id] && !cast[v.id]).map((v) => v.id);
    const castOnly = V.filter((v) => !talk[v.id] && cast[v.id]).map((v) => `${v.id} (${[...cast[v.id]].join(', ')})`);
    // the chairs: each has a quest, and each quest has its two ways and three epilogues
    const chairs = CHAIR_IDS.map((k) => {
      const q = ROADS[r].chairs[k], d = QUESTS[q];
      const bad = [];
      if (!d) bad.push('no quest');
      else {
        if (!d.outcomes?.A || !d.outcomes?.B) bad.push('outcomes');
        if (!d.epilogue?.A || !d.epilogue?.B || !d.epilogue?.none) bad.push('epilogue');
        if (d.road !== r) bad.push('road');
        if (d.chair !== k) bad.push('chair');
      }
      return bad.length ? `${k}:${q}: ${bad.join(', ')}` : null;
    }).filter(Boolean);
    res[r] = {
      villagers: V.length, talking: Object.keys(talk).length, castOnly, missing, chairs,
      perQuest: [...qs].map((q) => [q, V.filter((v) => talk[v.id]?.has(q)).length + '+' + (QUESTS[q]?.cast || []).length]),
    };
  }
  return res;
}
