WORLD OF ZACUSCA  —  everything so far (version 1.0.1)
======================================================
A humorous Romanian low-poly open-world RPG. You are late. For the peppers.

THIS BUILD COMES IN THREE ZIPS (each an ordinary zip, each under 30 MB)
  WorldOfZacusca-1-game.zip             PLAY/ (the game), the whole SOURCE code and
                                        this file. Enough to play and to work on it.
  WorldOfZacusca-2-models.zip           SOURCE/assets/models/: every model as GLB
                                        (all but the interiors, which are in part 3).
  WorldOfZacusca-3-textures-sounds.zip  SOURCE/assets/textures/, sounds/, previews/
                                        and models/interiors/.
  Parts 2 and 3 are the exported asset library; the game itself does not need them.
  All three unpack into the same WorldOfZacusca folder and fill it in: extract them
  to the same place (7-Zip "Extract here", or unzip in a terminal). Windows' "Extract
  All" makes a folder per zip unless you give all three the same destination; a Mac
  makes "WorldOfZacusca 2" and "WorldOfZacusca 3": move their SOURCE/assets folders
  into the first one.

PLAY/     The game, ready to play.
          Double-click PLAY/index.html (Chrome, Edge, Firefox or Safari 15+),
          click NEW GAME, then click into the game to look around with the mouse.
          Saves are kept in the browser. If the page stays black, run
              python3 -m http.server 8000
          inside the PLAY folder and open http://127.0.0.1:8000 instead.

SOURCE/   The complete project:
            src/         the game: world, villagers, quests, dialogue, combat, UI,
                         procedural textures, music and sound effects
            assets/      models/    every model as GLB: villagers (rigged and animated),
                                    creatures, buildings, props, vehicles, furniture,
                                    nature, items, interiors and the whole valley
                         textures/  every texture as PNG
                         sounds/    footsteps and voices (WAV), effects, ambience and
                                    music (Ogg Vorbis), Nuya's hit and Bank-Cor singing
                         previews/  contact sheets of all the models
                         fonts/, icons/ — used by the game itself
                         README.txt explains the formats and how to import them into
                         Blender, Godot, Unity or Unreal.
            index.html, styles/, vendor/ (three.js)
            tools/export/ the exporter that wrote assets/ (npm run export-assets)
            launcher/    the small desktop program (Go) that wraps the game
            packaging/, scripts/   installer scripts for Windows, macOS and Linux
            tests/       the headless browser harness used for playtesting
          To work on it:  npm install,  then  npm run dev  (http://127.0.0.1:8080)
          npm run build makes PLAY/ again (dist/web). See SOURCE/README.md.

          The game does not load the files in assets/models, textures or sounds: it
          still generates everything by code when it starts. Those folders are the
          same content as ordinary files, for use anywhere else.

NEW: VERSION 1.0.1, FIXES FROM THE FOUR PLAYTHROUGHS
  Version 1.0.0 was played to all four of its endings (honest, corrupt, the prophecy
  and the lost election), and its code was read on the way. Everything that turned up
  is fixed. Saves from 1.0.0 load and carry on.

  What the playthroughs ran into
    - «Load last save» from the death screen left the falling camera running, and no
      night encounter could start again until a visit to the title screen. A load now
      lets go of it, and of the tilted camera.
    - A save loaded during a night no longer receives that night's reward: the night
      ends, quietly, in the game being left.
    - The copper wire. Trading the Combinat's only coil for the Ceaunari's wheel no
      longer locks the generator: Mărsia, up in Borcanu de Sus, sells copper wire by
      the coil («Costel says you sell copper wire»), and Costel and the journal send
      you to him once the Combinat's coil is gone.
    - Costel's other business (the street lamps, the wheels, the Dacia's road) stays
      open while the generator waits: «Something else, Costel» and «About the
      generator…» go back and forth.
    - The monastery's bell rope hangs on the west face of the tower, by the door, where
      a player can reach it.
    - Zacusca Unirii with a ceaun of your own gives three jars, not two.
    - Dozing (T) on the Rodac Trac while it still waits at its terminal counts the
      ride: the arrival, «Rodac Trac», and the receipt's ticket line.
    - The petrol queue says «Nobody in the queue: the pump is yours» instead of «-1
      ahead of you».
    - The endings fit the screen: the title stays at the top and the buttons at the
      bottom, only the story scrolls, and the notices step back while it is open.
    - The lost-election ending speaks of the rerun (the county watching, the cemetery
      struck off) and of the real margin of the count.

  What reading the code found
    - Article 7 no longer repeats the Great Boiling night after night. The Boiling is
      repeated once; at the repeat the elders who chose decide (paragraph 2), and an
      even jury leaves the Golden Cauldron with the Pătlăgeni. The notice says how to
      win it: four guilds at +20 with you, or a better jar.
    - Walking away from the gathered Boiling without stirring: at half past two the
      village goes home, and Doamna Floarea (or the Mayor) sets another date.
    - The Original Recipe. Mădălina Iuga no longer asks for it once it is back with
      Părintele Borcan; returned to him while it was promised to her, her quest fails
      instead of hanging; Borcan no longer starts «The Original Recipe» after it went
      to the plateau; and Paftenie's note, read early, still takes the quest straight
      to him.
    - The ballot box. A swap missed by eight on election day fails the quest (the
      Mayor then wants corruption at a hundred), and he offers it only while the box
      can still be had; on the honest road, after a lost count, the PLM's own full
      ballot box (their headquarters, when nobody is in) is the fifth proof for the
      Prefecture.
    - A kidnapping by the black ambulance no longer queues another black night.
    - A thrown jar of garlic zacuscă counts for the dead voters' night, like one in
      the bag.
    - Swearing to Iuga no longer closes the Roșiitas agent's door.
    - The stone door: a vegetable in the wrong hollow sends every vegetable back out,
      and the marks go dark.
    - Mădălina Iuga, her two workers and Doamna Rodica keep their own Sundays: no
      Liturgy, so a Sunday-morning battle finds Iuga on her balcony.
    - Dr. Ceapă gives his leave to fetch the Brotherhood's copy of the Statute once
      the Mayor has burned it (the long way, Thursday's initiation, still works).
    - The PLM's electoral roll, with the four gravestones read, becomes the Annotated
      Roll, a proof for the Prefecture.
    - Zacusca Unirii on every road: ask either Grand one about peace, and Mama
      Tudora's notebook is a quest.
    - The tax on mixt goes into an envelope, from Tanti Leni's till to the Mayor's
      desk; Mărsia's sling is in your hand when he gives it; the Ceaunari keep their
      fire from whoever burned their contract.
    - Smaller things: Tanti Leni quotes the price on her shelf; the receipt prints
      Nuya's song as 1:38, its real length; the mushroom sabotage says «after
      eleven»; on Turbo's night only a jump made on foot is a dodge; the Moldavian
      Flame achievement needs the monks out of sight; the Primărie's stamp checks its
      papers however it is used; the envoy's TOTAL prints the moment you step out of
      the Primărie; Nuya's song ends even when the browser holds the sound back; the
      empty jar's hour has to be waited inside the inn; the two halves of the receipt
      have to be in your hand (Moș Ilarion keeps another one in his sock); the lantern
      objective of «Where the Tomatoes Grow» is marked optional; with Turbo's watch
      Nea Ilie leaves on the dot and makes up lost minutes, and a bus that still comes
      in late is not «on time».
    - A new secret achievement, Încă Trei Ani (lose the election twice); and the secret
      «The Bus Came», which nothing ever gave, comes with the bus that is on time.

EARLIER: THE RECEIPT OF PROPHECY, A THIRD WAY OUT, SUNDAYS AND THE CARS
  The receipt of prophecy (main quest: The Receipt of Prophecy)
    The first time you walk into the inn, Nea Bebe's till prints a receipt by itself:
    the second half of the one that till number one of the Magazin Universal
    «Viitorul» printed in 1989, when its cashier, Moș Ilarion, walked into the Great
    Forest. Take it to him, bring both halves back, and pay the receipt at the till,
    part by part: 66 lines in eight parts, every corner of the valley and every one of
    its curiosities, Mitică and Tache's fence included. A line done before its part is
    printed counts the moment it appears. Every way out of Borcanu needs it paid in
    full, and what it is FOR depends on the road:
    - honest: the village's bill (every part paid: votes, and goodwill with every
      faction);
    - corrupt: the family's account (Doamna Rodica pays 40,000 lei and corruption a
      part);
    - the prophecy: the prophecy itself (25,000 lei and a jar of zacuscă a part).
    Part VIII is each road's own list; when it is done the till prints the TOTAL by
    itself. The journal shows the part in hand, line by line; read the receipt for
    the rest.

  The third way out: the prophecy
    Sign Moș Ilarion's receipt at his fire ("Where does the customer sign?") and you
    are nobody's man: the PNM and the red ring close for good. The last part of the
    receipt is the prophecy's own:
    - On Time: Turbo's Borcanu de Jos watch on Nea Ilie's wrist, and you at the
      Autogara when the Rodac Trac comes down on time, once;
    - The Twelve Metres: the asphalt of 2009, kept «for inventory» in the hut of the
      Ocolul Silvic, melted by the Ceaunari and laid on Domnul Sandu's twelve metres at
      seven in the morning;
    - Three Tears: the Great Onion, cut by a brother of the Onion;
    - the three peppers in the great pot (the Great Boiling), and an empty jar (ask
      Nea Bebe, and wait).
    TOTAL: ÎNTUNERIC. Under the till there is a key marked NU, for the hatch under the
    cellar of the inn. Ending: BONUL.

  The endings wait for the receipt
    PRIMARUL COMUNEI BORCANU (honest), TRIMISUL PRIMARULUI (corrupt) and BONUL (the
    prophecy) need the receipt paid in full: a mayor-elect with an unpaid receipt, or
    an envoy Doamna Rodica sends back to the till, stays in Borcanu until it is paid.
    PĂTLĂGEANU, ÎNCĂ O DATĂ needs no receipt.

  Nights the story orders
    The dice still roll, three nights in ten, but the story can order a night instead:
    the black ambulance after you beat Mădălina Iuga, the dead after the PLM's fresh
    registrations and on the eve of the election, the drunkards after the Great
    Boiling, Turbo once Aurica is yours, the rabid dogs once the Pumpkin King is dead,
    and every night line of the receipt still unpaid. An ordered night comes at a
    quarter past ten. When the story sends the black ambulance, its two ambulanțieri
    in pink can be fought off: a blow breaks a grab, and each of them, beaten, runs
    back to the van (achievement: Externat pe Proprie Răspundere).

  Județul Urlați
    Borcanu de Jos and Borcanu de Sus are one commune, Borcanu, in Urlați county,
    whose capital is Cucuieții din Deal. Win the election and you are mayor of both.
    Number plates follow the Romanian rules: UR, two digits and three letters (no Q,
    nothing starting with I or O, no 00, no names, nothing rude); MAI for the police,
    the firemen and the gendarmes; and Turbo's, from Bucharest, with dollars:
    B 777 BO$$.

  Sundays: the open houses
    From half past eight to a quarter to one on Sunday the whole valley is at the
    Liturgy, Borcanu de Sus included, and nobody locks a door. The seventeen houses
    that are always locked stand open, each with something of its own: Nea Gică's
    wall of theories, Nea Tache's side of the fence, Tanti Geta's notebook on what
    Floarea puts in her zacuscă, the Mayor's safe, Relu and Feri's register of
    debtors, Moș Pavel's nail. Be out before the family is back from church.

  Every car runs, with its key
    Costel hands you the Dacia's key when he puts the engine in. The other cars of the
    valley run too: Doamna Floarea's yellow Dacia, Nea Mitică's red one, Vasile's, the
    Stans', the Mayor's black car, Relu and Feri's in Borcanu de Sus, and the police
    car. Their keys are with their owners (Costel will tell you). Driving off in
    somebody else's car in front of anybody is a theft. Petrol at Petrișor's pumps on
    Saturdays, for any car whose key you have, or from a canister.

  Also
    - New achievements: Achitat, Semnătura Clientului, Amestecătorul de la Oraș,
      Externat pe Proprie Răspundere, Cu Cheia în Contact, Duminica, Ușa Deschisă,
      Parcul Auto.
    - The asset library (parts 2 and 3) is exported again: the seventeen new
      interiors, the cars of the valley, the keys, the receipts and the new books.

THE STORY OF THE PĂTLĂGENI, BENZINĂRIA LUI PETRIȘOR, AND A DACIA THAT RUNS
  Two ways out of Borcanu (main quest: The Way Home)
    The tunnel is down, and the Mayor will have it emptied «after the Boiling and the
    elections». Two roads out, and swearing to one side closes the other:
    - The honest road: win the Great Boiling, then the mayoral election. Your votes are
      the reputation of the seven factions (see below) and of the village at large; the
      new mayor empties the tunnel.
    - The corrupt road: run the Pătlăgeni's errands until your corruption reaches 100;
      the re-elected Mayor sends you as his envoy to the Prefect in Cucuieții din Deal,
      the capital of the county, in his black car, through a tunnel they empty for him.
    The journal has a Factions page: the seven factions, where you stand with each, your
    corruption, the Liga, and the election as it would go today.

  Why the hospital, but never home: the stretcher over the rubble
    In front of the heap in the tunnel stands a sign painted by hand: ACCES INTERZIS —
    PERICOL DE SURPARE — excepție: targa Salvării. On your feet you are a pedestrian in
    a collapsed tunnel; on the Salvarea's stretcher you are a medical emergency. So the
    Salvarea carries you over the heap to the Spitalul Municipal in Cucuieții din Deal,
    and the hospital sends you back: you are discharged «to domicile», and for the county
    your domicile is wherever the Salvarea found you. The bus that brought you is stuck
    on the valley side for good, and drives the ones who come back from the heap to the
    Autogara. In Borcanu you leave lying down and come back lying down. (Ask Doctorul
    Ghipsaru why you cannot just go home from town; or ask the Salvarea, 33-33-33, for a
    lift.) The county's crews come over the rubble on foot and take the cars the county
    keeps on this side.

  The Pătlăgeni and Mădălina Iuga
    - The Șapca: the Mayor's franchise shop, run by his wife, Doamna Rodica, on a new
      road east of the bank (Aleea Prosperității), with a giant red cap on the roof. It
      sells everything made of tomatoes, cheaper than anybody could grow them.
    - Hot Dog Șapca, at its door: Tinel, the Mayor's nephew. A tomato roll, a goose
      sausage, ketchup or muștar cu bulion, 40,000 lei: +50% health, vlagă and damage
      for twelve hours, and never food poisoning. (Gheri's shawarma still can poison
      you; Asistenta Viorica in Borcanu de Sus cures it.)
    - The tomatoes come at night, by handcart, through an old tunnel west of the
      monastery, from a plateau that is on no map: the plateau of Doamna Mădălina Iuga,
      born 1921, the tomato mafia, who brought down Ion Borcănescu in 1947 and has had
      the Pătlăgeni win every Great Boiling since. The Statute of 1931 is still in his
      file, in the Archive of the Primărie.
    - The Mayor's household — his wife, Agent-șef Bulă, Bank-Cor (Relu and Feri), the
      parish's tomato communion wine — all of it hers.

  The seven factions, and the Liga Anti-Roșie
    The Church, the Monastery, the Ceaunari, the Fasolari, the Ciupercari, the
    Brotherhood of the Onion (Dr. Ceapă's cult, under his tower, Thursdays at midnight)
    and the Meșteri (Cip-Cip is Mărsia's son: the birth certificate is in the Archive).
    Each is a block of votes and wants something. The Fasolari and the Ciupercari: help
    one sabotage the other, or unite them with Mama Tudora's zacuscă. The Liga
    Anti-Roșie (forty votes): find its mole, and it is yours; plant tomatoes on its
    president, and it is lost for good.

  Your own zacuscă, thrown
    Cook it at Doamna Floarea's summer stove or at the Ceaunari's fire. Q throws the jar
    in your hand, Z picks another kind; each kind hits differently: beans knock back,
    mushrooms keep working, hot ones burn, garlic is worst against Mădălina Iuga, blessed
    ones and Mama Tudora's hit hardest, and tomato she eats. Mărsia's sling makes them
    fly half as hard again.

  The Battle of the Tomatoes
    To win the Boiling you must first defeat Mădălina Iuga, on the balcony of her conac,
    with jars of your own zacuscă. Her minions are mutant tomatoes in gold chains, with
    jaundice-yellow eyes and black teeth, who stink and scream manele as they charge.
    Put on the Pumpkin King's crown, sit on his throne in the Strategic Reserve, and his
    court of mutant peppers and aubergines fights for you.

  The Great Boiling, judged again
    By the Statute of 1931, stamped again, the jury is the elders of the seven guilds,
    not the Mayor's household. Doamna Floarea sets the night once the Statute is in
    force, Mădălina Iuga is beaten and the PNM is registered.

  The PNM, the rally and the election
    Five signatures from five houses for Claudiu V. Todor's PNM. At his first rally he
    is killed by a jar of bulion (lot 47); his agenda is yours, and so is his candidacy.
    Then: who threw the jar, the dead on the electoral roll (the Prefecture, 0234-555-
    100, strikes them off), the debate by the statue the evening before, the election,
    the count read out in the square — and the appeal, if the PLM cheats.

  Benzinăria lui Petrișor
    On the west side of the main road, before the bridge: two pumps of 1983 under a
    canopy, a kiosk, a bench, the price board.
    - Lozul cel Mare: scratch cards, 10,000 lei; a million once in five hundred. Scratch
      them from your bag.
    - Roșiitas, «the mutual aid game of the tomato»: double your money in three days,
      eight times in all, a tranche every Friday. It is Caritas with tomatoes, and it is
      Mădălina Iuga's pyramid. Find it out — ask the ones who put money in, take
      Petrișor's register, report it to the county police or the Prefecture — and
      everybody gets four lei in ten back. Or, corrupt enough, sell it to your
      neighbours on commission.
    - Petrol once a week: Saturday, «in the pipes», at ten. The queue starts at six —
      Moș Pantelimon first, Mitică and Tache arguing who is second, and four more with
      red canisters — and each holds the pump for half an hour; at three it closes, and
      whoever is left goes home. Get in at the back, keep your place (walk off and it is
      gone; T to wait), and on your turn fill the Dacia or buy canisters.

  Costel's Dacia, on the road (new quest: Pe Roțile Ei)
    After Patru Roți Costel would like her to run: take the engine out of the old U-650
    in the field (with his toolbox), pay Ionel to bring it on Fulger's cart, buy a
    battery from Petrișor and a canister of Saturday petrol. Then she is yours: W, S, A,
    D, Space for the handbrake, E to get in and out. She stays where you leave her, with
    what is left in the tank.

  The bicycles
    The bicycles that stood clipped into the fences now lie on the grass beside them:
    Baba Maria's, Vasile's, Baba Veta's, and Asistenta Viorica's by the dispensary in
    Borcanu de Sus. Take one and ride it: W, S, A, D, Shift to pedal hard, E to get off.
    Taking it in front of anybody costs a fine.

  Quests: the one you follow, and the suspicious pepper
    - In the journal (J), click a quest, or choose it with ↑ / ↓ and E, to follow it:
      its next objective shows under the compass, and the compass points to it.
    - The suspicious pepper of The Three Peppers was hidden inside a bush of leaves in
      the hall of the Combinat. It now sits on a crate lid, under a lamp, and the
      compass and the map point to it.

  Finished is finished
    - A quest you have finished, or failed, cannot be taken on again, and nobody offers
      it any more (Credit Armonios, the bank's loan, is the only one you can take out
      again and again). Every option, in every conversation, that starts a quest was
      checked for this (SOURCE/tests/questGivers.js).
    - A Matter of Fence: whoever you side with, Mitică or Tache, walks about with his
      hands on his hips, and the other with his arms crossed, and their titles and
      their talk say why; measure it from the walnut tree and the two of them drink
      together in the evenings. The key of the Archive can be the Mayor's (Form 27/B,
      stamped) or Doamna Mirela's copy (for a hot dog), in any order: the quest skips
      what you have already done, and the journal says whose key it was.
    - After an ending, Vasile and the Mayor talk about it, and the Mayor's title says
      whether he is leaving or staying; Father Borcan knows where his recipe went.
    - The PNM's rally is held the day after its list is registered, whether or not you
      go back to the Captain. If you have kissed the ring, it is held without you.
    - Failed is not done: a failed quest is no longer a good deed and does not open the
      monastery's kitchen. Once you have sabotaged one tower, the two can no longer be
      united; once you have planted tomatoes on the Liga's president, the Liga stays lost.
    - On the corrupt road, missing the Mayor's Boiling no longer leaves you stuck: he
      announces another night.

  Also
    - 36 new quests, 6 new people (Mădălina Iuga, Doamna Rodica, Tinel, Gogonea and
      Pătlăgel, Petrișor), 18 new achievements, and the documents of the archives.
    - In SOURCE/assets: the Șapca, the conac and the glasshouses of the plateau, the
      tunnel gate, the Great Onion, the petrol station (kiosk, canopy, pump, price board),
      the U-650's engine, the sign at the rubble, Costel's Dacia and the four bicycles
      (rigged, with their wheels), the new people, the new items, the interiors of the
      Șapca, the conac and the kiosk, and three new dioramas.
    - The taximeter is now only in Taxi Caxi (the police car and Turbo's Dacia had one).

EARLIER: THE TUNNEL, AND THE BUS THAT BRINGS YOU
  Tunelul Borcanu
    Past the bridge the road no longer climbs a slope to a barrier: it goes into the
    mountain, through Tunelul Borcanu (1974) - a concrete portal at the end of a short
    cutting between two retaining walls. The tunnel collapses; the county empties it; it
    collapses again. It was emptied the Monday before you came - the banner over the
    mouth still says TUNEL REDESCHIS! - and it comes down behind your bus: stones off the
    hill, a heap across the mouth, a cloud of dust over the bridge. You can now walk over
    the whole bridge, as far as the heap. (How you come back from the hospital has
    changed since: over the rubble on the Salvarea's stretcher, see above.)
  The intro, fixed
    - It opens on the bridge, looking at the tunnel: the bus comes out of the dark with
      its lights on, and the tunnel falls in behind it while it crosses.
    - The driver's lines are on the screen now. They were always there, but the cutscene
      hid the whole HUD and the subtitles with it (and the name of the place). They also
      come one after another now, instead of one over the other.
    - The chicken crosses in front of the camera, and the bus brakes and waits until it is
      across. Before, it stopped for three seconds and drove through the chicken.
    - The bus pulls away and brakes to a stop, instead of starting and stopping dead.
    - It stops short of the bus-stop post (it used to stop with its nose in it), and it
      leaves through the village on the Rodac Trac's lines, missing the post, the pole,
      the lamp and the bench it used to drive through.
    - The shot of the stop is no longer taken from the spot where Baba Ileana stands: the
      camera is up the road from the stop.
    - When you step off the bus, you are facing Vasile.
    - The same goes for the bus back from the hospital.
  Also
    - In SOURCE/assets: the portal of the tunnel with the first metres of its lining
      (models/buildings/tunel_borcanu_portal.glb), the heap in the valley model, and the
      sound of the tunnel coming down (sounds/sfx/rockfall).
    - SOURCE/tests/vehicles.js now also drives the bus from town through its cutscene and
      reports anything solid in its way (there is nothing).

EARLIER: THE NIGHT, THE TWO PARTIES, AURICA THE CROW, THE STREET LAMPS AND THE ANTENA MARE
  The night
    Between ten at night and five in the morning, three nights in ten, something comes
    for you - one of five things, each as likely as the others. (The dice are seeded:
    load a save and that night is the same night.) It waits until you have been out of
    doors for a little while. Indoors you are safe, and at dawn they all go home.
  The black ambulance
    Pitch black from the wheels to the roof: no stripe, no name, no number, nothing on
    the roof that flashes - and it only ever comes at night. Nobody called it. Two
    ambulanțieri in pink get out and come for you. They cannot be hurt (hit them and
    they stagger), but they can be outrun: they give up when you get far enough away,
    or get on something, or after a minute and a half, and if you go indoors they pack
    up and leave. If they catch you (or find you down), you wake up at dawn in a
    bathtub of ice by the Good Bridge, with a pink receipt from the «Clinica Roz» on
    your chest and a consultation fee gone from your wallet.
  The drunkards
    Three of them, thrown out of the inn at closing time, with a bottle each. Your fists
    do nothing: they are too drunk to feel them. Any weapon works; the ballistic jar of
    zacuscă (+50% against drunkards) best of all - Tanti Leni has two. Beaten, they
    stagger off home.
  The voters of the Partidul Liberal Muncitoresc
    They rise out of the graves (or out of the ground behind you, if you are not near
    the cemetery) and come to eat you. They cannot be killed: weapons, fists and fire go
    straight through. A jar of garlic zacuscă in the bag - just in the bag - drives them
    back into the ground. Gheri sells it, and Baba Veta. Without it: run, and stay
    indoors until dawn.
  Iancuț «Turbo»
    A young Ceaunar - sunglasses, leather jacket, gold chains and five watches (three on
    the left, two on the right) - in a black Dacia with a tractor's turbo, manele
    playing, at two hundred on the counter. He comes down the road you are on and aims
    for you: jump out of the way at the last moment. Three passes, then he is late for
    the disco in Bacău. If he gets you, you are down. By day he leans on his car at the
    Ceaunari's camp and is very sorry (ask him).
  The rabid dogs
    Three of them, foaming. Fists only annoy them; any weapon works, the lead duct
    (+50% against rabid dogs) best of all.
  Mărsia's shop
    Up in Borcanu de Sus, ask Mărsia "Do you make anything for the night?": the lead
    duct (lead water pipe of 1936, bent for the hand, wrapped in inner tube), the Ersatz
    K.u.K. bayonet, a wrench and Costel's tape.
  The two parties, vis-à-vis
    On Ulița Prunilor, face to face: the Partidul Liberal Muncitoresc, the Mayor's party
    (the ladle and the hammer, orange; the Mayor sits there from four to six, under his
    own portrait), and the Partidul Național Muncitoresc of Căpitan (r.) Claudiu V.
    Todor, a former officer who added the V. just because it sounds cool (the eagle with
    the jar, green and gold; he is at his desk every day from eight in the morning to
    nine at night). Both open inside. Ask each about the other, and about the dead who
    vote.
  Aurica the crow
    Moș Iancu, at the fire of the Ceaunari, sells his hooded crow for 300,000 lei. She
    follows you about and waits outside the doors you go through. Press G - or use her in
    the bag - and she flies off to the nearest villager, steals something small and
    shiny and brings it back to you: a bottle cap, a teaspoon, a thimble, a party badge,
    a 1966 coin, an earring, a medal, now and then a pocket watch or a gold tooth. Sell
    them anywhere. One job an hour.
  The ambulances
    The Salvarea that comes when you call is white with a red stripe and the blue star
    of life, and its paramedics wear orange. The black one is the black one.
  The street lamps
    The village has street lamps - a lamp on every electricity pole in Borcanu de Jos,
    four black lanterns round the square, new posts along Ulița Prunilor and Ulița
    Gardului - and they do not work: a European project of 2009, lit once, for eleven
    minutes, at the inauguration. Ask the Mayor why ("The Street Lamps of 2009"): he gives
    you the key of the box by the transformer (behind the generator) and sends you to
    Costel, who needs a box of bulbs (Tanti Leni has one under the counter) and a big
    fuse (the Combinat, on the control panel of its main hall). Costel does the poles;
    you do the box. From then on they come on every evening when it gets dark. (They
    are on the county grid, not on the generator.)
  The telephone and the Antena Mare
    The telephone has signal only in Borcanu de Jos: the Primărie's little relay covers
    the village and not a metre more. Watch the bars go down as the houses end; beyond
    the last ones the display says NO SERVICE and calls fail - Taxi Caxi, the Salvarea
    when you are down, everything. The first failed call (or asking the Mayor) starts
    "The Antena Mare": go up to the big antenna on its hill north-east of the village
    (Poteca Antenei, from the north end of the main road), look in its relay cabinet,
    find out who took its amplifier (there is an onion skin in the dust), get it back,
    and put it back in. After that the whole valley has signal.
  Also
    - New achievements, some of them secret.
    - Moș Iancu now finishes what he has to say when he sells you the crow, and Meșterul
      Aurel now says his line when you bring him the copper wire for the wheel.
    - A shop first opened in an older save now also stocks what it has started to sell
      since (the ballistic jars, the garlic zacuscă, the bulbs).
    - In SOURCE/assets: the two party headquarters (and their insides), the black
      ambulance and Turbo's Dacia (rigged), Turbo and Claudiu V. Todor, the drunkards,
      the voters, the ambulanțieri in pink, a rabid dog and Aurica (rigged and
      animated), the street lamps, the lanterns, the lighting box and the relay cabinet,
      the new items, the night's sounds and the manea from Turbo's car.

EARLIER: THE TELEPHONE, THE EMERGENCY SERVICES, THE HOSPITAL, AND ENGLISH
  The telephone
    Your brick phone has signal now. P (or Use in the inventory) takes it out of your
    pocket. It has no address book and remembers no numbers: you type the number
    yourself - the number keys, the numpad, or click the keys of the phone - then the
    green key or Enter. The numbers are on a strip of tape on its back (and in its
    description in the inventory):
        Poliția (Miliția)      22-22-22
        Salvarea (Ambulanța)   33-33-33
        Pompierii              44-44-44
        Jandarmeria            55-55-55
        Taxi Caxi              555-2222
    112 tells you the county's emergency numbers; any other number does not exist.
    Signal: full in the open, less indoors, one bar in the caves.
  Poliția, 22-22-22
    While Relu and Feri, Bank-Cor's collectors, are at you (Agent-șef Bulă will not
    help: they are his cousins), call the county police. A white patrol car with a
    blue stripe and a flashing light bar comes from town over the bridge, siren on;
    two policemen get out, catch Relu and Feri, put them in the back and drive away.
    Bank-Cor goes bankrupt. Relu and Feri are back on their bench in Borcanu de Sus
    after the next Sunday, as Bulă predicts (ask him).
  Salvarea, 33-33-33
    When you are down (health gone, from anything but Bank-Cor's collectors, whose
    rule is still "everything starts again from the beginning"), the screen lets you
    take out the telephone: dial 33-33-33. The ambulance comes to where you lie (or to
    the door of the house you are in), the paramedic kneels next to you, and you wake
    up the next morning at nine in bed five of the Spitalul Municipal: Doctorul
    Ghipsaru, Asistenta Tamara, Nea Fănică in bed three (a goose). Gheri's food
    poisoning is cured there. Walk out of the door at the end of the ward and the
    usual bus brings you to the Autogara of Borcanu de Jos. You can still load a save
    instead.
  Pompierii, 44-44-44
    While Nea Tache is burning his rubbish at night, call the firemen: the red fire
    truck comes up Ulița Gardului, one fireman runs the hose to the barrel and puts
    the fire out for good, the other minds the reel, Nea Tache gets a fine, and the
    firemen tell nobody. Bulă's quest "Focul de la Miezul Nopții" then ends quietly:
    tell him the fires have stopped (half the reward, and he never knows) or tell him
    everything (the full reward).
  Jandarmeria, 55-55-55
    On a Saturday, while the Liga Anti-Roșie marches in the square, call the
    gendarmes: a dark blue van, four gendarmes with shields and batons, the protesters
    beaten and running home, the banner on the cobbles and the crate on its side. The
    protest is over for the day.
  Taxi Caxi, 555-2222
    The driver on duty comes, free, to the road nearest to you, honks twice and waits
    a few minutes; get in and choose where to go, as at the stand. At night he answers
    half asleep.
  The cars come from the south, over the bridge, with lights and sirens, stop where
  the road is wide enough and out of the Rodac Trac's way, wait for people, geese and
  Fulger's cart (Ionel pulls over for them), and drive back the way they came. A lane
  behind Nea Tache's house, Ulița Gardului, joins the roads they know. New
  achievements: 555-2222, Linia Scurtă, Rudele lui Bulă, Patul Cinci, and two secret
  ones. In SOURCE/assets: the four new vehicles (rigged), the crews and the hospital's
  people, and the hospital ward.
  English
    Everybody now speaks English, with only the specialty terms left in Romanian
    (zacuscă, mici, țuică, șaorma, Părintele, Nea, Agent-șef, Primăria, Rodac Trac,
    sărut-mâna, noroc, …). The church keeps its Romanian: what the kliros sings, the
    fixed words of the Liturgy, «Doamne miluiește», «Amin», «Doamne-ajută»; the
    Părinte's petitions and his sermon are in English. Nuya is as he was. Signs and
    notes stay as they were painted.
  Fixes
    - Taxi Caxi (and the patrol car, which is the same Dacia): a higher roof, and the
      windscreen and the rear window slope the right way.
    - Signs: the big board at the entrance to Borcanu de Sus stands on its posts again
      and just says BORCANU DE SUS; the posts of signs on slopes reach the ground; the
      inn's sign hangs from its bracket on two hooks, painted on both sides; the
      transformer's warning is on its post, the monastery's name on the lintel of its
      gate, the forge's sign on a beam, the pot-makers' board on top of their rack.
    - The communal cauldron in the square stands a little further from the ring road
      round the statue, so that the vans get past it.

EARLIER: TAXI CAXI, SUNDAY AT THE CHURCH, AND A FEW FIXES
  Taxi Caxi
    By the church of Borcanu de Jos, on a gravel stand with a yellow sign, waits Taxi
    Caxi: the yellow Dacia 1310 of Părintele Haralambie Hornescu, with the checkered
    band, the sign on the roof, an icon on the dashboard and a little fir tree. One
    taxi, two drivers: Mache (who used to sleep on the table at the inn) and his
    colleague Gelu Ambreiaj. They take turns, a day each (a taxi day runs from six in
    the morning to six in the morning); whoever is not driving is at the inn, drunk
    (Mache asleep on his table, Gelu at the back table with a bottle).
    - Press E at the taxi, or talk to the driver: choose a place, pay, and you sit in
      the front. It goes to every place on the map - the village, the school, the
      cemetery, the Autogara, both bridges, the Ceaunari, the monastery, the table on
      the hill, both towers, the Combinat and the quarry, the antenna, the Ocolul
      Silvic, the forest, the hermit, the lost bus, the waterfall, the provisional
      road and Borcanu de Sus (and the secret altar, once you have found it) - except
      the bandits' camp in Peștera Cepei. 5,000 lei to start and 40 a metre (about
      10,000 to the school, 34,000 to Borcanu de Sus); from 23:00 to 06:00, double.
      At night the one on duty sleeps at the wheel: wake him.
    - It drives along the roads (on the right, on the two-lane ones), waits for geese,
      people, Fulger's cart and Nuya's tricycle, honks, and squeezes past the Rodac
      Trac where the road has room for one. The driver talks. E: stop here. T: doze
      until you are there. At the end, E: get out. It waits a little, then goes back
      to its stand when nobody is looking. Saved during a ride, you load there.
    - On the provisional road there is nowhere for a car to stop (the embankment, the
      terrace and the cliff are the bus's): the taxi leaves you where the provisional
      road begins, and for the Altar of the Eggplant you walk from there.
    - Achievement "Taxi Caxi".
  Părintele Haralambie Hornescu
    The parish priest of Borcanu de Jos and owner of the fleet: black cassock and
    kamilavka, the gold epitrahil, a cross, a long beard. Mornings in the church,
    afternoons at the taxi stand, Vespers at five. Ask him about the fleet, the
    Liturgy, his drivers, jars and beans.
  Sunday: the Liturgy, 09:00-12:00
    On Sundays the whole valley is at the Liturgy in the church of Borcanu de Jos. The
    bell rings from a quarter to nine. The villagers come in one after another and
    take their places: men on the right, women on the left, the old in the stalls
    (stasidii) along the walls, the children and the Mayor in the front row, the
    Abbot beside the Părinte, the two brothers of the monastery on the left kliros and
    the three singing clerks of Bank-Cor on the right one. The Părinte serves at the
    royal doors, turns to bless the people and goes down the nave with the censer;
    stay inside and you hear the litany and the responses, sung in three voices, and
    see the people cross themselves and bow. At twelve they go out, the back rows
    first; some stand about in the square in front of the church, the others go home,
    and the Părinte stands at the door. Achievement "Duminica la Biserică".
    - Whoever drives Taxi Caxi that day waits at the stand outside, and the taxi can
      be taken; the other driver is in church, at the back, swaying a little.
    - Everything else waits for twelve: the shop, the inn, the bank, the Primărie,
      Gheri, and Fulger with the cart (on the verge).
  The Rodac Trac on Sundays, and the people of Borcanu de Sus
    The bus now also stops by the church on its way down (stop "Biserica", on the main
    road north of the Cămin Cultural). On Sundays it goes up at 06:00, comes down from
    Borcanu de Sus only at 08:00 - the Liturgy bus - and then rests at the Autogara
    until 14:00, because Nea Ilie is at church too; from 14:00 the usual timetable.
    The timetable signs say so.
    - The people of Borcanu de Sus (Asistenta Viorica, Florica, Moș Pavel, Relu, Feri
      and Mărsia) wait at their stop from a quarter to eight, get on (you can see them
      in their seats if you ride along), get off at the church and walk in. After the
      Liturgy they have lunch at the inn, walk down to the Centru stop and take the
      14:00 back up, and go home. (On Sundays Mărsia does not go down after Cip-Cip.)
  Fixes
    - Crouching: C or Ctrl crouches, and pressing it again stands you up (if there is
      room above you).
    - Vehicles no longer go through buildings. The Rodac Trac went through Ghereta lui
      Gheri on its way round the square: the kiosk now stands a little further east
      (still between the blue box and the road, on the pavement), out of the bus's
      way; two street-name poles and some tyres by the provisional road moved too.
      Every route of the bus, the cart, the tricycle and the taxi is now checked
      against everything solid in the valley (SOURCE/tests/vehicles.js).
    - Borcanu de Sus: the invisible barrier on the way to Mărsia is gone, and you can
      walk into his workshop through its big doors.
    - The monastery: the small doorless houses behind the church are gone. In their
      place stands one long house, the Chilii, with a single wide door and a wide
      corridor inside: the cells of Brother Chiril, Brother Paftenie and Brother
      Ghenadie (on pilgrimage since 1997), and a bed for pilgrims; their name plates
      hang on the wall. The church itself is unchanged.
    - Brother Pafnutie is now Brother Paftenie.
  Also
    - New loading tips, and the exported models: Taxi Caxi (rigged: body and four
      wheels, a Drive clip), its stand sign, the church stall, the monks' long house,
      and the new people - Gelu Ambreiaj and Mache (with Drive and Sway clips) and
      Părintele Haralambie (Bless and Cense, with his censer). Every villager now also
      has an AtLiturgy clip (standing, the sign of the cross, a bow).

EARLIER: THE CLANS' DAYS, THE ZACUSCĂ STANDS, AND GHERETA LUI GHERI
  The fights: Wednesdays and Fridays, 10:00-13:00
    The Bean and the Mushroom Zacuscari fight in the square only on Wednesdays and
    Fridays, from ten to one. A little before ten the six fighters and their two Grand
    ones come down the north road (past the church) into the square, take their places
    and wait for ten; then the fight, with bats, pair by pair, in the north-west of the
    square. At one it stops, and they all walk back up the road to their towers. The
    rest of the time they are in their towers, at the long table, over a jar or a bat:
    go in and visit. At night they sleep.
    - You can still join a side, or change sides: ask a Grand one, at his stand or in
      his tower.
  The two stands
    On the north edge of the fighting ground, at the edge of the square, side by side:
    the stand of the Clanul Fasolarilor (Zacuscă de Fasole, green awning) and the
    stand of the Clanul Ciupercarilor (Zacuscă de Ciuperci, brown awning), each with
    its clan's flag. While the clans are in the square, their Grand ones, Teofil
    Fasolescu and Nea Hribu, stand behind the counters, sell their zacuscă (and beans,
    mushrooms and empty jars) and shout slogans and prices over the fight. Press E at
    a counter, or ask them. The rest of the week the stands are shut under a
    tarpaulin with a note of the hours, and the Grand ones sit at the heads of their
    tables in the towers.
  Ghereta lui Gheri
    On the pavement of the square, between the blue newspaper kiosk and the road: a
    white tin kiosk with a red band and its name in pink neon. Gheri is in from 10:00
    to 02:00 (otherwise the shutter is down: "ÎNCHIS. REVENIM LA 10."), wrapping at
    the counter or carving at the spit, with a high table to eat at and a bin. He
    sells one thing: Șaorma cu Mici și Zacuscă, 250.000 LEI VECHI. Press E at the
    counter, or ask him (and ask him whether it is safe).
    - Eat it (from the inventory) and for 24 hours you have +250% damage, +250%
      Sănătate and +250% Vlagă (both go up to 350, full). The HUD shows the hours left.
    - One shawarma in five gives you food poisoning. You do not know for 24 hours;
      then it shows (and the HUD counts down), and 24 hours after that you die.
    - The clinic in Borcanu de Sus (Asistenta Viorica, 8:00-16:00) can try to cure
      it, once, for 20,000 LEI. One time in five it does not work.
  Also
    - The Liga Anti-Roșie still marches on Saturdays, 10:00-14:00.
    - New loading tips, and the exported models: Gheri (rigged and animated, with his
      carving clip), the kiosk, the two stands (open, and closed), the high table and
      the bin. See SOURCE/assets/README.txt.

EARLIER: CIP-CIP AND MĂRSIA, THE TWO TOWERS, AND THE LIGA ANTI-ROȘIE
  Cip-Cip, the builder
    The two unfinished red-brick houses have a builder: Cip-Cip, who whistles. In the
    morning (7:30-11:30) he works on the fence of Drumul Combinatului 4; at half past
    eleven he eats bread and salami on a crate in front of Strada Principală 7; in the
    afternoon (12:30-17:30) he works on its extension: mortar, brick, tap tap, then the
    shovel between the sand and the concrete mixer, which turns (and rumbles) while he
    is on the site. He works all day, every day, and nothing ever gets any further: the
    same half wall, the same half pillar. Evenings at the inn. On Sundays he only
    supervises, from the crate, with a beer.
    - Ask him why he is called Cip-Cip, when the houses will be finished (next week),
      whose houses they are, and whether he knows a welder called Mărsia.
  Mărsia, the welder
    His workshop is up in Borcanu de Sus, behind the abandoned townhall: Atelier de
    Sudură Mărsia, number 6. Most of the day he welds a gate laid on two trestles in
    the yard, mask down (do not look at the arc: blue light and sparks), and takes his
    breaks on the plastic chair. In 2011 he lent Cip-Cip his angle grinder, "for one
    afternoon".
    - Every day there is a 15% chance that Mărsia goes down to ask for it. He waits at
      the bus stop of Borcanu de Sus, takes the 13:00 Rodac Trac, gets off at the
      Autogara, walks up the main road to Cip-Cip's site, shouts "CIP-CIP!" and gives
      him a hiding with a slipper. A beating, not a killing: afterwards Cip-Cip sits in
      the dust for a while rubbing his head, then goes back to work, with the mark of a
      slipper on his cheek. Mărsia waits on the bench at the Autogara for the 16:00
      and goes home to his gate.
    - Ask Mărsia before one o'clock whether he is going down today. Be there when it
      happens for the achievement "Martorul Papucului".
  The two towers
    West of the western strip fields, at the end of a new farm track, Drumul Fasolei,
    stands Turnul Fasolei, the stone tower of the Bean Zacuscari (who put beans in
    their zacuscă); east of the eastern fields, at the end of Drumul Ciupercii, the
    tower of the Mushroom Zacuscari, Turnul Ciupercii, in the shape of a porcini.
    Neither is taller than Bloc A1: 11.15 m and 10.95 m to the top, against its 11.7 m
    roof. Both have a yard (bean poles and a rack of bats; drying racks and logs
    growing mushrooms), and you can go in: the long table, the reserve of jars (not
    yours), the book of the order, and a ladder to the floors above, bolted.
    - Three fighters of each side fight it out with bats in the north-west of the
      village square (now only on Wednesdays and Fridays, 10:00-13:00: see above),
      pair by pair (Fasolică and Gălbior, Iahnie and Ghebe, Păstaie and Zbârciog):
      blow, block, blow, the clack of the bats all over the square. Now and then a
      pair stops for breath and trades insults. Their two Grand ones, Teofil Fasolescu
      and Nea Hribu, shout slogans from behind their stands (see above), and the rest
      of the time sit at the heads of their tables, in their towers.
    - Talk to them: taste their zacuscă, ask why beans or why mushrooms, join a side
      (you get its bat) or change sides. Achievements "Bâta e a Mea" and "Fasolă,
      Ciupercă".
  The Liga Anti-Roșie (Saturdays, 10:00-14:00)
    Every Saturday the Liga Anti-Roșie marches round in a circle in the south-west of
    the village square against tomatoes in zacuscă: placards ("JOS ROȘIILE!",
    "ZACUSCA NU E KETCHUP!", "ROȘIA ESTE FRUCT!"), a banner on two poles, a table of
    leaflets with a donations box, and the president, Domnul Vânătoru, on a beer
    crate with a megaphone: "Ce vrem?" - "ZACUSCĂ FĂRĂ ROȘII!". Nea Gică marches too,
    with a placard of his own. On the other days the president reads the paper on a
    bench in the square.
    - Take a leaflet from the president; tell the marchers you are against tomatoes
      too, on a Saturday, for the achievement "Jos Roșiile!".
  Also
    - Villagers who find something in their way while you watch now look for a way
      round it instead of walking into it.
    - New loading tips, street signs at the start of both farm tracks, and the
      exported models: the new people (rigged and animated, with their new clips:
      laying bricks, shovelling, welding, the slipper, bat fights, flags, placards
      and the megaphone), both towers and their rooms, the workshop, the building
      site, the mixer and the rest, and the protest's props, with dioramas of the
      towers, the site and the workshop. See SOURCE/assets/README.txt.

EARLIER: THE CEAUNARI, THE STRATEGIC RESERVE, AND THE STREETS
  Clanul Ceaunarilor
    Half way along Ulița Mănăstirii, the road from the square to the monastery, on the
    flat meadow just south of it: the camp of the pot-makers' clan. Pointed black hats,
    long dark beards, three old vans and a caravan that stopped travelling a long time
    ago (the green one is on cinder blocks: in 1996 it decided to become a house),
    patched tents, laundry, a fire that never goes out and a forge under a tin roof.
    - Meșterul Aurel, vătaf of the clan, sits at the stall by the road (8:00-20:00; in
      his armchair by the fire in the evening). He sells ceaune, the round pots
      zacuscă is cooked in, in five metals: cast iron, copper, stainless steel,
      silver and gold. Carried, a ceaun makes you a better cook (the golden one, much
      better). He also buys metal.
    - Nelu Ciocan hammers copper at the anvil all day, sparks and all (ask him about
      metal); Fănel stirs the big ceaun of zacuscă over the fire (ask to taste it);
      Moș Iancu sits by the fire day and night, and notices things. Especially at
      night.
  The Combinat, on the flat
    The Combinatul Abandonat is down on the level of the village, at the end of
    Drumul Combinatului: the gate and the Paznic, the hall, the settling basin and its
    mutant vegetables, and a yard of tanks, a water tower, shipping containers,
    concrete pipes and crates of jars that were never filled.
    - Behind the yard the mountain has been cut into a quarry, in six steps.
    - In the first face of the quarry there is a steel door: Depozitul Strategic de
      Borcane Nr. 1, the Strategic Reserve of 1989. Locked. Side quest "The Strategic
      Reserve": the Paznic knows who has the key, she wants a form, and the form
      wants a signature.
    - Inside: racks of jars from the floor to the vault, more mutant vegetables (now
      tomatoes too), and on a throne of crates the Pumpkin King, crowned, with the
      Golden Ladle. He hits hard. His crown is a helmet, and makes people talk to you.
  The midnight fire
    Every night, from one o'clock to half past three, somebody in Borcanu de Jos burns
    his rubbish in a barrel: you can smell it from the street and see the glow. Ask
    Agent-șef Bulă at the police post ("Any complaints lately?") for the side quest
    "Focul de la Miezul Nopții". He lends you the post's stație (walkie-talkie). Find
    the burner and call it in while he is at it, in flagrant: use the stație from the
    inventory, or at the barrel. He only comes out when nobody is watching his yard:
    keep your distance, or wait for the hour (T) somewhere out of sight. People who
    are awake at night may have noticed something.
  Costel's Vulcanizare
    The Dacia on blocks stood half inside Costel's concrete fence. It is in the yard
    now, beside the garage, and the fence has a wide opening with a sliding gate, so
    you can walk in. Side quest "Patru Roți": Costel would like the Dacia back on four
    wheels. He knows where the three missing ones are; he never had the time.
  Street names and house numbers
    Every street has its name on blue plates with white letters, readable from both
    sides, on grey poles at its corners: Strada Principală, Ulița Mănăstirii, Drumul
    Combinatului, Ulița Gardului, Ulița Prunilor, Drumul Cimitirului, Poteca Dealului,
    Poteca Antenei, Drumul Pădurii and the forest paths, and up the hill Ulița
    Bisericii and Ulița Provizorie. The plate that floated by the inn is on a pole.
    - Every house has the blue number plate with the little tricolour, numbered the
      Romanian way: from the end nearest the centre, odd numbers on the left and even
      on the right. The police post, the bank, the school, the Ceaunari and the
      Combinat (no. 89) have numbers too, and Domnul Sandu is, of course, no. 1.
  New achievements: "Regicide (Vegetable)", "Stație, Recepție", "Patru Roți" and a secret one.

EARLIER: THE FACTORY'S DOOR, THE MUTANTS' FACES, AND REPAIRS
  Combinatul Abandonat
    The hall got its way in (the small door in its west gable; the big sliding door is
    chained) and the green pool stopped floating in the air. For a while the Combinat
    stood on a terrace above the valley; it is down on the flat now (see above).
  The mutant vegetables
    Look the part now: slanted eyes that glow green, with red slit pupils, angry
    brows, and a wide grin of sharp green teeth that glow as well.
  Plaques
    The brass plaques (the statue, the police post, Bank-Cor, Dr. Ceapă's tower, the
    cemetery gate, the clinic up the hill, the choir's diploma) were dark brown with
    small gold letters, hard to read and in places cut off. They are polished brass
    with engraved black letters now, drawn sharper and sized to their text.
    - Bank-Cor's plaque is no longer half hidden by the door canopy, and its neon
      sign no longer half under the roof: it hangs on brackets in front of the eaves.
    - Every sign keeps a border of its own colour in the texture, so from far away
      none of them picks up colour from its neighbours, and the boards behind signs
      sit a little further back (no more flickering at a distance).
  Balconies
    - Bloc A1: every balcony has sides, a parapet of whatever was at hand, glazing up
      to the balcony above (or a brick wall, or just a railing and the washing), a
      balcony door and a window behind it; the top ones have a roof. The ground floor
      has windows.
    - The Primărie: the balcony for speeches stands on two corbels, with a balustrade
      at the sides and the name of the commune on its parapet (it used to hide it), a
      French door behind it and the flags either side.
    - The old townhall of Borcanu de Sus: corbels (one cracked), half a railing, and
      its balcony door boarded up.

EARLIER: THE GEESE, THE RIVER, AND REPAIRS
  The geese of Borcanu de Jos
    Nine of the seventeen households keep geese, four to six each (45 in all): Doamna
    Floarea, Baba Maria, Baba Ileana, Baba Veta, Nea Tache, Ionel, the Dobres, Tanti
    Sevastița and Nea Fănel.
    - A little after six in the morning each flock leaves its yard and walks down to
      the river in a line, the gander first, along the verges and the dirt roads.
      They graze on the bank and swim all day.
    - At dusk they walk home by themselves (the far ones set off earlier), are home
      by about half past seven, and sleep in the yard until morning.
    - Most geese only look at you, and hiss. When a flock sees you there is a 15%
      chance that one goose (the gander, if he is close) comes for you. A goose runs
      as fast as you walk: sprint, or fight. Out of its sight for a while, a flock
      forgets you, and the next time it sees you the dice are rolled again. At night
      they only notice you in their own yard.
    - Stand in the way of the line and they wait for you, staring. So does the Rodac
      Trac, and Nea Ilie has something to say about it. Villagers wait too.
    - Killing a goose that was minding its own business is a crime, if somebody sees
      it. Geese leave feathers; the flock is whole again two days later.
    - A new secret achievement.
  The river
    The river south of the village has water in it again: about eighty centimetres at
    the deepest, enough for geese, wadeable for you. The bridges are over water now,
    including the one that has been under repair since forever.
  Repairs
    - Villagers have bodies now: they walk round one another, round you and round the
      geese (and wait for Fulger's cart, Nuya's tricycle and the bus) instead of
      through them, and keep out of walls and fences. Somebody who has gone home no
      longer leaves an invisible body standing in the street.
    - Relu Pietricelu and Feri Sămădăul walk up side by side and close in on you from
      two sides, a step apart, instead of one inside the other.
    - The doors and windows inside the houses and rooms were set inside the walls and
      could not be seen from the room; they are on the walls now.
    - Buildings with four-sided roofs (the police post, Bank-Cor, the Primărie, the
      mansion, the old townhall of Borcanu de Sus) had nothing under their eaves: from
      close by you could see the sky through the roof. They have eaves boards now.
    - The two unfinished brick houses have real openings for their door and windows,
      and a floor inside (and bricks, for the next forty years).
    - The cemetery stood on the mayor's back fence, with its gate opening into his
      yard. It has moved four metres north, and its gate is where the path arrives.
    - Nobody stands inside a wall any more (Asistenta Viorica's evening bench was in
      the clinic; two villagers' walks went through the Cămin Cultural and a walnut).
    - No more chickens on the steps of the police post, the school and the bank.

EARLIER: THE ROAD UP, THE BUS, AND THREE INSTITUTIONS
  The makeshift road to Borcanu de Sus
    The old road is still under the landslide of 1994. The makeshift road of 1998
    leaves it at the signpost "BORCANU DE SUS 2 KM — DRUM PROVIZORIU", runs along
    the foot of the cliff to a turning terrace, and climbs once round the rock.
    You can walk it.
  The Rodac Trac
    The only bus between Borcanu de Jos and Borcanu de Sus: an articulated DAC of
    1987, on methane, driven by Nea Ilie. It leaves the Autogara (south end of the
    village, past the bus stop) at every even hour from 06:00 to 20:00, stops in the
    centre south of the square, and starts back down from Borcanu de Sus at every
    odd hour. About three quarters of an hour each way.
    - Walk up to an open door and press E to board. 5,000 LEI from the driver, or a
      season ticket from Nea Ilie for 60,000.
    - On board you sit at the back and watch the road; T dozes until the next stop,
      E gets off at a stop. It waits for you a little if you run for it, and it
      stops (and honks) for anybody standing in the road.
  Borcanu de Sus, rebuilt
    The church with the taller tower, the houses of the village, the small clinic of
    Asistenta Viorica (8–16: she patches you up for 20,000 and sells Algocalmin,
    camomile tea and mushroom zacuscă) and the townhall, abandoned since the village
    is administered from Borcanu de Jos (go in: the register of 1994, the file of the
    makeshift road, and a safe). Florica, Moș Pavel and his honey, and on a bench, two
    men you should not owe money to.
    - Side quest "A Jar for Borcanu de Sus": Tanti Lenuța, who carries a jar around
      Borcanu de Jos all day, has a daughter up there.
  The police post (east of the square)
    Agent-șef Bulă, one desk, and a cell made of fence wire (plasă de gard). Get
    caught stealing without 25,000 LEI for the fine and you spend the night in it;
    talk to him in the morning to get out. Or ask him to lock you in.
  The school (west end of the village)
    One classroom, three pupils (Ionuț, Maricica and Gigel, who is reflecting) and
    Doamna Lăcrămioara, who will test you if you ask. Three right answers: a diploma.
    In the afternoon the children are in the schoolyard.
  Bank-Cor (east of the square, 9:00–17:00)
    The clerks are a choir of three, Dorel (bass), Remus (the tune) and Mihai
    (tenor), and they sing everything they say, in close harmony — the music is
    arranged on the fly for every line.
    - Loans of 100,000, 300,000 or 1,000,000 LEI, for 1, 3 or 7 days (+10%, +25%,
      +50%). Never more than seven days. Repay at the bank by 17:00 on the day.
    - If you do not, Relu Pietricelu and Feri Sămădăul come down from Borcanu de Sus
      to find you. You can still pay — at the bank, or to them, with their travel
      expenses (+25%) — or fight. If they get you, the game starts again from the
      very beginning.
    - If you beat them, they limp home, and with nobody left to collect from
      anybody, Bank-Cor goes bankrupt (your debt with it). The choir then sings for
      coins in the square.
  New achievements (a few of them secret).

EARLIER: NUYA
  Nuya, Csángó troubadour from beyond Bacău, has parked his yellow cargo tricycle in
  the village square, by the block of flats. From 8:30 until about 21:30 he sings his
  hit «Nicăieri în Rigmani» from a 1994 boom box on top of his cooler of răcituri —
  with the lyrics as subtitles, Romanian with an English translation underneath.
  Every third song he rides once round the statue (do not stand in his way). In the
  evening he is at the inn.
    - Talk to him: who he is, the song, why Rigmani, the tricycle, the răcituri.
    - Buy răcituri from his table or through him: 15,000 LEI VECHI a bowl.
    - "You look worried." starts the side quest Garlic for Nuya (the babas Veta and
      Ileana sell garlic, and have opinions about his music).
    - The reward includes his cassette, with the lyrics inside.
    - Use the boom box between songs to start the hit again.
    - Three new achievements, one of them secret.

CONTROLS
  Mouse  look          W A S D  walk       Shift  run          Space  jump
  C      crouch        E  talk / take / open doors             F or left mouse  attack
  Right mouse  block   R  use power        Tab / I  inventory  J  journal
  M  map               K  skills           T  wait (on the bus: doze)              F5 / F9  quicksave / quickload
  P  telephone         G  send the crow (once you have her)    Esc  pause menu (save, load, options)
  Q  throw a jar of your own zacuscă      Z  choose which jar
  On a bicycle or in the Dacia:  W S A D  ride / drive    Space  handbrake (Dacia)    Shift  pedal hard (bicycle)
                                 E  get on, get in, get off, get out (when stopped)
  In the journal (J):  click a quest, or ↑ ↓ and E, to follow it

Any resemblance to actual grandmothers is purely unavoidable.
