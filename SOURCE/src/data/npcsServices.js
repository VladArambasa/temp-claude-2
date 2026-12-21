// The people who come when you telephone (two policemen, the ambulance's two, two firemen,
// four gendarmes) and the people of the municipal hospital. None of them lives in the valley:
// the crews wait out of sight beyond the bridge until their car brings them (systems/
// services.js), and the hospital's are always in the hospital. None of them goes to the
// Liturgy in Borcanu de Jos either (noSunday).
const SKIN = [0xe2b496, 0xd8a688, 0xc89a7a, 0xe8c0a0, 0xd0a080];
const AWAY = { cell: 'exterior', x: 0, z: 229, hidden: true, quiet: true };

const police = (sex, extra) => ({ sex, top: { kind: 'jacket', color: 0x34466a, color2: 0xc8d4e8 }, legs: { color: 0x22304a }, shoes: 'shoes', shoeColor: 0x141414, hat: 'police', hatColor: 0x22325a, ...extra });
// the Salvarea's crew: orange, with reflective bands (the ones in pink come at night, uncalled: systems/night.js)
const medic = (extra) => ({ top: { kind: 'jacket', color: 0xec6a1e, color2: 0xec6a1e, sleeves: 0xec6a1e }, legs: { color: 0xd85c18 }, reflective: 0xd6dadc, shoes: 'shoes', shoeColor: 0x161616, ...extra });
const fireman = (extra) => ({ top: { kind: 'jacket', color: 0x2a3040, color2: 0x2a3040 }, vest: 0x2a3040, vestTrim: 0xe8d040, legs: { color: 0x2a3040 }, shoes: 'rubber', hat: 'helmet', hatColor: 0xd8b020, ...extra });
const gendarme = (extra) => ({ top: { kind: 'jacket', color: 0x262c36, color2: 0x262c36 }, legs: { color: 0x262c36 }, shoes: 'rubber', hat: 'helmet', hatColor: 0x1c2028, prop: 'baton', shield: true, mouth: 'frown', brows: 'angry', ...extra });

export const SERVICE_NPCS = [
  // ---------------------------------------------------------------- Poliția: the patrol
  {
    id: 'pol1', name: 'Plutonierul Vasilache', title: 'Poliția · The Patrol on Duty', kind: 'man', voice: 0.82, dialogue: 'crew', service: 'police', noSunday: true, speed: 1.9,
    look: police('m', { skin: SKIN[1], hair: 0x2a2a2a, hairStyle: 'short', moustache: 'big', brows: 'heavy', nose: 'big', body: 'fat', belly: true, mouth: 'frown' }),
    barks: ['Move along. Nothing to see here.', 'Papers, please. …Not yours. Move along.'], schedule: [AWAY],
  },
  {
    id: 'pol2', name: 'Agentul Ciupitu', title: 'Poliția · The Patrol on Duty', kind: 'man', voice: 1.05, dialogue: 'crew', service: 'police', noSunday: true, speed: 2.0,
    look: police('m', { skin: SKIN[3], hair: 0x6a4a2a, hairStyle: 'short', body: 'thin', mouth: 'smile' }),
    barks: ['I went to the police school in Câmpina. Graduated with a nine.', 'The Plutonier says nothing happens here. Something always happens.'], schedule: [AWAY],
  },
  // ---------------------------------------------------------------- Salvarea: the ambulance
  {
    id: 'med1', name: 'Asistentul Florin', title: 'Salvarea · The Crew on Call', kind: 'man', voice: 1.0, dialogue: 'crew', service: 'ambulance', noSunday: true, speed: 2.1,
    look: medic({ sex: 'm', skin: SKIN[0], hair: 0x3a2a1a, hairStyle: 'short', glasses: true }),
    barks: ['Do not move. Did you hear me? Do. Not. Move.'], schedule: [AWAY],
  },
  {
    id: 'med2', name: 'Nea Costică', title: 'Driver of the Salvare', kind: 'man', voice: 0.85, dialogue: 'crew', service: 'ambulance', noSunday: true, speed: 1.8,
    look: medic({ sex: 'm', skin: SKIN[2], hair: 0x8a8a8a, hairStyle: 'bald', moustache: 'walrus', moustacheColor: 0xa8a8a8, wrinkles: true, body: 'fat' }),
    barks: ['Thirty years on the Salvare. I have carried two mayors and a cow. The cow was urgent.'], schedule: [AWAY],
  },
  // ---------------------------------------------------------------- Pompierii
  {
    id: 'pom1', name: 'Plutonierul Stingă', title: 'Pompierii · The County Detachment', kind: 'man', voice: 0.78, dialogue: 'crew', service: 'fire', noSunday: true, speed: 2.0,
    look: fireman({ sex: 'm', skin: SKIN[1], hair: 0x3a2a1a, hairStyle: 'short', moustache: 'big', brows: 'heavy', mouth: 'frown', prop: 'nozzle' }),
    barks: ['Fire has no friends. Neither do we, at three in the morning.'], schedule: [AWAY],
  },
  {
    id: 'pom2', name: 'Caporalul Udrea', title: 'Pompierii · The County Detachment', kind: 'man', voice: 1.0, dialogue: 'crew', service: 'fire', noSunday: true, speed: 2.0,
    look: fireman({ sex: 'm', skin: SKIN[4], hair: 0x1a1a1a, hairStyle: 'short', mouth: 'smile' }),
    barks: ['Udrea. From «ud», wet. My father chose my trade when he chose my name.'], schedule: [AWAY],
  },
  // ---------------------------------------------------------------- Jandarmeria
  ...[
    ['jan1', 'Jandarmul Scutaru', 0.74, { skin: SKIN[1], hair: 0x2a2a2a, moustache: 'thin', nose: 'big', body: 'fat' }],
    ['jan2', 'Jandarmul Bastonescu', 0.8, { skin: SKIN[0], hair: 0x3a2a1a, nose: 'big' }],
    ['jan3', 'Jandarmul Pumnea', 0.7, { skin: SKIN[2], hair: 0x1a1a1a, moustache: 'big' }],
    ['jan4', 'Jandarmul Ciomag', 0.88, { skin: SKIN[3], hair: 0x5a3a1a, body: 'thin' }],
  ].map(([id, name, voice, l]) => ({
    id, name, title: 'Jandarmeria · Intervention Squad', kind: 'man', voice, dialogue: 'crew', service: 'gendarmes', noSunday: true, speed: 2.6,
    look: gendarme({ sex: 'm', hairStyle: 'short', ...l }),
    barks: ['Move along!', 'Clear the area!'], schedule: [AWAY],
  })),
  // ---------------------------------------------------------------- the municipal hospital
  {
    id: 'ghipsaru', name: 'Doctorul Ghipsaru', title: 'Spitalul Municipal, Cucuieții din Deal · Orthopaedics and Everything Else', kind: 'man', voice: 0.92, dialogue: 'hospital', noSunday: true,
    look: { sex: 'm', skin: SKIN[0], hair: 0xb8b8b8, hairStyle: 'short', glasses: true, moustache: 'thin', moustacheColor: 0xb8b8b8, brows: 'heavy', wrinkles: true, top: { kind: 'coat', color: 0xf2f2ee, color2: 0x8aa0b8 }, legs: { color: 0x3a3a42 }, shoes: 'shoes', mouth: 'frown', prop: 'clipboard' },
    barks: ['Next. …There is no next. Good.', 'Rest. Drink tea. Pay attention. In that order.', 'In this hospital nobody dies. They are transferred.'],
    schedule: [{ cell: 'spital', x: -1.0, z: 0.6, face: 'S', path: [[-1.0, 0.6, 14, 'stand'], [1.2, -3.2, 9, 'stand'], [-1.2, -6.4, 9, 'stand'], [0.9, 3.6, 10, 'stand']] }],
  },
  {
    id: 'tamara', name: 'Asistenta Tamara', title: 'Spitalul Municipal, Cucuieții din Deal · Ward 4', kind: 'woman', voice: 1.25, dialogue: 'hospital', noSunday: true,
    look: { sex: 'f', skin: SKIN[3], hair: 0x8a3a1a, hairStyle: 'bun', top: { kind: 'shirt', color: 0xf2f2ee, sleeves: 0xf2f2ee }, legs: { kind: 'skirt', color: 0xf2f2ee }, shoes: 'shoes', shoeColor: 0xf0f0ea, hat: 'nurse', mouth: 'smile', cheeks: true },
    barks: ['Bed five is awake! Domnu\' doctor, bed five!', 'Tea is at nine. And at two. And at seven. It is the same tea.', 'Do not get up suddenly. Get up slowly. Like that. Bravo.'],
    schedule: [{ cell: 'spital', x: 1.75, z: 6.1, face: 'N', pose: 'desk' }],
  },
  {
    id: 'fanica', name: 'Nea Fănică', title: 'Bed 3 · For Three Weeks', kind: 'man', voice: 0.88, dialogue: 'hospital', noSunday: true,
    look: { sex: 'm', skin: SKIN[2], hair: 0x9a9a9a, hairStyle: 'bald', moustache: 'walrus', moustacheColor: 0xb0b0b0, wrinkles: true, top: { kind: 'shirt', color: 0x8aa0c8, sleeves: 0x8aa0c8 }, legs: { color: 0x8aa0c8 }, shoes: 'slippers', nose: 'red' },
    barks: ['A goose. Just the one. Three weeks I have been lying here because of one goose.', 'The food is good. I have not seen it, but that is what the board says.', 'When you get out, say hello to my goose for me. No, do not say hello. Run.'],
    schedule: [{ cell: 'spital', x: -1.38, z: -3.8, y: 0.12, face: 'E', pose: 'sit' }],
  },
];
