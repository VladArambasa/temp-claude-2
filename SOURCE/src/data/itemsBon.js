// The things of the receipt of prophecy (data/bon.js) and of the third road: the two halves of
// the receipt and the receipt they make together, Turbo's watch, the asphalt of 2009, three
// tears of the Great Onion, the key marked NU, and what the ambulanțiera in pink drops when she
// is beaten. Merged into ITEMS and BOOKS by items.js and books.js.
import { receiptText, BON_SECTIONS } from './bon.js';

// every line the receipt will ever print: the seven parts, and the road's own six (five, and the jar
// gang's, since 1.1.0)
const LINES_TOTAL = () => BON_SECTIONS.reduce((n, S) => n + (S.lines?.length || 0), 0) + 6;

export const BON_ITEMS = {
  bonCasa2: { name: 'Receipt That Printed Itself', ro: 'Bonul de la Casa 2', cat: 'books', w: 0.01, v: 1, model: 'receipt', book: 'bonCasa2', quest: true,
    desc: 'Printed by Nea Bebe\'s till the first time you walked into the inn. Nobody pressed a key. The ink is still warm.' },
  bonProfetie: { name: 'The Receipt of Prophecy (Casa 1 + Casa 2)', ro: 'Bonul Profeției', cat: 'books', w: 0.02, v: 1, model: 'receipt', book: 'bon', quest: true,
    desc: 'Two receipts stapled together: Moș Ilarion\'s of 1989, and the one Nea Bebe\'s till is still printing. It gets longer every time you pay a part. Read it: what is paid is ticked.' },
  ceasTurbo: { name: 'Turbo\'s Watch (Borcanu de Jos)', ro: 'Ceasul lui Turbo', cat: 'misc', w: 0.05, v: 15000, model: 'pocketWatch', quest: true,
    desc: 'Gold, or gold-coloured, from Turbo\'s left wrist. Set to Borcanu de Jos time: one minute behind Borcanu de Sus, which is proud of it.' },
  asfaltSaci: { name: 'Four Sacks of Asphalt (2009)', ro: 'Sacii cu Asfalt', cat: 'misc', w: 6, v: 0, model: 'bagFull', tint: 0x1a1a1a, quest: true,
    desc: 'Paid for four times from Italy, by Western Union, and kept «for inventory» in the hut of the Ocolul Silvic since 2009. Hard as a sermon. Goes on hot.' },
  lacrimiCeapa: { name: 'Three Tears of the Great Onion', ro: 'Lacrimile Cepei', cat: 'misc', w: 0.05, v: 0, model: 'bottleGlass', tint: 0xe8f0f0, quest: true,
    desc: 'Three of your own tears, caught in a little bottle by Dr. Ceapă as you cut the Great Onion. CEAPĂ (PLÂNGE) x1 ...... 3.00.' },
  cheiaNu: { name: 'The Key Marked NU', ro: 'Cheia «NU»', cat: 'misc', w: 0.1, v: 0, model: 'keyBig', quest: true,
    desc: 'From under Nea Bebe\'s till. An iron key with a cardboard tag, and on the tag, in red: NU. It fits the hatch under the cellar of the inn, and nothing else in the world.' },
  fisaInternare: { name: 'Admission Form of the Clinica Roz', ro: 'Fișa de Internare', cat: 'books', w: 0.05, v: 1, model: 'note', tint: 0xf4a8c8, book: 'fisaInternare',
    desc: 'Dropped by Ambulanțiera Bujor, in pink ink, on a pink clipboard, when she ran. Your name is on it already. So is the date.' },
};

export const BON_BOOKS = {
  bonCasa2: {
    title: 'BON FISCAL — CONTINUARE',
    author: 'MAGAZIN UNIVERSAL «VIITORUL» — Casa 2 (Hanul Borcanul de Aur)',
    style: 'receipt',
    text: () => [
      '================================\nCLIENT: DIN ORAȘ, ÎNTÂRZIAT\nDATA: AZI           ORA: TÂRZIU\n================================',
      `CONTINUARE PROFEȚIE ....... 0.00\nVEZI CASA 1 (1989) ......... 0.00\nRÂNDURI DE PLĂTIT ........... ${LINES_TOTAL()}\nSECȚII ....................... 8`,
      '--------------------------------\nCASIER CASA 1: ÎN PĂDURE\nCASIER CASA 2: NEA BEBE\n--------------------------------\n(NU ESTE BON FISCAL)',
    ],
  },
  bon: {
    title: 'BON FISCAL',
    author: 'MAGAZIN UNIVERSAL «VIITORUL» — Casa 1 + Casa 2',
    style: 'receipt',
    text: () => receiptText(),
  },
  fisaInternare: {
    title: 'CLINICA ROZ — FIȘĂ DE INTERNARE',
    author: 'Completată de: Ambulanțiera Bujor (pix roz)',
    style: 'note',
    text: [
      'PACIENT: the one from the city, late.\nADRESA: wherever we find him.\nTRIMIS DE: (illegible, in red ink; the signature has a little tomato for a dot over the i).',
      'DIAGNOSTIC: chronic lateness. Acute curiosity. Has been reading receipts.',
      'TRATAMENT RECOMANDAT: one night in ice, by the Good Bridge. Consultation fee: what he has on him. Do not let him go down any cellars.',
      'OBSERVAȚII: Patient refused treatment. Patient refused it with a stick. Discharged at his own risk («externat pe proprie răspundere»).',
    ],
  },
};
