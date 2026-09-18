/**
 * Every image id the game can ask for, so the asset viewer (and the art
 * pipeline) know what is expected. Ids in the manifest that are not listed
 * here are shown too.
 */
import RIGS from './rigs.json';

// Placeholder humanoid parts (DESIGN.md §6); art rigs (src/data/rigs.json, built by
// tools/build_art.py) list their own bone images and head variants.
const PARTS = ['head', 'torso', 'arm_upper_back', 'arm_lower_back', 'hand_back', 'arm_upper_front', 'arm_lower_front', 'hand_front',
  'leg_upper_back', 'leg_lower_back', 'foot_back', 'leg_upper_front', 'leg_lower_front', 'foot_front', 'instrument', 'hat',
  'face_neutral', 'face_hurt', 'face_shout'];
const CHARS = ['striker', 'axeman', 'guitarist', 'drummer', 'bassist', 'vocalist'];
const EXPR = ['neutral', 'angry', 'smile', 'surprised', 'hurt'];
const BOSSES = ['axeman', 'guitarist', 'drummer', 'bassist', 'vocalist'];

export function expectedAssetIds() {
  const ids = [];
  for (const c of CHARS) {
    ids.push({ id: `${c}_master`, cat: 'ref', w: 128, h: 200 });
    const rig = RIGS[c];
    if (rig) {
      for (const b of rig.bones) if (b.image) ids.push({ id: b.image, cat: 'sprites', w: 128, h: 128 });
      for (const k of Object.keys(rig.heads || {})) ids.push({ id: rig.heads[k], cat: 'sprites', w: 128, h: 128 });
    } else for (const p of PARTS) ids.push({ id: `${c}_${p}`, cat: 'sprites', w: 128, h: 128 });
  }
  for (const c of CHARS) for (const e of EXPR) ids.push({ id: `por_${c}_${e}`, cat: 'portraits', w: 220, h: 300 });
  for (const b of BOSSES) for (let i = 0; i < 4; i++) ids.push({ id: `bg_${b}_${i}`, cat: 'backgrounds', w: 320, h: 180 });
  ids.push({ id: 'bg_title', cat: 'backgrounds', w: 320, h: 180 }, { id: 'bg_map', cat: 'backgrounds', w: 320, h: 180 });
  for (let i = 1; i <= 3; i++) ids.push({ id: `cut_intro_${i}`, cat: 'cutscenes', w: 320, h: 180 });
  for (const b of BOSSES) ids.push({ id: `cut_${b}_intro`, cat: 'cutscenes', w: 320, h: 180 }, { id: `cut_${b}_outro`, cat: 'cutscenes', w: 320, h: 180 });
  for (let i = 1; i <= 2; i++) ids.push({ id: `cut_ending_${i}`, cat: 'cutscenes', w: 320, h: 180 });
  for (const l of ['en', 'tr', 'hi']) ids.push({ id: `ui_logo_${l}`, cat: 'ui', w: 300, h: 120 });
  ids.push({ id: 'ui_note_full', cat: 'ui', w: 64, h: 64 }, { id: 'ui_note_empty', cat: 'ui', w: 64, h: 64 }, { id: 'ui_marker_striker', cat: 'ui', w: 64, h: 64 });
  for (const b of BOSSES) ids.push({ id: `ui_marker_${b}`, cat: 'ui', w: 80, h: 80 });
  ids.push({ id: 'fx_note_shot', cat: 'fx', w: 48, h: 48 }, { id: 'fx_note_shot_beat', cat: 'fx', w: 48, h: 48 }, { id: 'vocalist_mouth_sheet', cat: 'fx', w: 256, h: 128 });
  const seen = new Set();
  return ids.filter((e) => !seen.has(e.id) && seen.add(e.id));
}
