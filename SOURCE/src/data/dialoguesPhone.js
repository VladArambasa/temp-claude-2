// The telephone: who answers the five numbers, and what they say. A call is a dialogue with
// a voice on the line (systems/phone.js); what the voice promises, it sends (services.js).
import { G } from '../game.js';
import { protestOn } from '../world/protest.js';
import { fightOn } from '../systems/happenings.js';
import { poisonState } from '../systems/saorma.js';

const down = () => !!G.player?.dead;
const collectorsHere = () => !!G.bank?.men?.some((m) => m.active && (m.phase === 'arrive' || m.phase === 'fight'));
const burning = () => !!G.trashFire?.burning?.();
const svc = (k) => G.services?.status?.(k) || 'idle';          // idle | coming | there | leaving
const night = () => { const h = G.clock?.hours ?? 12; return h >= 23 || h < 6; };
const place = () => G.services?.whereName?.() || 'Borcanu de Jos';
const driverName = () => (G.taxi?.driverId?.() === 'gelu' ? 'Gelu' : 'Mache');
const cap = (t) => (t ? t[0].toUpperCase() + t.slice(1) : t);

export const DIALOGUES_PHONE = {
  // ------------------------------------------------------------------ 22-22-22, POLIȚIA
  phone_police: {
    start: () => (down() ? 'down' : svc('police') !== 'idle' ? 'onWay' : collectorsHere() ? 'collectors' : 'hub'),
    nodes: {
      hub: {
        text: ['Poliția, county dispatch. Go ahead.', 'Poliția. Dispatch. (Something is being stirred in a cup.) Go ahead, please.'],
        options: [
          { text: 'I want to report a crime.', next: 'crime' },
          { text: 'I want to report Agent-șef Bulă.', next: 'bula' },
          { text: 'Relu and Feri, from Bank-Cor, are coming for me.', cond: () => !!G.flags.collectorsOut, next: 'notYet' },
          { text: 'Nothing. Wrong number.', next: 'wrong' },
        ],
      },
      crime: { text: 'Where? Borcanu de Jos? That is Agent-șef Bulă\'s post. Go to him. He has no telephone, but he has a station, a desk and a sandwich. In that order of importance.', next: 'hub' },
      bula: { text: '(A long silence on the line.) Write it down. In two copies. Send one to us and one to him: he likes to know who complains about him. He writes it down. In two copies.', next: 'hub' },
      notYet: { text: 'Coming? Then they are not there yet. We cannot arrest a debt, citizen. Call us when somebody is actually hitting you. Not before: we have one car.', next: 'hub' },
      wrong: { text: 'Then hang up. The line is for emergencies and for my mother.', end: true },
      collectors: {
        text: 'Poliția, county dispatch. Go ahead. …What is that noise?',
        options: [
          { text: 'Two men are beating me! Relu and Feri, Bank-Cor\'s debt collectors!', next: 'collectors2' },
          { text: 'Nothing. Sorry.', next: 'wrong' },
        ],
      },
      collectors2: {
        text: (c) => `Bank-Cor. In Borcanu de Jos. (Papers.) That is Agent-șef Bulă's area, and Agent-șef Bulă says they are his cousins and that collecting is not a crime. We are not their cousins. A patrol is on its way to ${place()}. Stay alive until it gets there.`,
        action: () => G.services?.request('police'),
        end: true, endText: '(Run.)',
      },
      onWay: { text: ['The patrol is on its way. It is a Dacia; it is coming as fast as a Dacia comes.', 'Yes, yes, they know. They are on the road. They have the siren on, which slows them down, because people stop to look.'], end: true },
      down: { text: 'Poliția. …Hello? You do not sound well. Call the Salvarea: 33-33-33. We only come for people who are standing up.', end: true },
    },
  },

  // ------------------------------------------------------------------ 33-33-33, SALVAREA
  phone_salvare: {
    start: () => (svc('ambulance') !== 'idle' ? 'onWay' : down() ? 'down' : 'hub'),
    nodes: {
      down: {
        text: 'Salvarea, dispatch. What happened? …Hello?',
        options: [{ text: '(From the ground) I am down… Borcanu de Jos… or near it…', next: 'down2' }],
      },
      down2: {
        text: (c) => `${place()}. Again. Do not move, do not eat anything, and if you can manage it, do not die: the paperwork is terrible. The car is on its way.`,
        action: () => G.services?.request('ambulance'),
        end: true, endText: '(Wait. Lie still. You are good at it.)',
      },
      hub: {
        text: (c) => (poisonState() === 'sick'
          ? 'Salvarea. What happened? …You are breathing like somebody who has eaten something.'
          : ['Salvarea, dispatch. Is anybody down?', 'Salvarea. Speak. Is somebody lying on the ground?']),
        options: [
          { text: 'I ate a shawarma at Gheri\'s.', cond: () => poisonState() === 'sick', next: 'saorma' },
          { text: 'I am hurt.', cond: () => G.player.health < G.player.maxHealth * 0.6, next: 'hurt' },
          { text: 'I am not hurt. Could you just take me out of the valley, to town?', next: 'lift' },
          { text: 'Nobody is down. I was just asking.', next: 'nobody' },
        ],
      },
      lift: { text: 'To town. (A long breath on the line.) Citizen: are you down? Bleeding? Green? …No. Then you are not a stretcher. Over the rubble in the tunnel the gendarmes let through stretchers, and on the stretchers the sick, and that is the whole list. You are a pedestrian. Pedestrians wait for the tunnel. Call us when you are down: then we come, and then you go to town, and then you come back. Everybody comes back.', end: true },
      saorma: { text: '(To somebody in the room) Another one from Gheri. (To you) Asistenta Viorica, at the dispensary in Borcanu de Sus, has what you need. Go now. If you fall down on the way, call again: then we come.', end: true },
      hurt: { text: 'You can hold a telephone? Then you can walk. Asistenta Viorica, in Borcanu de Sus, or a bed and a night\'s sleep. We come for people who are down, not for people who are talking.', end: true },
      nobody: { text: 'Then do not keep the line busy. We have one car for the whole county, and the car has one spare wheel, and the spare wheel is on the car.', end: true },
      onWay: { text: 'The car is coming. We know where you are. Do not move. You cannot? Good, then it is easy.', end: true },
    },
  },

  // ------------------------------------------------------------------ 44-44-44, POMPIERII
  phone_pompieri: {
    start: () => (down() ? 'down' : svc('fire') !== 'idle' ? 'onWay' : burning() ? 'fire' : 'hub'),
    nodes: {
      fire: {
        text: 'Pompierii. Where is the fire?',
        options: [
          { text: 'In Borcanu de Jos, behind Nea Tache\'s house: a barrel of burning rubbish.', next: 'fire2' },
          { text: 'Nowhere. Sorry.', next: 'nothing' },
        ],
      },
      fire2: {
        text: 'Rubbish. Plastic, slippers, in the middle of the night. (A sigh.) We are coming, Ulița Gardului. And we will not tell the police: a fire is ours, not theirs. Do not touch anything, and do not stand downwind.',
        action: () => G.services?.request('fire'),
        end: true,
      },
      hub: {
        text: (c) => (c.G.flags.cauldronLit
          ? 'Pompierii. Where is the fire? …The cauldron, in the square? That is the Boiling. We are coming to eat, not to put it out.'
          : ['Pompierii. Where is the fire?', 'Pompierii, go ahead. What is burning?']),
        options: [
          { text: 'There is no fire.', next: 'nothing' },
          { text: 'My heart. For the zacuscă.', next: 'heart' },
        ],
      },
      nothing: { text: 'Then why are you calling? Call us when something burns. Not the zacuscă: if the zacuscă burns, that is your problem, and your grandmother\'s.', end: true },
      heart: { text: '(A pause.) Drink some water. That we can recommend professionally.', end: true },
      onWay: { text: 'We are on our way. The water is in the tank, the tank is on the truck, and the truck is on the road. Mostly on the road.', end: true },
      down: { text: 'Pompierii. …You sound like somebody lying down. For that, the Salvarea: 33-33-33.', end: true },
    },
  },

  // ------------------------------------------------------------------ 55-55-55, JANDARMERIA
  phone_jandarmi: {
    start: () => (down() ? 'down' : svc('gendarmes') !== 'idle' ? 'onWay' : protestOn() ? 'protest' : 'hub'),
    nodes: {
      protest: {
        text: 'Jandarmeria, duty officer. Speak.',
        options: [
          { text: 'There is a protest in the square of Borcanu de Jos. The Liga Anti-Roșie.', next: 'protest2' },
          { text: 'Nothing. Wrong number.', next: 'wrong' },
        ],
      },
      protest2: {
        text: 'A protest. Authorised?',
        options: [
          { text: 'I do not think so.', next: 'protest3' },
          { text: 'They are against tomatoes.', next: 'protest3' },
        ],
      },
      protest3: {
        text: '(To somebody else) In Borcanu de Jos, against tomatoes. (Laughter, then silence.) …We are coming. Four men and a van. Tell them to stay where they are. Or do not: they never do.',
        action: () => G.services?.request('gendarmes'),
        end: true,
      },
      hub: {
        text: ['Jandarmeria. Is there a crowd? A riot? A football match?', 'Jandarmeria, duty officer. What crowd?'],
        options: [
          { text: 'The Zacuscari are fighting in the square, with bats.', cond: () => fightOn(), next: 'clans' },
          { text: 'The protest was yesterday. Or it is next Saturday.', next: 'saturday' },
          { text: 'No crowd. Sorry.', next: 'wrong' },
        ],
      },
      clans: { text: 'Beans against mushrooms? On a Wednesday? That is folklore, not public order. Call the Ministry of Culture.', end: true },
      saturday: { text: 'Then call us on Saturday, between ten and two, while they are at it. We do not come for a crate and a banner.', end: true },
      wrong: { text: 'Then do not call the Jandarmeria. We come for crowds, not for two people and a goose.', end: true },
      onWay: { text: 'The van is on the road. The men have their helmets on. One of them has his helmet on backwards. They are coming.', end: true },
      down: { text: 'Jandarmeria. …Citizen, you are breathing like a man lying in the road. For that, the Salvarea: 33-33-33.', end: true },
    },
  },

  // ------------------------------------------------------------------ 555-2222, TAXI CAXI
  phone_taxi: {
    start: () => {
      const T = G.taxi;
      if (down()) return 'down';
      if (!T) return 'nobody';
      if (T.riding) return 'inside';
      if (T.pickup && T.state === 'driving') return 'coming';
      if (T.pickup && T.state === 'arrived') return 'waiting';
      return night() && T.state === 'stand' ? 'sleepy' : 'hub';
    },
    nodes: {
      hub: {
        text: () => (driverName() === 'Mache'
          ? ['Taxi Caxi, Mache speaking! Where are you? I mean: where are you, so that I can come?', 'Alo! Taxi Caxi! Mache! Speak up, the engine is running. It is always running.']
          : ['Taxi Caxi, Gelu. Where shall I come?', 'Taxi Caxi, Gelu Ambreiaj. Tell me where you are and stay there.']),
        options: [
          { text: 'Come and pick me up.', next: 'come' },
          { text: 'How much does it cost?', next: 'price' },
          { text: 'Nothing. Wrong number.', next: 'wrong' },
        ],
      },
      sleepy: {
        text: () => (driverName() === 'Mache' ? 'Hrr… alo… Taxi Caxi… Mache… at night it is double… where… where are you?' : '(He picks up at the first ring, wide awake, or pretending.) Taxi Caxi. Night rate. Where are you?'),
        options: [
          { text: 'Come and pick me up.', next: 'come' },
          { text: 'Sorry. Go back to sleep.', next: 'sleepBack' },
        ],
      },
      come: {
        redirect: () => {
          const r = G.taxi?.callFor?.() || 'none';
          return r === 'coming' ? 'coming2' : r === 'near' ? 'near' : r === 'cave' ? 'cave' : r === 'busy' ? 'coming' : 'noroad';
        },
      },
      coming2: {
        text: () => `${cap(G.taxi?.pickupWhere?.() || 'on the road nearest to you')}: that is where I stop, there is the road. ${driverName() === 'Mache' ? 'Five minutes. Taxi minutes.' : 'I am on my way.'} The meter starts when you get in.`,
        end: true,
      },
      near: { text: 'Look up. No, the other way. I am right there: the yellow Dacia with the sign on the roof. Come, I do not bite. The clutch bites.', end: true },
      cave: { text: 'Peștera Cepei? No. Not there. The Părinte forbids it, and so does the clutch. Walk out to the forest road and call again.', end: true },
      noroad: { text: 'Where you are, there is no road. Not even a provisional one. Walk to a road and call again.', end: true },
      coming: { text: ['I am on my way! I am driving and talking on the telephone at the same time. Do not tell the Părinte.', 'Coming, coming. I can see the road. Mostly.'], end: true },
      waiting: { text: () => `I am waiting for you, ${G.taxi?.pickupWhere?.() || 'on the road'}. The engine is running. The meter is not. Yet.`, end: true },
      inside: { text: '(He looks at you from the driver\'s seat, the telephone at his ear.) …I can hear you twice. You are in the taxi.', end: true },
      price: { text: 'Coming to you is free: it is a service of the parish. From where I pick you up: five thousand to start, forty lei the metre, double at night. Same as at the stand.', next: 'hub' },
      sleepBack: { text: 'Zzz… thank you… zzz…', end: true },
      wrong: { text: 'Wrong number? There is only one number. This is it.', end: true },
      nobody: { text: '(It rings. Nobody answers.)', end: true },
      down: { text: 'Alo? Taxi Caxi! …You are lying down? For that you call the Salvarea, 33-33-33. The taxi is for people who can sit.', end: true },
    },
  },

  // ------------------------------------------------------------------ the crews, if you talk to them
  crew: {
    start: (c) => 'c_' + (c.npc.def.service || 'police'),
    nodes: {
      c_police: { text: (c) => (G.flags.collectorsArrested ? ['Was it you who called? You did well. Those two are going to the county, notebook and all.', 'Agent-șef Bulă? We know him. Everybody knows him. That is why we came.'] : ['Move along, citizen. We are working here.', 'Papers? No, not yours. Move along.']), end: true },
      c_ambulance: { text: ['Not now, we have a patient. …You were the patient? Ah. Then still not now.', 'Thirty years on the Salvare. I have carried two mayors and a cow. The cow was urgent.'], end: true },
      c_fire: { text: ['Keep back. The water is cold and the hose is nervous.', 'Plastic, slippers and a raincoat. In the middle of the night. Nothing surprises us any more.'], end: true },
      c_gendarmes: { text: ['Move along! …Was it you who called? Thank you for your cooperation. Now move along.', 'The tomato is a fruit? Sir, they called me for public order, not for botany.'], end: true },
    },
  },

  // ------------------------------------------------------------------ the municipal hospital
  hospital: {
    start: (c) => 'h_' + c.npc.id,
    bye: 'Thank you.',
    nodes: {
      h_ghipsaru: {
        hub: true,
        text: (c) => (c.G.flags.hospital ? ['Ah, bed five. The Salvarea brought you in, from the ground, from Borcanu de Jos. You are in one piece. Mostly in one piece.', 'Bed five. Pulse: present. Temperature: Romanian. You may go.'] : ['Who let you in? Visiting hours are from three to five.']),
        options: [
          { text: 'What happened to me?', next: 'what' },
          { text: 'Can I go home?', next: 'home' },
          { text: 'Why back to Borcanu? I could just go home from here, from town.', next: 'why' },
          { text: '(Slip him an envelope: 50,000 lei.)', cond: (c) => c.money() >= 50000 && !c.flag('plic'), action: (c) => { if (c.pay(50000)) { c.set('plic'); c.useSkill('bureaucracy', 2); } }, next: 'plic' },
        ],
      },
      what: {
        text: (c) => {
          const k = c.G.flags.hospital?.cause;
          if (c.flag('saormaPumped')) return 'Shawarma. From Gheri. We pumped it out. This week I have had three from Gheri, two from the wedding in Valea Mare and one who ate the decorations. Next time, eat at home.';
          if (k === 'goose') return 'A goose. (He writes it down.) We get a lot of geese from Borcanu de Jos. Nea Fănică in bed three is also a goose.';
          return 'You were found on the ground, which is where the Salvarea finds most people. Bruises, a bump, wounded dignity. Nothing that tea and the bus cannot cure.';
        },
        next: 'h_ghipsaru',
      },
      home: { text: 'You may. The door at the end of the ward: the Salvarea takes you to the tunnel, the boys carry you over the rubble on the stretcher, and on your side the bus takes you to the Autogara. And try not to come back: the bed is needed, and the beans in the canteen are worse than whatever brought you here.', next: 'h_ghipsaru' },
      why: {
        text: 'From here? (He reads your sheet.) «Domiciliu: Borcanu de Jos.» The Salvarea writes down where it picks you up, and for the county that is where you live now. The county does not lose patients: it gives them back the way it took them. And the way is the tunnel, and in the tunnel is the heap, and over the heap the gendarmes let nothing through but the Salvarea\'s stretcher. On your feet you are a pedestrian in a collapsed tunnel, which is forbidden; on the stretcher you are a medical emergency, which is not. So: you went out lying down, and you go back lying down. In Borcanu de Jos you leave lying down and come back lying down. (He signs.) To leave standing up, wait for them to empty the tunnel. Also, you are in pyjamas, and your shoes are in Borcanu.',
        next: 'h_ghipsaru',
      },
      plic: { text: '(The envelope disappears into his coat with the speed of thirty years of practice.) What envelope? I see no envelope. You are healthy as a bull. I am writing you a prescription: tea. Twice a day. Go with God, and by bus.', next: 'h_ghipsaru' },
      h_tamara: {
        hub: true,
        text: ['You are awake! Tea is at nine. And at two. And at seven. It is the same tea.', 'Do not get up too fast. Slowly. Like that. Good.'],
        options: [
          { text: 'Where am I?', next: 'where' },
          { text: 'How do I get home?', next: 'bus' },
          { text: 'Who brought me here?', next: 'who' },
        ],
      },
      where: { text: 'The Spitalul Municipal, in Cucuieții din Deal: the capital of Urlați county. Salonul 4, bed five. Forty-seven kilometres from Borcanu de Jos, they tell me. I have never been. Nobody has ever been, except the people who come from there, on a stretcher.', next: 'h_tamara' },
      bus: { text: 'The door at the end of the ward. The Salvarea takes you as far as the tunnel; Florin and Nea Costică carry you over the rubble on the stretcher — healthy or not, over the rubble only stretchers go — and on the other side the bus is waiting: the one that brought you in, stuck on your side since the tunnel came down behind it. It takes you to the Autogara, if the chicken allows.', next: 'h_tamara' },
      who: { text: 'The Salvarea. Florin and Nea Costică. Nea Costică drove with one hand and ate a sandwich with the other, but you did not notice: you were down.', next: 'h_tamara' },
      h_fanica: {
        hub: true,
        text: ['And you? A goose?', '(He points at his plastered leg with his crutch.) Three weeks. For a goose.'],
        options: [
          { text: 'What happened to you?', next: 'goose' },
          { text: 'Is the food good?', next: 'food' },
        ],
      },
      goose: { text: 'One goose. From the flock that goes down to the river at six. I stood in the line. You do not stand in the line. The gander came, then the whole family, then the cousins from the other street. When you go back, give my regards to the goose. No — do not. Run.', next: 'h_fanica' },
      food: { text: 'Very good. I have not seen it, but it says so on the board. Beans on Monday, beans on Thursday, and on Sunday a surprise, which is also beans.', next: 'h_fanica' },
      bye: { text: ['Get well.', 'Go, go. And by bus.'], end: true },
    },
  },
};
