import en from '../data/strings.en.json';
import tr from '../data/strings.tr.json';
import hi from '../data/strings.hi.json';

export const LANGS = [
  { code: 'en', label: 'English' },
  { code: 'tr', label: 'Türkçe' },
  { code: 'hi', label: 'हिन्दी' },
];

const TABLES = { en, tr, hi };

export class I18n {
  constructor(lang = 'en') {
    this.lang = TABLES[lang] ? lang : 'en';
    this.listeners = new Set();
  }
  setLang(code) {
    if (!TABLES[code]) return;
    this.lang = code;
    for (const cb of this.listeners) cb(code);
  }
  onChange(cb) { this.listeners.add(cb); return () => this.listeners.delete(cb); }
  has(key) { return key in TABLES[this.lang] || key in en; }
  /** Translate with {name} interpolation; falls back to English, then the key. */
  t(key, vars) {
    let s = TABLES[this.lang][key];
    if (s === undefined) s = en[key];
    if (s === undefined) return key;
    if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? String(vars[k]) : m));
    return s;
  }
  /** Font family suited to the current language (Devanagari needs a fallback). */
  get font() { return this.lang === 'hi' ? '"Noto Sans Devanagari", "Mangal", "Kohinoor Devanagari", sans-serif' : 'Georgia, "Times New Roman", serif'; }
  get displayFont() { return this.lang === 'hi' ? '"Noto Sans Devanagari", "Mangal", sans-serif' : '"Limelight", "Poller One", Impact, "Arial Black", sans-serif'; }
}
