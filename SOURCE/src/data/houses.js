// THE HOUSES THAT ARE ALWAYS LOCKED — except on a Sunday morning, when the whole valley is at the
// Liturgy (systems/mass.js) and nobody locks a door: what is there to steal, the television?
// What is in them (world/sundayHouses.js builds them): the papers, the jars, the keys of the
// cars (data/cars.js), and whatever else a family keeps. Merged into ITEMS and BOOKS.

export const HOUSE_ITEMS = {
  bookGica: { name: 'Nea Gică\'s Notebook of Theories', ro: 'Caietul cu Teorii', cat: 'books', w: 0.2, v: 1000, model: 'ledger', tint: 0x8a2a20, book: 'gica', desc: 'A squared school notebook, full to the cover and then some, in three colours of biro. The red is for the important things. Everything is in red.' },
  bookTache: { name: 'The Fence: Nea Tache\'s Evidence', ro: 'Dovezile lui Tache', cat: 'books', w: 0.1, v: 500, model: 'note', book: 'tache', desc: 'The other side of Mitică v. Tache. Typed on a typewriter with no «ț».' },
  bookGeta: { name: 'Tanti Geta\'s Little Notebook', ro: 'Caietul Getei', cat: 'books', w: 0.1, v: 800, model: 'note', tint: 0xe8d8f0, book: 'geta', desc: 'What Doamna Floarea puts in her zacuscă, observed through the fence over thirty years. Mostly crossed out.' },
  bookPantelimon: { name: 'Shopping List (14 March 1987)', ro: 'Lista de Cumpărături', cat: 'books', w: 0.01, v: 1, model: 'note', book: 'pantelimon', desc: 'Moș Pantelimon walks to the shop every day. This is why.' },
  bookPlicuri: { name: 'The Register of Envelopes', ro: 'Registrul Plicurilor', cat: 'books', w: 0.8, v: 120000, model: 'ledger', tint: 0x1a1a1a, book: 'plicuri', desc: 'From the Mayor\'s safe. Black covers, gold corners, and on the first page, in the Mayor\'s best hand: «CONTABILITATE PRIMARĂ».' },
  bookDatornici: { name: 'The Register of Debtors', ro: 'Registrul Datornicilor', cat: 'books', w: 0.6, v: 5000, model: 'ledger', tint: 0x3a3a3a, book: 'datornici', desc: 'Relu and Feri\'s. Bank-Cor\'s, in principle. Everybody in the valley is in it, in pencil, so it can be rubbed out — or made bigger.' },
  bookViorica: { name: 'Medical Record: Moș Pavel', ro: 'Fișa lui Moș Pavel', cat: 'books', w: 0.02, v: 1, model: 'note', tint: 0xf0f4f0, book: 'pavelFisa', desc: 'Asistenta Viorica brought her work home. It is a long file, and most of it is one word.' },
};

export const HOUSE_BOOKS = {
  gica: {
    title: 'Teorii (Caietul 7)',
    author: 'Nea Gică, din Borcanu de Jos — NU SE ATINGE',
    text: [
      '1. The Rodac Trac is never on time BECAUSE OF THE ANTENNA. Since the antenna on the hill was put up (1986), the bus is late. Coincidence? NO. (See the antenna. Do not look at it for long.)',
      '2. The Sacred Borcan of the monastery is a RADIO. It receives. What does it receive? The monks will not say. THEY KNOW.',
      '3. The receipt of 1989 is REAL. The cashier is in the forest. I have seen him. He has seen me. We did not say anything, because of the antenna.',
      '4. Turbo is three people. One drives, one sleeps, one has the watches. Nobody has seen all three at once. EXACTLY.',
      '5. The shop zacuscă = the Government. The red of it = the red of the Government. The lid = the lid.',
      '6. The fence of Mitică and Tache moves by itself, at night, forty centimetres. They each think the other does it. IT IS THE FENCE.',
      '7. The person from the city who came late is not a person from the city. (Write more about this when I know what it means.)',
    ],
  },
  tache: {
    title: 'GARDUL — DOVEZI',
    author: 'Nea Tache, reclamant (și pârât)',
    style: 'note',
    text: [
      'TO WHOM IT MAY CONCERN (the County, the Mayor, God, Mitică):\nThe fence between my yard and the yard of Mitică is forty centimetres INTO MY YARD. Proof follows.',
      'PROOF 1. In 1962 my late father measured from the walnut to the fence with the folding rule from the Collective. It was 4 m 10. Today it is 3 m 70. The walnut has not moved. (I asked.)',
      'PROOF 2. The Agricultural Register of 1974 says «gard comun». COMMON. Not Mitică\'s. Not mine. COMMON. Which means it should be in the middle. It is not in the middle. It is forty centimetres from the middle, towards me.',
      'PROOF 3. Mitică\'s hens lay in my yard. A hen knows where a yard is.',
      'P.S. Some nights I move it back. Only forty. Only back. That is not moving a fence; that is putting it where it was.',
    ],
  },
  geta: {
    title: 'Ce pune Floarea',
    author: 'Tanti Geta (observat prin gard, 1994–prezent)',
    style: 'note',
    text: [
      'Gogoșari: yes. Vinete: yes, coapte pe plită, not in the oven (I saw the smoke). Ceapă: a lot. Ulei: a LOT.',
      'Something white, at the end. Salt? Sugar? A pill?? (crossed out) (crossed out again) — It is salt. I tasted it at the funeral of Moș Grigore. It is salt. Then why is hers better.',
      'She stirs to the left. I stirred to the left for a year. Mine was the same. It is not the stirring.',
      'Last page, in a different pen: «Maybe it is that she does not watch anybody else\'s.»',
    ],
  },
  pantelimon: {
    title: 'LISTA',
    author: 'Moș Pantelimon, 14 martie 1987',
    style: 'note',
    text: [
      'pâine (2)\nulei (dacă se dă)\nzahăr (dacă se dă)\nchibrituri\nsalam de soia (dacă NU se dă, nu)',
      '(Under it, in the same hand, in pencil, every year since:) — nu s-a dat.\n— nu s-a dat.\n— s-a dat pâine.\n— Leni zice mâine.\n— mâine.',
      '(He has not crossed anything off. He walks to the shop every day with this list. Tanti Leni sells him bread and says «tomorrow» for the rest. They are both content.)',
    ],
  },
  plicuri: {
    title: 'CONTABILITATE PRIMARĂ',
    author: 'Primarul Pătlăgeanu — strict personal',
    text: [
      'Columns: DATE · FROM WHOM · FOR WHAT · HOW THICK. «How thick» is measured in fingers.',
      '1994. Bank-Cor (Relu) — «for the agreement» — 3 fingers. 1998. The County — «for the road» — 5 fingers. «The road»: crossed out. Underneath: «the road (the idea of it)».',
      '2003. Mădălina Iuga — «for the peppers» — 7 fingers. In the margin, small: «she smiled. Do not let her smile again.»',
      '2009. Domnul Sandu (from Italy) — «for the asphalt» — 4 fingers, four times. In the margin: «the Ocolul Silvic has it, for inventory». Then, smaller: «so do I».',
      'Last line, this year: «The one from the city, late — ?». The column «how thick» is empty, and there is a small, nervous drawing of an envelope.',
    ],
  },
  datornici: {
    title: 'REGISTRUL DATORNICILOR — Bank-Cor, filiala Borcanu de Sus',
    author: 'Relu Pietricelu (relații cu clienții) și Feri Sămădăul (recuperări)',
    text: [
      'Everybody owes. That is the first principle of banking, and the only one Feri remembers.',
      'Moș Pavel — 1958, one sack of flour, with interest. Interest at the rate of «a lot». Status: «waiting for him to die. He is waiting for us.»',
      'Nea Bebe (the inn) — the tab of the bandits, transferred to him «by analogy». Status: he pays in țuică; the țuică is drunk; the debt remains.',
      'The Primăria of Borcanu de Sus — the building. Status: the building is ours. Nobody has noticed, because nobody goes in.',
      'THE ONE FROM THE CITY, LATE — (a long empty space, and then, in Feri\'s hand:) «SOON.»',
    ],
  },
  pavelFisa: {
    title: 'FIȘĂ MEDICALĂ — Pavel, Moș',
    author: 'Dispensarul Uman Borcanu de Sus — Asistenta Viorica',
    style: 'note',
    text: [
      'NUME: Pavel. PRENUME: Moș. VÂRSTĂ: da.\nANTECEDENTE: the War (he will not say which), the Collective, the landslide of 1994, the Rodac Trac.',
      'TENSIUNE: like a boy\'s. PULS: like a boy\'s. AUZ: «what?». VEDERE: sees the bus coming before the bus does.',
      'TRATAMENT: one spoon of honey in the morning, one glass of țuică in the evening, «and leave me alone». Patient compliant with the first two.',
      'OBSERVAȚII: locks his door with a nail bent over on the inside, and is then outside. Asked how. Patient said «practice».',
    ],
  },
};
