// 7 günlük bölüm planı; her günün odası ve küçük adımlarla açılan soru grupları.
import { AKORLAR } from './teori.js';
import {
  notaSorulari, aralikSorulariUret, akorSorulari, finalKapisi, TUM_ARALIKLAR,
} from './sorular.js';

export const ODALAR = ['Neon Lounge', 'Vinyl Room', 'Rooftop Club', 'Grand Stage'];

const MAJOR = ['C', 'F', 'G'];
const MINOR = ['Am', 'Dm', 'Em'];

const grupNota = (n) => notaSorulari(n);
const gun5 = [akorSorulari(MINOR, ['akor-kur', 'akor-tani']), akorSorulari(Object.keys(AKORLAR), ['major-minor'])];
const karisikGruplar = () => [
  notaSorulari(['E4', 'G4', 'B4', 'D5', 'F5', 'F4', 'A4', 'C5', 'E5', 'C4', 'A5']),
  [...aralikSorulariUret([...TUM_ARALIKLAR.uclu, ...TUM_ARALIKLAR.besli])],
  akorSorulari(Object.keys(AKORLAR), ['akor-kur', 'akor-tani', 'major-minor', 'eksik-nota']),
];

/** Gün → { oda (1–4), gruplar }. 6. ve 7. gün "gece devriyesi": her konu karışık. */
export const GUN_PLANI = {
  1: { oda: 1, gruplar: [grupNota(['E4', 'G4', 'B4']), grupNota(['D5', 'F5'])] },
  2: { oda: 1, gruplar: [grupNota(['F4', 'A4']), grupNota(['C5', 'E5']), grupNota(['C4', 'A5'])] },
  3: { oda: 2, gruplar: [aralikSorulariUret(TUM_ARALIKLAR.uclu), aralikSorulariUret(TUM_ARALIKLAR.besli)] },
  4: { oda: 3, gruplar: [akorSorulari(MAJOR, ['akor-kur', 'akor-tani']), akorSorulari(MAJOR, ['eksik-nota'])] },
  5: { oda: 4, gruplar: gun5 },
  6: { oda: 1, gruplar: karisikGruplar(), gece: true },
  7: { oda: 4, gruplar: karisikGruplar(), gece: true, final: finalKapisi() },
};

export const SON_GUN = 7;
