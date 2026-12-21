// Dialogues of the night and of the two parties: Iancuț «Turbo», the young Ceaunar who drives at
// night (systems/night.js), and Căpitan (r.) Claudiu V. Todor of the Partidul Național
// Muncitoresc (world/parties.js). (Moș Iancu's crow, Mărsia's shop and the Mayor's party are
// options in their own trees, in dialogues.js and dialoguesHappen.js.)
export const DIALOGUES_NIGHT = {
  // ------------------------------------------------------------------ IANCUȚ «TURBO»
  turbo: {
    start: 'hub',
    bye: 'Respect, boss.',
    nodes: {
      hub: {
        hub: true,
        text: [
          '(He lowers his sunglasses one centimetre, looks at you over them, and pushes them back up.) Boss. Iancuț. Turbo, for friends. For enemies, also Turbo.',
          'Admire the car, boss. From there. Admiring is free.',
          '(He checks the time on one watch, then on another, then on a third. They do not agree.) Early. It is always early, until it is late.',
        ],
        options: [
          { text: 'Why «Turbo»?', next: 'name' },
          { text: 'Why five watches?', next: 'watches' },
          { text: 'Where do you go at night?', next: 'night' },
          { text: 'You could kill somebody, driving like that.', next: 'kill' },
          { text: 'Somebody ran me over last night. In a black Dacia.', cond: (c) => !!c.flag('turboHitMe'), next: 'hitMe' },
          { text: 'Your grandfather has a crow.', cond: (c) => !c.has('cioara'), next: 'crow' },
        ],
      },
      name: { text: 'Because the Dacia has a turbo, boss. I put it in myself. From a tractor. (He pats the bonnet.) Two hundred on the counter. The counter says one hundred and forty, but the counter lies; I set it myself.', next: 'hub' },
      watches: { text: 'Five time zones, boss. Borcanu de Jos. Borcanu de Sus — one minute ahead, they are proud people. Bacău. Italy, where my cousin is. And my mother, who is always somewhere else. Three on the left, two on the right. Balance. Like in driving.', next: 'hub' },
      night: { text: 'The disco in Bacău, boss. The road is empty at night, that is the beauty of it: nobody on it. Mostly nobody. (He scratches his neck.) If somebody is on it, they jump. People here are very good at jumping. Grandfather says it is my fault. I say it is a sport.', next: 'hub' },
      kill: { text: 'Me? I have never killed anybody, boss. Hit, yes. A few. They all got up. Most of them. And I always say sorry: I wind down the window, I say «Sorry, boss!», and I go. A gentleman. The Salvarea knows me by name.', next: 'hub' },
      hitMe: { text: '(He takes off the sunglasses. He has very kind eyes. He puts the sunglasses back on.) Boss… that was you? At night everybody looks the same. Like a cone. Sorry, boss. Respect. Next time, jump left: I always go right.', action: (c) => c.set('turboHitMe', false), next: 'hub' },
      crow: { text: 'Aurica? She is smarter than me, boss. Grandfather says so every day, so it must be true. She steals, I drive: everybody has a talent. If you buy her, keep her away from the car. She takes the hubcaps. She took a watch once. One of these. I got it back. (He counts them again.)', next: 'hub' },
      bye: { text: ['Respect, boss! Pa!', 'Mind the road, boss. Especially at night. Especially on the right.'], end: true },
    },
  },

  // ------------------------------------------------------------------ CLAUDIU V. TODOR
  claudiu: {
    start: 'hub',
    bye: 'Dismissed.',
    nodes: {
      hub: {
        hub: true,
        text: [
          '(He stands up when you come in, then sits down again, at an angle of exactly ninety degrees.) Claudiu V. Todor. Partidul Național Muncitoresc. State your business.',
          'At ease, citizen. Speak. Briefly. Then more briefly.',
        ],
        options: [
          { text: 'What does the V. stand for?', next: 'v' },
          { text: 'What does the PNM want?', next: 'want' },
          { text: 'How is the PNM different from the Mayor\'s party?', next: 'diff' },
          { text: 'You were in the Army?', next: 'army' },
          { text: 'They say the dead vote in Borcanu de Jos.', next: 'dead' },
          { text: 'I met them. The Mayor\'s voters. At night, out of the ground.', cond: (c) => !!c.flag('nightSeen_zombies'), next: 'met' },
        ],
      },
      v: {
        text: 'Nothing. (Pause.) I added it in 2009. «Claudiu Todor» sounds like a man who sells tyres. «Claudiu V. Todor» sounds like a general. Victor, Valentin, Vasile, Vulturul — the people can choose. That, citizen, is democracy.',
        action: (c) => c.achieve('claudiuV'),
        next: 'hub',
      },
      want: { text: 'Order. Discipline. Asphalt. A paved road to every gate, a flag on every gate, and every gate painted the same green. The Mayor wants the same things, but with a ladle. We do not need a ladle. We have a plan. It is on the wall. With pins.', next: 'hub' },
      diff: { text: 'They are Liberal and Workers\'. We are National and Workers\'. It is a completely different thing. Completely. (He thinks about it.) One word. It is a whole word. Some wars were about less.', next: 'hub' },
      army: { text: 'Twenty years. Căpitan. Logistics, in Bacău. I counted boots. In 1997 the battalion was missing one boot; I found it in a lorry in Moldova, on the wrong foot. Two medals and a mention. That is the kind of man this commune needs: a man who finds the boot.', next: 'hub' },
      dead: {
        text: 'They say? I SAY. Every election the PLM gets more votes than the village has people. The difference lives in the cemetery. I have photographs. They are blurry; it was night. If you ever meet them — at night, by the graves, or anywhere at all — garlic zacuscă, citizen. A jar in the bag. They cannot stand it. Gheri sells it, and Baba Veta. You did not hear it from me.',
        action: (c) => c.set('garlicHint'),
        next: 'hub',
      },
      met: { text: '(He stands up. He sits down. He stands up again.) Witnesses. Finally, a witness. Write it down: date, hour, how many, which ones had the rosettes. …You did not write it down. Civilians. Next time, write it down, and carry garlic. One jar. It does not need to be opened. It is a deterrent, like a nuclear weapon, but with peppers.', next: 'hub' },
      bye: { text: '(He salutes. Then he remembers he is retired, and turns the salute into fixing his hair.) Dismissed.', end: true },
    },
  },
};

// Moș Iancu sells his crow (dialogues.js)
export const IANCU_CROW = {
  option: { text: 'Is that a crow on your shoulder?', cond: (c) => !c.has('cioara') && !c.flag('crowSold'), next: 'crow' },
  nodes: {
    crow: {
      text: 'Aurica. A hooded crow: grey coat, black hood, like a priest on holiday. She came to the fire twelve winters ago and never left. She steals: metal, small, shiny — spoons, thimbles, rings, a medal once, off a colonel. She brings it to whoever feeds her. I am old. I have enough spoons.',
      options: [
        { text: 'Would you sell her?', next: 'crowSell' },
        { text: 'A thief. Like a pet.', next: 'crowThief' },
      ],
    },
    crowThief: { text: 'Not like a pet. Like a business partner. She does the work, you do the selling, and nobody asks the crow anything, because she does not answer. The best partner there is.', next: 'crowSell' },
    crowSell: {
      text: 'Sell Aurica? She is not for sale. (He looks at the fire for a long time.) …Three hundred thousand. She eats bread and cheese, she hates the rain, and she does not go into houses. Send her out once an hour, not more: she has her dignity.',
      options: [
        { text: 'Here are 300,000 lei.', cond: (c) => c.money() >= 300000, action: (c) => { c.pay(300000); c.give('cioara', 1); c.set('crowSold'); c.achieve('crow'); }, next: 'crowSold' },
        { text: 'I do not have that much.', cond: (c) => c.money() < 300000, next: 'crowPoor' },
        { text: 'Let me think about it.', next: 'hub' },
      ],
    },
    crowPoor: { text: 'Then she stays with me, and with the fire. Come back richer. She will know: she can smell coins.', next: 'hub' },
    crowSold: { text: '(He holds out his arm; the crow walks down it and onto yours, looks at you with one eye, then with the other, and pecks your button, hard.) Go with this one, Aurica. …She is a she, the crow. Do not argue with her. Say «go» (press [G]) and she goes; she comes back with something. One job an hour.', next: 'hub' },
  },
};

// Mărsia's shop (dialoguesHappen.js)
export const MARSIA_SHOP = {
  option: { text: 'Do you make anything for the night?', next: 'night' },
  nodes: {
    night: {
      text: 'For the night? (He looks down the road, towards the forest.) Dogs. Every year, dogs come down out of the dark with foam on them. I cut lead pipe for them: bent at one end for the hand, wrapped in inner tube, heavy where it should be. And bayonets. K.u.K., like my great-grandfather\'s in the photograph. Ersatz. Better than the real ones; the real ones were Austrian.',
      options: [
        { text: 'Show me.', action: (c) => c.shop('marsia') },
        { text: 'Why lead?', next: 'lead' },
        { text: 'Another time.', next: 'hub' },
      ],
    },
    lead: { text: 'Because it is heavy, and it was there. The old baths of Borcanu de Sus were plumbed in lead in 1936. The baths are gone. The pipes are not. A dog that meets a lead pipe remembers it, if it remembers anything.', options: [{ text: 'Show me.', action: (c) => c.shop('marsia') }, { text: 'Another time.', next: 'hub' }] },
  },
};

// The Mayor on his party (dialogues.js)
export const PRIMAR_PARTY = {
  options: [
    { text: 'Tell me about the Partidul Liberal Muncitoresc.', next: 'plm' },
    { text: 'And Claudiu V. Todor?', next: 'todor' },
    { text: 'They say the dead vote for you.', next: 'dead' },
  ],
  nodes: {
    plm: { text: 'The PLM! Liberal AND Workers\'. Both. Why choose? Thirty-four years in the service of the commune and of the Primărie, which is the same thing. Our symbol is the ladle and the hammer: the ladle for the ciorbă on election day, the hammer for building. Eventually. Come by the headquarters on Ulița Prunilor, after four. There is flour.', next: 'hub' },
    todor: { text: 'Todor? A captain of logistics who thinks the commune is a barracks. He wants to paint every gate green. And that V. — nobody knows what it stands for. I asked at the county. They do not know either. I think it stands for «vanity».', next: 'hub' },
    dead: { text: 'Our voters are very loyal. Some have voted for us since 1990, including afterwards. Is that a crime? It is loyalty. (He lowers his voice.) If you ever meet them out at night… do not talk politics with them. And carry garlic. Not because of anything. As a precaution. Gheri has jars.', action: (c) => c.set('garlicHint'), next: 'hub' },
  },
};
