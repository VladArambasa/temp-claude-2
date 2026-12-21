// Where you stand in Borcanu. Seven factions keep a score of you (from -100, «never again», to
// 100, «one of ours»); the Liga Anti-Roșie keeps no score: its allegiance is won, or lost for
// good. Beside them, how deep you are in the pocket of the Pătlăgeni and of Mădălina Iuga
// (corruption, 0–150), and which side you have sworn to: the PNM, or the tomato.
// Everything lives in G.flags (fac, coruptie, side, liga), so a save needs nothing new.
//
// The two things that count it all: the jury of the Great Boiling (under the Statute of 1931,
// one elder for each faction), and the mayoral election that follows it, where every faction is a
// block of voters and a share of them follows its opinion of you.
import { G } from '../game.js';
import { events } from '../engine/events.js';

export const FACTIONS = [
  { id: 'biserica', name: 'The Church', ro: 'Biserica', voters: 70, juror: 'haralambie', jurorName: 'Părintele Haralambie',
    who: 'The parish of Borcanu de Jos: Părintele Haralambie, the enoriași, the Cutia Milei and the grandmothers of the front pews.' },
  { id: 'manastire', name: 'The Monastery', ro: 'Mănăstirea', voters: 14, juror: 'borcan', jurorName: 'Părintele Borcan',
    who: 'The Order of the Sacred Borcan, on its hill to the west: Father Borcan, Brother Paftenie, Brother Chiril.' },
  { id: 'ceaunari', name: 'The Ceaunari', ro: 'Ceaunarii', voters: 26, juror: 'aurel', jurorName: 'Meșterul Aurel',
    who: 'The clan of the pot-makers, at their fire on the road to the monastery: Meșterul Aurel, Nelu, Fănel, Moș Iancu and Turbo.' },
  { id: 'fasolari', name: 'The Fasolari', ro: 'Fasolarii', voters: 44, juror: 'fasolar', jurorName: 'Teofil Fasolescu',
    who: 'The Bean Zacuscari of the western tower: Teofil Fasolescu, his bats and his iahnie.' },
  { id: 'ciupercari', name: 'The Ciupercari', ro: 'Ciupercarii', voters: 44, juror: 'hribu', jurorName: 'Nea Hribu',
    who: 'The Mushroom Zacuscari of the eastern tower: Nea Hribu and his oak.' },
  { id: 'cepari', name: 'The Onionites', ro: 'Frăția Cepei', voters: 18, juror: 'ceapa', jurorName: 'Dr. Ceapă',
    who: 'The Brotherhood of the Onion, in the cellar under Dr. Ceapă\'s tower, every Thursday at midnight: Dr. Ceapă, Nea Gică, Moș Pantelimon, Baba Veta.' },
  { id: 'mesteri', name: 'The Meșteri', ro: 'Meșterii', voters: 32, juror: 'marsia', jurorName: 'Mărsia',
    who: 'The craftsmen of the valley: Cip-Cip the builder, Mărsia the welder, Costel, who repairs anything with wire.' },
];
export const FACTION_BY_ID = Object.fromEntries(FACTIONS.map((f) => [f.id, f]));

// the rest of the electorate
export const LIGA_VOTERS = 40;        // the Liga Anti-Roșie: all of them, or none of them
export const SATUL_VOTERS = 120;      // everybody else: the grandmothers, the neighbours, Borcanu de Sus
export const PLM_LOYAL = 60;          // the Pătlăgeni, their cousins, their godchildren and the Șapca's staff
export const DEAD_VOTERS = 140;       // the cemetery, which has voted PLM since 1990

export const TIERS = [
  { min: 50, name: 'Allied', ro: 'Aliat', cls: 'allied' },
  { min: 20, name: 'Friendly', ro: 'Prieten', cls: 'friendly' },
  { min: -9, name: 'Neutral', ro: 'Neutru', cls: 'neutral' },
  { min: -29, name: 'Wary', ro: 'Bănuitor', cls: 'wary' },
  { min: -Infinity, name: 'Hostile', ro: 'Ostil', cls: 'hostile' },
];
export function tierOf(v) { return TIERS.find((t) => v >= t.min); }

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------------------------------------------------------------- reading and writing
export function facRep(id) { return (G.flags.fac || {})[id] || 0; }
export function addFac(id, d, { silent = false } = {}) {
  if (!FACTION_BY_ID[id] || !d) return facRep(id);
  const fac = G.flags.fac || (G.flags.fac = {});
  const before = fac[id] || 0;
  fac[id] = clamp(before + d, -100, 100);
  const after = fac[id];
  if (!silent && after !== before) {
    const F = FACTION_BY_ID[id];
    const tb = tierOf(before), ta = tierOf(after);
    G.ui?.notify(`${F.name}: <span class="${d > 0 ? 'hl' : 'bad'}">${d > 0 ? '+' : ''}${after - before}</span>${ta !== tb ? ` — now <b>${ta.name}</b>` : ''}`, d > 0 ? 'skill' : 'bad');
  }
  events.emit('faction', { id, d: after - before, value: after });
  return after;
}
export function corruption() { return G.flags.coruptie || 0; }
export function addCorruption(d, { silent = false } = {}) {
  const before = corruption();
  G.flags.coruptie = clamp(before + d, 0, 150);
  if (!silent && G.flags.coruptie !== before) G.ui?.notify(`Corruption: <span class="bad">${d > 0 ? '+' : ''}${G.flags.coruptie - before}</span> (${G.flags.coruptie}) — ${corruptionWord(G.flags.coruptie)}`, 'bad');
  events.emit('corruption', { value: G.flags.coruptie });
  return G.flags.coruptie;
}
export function corruptionWord(v = corruption()) {
  if (v >= 100) return 'the Mayor trusts you like a nephew';
  if (v >= 70) return 'you are on the Pătlăgeni\'s Christmas list';
  if (v >= 40) return 'Doamna Rodica knows your name';
  if (v >= 15) return 'you have done a favour or two';
  return 'clean, more or less';
}
// 'pnm' once you have joined the Partidul Național Muncitoresc, 'plm' once you have sworn to
// Mădălina Iuga, 'bon' once you have signed Moș Ilarion's receipt (the third road); any one
// closes the others
export function side() { return G.flags.side || null; }
export function setSide(s) {
  if (G.flags.side) return false;
  G.flags.side = s;
  events.emit('side', { side: s });
  return true;
}
// the Liga Anti-Roșie: undefined, 'won' or 'lost' (for good)
export function liga() { return G.flags.liga || null; }
export function setLiga(v) {
  if (G.flags.liga) return false;
  G.flags.liga = v;
  G.ui?.notify(v === 'won' ? 'The Liga Anti-Roșie is <span class="hl">with you</span>. All forty of them, and the megaphone.' : 'The Liga Anti-Roșie is <span class="bad">lost to you, for good</span>. Vânătoru has crossed your name out of his newspaper, four times.', v === 'won' ? 'skill' : 'bad');
  events.emit('liga', { value: v });
  return true;
}

// the quests done for the village at large (the grandmothers, the neighbours, Borcanu de Sus)
const SATUL_QUESTS = ['late', 'peppers', 'generator', 'fence', 'geta', 'nuya', 'lenutaJar', 'lumini', 'antena', 'nightFire', 'vault', 'fourWheels', 'bureau', 'rosiitas'];

// ---------------------------------------------------------------- the election
// Blocks of voters, each one split between you (the PNM), the PLM and staying at home.
// o.rigged: the ballot box of the PLM went in at eight (the corrupt road)
export function electionTally(o = {}) {
  const F = G.flags, rows = [];
  let you = 0, plm = 0;
  const row = (name, total, y, p, note = '') => { y = Math.round(y); p = Math.round(p); rows.push({ name, total, you: y, plm: p, note }); you += y; plm += p; };
  for (const f of FACTIONS) {
    const r = facRep(f.id);
    const share = clamp(0.5 + r / 120, 0.05, 0.95);
    row(f.name, f.voters, f.voters * share, f.voters * (1 - share) * 0.7, tierOf(r).name);
  }
  // the Liga: all or nothing
  const L = liga();
  row('The Liga Anti-Roșie', LIGA_VOTERS, L === 'won' ? LIGA_VOTERS * 0.95 : L === 'lost' ? 0 : LIGA_VOTERS * 0.3, 0, L === 'won' ? 'won' : L === 'lost' ? 'lost for good (they stay at home)' : 'undecided');
  // the village at large
  let s = 0.35;
  const notes = [];
  if (F.boilingWinner === 'player') { s += 0.1; notes.push('the Golden Cauldron'); }
  const qd = SATUL_QUESTS.filter((q) => G.quests?.isSucceeded(q)).length;     // a failed one is no good deed
  s += Math.min(0.15, qd * 0.015);
  if (qd) notes.push(`${qd} good deed${qd === 1 ? '' : 's'}`);
  if (F.debateScore) { s += F.debateScore * 0.05; notes.push('the debate'); }
  // the receipt of prophecy, paid part by part on the PNM's road: the village votes for the man it has seen everywhere
  if (F.bonVotes) { s += Math.min(0.12, F.bonVotes * 0.017); notes.push(`the receipt (${F.bonVotes} part${F.bonVotes === 1 ? '' : 's'} paid)`); }
  if (F.priestExposed) { s += 0.03; }
  // Roșiitas (systems/benzinarie.js): sealed, with four lei in ten back — or sold to the neighbours
  if (F.rosClosed) { s += 0.04; notes.push('Roșiitas sealed'); }
  if (F.rosScam) { s -= 0.06; notes.push('Roșiitas (they remember who sold it to them)'); }
  // the roads of 1.1.0: Sandu's stone ciorbă the evening before, the cămin open again (questsPnm.js)
  if (F.stoneSoup) { s += 0.03; notes.push('Sandu\'s stone ciorbă'); }
  if (F.caminReopened) { s += 0.02; notes.push('the cămin open again'); }
  // the PLM's flour (two hundred bags, from the Iuga Group, through the Șapca: it stops with her) and the
  // bank's men at the door
  if (!F.iugaDefeated) { s -= 0.1; notes.push('the PLM\'s flour'); }
  if (!(F.feriArrested || F.feriJailed || F.bankBankrupt || F.enforcersDone)) { s -= 0.08; notes.push('Relu and Feri at the door'); }
  s = clamp(s, 0.05, 0.9);
  // (1.2.0) Bloc A1, Scara A: nineteen names on the register of its Asociație, ten of them alive — part of the
  // village, and voting with it, until the bloc does something about it (data/questsBloc.js)
  const BV = 19;
  row('The village (Jos and Sus)', SATUL_VOTERS - BV, (SATUL_VOTERS - BV) * s, (SATUL_VOTERS - BV) * (1 - s) * 0.85, notes.join(', '));
  if (F.blocPLM) row('Bloc A1, Scara A', BV, 0, BV, 'nineteen for the family, the paper ones too');
  else {
    let bs = s, bn = 'votes with the village';
    if (F.blocTable) { bs = 0.9; bn = 'eight flats at one table'; }
    else if (F.blocQuorum) { bs = clamp(s + 0.15, 0.05, 0.9); bn = 'a quorum: each flat for itself'; }
    else if (F.blocAdmin) { bs = 0.7; bn = 'you hold the register'; }
    row('Bloc A1, Scara A', BV, BV * bs, BV * (1 - bs) * 0.85, bn);
  }
  // the Pătlăgeni's own
  row('The Pătlăgeni and their godchildren', PLM_LOYAL, 0, PLM_LOYAL, '');
  // the dead
  const dead = F.mortiStopped ? 0 : DEAD_VOTERS + (F.listaUpdated ? 40 : 0);
  row('The cemetery', dead ? dead : DEAD_VOTERS, 0, dead, F.mortiStopped ? 'struck off the roll' : F.listaUpdated ? 'freshly registered' : 'as every year');
  if (o.rigged) { plm += 400; rows.push({ name: 'The ballot box of the PLM (filled in advance)', total: 400, you: 0, plm: 400, note: 'it was already full' }); }
  return { rows, you, plm, won: you > plm };
}

// ---------------------------------------------------------------- the jury of the Great Boiling
// Under the Statute of 1947 (Mădălina Iuga's) the jury is the Pătlăgeni's household: the Mayor,
// his wife, the police, the priest and the bank. Under the Statute of 1931 (Ion Borcănescu's) it
// is the elders of the guilds, one for each faction. An elder who likes you votes for you; one
// who cannot stand you votes for Doamna Rodica; the rest taste, and vote for the better jar — or,
// if the two jars are as good as each other, abstain (and by Article 7 the village boils again).
export const JURY_1947 = [
  ['primar', 'Primarul Pătlăgeanu'], ['rodica', 'Doamna Rodica Pătlăgeanu'], ['bula', 'Agent-șef Bulă'], ['haralambie', 'Părintele Haralambie'], ['bankcor', 'Dorel, of Bank-Cor'],
];
export function juryVotes(jarQ, rodicaQ = 3) {
  const out = [];
  if (!G.flags.statut1931) {
    for (const [id, name] of JURY_1947) out.push({ id, name, faction: null, vote: 'rodica', why: 'By the Statute of 1947.' });
    return out;
  }
  for (const f of FACTIONS) {
    let id = f.juror, name = f.jurorName;
    if (f.id === 'biserica' && G.flags.priestExposed) { id = 'maria'; name = 'Baba Maria (for the parish)'; }
    const r = facRep(f.id);
    let vote, why;
    if (r >= 20) { vote = 'you'; why = `${tierOf(r).name}.`; }
    else if (r <= -10) { vote = 'rodica'; why = `${tierOf(r).name}.`; }
    else if (jarQ > rodicaQ) { vote = 'you'; why = 'The better jar.'; }
    else if (jarQ === rodicaQ) { vote = 'abstain'; why = 'Two jars as good as each other. He cannot choose.'; }
    else { vote = 'rodica'; why = 'The better jar.'; }
    // the priest you hold by the collar votes as he is told
    if (f.id === 'biserica' && G.flags.priestBlackmailed) { vote = 'you'; why = 'He owes you.'; }
    out.push({ id, name, faction: f.id, vote, why });
  }
  return out;
}

// ---------------------------------------------------------------- the API for dialogues and quests
export function installFactions() {
  G.fac = {
    get: facRep, add: addFac, tier: (id) => tierOf(facRep(id)), list: FACTIONS,
    corruption, addCorruption, side, setSide, liga, setLiga, electionTally, juryVotes,
  };
}
