const KEY = 'jazz-striker.save.v1';

const DEFAULT = () => ({
  lang: null,
  options: { music: 0.8, sfx: 0.9, metronome: true, postfx: true },
  introSeen: false,
  endingSeen: false,
  progress: {},        // bossId -> {cleared:boolean, bestGrade:'S'|'A'|'B'|'C'|null, attempts:number, bestTime:number|null}
  admin: { unlocked: false, unlockAll: false, invincible: false },
});

const GRADE_RANK = { C: 1, B: 2, A: 3, S: 4 };

/** localStorage-backed save, every access wrapped in try/catch. */
export class Save {
  constructor() {
    this.data = DEFAULT();
    this.available = true;
    this.load();
  }
  load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        this.data = { ...DEFAULT(), ...parsed, options: { ...DEFAULT().options, ...(parsed.options || {}) }, admin: { ...DEFAULT().admin, ...(parsed.admin || {}) } };
      }
    } catch (e) { this.available = false; }
  }
  save() {
    try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch (e) { this.available = false; }
  }
  reset() { this.data = DEFAULT(); this.save(); }
  boss(id) {
    if (!this.data.progress[id]) this.data.progress[id] = { cleared: false, bestGrade: null, attempts: 0, bestTime: null };
    return this.data.progress[id];
  }
  markAttempt(id) { this.boss(id).attempts++; this.save(); }
  markCleared(id, grade, time) {
    const b = this.boss(id);
    b.cleared = true;
    if (!b.bestGrade || GRADE_RANK[grade] > GRADE_RANK[b.bestGrade]) b.bestGrade = grade;
    if (b.bestTime == null || time < b.bestTime) b.bestTime = time;
    this.save();
  }
  isUnlocked(order, idx) {
    if (this.data.admin.unlockAll) return true;
    if (idx === 0) return true;
    return !!(this.data.progress[order[idx - 1]] && this.data.progress[order[idx - 1]].cleared);
  }
  allCleared(order) { return order.every((id) => this.data.progress[id] && this.data.progress[id].cleared); }
}
