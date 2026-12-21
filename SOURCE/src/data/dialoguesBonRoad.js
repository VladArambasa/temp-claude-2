// THE WORDS OF THE THIRD ROAD (1.1.0): the twelve gifts for the First Borcan (the twelfth, the bloc's: dialoguesBloc.js) — given, with patience,
// or taken — and Sandu's pot from Treviso. Every option is tagged with its road and quest (road, q,
// who) for tests/roads coverage.
import { add, addTo } from './dialoguesRoads.js';
import { logsIn, watchesKept, LOGS, WATCHES, PETITION } from './questsBonRoad.js';

const BON = (c) => c.side() === 'bon';
const st = (c, q) => c.quest(q);
const active = (c, q, n) => c.active(q) && (n == null || c.quest(q) === n);
const fresh = (c, q) => !c.G.quests.state[q];
const R = (c) => c.G.roads;
const day = (c) => c.G.clock.day;
const T = (q, o) => ({ ...o, road: 'bon', q });
const later = (fn, ms = 400) => setTimeout(fn, ms);
const nightOf = (c, d, h0, h1) => { const t = day(c) * 24 + c.hour, s = d * 24; return t >= s + h0 && t < s + h1; };
const back = (D, id) => (c) => (typeof D[id].start === 'function' ? D[id].start(c) : 'hub');

export function applyBonRoadDialogues(D) {
  // ================================================================ AGHEASMĂ (the Church)
  add(D, 'haralambie', {
    front: [
      T('agheasma', { text: 'The receipt says «AGHEASMĂ x1», Părinte.', cond: (c) => BON(c) && fresh(c, 'agheasma'), next: 'agStart' }),
      T('agheasma', { text: 'I fast today, Părinte, for the agheasmă.', cond: (c) => active(c, 'agheasma', 20) && c.hour >= 5 && c.hour < 9 && c.flag('ag_fastDay') !== day(c), next: 'agFast' }),
      T('agheasma', { text: 'The evening bell has rung, Părinte. I have fasted since the morning one.', cond: (c) => active(c, 'agheasma', 20) && c.flag('ag_fastDay') === day(c) && c.hour >= 18, next: 'agEnd' }),
    ],
    nodes: {
      agStart: { text: '(He looks at the receipt, then at you, for longer than a priest usually looks at anybody.) Agheasmă is given, child. Never sold — whatever they say about this parish. To one who has fasted from the morning bell to the evening bell. (He folds his hands over his stomach.) Nobody has fasted in Borcanu since 1989. Tell me in the morning, before nine; come back after six.', action: (c) => c.startQuest('agheasma'), next: 'hub' },
      agFast: { text: 'Today. (He makes a small cross over you.) Nothing until the evening bell: not a covrig, not a plum, not Baba Maria\'s plăcintă — she will offer, she always offers. Water, yes. Patience, as much as you like.', action: (c) => { c.set('ag_fastDay', day(c)); c.set('ag_broken', 0); }, next: 'hub' },
      agEnd: {
        text: (c) => (c.flag('ag_broken') === day(c) ? '(He sniffs, once.) Plăcintă. (He shakes his head, not unkindly.) Another day, child. The Lord counts the day, not the effort.' : '(He looks at you for a long time, and at your hands, and then goes into the altar and comes back with a small bottle, stoppered with wax.) From Boboteaza. Given. (He presses it into your hands.) I have not been able to give it to anybody for a long time. Thank you for that.'),
        action: (c) => { if (c.flag('ag_broken') === day(c)) { c.set('ag_fastDay', 0); } else R(c).finish('agheasma', 'A'); },
        next: 'hub',
      },
    },
  });
  const TEMPT = {
    maria: ['Fasting? For the Părinte? (She holds out a plate.) A plăcintă with cheese. One. God does not count one.', 'I fasted in 1989. It was a Tuesday. (She takes the plate back, approving.) Good. Do not let Veta near you.'],
    veta: ['(She holds out a covrig, still warm.) For the road. Nobody fasts on the road.', '(She puts the covrig away, and crosses herself.) Then I pray for your stomach.'],
    ileana: ['A potato! Just a little potato, baked. A potato is not food; a potato is a potato.', 'Then tomorrow. (She puts the potato in her pocket for you.) Tomorrow it is still a potato.'],
    lenuta: ['(She opens her bag.) I carry bread for everybody. Take.', '(She closes the bag again.) Then I carry it for you until six.'],
  };
  for (const [id, [offer, refuse]] of Object.entries(TEMPT)) {
    add(D, id, {
      front: [T('agheasma', { text: 'I am fasting today, for the agheasmă.', cond: (c) => active(c, 'agheasma', 20) && c.flag('ag_fastDay') === day(c) && c.hour < 18 && !c.flag('ag_t_' + id + '_' + day(c)), next: 'agTempt' })],
      nodes: {
        agTempt: {
          text: offer,
          options: [
            T('agheasma', { text: '(Take a bite.)', action: (c) => { c.set('ag_broken', day(c)); c.set('ag_t_' + id + '_' + day(c)); }, next: 'agAte' }),
            T('agheasma', { text: 'No, thank you. Not until six.', action: (c) => c.set('ag_t_' + id + '_' + day(c)), next: 'agNo' }),
          ],
        },
        agAte: { text: '(Delighted.) There. You see? Nobody fasts in Borcanu.', next: 'hub' },
        agNo: { text: refuse, next: 'hub' },
      },
    });
  }
  addTo(D, 'taxi', 'hub', [T('agheasma', { text: 'The bottle of agheasmă in the glovebox…', cond: (c) => active(c, 'agheasma', 20), next: 'agGlove' })]);
  add(D, 'taxi', { nodes: { agGlove: { text: (c) => (c.npc.id === 'mache' ? 'For the clutch? (He opens the glovebox: a bottle, a rosary, a ticket from 1997.) The Părinte sprinkles the clutch with it on Sundays. (He holds it out.) Take it. I did not give it to you. You took it. He will fill it again; he has a tap.' : '(He looks at the glovebox, and at the clutch, and back.) The clutch and I understand each other without it. (He hands you the bottle.) Take it. Tell the Părinte it was taken. It is true.'), action: (c) => R(c).finish('agheasma', 'B'), end: true } } });

  // ================================================================ THE SALT OF 1612 (the Monastery)
  add(D, 'borcan', {
    front: [T('sare1612', { text: 'The receipt says «SARE (1612) x1», Părinte.', cond: (c) => BON(c) && fresh(c, 'sare1612'), next: 'saStart' })],
    nodes: { saStart: { text: 'The salt of Radu Mihnea! (He sits down on the bench, which he never does in front of people.) With the hrisov of 1612 the Prince sent the Order a cellar of rock salt, «so that the Order should never be without savour». It stood in the archive for three hundred and thirty-five years. In 1947 it left — with the hrisov, under a basket of tomatoes. (He looks west, at the mountain.) We have been without savour since.', action: (c) => c.startQuest('sare1612'), next: 'hub' } },
  });
  add(D, 'chiril', {
    options: [T('sare1612', { text: 'The niche of the salt, in the archive, Brother?', cond: (c) => active(c, 'sare1612', 20) && !c.flag('sa_chiril'), next: 'saNiche' })],
    nodes: { saNiche: { text: 'Third shelf, on the left, behind the jars of 1700: an empty niche with a label, «SAREA DOMNEASCĂ». I dust it on Saturdays. (He looks at the gate.) I dust it very carefully. It is the cleanest empty place in the monastery.', action: (c) => c.set('sa_chiril'), next: 'hub' } },
  });
  add(D, 'pafnutie', {
    front: [T('sare1612', { text: 'What did the old monks say about the salt of 1612, Brother?', cond: (c) => active(c, 'sare1612', 20) && !c.flag('sa_pafnutie'), next: 'saOld' })],
    nodes: { saOld: { text: '(He leans on the hoe.) Old Father Ioanichie, God rest him, said a girl came to confession in 1947 with a basket of tomatoes and confessed nothing, and on her way out the salt went with her. «She took the salt,» he said, «so that we should have to ask her for it.» Nobody ever asked. Monks are proud. Gardeners less.', action: (c) => c.set('sa_pafnutie'), next: 'hub' } },
  });
  add(D, 'muncitor', {
    options: [
      T('sare1612', { text: 'A salt cellar from 1612 — have you seen it?', cond: (c) => active(c, 'sare1612', 20) && !c.flag('sa_where'), next: 'saWhere' }),
      T('sare1612', { who: ['patlagel'], text: 'Bring me the salt cellar from her table, Pătlăgel.', cond: (c) => c.npc.id === 'patlagel' && active(c, 'sare1612', 30), next: 'saTake' }),
    ],
    nodes: {
      saWhere: { text: (c) => (c.flag('iugaDefeated') ? 'The grey stone with the lid? (He nods towards the monastery.) She took it with her to the monks, in her apron. It is on the table of the refectory, by her onions. She salts nothing. She keeps it near her.' : 'The grey stone with the lid? On her table, by the rocking chair, since I was nine. She salts nothing with it. She touches it, sometimes, when she is thinking about the monks.'), action: (c) => c.set('sa_where'), next: 'hub' },
      saTake: { text: '(He looks at the ground for a long time.) …Yes, boss. (He goes, and comes back with it in his pocket, and gives it to you without looking at it.) She will know in the morning. She knows everything in the morning.', action: (c) => R(c).finish('sare1612', 'B'), next: 'hub' },
    },
  });
  add(D, 'iuga', {
    front: [T('sare1612', { text: 'May I sit with you until the sun goes down, Doamna Iuga? Without a word.', cond: (c) => active(c, 'sare1612', 30) && !c.flag('iugaDefeated') && c.hour >= 17 && c.hour < 19.45 && c.flag('sa_wait') !== day(c), next: 'saSit' })],
    nodes: { saSit: { text: '(She points with her chin at the stool beside the rocking chair, and says nothing more.)', action: (c) => { c.set('sa_wait', day(c)); c.end(); } } },
  });
  addTo(D, 'iuga', 'monk', [T('sare1612', { text: 'May I peel with you, Doamna Iuga?', cond: (c) => active(c, 'sare1612', 30) && !!c.flag('iugaDefeated'), next: 'saPeel' })]);
  add(D, 'iuga', { nodes: { saPeel: { text: '(She pushes the second knife and half the onions across the table without looking up.)', action: (c) => { c.end(); later(() => R(c).saltScene('A')); } } } });

  // ================================================================ THE EMBER (the Ceaunari)
  add(D, 'iancu', {
    front: [
      T('taciunele', { text: 'The receipt says «TĂCIUNE x1», Moș Iancu.', cond: (c) => BON(c) && fresh(c, 'taciunele'), next: 'tcStart' }),
      T('taciunele', { text: 'I will keep the fire tonight, Moș Iancu.', cond: (c) => c.active('taciunele') && c.hour >= 18 && c.hour < 22.9 && ((st(c, 'taciunele') === 20 && !!c.flag('tc_aurel') && !!c.flag('tc_nelu') && !!c.flag('tc_fanel')) || (st(c, 'taciunele') === 30 && logsIn() < 4 && !nightOf(c, c.flag('tc_night'), 22, 30))), next: 'tcNight' }),
      T('taciunele', { text: 'Six o\'clock, Moș Iancu. The fire is burning.', cond: (c) => active(c, 'taciunele', 30) && logsIn() >= 4 && c.hour >= 6, next: 'tcEnd' }),
    ],
    nodes: {
      tcStart: { text: '(He does not take his eyes off the fire.) Since 1952 it has not gone out. Not for the Russians, not for the collective, not for the rain of 1970. (He pokes it.) An ember of it is given to the one who keeps it one night, from ten to six, while we sleep. Aurel must agree to sleep. Nelu will show you the wood. Fănel lends the bellows to nobody. Then come to me in the evening.', action: (c) => c.startQuest('taciunele'), next: 'hub' },
      tcNight: { text: '(He looks at you, then at the fire.) Tonight. A log at eleven, at one, at three, at five. Not before; not after. The fire knows the time better than the bell. (He lies down on his log with his back to it.) Good night.', action: (c) => { for (let i = 0; i < LOGS.length; i++) c.set('tc_log' + i, false); c.set('tc_night', day(c)); }, next: 'hub' },
      tcEnd: { text: '(He sits up, looks at the fire — high, steady, fed — and at you, grey in the face.) It did not go out. (He takes a tin with holes in the lid, scoops an ember into it with his bare fingers, and closes it.) Given. You will sleep badly for a week. That is how you know it was a real night.', action: (c) => R(c).finish('taciunele', 'A'), next: 'hub' },
    },
  });
  add(D, 'aurel', {
    front: [T('taciunele', { text: 'Will you sleep through the night while I keep the fire?', cond: (c) => active(c, 'taciunele', 20) && !c.flag('tc_aurel'), next: 'tcAurel' })],
    nodes: { tcAurel: { text: 'Sleep through it? (He laughs.) I have not slept through a night since 1974. (He stops laughing.) If Moș Iancu says, I sleep. If the fire goes out, you leave the valley. Both are traditions.', action: (c) => c.set('tc_aurel'), next: 'hub' } },
  });
  add(D, 'nelu', {
    front: [T('taciunele', { text: 'Which wood is for the night?', cond: (c) => active(c, 'taciunele', 20) && !c.flag('tc_nelu'), next: 'tcWood' })],
    nodes: { tcWood: { text: '(He takes you to the pile and taps four logs with the hammer: tunk, tunk, tunk, tunk.) Beech. Old beech. Oak is for the day; beech is for the night. (Clang.) Those four. Not those. Those.', action: (c) => c.set('tc_nelu'), next: 'hub' } },
  });
  add(D, 'fanel', {
    front: [T('taciunele', { text: 'Will you lend me the bellows, Fănel?', cond: (c) => active(c, 'taciunele', 20) && !c.flag('tc_fanel'), next: 'tcBellows' })],
    nodes: { tcBellows: { text: '(He holds the bellows to his chest for a long time.) Clockwise, the ceaun. The bellows, anticlockwise. Nobody knows that. (He gives them to you.) Now you know. Do not tell the Fasolari.', action: (c) => c.set('tc_fanel'), next: 'hub' } },
  });
  add(D, 'turbo', {
    options: [T('taciunele', { text: 'I am keeping the Ceaunari\'s fire tonight.', cond: (c) => c.active('taciunele') && !c.flag('tc_turbo'), next: 'tcTurbo' })],
    nodes: { tcTurbo: { text: 'All night? Then I keep you company, boss. Manele, the heater on, the Dacia by the fire. (He will be asleep in the Dacia by half past eleven, with the manele on.)', action: (c) => c.set('tc_turbo'), next: 'hub' } },
  });

  // ================================================================ MOȘ BOB'S BEAN (the Fasolari)
  add(D, 'fasolar', {
    front: [
      T('bobulLuiBob', { text: 'The receipt says «BOB (1983) x1», Domnule Fasolescu.', cond: (c) => BON(c) && fresh(c, 'bobulLuiBob'), next: 'bbStart' }),
      T('bobulLuiBob', { text: 'Three bowls of iahnie, one fight to the end, and the story of 1983.', cond: (c) => active(c, 'bobulLuiBob', 30), next: 'bbEnd' }),
    ],
    nodes: {
      bbStart: { text: '(He looks at the glass case on the wall: a bat, and under a small dome, one bean.) My father\'s. He put it on the table of the Presidium in 1983, and it was the only thing they gave him back, at the door. (He turns to you.) A bean is given to one who has eaten beans. Three days of our iahnie — Costică serves one bowl a day, no more. One Wednesday in the square, watched to the end, without a bat. And the story, from Mitruț, who tells it better than me, because he was not there.', action: (c) => c.startQuest('bobulLuiBob'), next: 'hub' },
      bbEnd: { text: '(He takes a small key from round his neck, opens the dome, and holds the bean in his palm for a while.) Moș Bob\'s. (He gives it to you.) Given. (He writes a note in his own hand, «Given», and puts it under the dome, where the bean was.) He would have liked that. He liked notes.', action: (c) => R(c).finish('bobulLuiBob', 'A'), next: 'hub' },
    },
  });
  add(D, 'fasolist', {
    options: [
      T('bobulLuiBob', { who: ['iahnie'], text: 'A bowl of iahnie, Nea Costică.', cond: (c) => c.npc.id === 'iahnie' && active(c, 'bobulLuiBob', 20) && !(c.flag('bb_days') || []).includes(day(c)), next: 'bbBowl' }),
      T('bobulLuiBob', { who: ['fasolica'], text: 'I will watch the fight to the end today, without a bat.', cond: (c) => c.npc.id === 'fasolica' && active(c, 'bobulLuiBob', 20) && !c.flag('bb_watch') && day(c) % 7 === 2 && c.hour >= 15 && c.hour < 19, next: 'bbWatch' }),
      T('bobulLuiBob', { who: ['pastaie'], text: 'Tell me the story of 1983, Mitruț.', cond: (c) => c.npc.id === 'pastaie' && active(c, 'bobulLuiBob', 20) && !c.flag('bb_story'), next: 'bbStory' }),
      T('bobulLuiBob', { who: ['pastaie'], text: 'Mitruț — bring me the bean out of its glass.', cond: (c) => c.npc.id === 'pastaie' && c.active('bobulLuiBob'), next: 'bbTake' }),
    ],
    nodes: {
      bbBowl: { text: (c) => ['(He ladles one bowl, exactly one, and watches you eat all of it.) One. Tomorrow, one.', '(One bowl.) The second day it tastes of the first. That is how you know it is iahnie.', '(One bowl. He nods when you finish.) Three days. Now you are made of beans, a little.'][Math.min(2, (c.flag('bb_days') || []).length - 1)], action: (c) => { const d = [...(c.flag('bb_days') || [])]; d.push(day(c)); c.set('bb_days', d); }, next: 'hub' },
      bbWatch: { text: '(He hands his bat to somebody else, which nobody has seen him do, and stands beside you.) To the end. (The fight goes on for an hour and a half: bats, mushrooms, beans, a hat. You watch all of it, without moving.) …To the end. (He takes his bat back.) Good. Most people leave when the hat comes off.', action: (c) => { c.time(1.5); c.set('bb_watch'); }, next: 'hub' },
      bbStory: { text: '(He sits down, takes his cap off, and tells it with his hands.) The Congress of 1983. The Presidium, a table as long as a train. My grandfather carrying the beans, and at the door they took the beans. But Moș Bob had one in his shoe. He walked to the front — limping, because of the bean — took off the shoe in front of the Presidium, and put the bean on the table. «A handful, comrades. Only a handful.» (He puts his cap back on.) They gave him back the bean. They kept the shoe.', action: (c) => { c.time(0.5); c.set('bb_story'); }, next: 'hub' },
      bbTake: { text: '(He goes pale, then red.) Out of the glass? (He looks at the tower door.) …I have a key. Everybody has a key; nobody uses it. (He goes in and comes out with his fist closed, and opens it over your hand without looking.) Do not tell them it was me. Tell them it was the Ciupercari.', action: (c) => R(c).finish('bobulLuiBob', 'B'), next: 'hub' },
    },
  });

  // ================================================================ THE MIDNIGHT MUSHROOM (the Ciupercari)
  add(D, 'hribu', {
    front: [
      T('ciupercaMiezului', { text: 'The receipt says «CIUPERCĂ (MIEZUL NOPȚII) x1», Nea Hribu.', cond: (c) => BON(c) && fresh(c, 'ciupercaMiezului'), next: 'cmStart' }),
      T('ciupercaMiezului', { text: 'The ranger says yes, and the three of them. Which night?', cond: (c) => active(c, 'ciupercaMiezului', 20) && !!c.flag('cm_silviu') && ['galbior', 'ghebe', 'zbarciog'].every((k) => c.flag('cm_c_' + k)), next: 'cmWhen' }),
    ],
    nodes: {
      cmStart: { text: '(He goes very quiet, the way the forest goes quiet when something is listening.) The ring under the third oak. It comes up at midnight and shines for an hour, and then it is a ring of nothing. (He looks at you.) We go, the four of us, without a lamp and without a word. We give one to whoever waits with us. Nobody has waited with us. The ranger must call it «science»; the three must want you.', action: (c) => c.startQuest('ciupercaMiezului'), next: 'hub' },
      cmWhen: { text: (c) => `${c.hour < 22 ? 'Tonight.' : 'Tomorrow night.'} Half past eleven, under the third oak past the ranger\'s hut. (He puts a finger to his lips.) From there, not a word.`, action: (c) => c.set('cmNight', c.hour < 22 ? day(c) : day(c) + 1), next: 'hub' },
    },
  });
  add(D, 'silviu', {
    front: [T('ciupercaMiezului', { text: 'A scientific expedition, Domnule Pădurar — at night, with the Ciupercari.', cond: (c) => active(c, 'ciupercaMiezului', 20) && !c.flag('cm_silviu'), next: 'cmSilviu' })],
    nodes: { cmSilviu: { text: 'At night? (He opens the regulations.) After ten the forest is closed. (He turns a page.) Except for «expediții științifice», Annex 9. (He looks at you over the book.) Is it science? (You say it is.) Then it is science. I will write it down, and I will not come. Science is best without rangers.', action: (c) => c.set('cm_silviu'), next: 'hub' } },
  });
  add(D, 'ciupercist', {
    options: [
      T('ciupercaMiezului', { text: 'Will you have me along at midnight — without a lamp, without a word?', cond: (c) => active(c, 'ciupercaMiezului', 20) && !c.flag('cm_c_' + c.npc.id), next: 'cmAsk' }),
      T('ciupercaMiezului', { who: ['ghebe'], text: 'Ghebe — last year\'s, from the jar on the top shelf.', cond: (c) => c.npc.id === 'ghebe' && c.active('ciupercaMiezului'), next: 'cmTake' }),
    ],
    nodes: {
      cmAsk: { text: (c) => ({ galbior: 'Without a word? (He looks at you for a whole minute without one, to see if you can.) …Yes.', ghebe: 'Without a lamp. If you bring a lamp, the ring stays down, out of spite. (He nods.) Come.', zbarciog: 'Can you stand still in the dark for an hour while something looks at you? (You say you can.) Then you can be a Ciupercar for one night. One.' }[c.npc.id] || 'Yes.'), action: (c) => c.set('cm_c_' + c.npc.id), next: 'hub' },
      cmTake: { text: '(He looks over his shoulder at the tower, very afraid.) Last year\'s… it does not shine any more. Much. (He goes up and comes down with a jar, and in it a small grey mushroom with a light in it like a coal going out.) Take it. I will tell him the jar fell. Jars fall.', action: (c) => R(c).finish('ciupercaMiezului', 'B'), next: 'hub' },
    },
  });

  // ================================================================ THE ELEVENTH LAYER (the Brotherhood)
  add(D, 'ceapa', {
    front: [
      T('stratul11', { text: 'The receipt says «CEAPĂ — STRATUL 11 x1», Doctor.', cond: (c) => BON(c) && fresh(c, 'stratul11') && c.npc.cell?.id !== 'onion_temple', next: 'slStart' }),
      T('stratul11', { text: 'Your lecture on the eleven layers, Doctor. I have time.', cond: (c) => active(c, 'stratul11', 20) && !c.flag('st_ceapa') && c.npc.cell?.id !== 'onion_temple', next: 'slLecture' }),
      T('stratul11', { text: 'Four patiences, Doctor.', cond: (c) => active(c, 'stratul11', 30) && !c.flag('st_thursday'), next: 'slThursday' }),
    ],
    nodes: {
      slStart: { text: '(He takes off his glasses, cleans them, and puts them back on, which takes a while.) The eleventh layer. (…) The Great Onion has eleven painted layers, lit from inside; the eleventh, the outermost, is given once, by the four of us together, on a Thursday, to one who has been patient with each of us. We are not easy. I lecture. Gică theorises. Panti walks. Veta carries. (He sighs.) Begin with me; I am the longest.', action: (c) => c.startQuest('stratul11'), next: 'hub' },
      slLecture: { text: '(Two hours. The first layer: the Neolithic. The second: Rome, and the onion of the legions. The third… By the seventh you know more about the onion than anybody alive who is not him. At the eleventh he stops, and looks surprised to see you still there.) You listened. To all of it. (He makes a note.) Nobody has listened to the eighth layer since 1994.', action: (c) => { c.time(2); c.set('st_ceapa'); }, next: 'hub' },
      slThursday: { text: '(He counts on his fingers: four.) Thursday, then. Under the rug, at midnight. The trapdoor will open for you. (He lowers his voice.) Bring a handkerchief. One weeps. It is the onion. It is mostly the onion.', action: (c) => { c.set('st_thursday'); c.set('cepariInvited'); }, next: 'hub' },
    },
  });
  add(D, 'gica', {
    front: [
      T('stratul11', { text: 'Tell me a theory, Nea Gică. I will not interrupt.', cond: (c) => active(c, 'stratul11', 20) && !c.flag('st_gica'), next: 'slTheory' }),
      T('stratul11', { text: 'Lend me your knife and the trapdoor, Nea Gică.', cond: (c) => c.active('stratul11') && !c.flag('st_knife'), next: 'slKnife' }),
    ],
    nodes: {
      slTheory: { text: '(He starts with the Combinat, goes by way of the tunnel, the bus, the tomatoes of 1921, the light of the Great Onion, the satellite dish, and arrives, an hour later, back at the Combinat, satisfied.) …and that is why. (He waits for you to interrupt. You do not.) You did not interrupt. (He is moved.) Nobody has heard a theory of mine to the end. Not even me.', action: (c) => { c.time(1); c.set('st_gica'); }, next: 'hub' },
      slKnife: { text: 'Theory: an onion is peeled by whoever holds the knife. (He gives you his penknife, and a little iron key on a string.) The trapdoor under the rug. Any night but Thursday. I did not give you these. I lost them, in a theory.', action: (c) => { c.set('st_knife'); c.set('templeOpen'); }, next: 'hub' },
    },
  });
  add(D, 'pantelimon', {
    front: [T('stratul11', { text: 'May I walk with you to the shop, Moș Pantelimon — the long way?', cond: (c) => active(c, 'stratul11', 20) && !c.flag('st_pantelimon'), next: 'slWalk' })],
    nodes: { slWalk: { text: '(He looks at you, then at the road.) The long way. (Forty minutes, past every cellar, at his pace, which is the pace of a man who has counted every one of them. He says nothing; at the shop he buys one bread.) Thank you. (He means it.) Nobody walks with me. They think it is far. It is only long.', action: (c) => { c.time(0.7); c.set('st_pantelimon'); }, next: 'hub' } },
  });
  add(D, 'veta', {
    front: [T('stratul11', { text: 'May I carry your bag home, Baba Veta?', cond: (c) => active(c, 'stratul11', 20) && !c.flag('st_veta'), next: 'slBag' })],
    nodes: { slBag: { text: '(She gives you the bag. It is very heavy: garlic, a jar, candles, a stone from the cemetery road «for the ones who get up».) Slowly. (Half an hour, slowly, with her hand on your arm.) There. You carried it and you did not ask what was in it. (She pats your arm.) That is the whole of patience, child.', action: (c) => { c.time(0.5); c.set('st_veta'); }, next: 'hub' } },
  });

  // ================================================================ THE LID (the Meșteri)
  add(D, 'cipcip', {
    front: [
      T('capacul', { text: 'The receipt says «CAPAC x1», Cip-Cip.', cond: (c) => BON(c) && fresh(c, 'capacul'), next: 'cpStart2' }),
      T('capacul', { text: 'Mărsia will have you at his bench, Nea Ilie takes you up, Costel has the ring.', cond: (c) => active(c, 'capacul', 20) && !!c.flag('cp_marsia') && !!c.flag('cp_costel') && (!!c.flag('cp_ilie') || !!c.flag('mesteriUnited')), next: 'cpGo' }),
    ],
    nodes: {
      cpStart2: { text: 'A lid. For the First Borcan. (He takes off his cap.) A lid that closes like a door, like Lucreția\'s did. Iron for the lid, a thread cut true, a rubber ring. Mărsia does iron. I do thread. Costel does rubber, out of the Dacia. (He puts the cap back on.) Three Meșteri, one bench. (A long whistle.) Mărsia\'s bench. At Sus. He has always come down. I have never gone up.', action: (c) => c.startQuest('capacul'), next: 'hub' },
      cpGo: { text: '(He looks at the road to Sus for a long time.) Tomorrow, then. The one o\'clock. (He picks up his trowel, puts it down, picks up a slipper instead.) For balance.', action: (c) => c.set('cpDay2', day(c) + 1), next: 'hub' },
    },
  });
  add(D, 'ilie', {
    options: [T('capacul', { text: 'Take Cip-Cip up to Sus on the one o\'clock, Nea Ilie.', cond: (c) => active(c, 'capacul', 20) && !c.flag('cp_ilie') && !c.flag('mesteriUnited'), next: 'cpIlie' })],
    nodes: { cpIlie: { text: 'Cip-Cip? UP? (He laughs until he coughs.) Since 1998 I take Mărsia down at one and up at four. Never once the other one, up. (He wipes his eyes.) If he gets on, I drive. If he gets off at Sus, I wait. I want to see it.', action: (c) => c.set('cp_ilie'), next: 'hub' } },
  });
  add(D, 'marsia', {
    front: [T('capacul', { text: 'Cip-Cip will come up to your bench — to make a lid together.', cond: (c) => active(c, 'capacul', 20) && !c.flag('cp_marsia') && (!!c.flag('cp_ilie') || !!c.flag('mesteriUnited')), next: 'cpMarsia' })],
    nodes: { cpMarsia: { text: (c) => (c.flag('mesteriUnited') ? 'My son, at my bench. (He pushes the mask up, and down, and up.) Tell him to bring nothing. I have everything. I have had everything ready since 1976.' : 'UP? Here? (He takes the mask off altogether.) To my bench. (A long silence, with a slipper in it.) …Tell him to come. Tell him the slipper stays on the hook. Tell him — tell him nothing. Tell him the one o\'clock.'), action: (c) => c.set('cp_marsia'), next: 'hub' } },
  });
  add(D, 'costel', {
    front: [T('capacul', { text: 'A rubber ring for a lid — out of the Dacia?', cond: (c) => active(c, 'capacul', 20) && !c.flag('cp_costel'), next: 'cpRing' })],
    nodes: { cpRing: { text: '(He goes to the Dacia, opens the back door, and pulls the rubber out of the frame in one piece, the way you pull a thread.) She will not miss it. She has not shut that door since 2003. (He coils it.) A ring for a lid. It will close like a Dacia. Better.', action: (c) => c.set('cp_costel'), next: 'hub' } },
  });
  add(D, 'nelu', {
    options: [T('capacul', { text: 'Make me a lid, Nelu — today, for money. (30,000 lei)', cond: (c) => c.active('capacul') && c.money() >= 30000, next: 'cpNelu' })],
    nodes: { cpNelu: { text: '(Clang, clang, an hour, clang.) A lid. (He hands it over: round, heavy, good.) It closes. (He takes the money.) It is not the Meșteri\'s lid. It is mine. Mine close too.', action: (c) => { c.pay(30000); c.time(1); R(c).finish('capacul', 'B'); }, next: 'hub' } },
  });

  // ================================================================ A DAY WITHOUT TOMATOES (the Liga)
  add(D, 'vanatoru', {
    front: [T('faraRosii', { text: 'The receipt says «ROȘII x0», Domnule Vânătoru.', cond: (c) => BON(c) && fresh(c, 'faraRosii') && c.liga() !== 'lost', next: 'frStart2' })],
    nodes: { frStart2: { text: '(He takes the receipt and reads it four times, his lips moving.) ROȘII. ZERO. (He sits down on the steps of the statue.) Thirty-five years we have marched against them, and nobody asked us for zero. The receipt asks for ONE DAY in Borcanu without a single tomato sold. (He stands.) A petition! To her! To close the Șapca for one Sunday! The children will carry it — the children have streets.', action: (c) => c.startQuest('faraRosii'), next: 'hub' } },
  });
  const SIGN = {
    ionut: 'My street? (He takes the petition and runs.) (He comes back in an hour with twenty signatures, three of them his.)',
    maricica: '(She reads it first, corrects «roșii» to «ROȘII», and goes round her street.) Fourteen. Proper signatures. Nobody signed with an X.',
    gigel: '(He takes it, reflects, and comes back at dusk.) …Six. And a cat. (A pawprint, in ink.) The cat agreed.',
  };
  for (const [id, line] of Object.entries(SIGN)) {
    add(D, id, {
      options: [T('faraRosii', { text: 'Take the Liga\'s petition round your street?', cond: (c) => active(c, 'faraRosii', 20) && !c.flag('fr_s_' + id), next: 'frSign' })],
      nodes: { frSign: { text: line, action: (c) => c.set('fr_s_' + id), next: 'hub' } },
    });
  }
  add(D, 'protestatar', {
    options: [
      T('faraRosii', { who: ['sofica', 'marin'], text: 'Sign the petition — one Sunday without tomatoes?', cond: (c) => c.npc.id !== 'lili' && active(c, 'faraRosii', 20) && !c.flag('fr_s_' + c.npc.id), next: 'frSignL' }),
      T('faraRosii', { who: ['lili'], text: 'Carry the petition to Doamna Rodica, Lili.', cond: (c) => c.npc.id === 'lili' && active(c, 'faraRosii', 20) && PETITION.every((k) => c.flag('fr_s_' + k)) && !c.flag('fr_lili'), next: 'frLili' }),
    ],
    nodes: {
      frSignL: { text: (c) => (c.npc.id === 'sofica' ? '(She signs on her knee, which hurts.) Sofica. In capitals. For my knees: one Sunday without marching, too.' : '(He signs, slowly, the way he walked to his wedding.) Marin. 1971. I put the year so they know I am serious.'), action: (c) => c.set('fr_s_' + c.npc.id), next: 'hub' },
      frLili: { text: '(She takes the petition, and something passes over her face.) To Doamna Rodica. (She folds it carefully.) For once I will tell her something on purpose.', action: (c) => c.set('fr_lili'), next: 'hub' },
    },
  });
  add(D, 'rodica', {
    front: [T('faraRosii', { text: 'The Liga\'s petition: close the Șapca for one Sunday.', cond: (c) => active(c, 'faraRosii', 20) && !!c.flag('fr_lili') && !c.flag('fr_rodica'), next: 'frRodica' })],
    nodes: { frRodica: { text: '(She has it already: Lili brought it. She reads the signatures — the cat, too — and smiles like the till.) Close the Șapca. On a Sunday. The day of the most tomatoes. (She folds it into her ledger.) No, dear. A shop that closes is a shop that can close. Tell Vânătoru to march. It is good for business.', action: (c) => c.set('fr_rodica'), next: 'hub' } },
  });
  add(D, 'costel', {
    options: [T('faraRosii', { text: 'A chain for the doors of the Șapca. (20,000 lei)', cond: (c) => active(c, 'faraRosii', 30) && !c.flag('fr_chain') && c.money() >= 20000, next: 'frChain' })],
    nodes: { frChain: { text: '(He looks at you for a long time, then goes into the garage and comes out with a chain from the Combinat and a padlock with no key.) There is no key. I never made one. (He takes the money.) A padlock with no key is a lock with an opinion.', action: (c) => { c.pay(20000); c.set('fr_chain'); }, next: 'hub' } },
  });
  add(D, 'tinel', {
    options: [T('faraRosii', { text: 'A Sunday without tomatoes, Tinel?', cond: (c) => c.active('faraRosii') && !c.flag('fr_tinel'), next: 'frTinel' })],
    nodes: { frTinel: { text: 'Hot dogs are not tomatoes. (He looks at the ketchup bottle.) Mostly. (He puts the ketchup under the counter.) For one Sunday, I can be mostly.', action: (c) => c.set('fr_tinel'), next: 'hub' } },
  });

  // ================================================================ THE LETTER (Strada Principală 7)
  add(D, 'vasile', {
    front: [
      T('scrisoarea', { text: 'Has Marian ever written to you, Vasile?', cond: (c) => BON(c) && fresh(c, 'scrisoarea'), next: 'scStart' }),
      T('scrisoarea', { text: 'Doamna Lăcrămioara has read them to you. What do you answer him?', cond: (c) => active(c, 'scrisoarea', 20) && !!c.flag('sc_read') && !c.has('scrisoareVasile'), next: 'scReply' }),
      T('scrisoarea', { text: 'Marian\'s letters — I took them out of the archive. Here.', cond: (c) => c.active('scrisoarea') && c.has('scrisoriFurate'), next: 'scStolen' }),
    ],
    nodes: {
      scStart: { text: '(He does not take his hand off the fence.) Written? (A long time.) He sends money at Easter, through Western Union. Letters… (He looks at the bus stop.) The Primărie said once there were letters «for the fence». I did not understand. I thought it was a joke about the fence.', action: (c) => c.startQuest('scrisoarea'), next: 'hub' },
      scReply: { text: '(He takes his hand off the fence, for the first time anybody can remember.) Tell him… (He says it slowly, and Doamna Lăcrămioara, who has come with you, writes it down in her best hand: the bus, the fence, the house with no roof, the weather, his mother\'s grave, «come when you can, not when it is ready».) …and that I am well. Put that I am well. (He signs it himself, with a hand that shakes, in big letters: VASILE.)', action: (c) => { c.time(1); c.give('scrisoareVasile'); }, next: 'hub' },
      scStolen: { text: '(He takes the bundle with both hands, and reads the first envelope: his name, and «the fence». He cannot read the rest. You read them to him, all twenty-seven, standing at the fence, until it is dark.) …Twenty-seven. (He puts them inside his coat.) Against the cold.', action: (c) => { c.take('scrisoriFurate'); c.time(2); R(c).finish('scrisoarea', 'B'); }, next: 'hub' },
    },
  });
  add(D, 'mirela', {
    front: [
      T('scrisoarea', { text: 'Letters for Vasile, from Torino?', cond: (c) => active(c, 'scrisoarea', 20) && !c.flag('sc_mirela'), next: 'scMirela' }),
    ],
    options: [T('oalaTreviso', { text: 'Sandu\'s wife has a hairdresser\'s in Treviso, called «Da Mirela».', cond: (c) => c.active('oalaTreviso') && !c.flag('ot_mirela'), next: 'otMirela' })],
    nodes: {
      scMirela: { text: '(She does not look up; then she does.) «Corespondență nepredată». Twenty-seven, one every Christmas since 1999, addressed to «Vasile, at the fence by the bus stop, Borcanu de Jos». The Primărie does not deliver to fences. (She puts down the crossword.) I have asked the Mayor every Christmas. He needs a Form 14b. He signs Forms 14b the day after.', action: (c) => c.set('sc_mirela'), next: 'hub' },
      otMirela: { text: '«Da Mirela»? (She touches her hair.) In Treviso. (She is pleased, and hides it under a frown.) Tell her the original is on break.', action: (c) => c.set('ot_mirela'), next: 'hub' },
    },
  });
  add(D, 'primar', {
    front: [
      T('scrisoarea', { text: 'Form 14b: the release of «Corespondență nepredată», to Vasile.', cond: (c) => active(c, 'scrisoarea', 20) && !!c.flag('sc_mirela') && !c.flag('sc_formDay'), next: 'scForm' }),
      T('scrisoarea', { text: 'It is the day after, Domnule Primar. Form 14b.', cond: (c) => active(c, 'scrisoarea', 20) && !!c.flag('sc_formDay') && day(c) >= c.flag('sc_formDay') && !c.has('scrisoriMarian') && !c.flag('sc_read'), next: 'scSign' }),
    ],
    nodes: {
      scForm: { text: 'Letters? For Vasile? (He frowns.) The Primărie does not deliver to fences. (He takes the form.) Come back tomorrow. Everything is signed tomorrow. That is what tomorrow is for.', action: (c) => c.set('sc_formDay', day(c) + 1), next: 'hub' },
      scSign: { text: '(He signs without reading, sighs, and pushes a bundle across the desk, tied with the Primărie\'s string.) Twenty-seven. (He looks at them.) …One every Christmas. (He looks out of the window at the fence.) Take them. Quickly, before I remember why I did not.', action: (c) => c.give('scrisoriMarian'), next: 'hub' },
    },
  });
  add(D, 'profesoara', {
    front: [T('scrisoarea', { text: 'Would you read Marian\'s letters to Vasile, Doamna Lăcrămioara?', cond: (c) => active(c, 'scrisoarea', 20) && c.has('scrisoriMarian') && !c.flag('sc_read'), next: 'scRead' })],
    nodes: { scRead: { text: '(She takes off her glasses and puts on her reading ones.) All of them? (She reads them to him at the fence, in order, 1999 to 2025, in her classroom voice and then not. It takes two hours. At the eleventh Vasile sits down on the kerb, which nobody has ever seen. At the twenty-seventh she stops, because there are no more.) He wants to answer. We will write it together.', action: (c) => { c.take('scrisoriMarian'); c.time(2); c.set('sc_read'); }, next: 'hub' } },
  });
  add(D, 'ilie', {
    front: [T('scrisoarea', { text: 'Vasile\'s letter, Nea Ilie — for the post at Sus.', cond: (c) => active(c, 'scrisoarea', 30) && c.has('scrisoareVasile'), next: 'scPost' })],
    nodes: { scPost: { text: '(He takes it in both hands and puts it inside his jacket, not in the bag.) For the post. (He looks at Vasile at the fence.) I will give it to the post office myself. With a stamp. I will lick the stamp myself.', action: (c) => { c.take('scrisoareVasile'); c.end(); later(() => R(c).letterScene()); } } },
  });

  // ================================================================ THE FIFTH PILLAR (Drumul Combinatului 4)
  add(D, 'paznic', {
    front: [
      T('stalpul5', { text: 'Who lays the fifth pillar at number four, Paznic?', cond: (c) => BON(c) && fresh(c, 'stalpul5'), next: 's5Start' }),
      T('stalpul5', { text: 'Go home tonight, Paznic. I will keep the gate.', cond: (c) => c.active('stalpul5') && c.hour >= 21.5 && c.hour < 23.5 && ((st(c, 'stalpul5') === 20 && !!c.flag('s5_gheri') && !!c.flag('s5_petrisor') && !!c.flag('s5_relu')) || (st(c, 'stalpul5') === 30 && watchesKept() < 2 && !nightOf(c, c.flag('s5_night'), 22, 32))), next: 's5Night' }),
    ],
    nodes: {
      s5Start: { text: '(He straightens his cap.) The fifth pillar is for the man of the house. The man of the house is here, at night, guarding nothing, since 1991. (He looks at the dark yard of the Combinat.) A man guards until he is told. Or until somebody stands where he stands. Nobody has stood here but me.', action: (c) => c.startQuest('stalpul5'), next: 'hub' },
      s5Night: { text: '(He looks at you for a long time. Then he takes off his cap, and puts it on your head.) Midnight and three. Walk to the corner and back, and look at the dark as if it owed you money. (He picks up his bag.) At six I lay a brick. (He goes down the road, and does not look back, and then he does.)', action: (c) => { for (let i = 0; i < WATCHES.length; i++) c.set('s5_watch' + i, false); c.set('s5_night', day(c)); }, next: 'hub' },
    },
  });
  add(D, 'gheri', {
    front: [T('stalpul5', { text: 'A thermos of coffee, Gheri — for a night at the Combinat.', cond: (c) => active(c, 'stalpul5', 20) && !c.flag('s5_gheri'), next: 's5Coffee' })],
    nodes: { s5Coffee: { text: 'At the Combinat? All night? (He fills a thermos, black, and puts a shawarma on top of it without asking.) For the Paznic, șefu\'? No: for you, in his place. (He waves away the money.) Nobody pays Gheri for a night like that.', action: (c) => c.set('s5_gheri'), next: 'hub' } },
  });
  add(D, 'petrisor', {
    front: [T('stalpul5', { text: 'A litre of petrol for the Paznic\'s lantern, Petrișor.', cond: (c) => active(c, 'stalpul5', 20) && !c.flag('s5_petrisor'), next: 's5Petrol' })],
    nodes: { s5Petrol: { text: 'A litre? For a LANTERN? (He looks at the pump as if it had insulted him.) Chief, I sell litres to cars. (He fills a bottle anyway, and does not write it in the register.) For the Paznic. He guarded my pump in 1994 for a week, for nothing, when nobody guarded anything.', action: (c) => c.set('s5_petrisor'), next: 'hub' } },
  });
  add(D, 'relu', {
    front: [T('stalpul5', { text: 'If a brick is laid at Drumul Combinatului 4 — is it the bank\'s?', cond: (c) => active(c, 'stalpul5', 20) && !c.flag('s5_relu'), next: 's5Relu' })],
    nodes: { s5Relu: { text: '(He consults his book, then the ceiling.) A brick in a wall is collateral. A brick in the hand is a brick. A brick going into a wall… (He thinks.) is a brick in transit. The bank does not sing about bricks in transit. Lay it.', action: (c) => c.set('s5_relu'), next: 'hub' } },
  });

  // ================================================================ LATER (the cămin)
  add(D, 'pantelimon', {
    front: [
      T('maiTarziu', { text: 'The receipt says «MAI TÂRZIU x1», Moș Pantelimon.', cond: (c) => BON(c) && c.succeeded('restul') && fresh(c, 'maiTarziu'), next: 'mtStart' }),
      T('maiTarziu', { text: 'The cassette of 1998?', cond: (c) => active(c, 'maiTarziu', 20) && !c.has('caseta1998') && !c.flag('mt_caseta'), next: 'mtTape' }),
    ],
    nodes: {
      mtStart: { text: '(He stops in the road with his shopping bag.) Later. (He laughs, once.) «Redeschidere: mai târziu». 17 October 1998, the discotecă, and I was at the turntable — the cassette, the big speakers from the Combinat — and at 23:47 the power went. In the middle of a word. Everybody stood in the dark and waited for the end of the song. (He looks at the cămin.) We are still waiting. That night never finished. Finish it.', action: (c) => c.startQuest('maiTarziu'), next: 'hub' },
      mtTape: { text: '(He takes a key from his bag.) In the cabinet in my office, the C90 with the label in felt pen. It stops at 23:47. (He gives you the key, then thinks better of it and gives you the cassette itself, from his coat.) I have carried it since 1998. In case.', action: (c) => { c.give('caseta1998'); c.set('mt_caseta'); }, next: 'hub' },
    },
  });
  add(D, 'turbo', {
    front: [
      T('maiTarziu', { text: 'Your father\'s car stereo, Turbo — for the cămin, on Saturday night?', cond: (c) => active(c, 'maiTarziu', 20) && !c.flag('mt_turbo'), next: 'mtStereo' }),
      T('maiTarziu', { text: 'Play the cassette in the Dacia — now, at two hundred.', cond: (c) => c.active('maiTarziu') && (c.has('caseta1998') || !!c.flag('mt_caseta')), next: 'mtFast' }),
    ],
    nodes: {
      mtStereo: { text: 'Tata\'s stereo? (He touches the dashboard.) It plays cassettes. Only cassettes. It refused CDs in 2004, on principle. (He unscrews it, with the speakers, in ten minutes.) Saturday. I carry it. Nobody touches the volume but me.', action: (c) => c.set('mt_turbo'), next: 'hub' },
      mtFast: { text: 'NOW? (He is already in the driver\'s seat.) Get in, boss. (The cassette goes in. The Dacia goes out, onto the forest road, at two hundred.)', action: (c) => { c.end(); later(() => R(c).discoScene('B')); } },
    },
  });
  add(D, 'costel', {
    front: [T('maiTarziu', { text: 'The power in the cămin went at 23:47 in 1998. Can you look at it?', cond: (c) => active(c, 'maiTarziu', 20) && !c.flag('mt_costel'), next: 'mtFuse' })],
    nodes: { mtFuse: { text: '(He goes in, and comes out an hour later black to the elbows.) The fuse of 1998. Still there, blown, with a nail in it. (He holds up the nail.) Somebody put a nail in it in 1999 and never turned it on. (He puts in a wire.) Now it is a wire. It will hold till midnight. After midnight, it is philosophy.', action: (c) => { c.time(1); c.set('mt_costel'); }, next: 'hub' } },
  });
  add(D, 'nuya', {
    front: [T('maiTarziu', { text: 'The end of the song of 1998, Nuya?', cond: (c) => active(c, 'maiTarziu', 20) && !c.flag('mt_nuya'), next: 'mtNuya' })],
    nodes: { mtNuya: { text: '(He stops the tricycle.) Nuya was outside the door, in 1998: too young, too loud. When the power went Nuya was singing the end of it, outside, alone. Nobody heard. (He tunes the cobza.) Nuya still has the end. Nuya has kept it twenty-eight years. It is not a long end. It is one word, and then the tune.', action: (c) => c.set('mt_nuya'), next: 'hub' } },
  });
  add(D, 'bebe', {
    options: [T('maiTarziu', { text: 'A bar at the cămin on Saturday night, Nea Bebe?', cond: (c) => c.active('maiTarziu') && !c.flag('mt_bebe'), next: 'mtBar' })],
    nodes: { mtBar: { text: 'In 1998 I ran the bar at that disco. When the power went, I poured in the dark, by ear. (He picks up a bottle.) I will pour again. By ear, if necessary.', action: (c) => c.set('mt_bebe'), next: 'hub' } },
  });

  // ================================================================ THE POT FROM TREVISO (Domnul Sandu)
  add(D, 'sandu', {
    front: [
      T('oalaTreviso', { text: 'The receipt says «OALĂ (TREVISO) x1», Domnule Sandu.', cond: (c) => BON(c) && c.done('ciorbaLuiSandu') && fresh(c, 'oalaTreviso'), next: 'otStart' }),
      T('oalaTreviso', { text: 'Will you answer her this Sunday, at the Mixt? Tanti Leni keeps it open.', cond: (c) => active(c, 'oalaTreviso', 20) && !!c.flag('ot_maria') && !!c.flag('ot_leni') && !c.flag('ot_sandu'), next: 'otSandu' }),
    ],
    nodes: {
      otStart: { text: '(He puts his hand on the pot on the stand: aluminium, polished, dented on one side.) Nine years on a building site in Treviso. Forty Romanians, two Italians, this pot. (He takes his hand away.) I give it the day I have something to tell my wife. (He looks at the mud.) For four years I had nothing to tell her.', action: (c) => c.startQuest('oalaTreviso'), next: 'hub' },
      otSandu: { text: '(He looks at his ciorbă, his stand, his planks, the queue — there is a queue.) This once. (He straightens his apron.) I will tell her about the ciorbă. And the customers. And the mud — no. Not the mud. (A pause.) Yes. The mud. She will laugh.', action: (c) => c.set('ot_sandu'), next: 'hub' },
    },
  });
  add(D, 'maria', {
    front: [T('oalaTreviso', { text: 'Does Sandu\'s wife ever telephone, Baba Maria?', cond: (c) => active(c, 'oalaTreviso', 20) && !c.flag('ot_maria'), next: 'otMaria' })],
    nodes: { otMaria: { text: 'Every Sunday at eight in the evening, on the telephone of the Mixt, the only one in Borcanu with a wire. For four years. (She lowers her voice.) He has never once gone. Leni lets it ring nine times and then says «he is not here». He is always here. He is across the road.', action: (c) => c.set('ot_maria'), next: 'hub' } },
  });
  add(D, 'leni', {
    front: [T('oalaTreviso', { text: 'Keep the shop open on Sunday at eight, for Sandu\'s call?', cond: (c) => active(c, 'oalaTreviso', 20) && !c.flag('ot_leni'), next: 'otLeni' })],
    nodes: { otLeni: { text: '(She looks at the telephone on the wall, black, with a lock on the dial.) Four years I have said «he is not here». (She takes the little key off her neck.) Sunday at eight the shop is open, and the lock is off. If he comes I will go into the storeroom and count tins very loudly.', action: (c) => c.set('ot_leni'), next: 'hub' } },
  });
  void back;
}
