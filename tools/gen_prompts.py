#!/usr/bin/env python3
"""Generates tools/prompts.json: one entry per image id the game expects
(id, prompt, size, category, status). Run again after adding ids."""
import json
import os

STYLE = ("1930s rubber-hose cartoon in the style of classic Fleischer Studios animation, hand-inked bold black outlines, "
         "cel-shaded flat colors, limited vintage palette (cream #F3E9D2, ink black #16130F, brass gold #C9A227, deep burgundy "
         "#6B1F2A, smoky teal #2F6F73, dusty rose #C97B84), subtle film grain, film noir jazz club mood, dramatic spotlight lighting.")
PART_RULES = "Single isolated body part for a cut-out puppet, facing right, flat solid magenta background #FF00FF, no text, no watermark, no drop shadow."
BG_RULES = "16:9 full-bleed background, no characters, no text, no magenta."

CHARS = {
    'striker': "Striker, a lanky young trumpet player: pie-cut eyes, newsboy cap, pinstripe vest over cream shirt, teal bow tie, big white gloves, spats shoes, brass trumpet, confident cocky grin",
    'axeman': "Axeman, a hulking baritone-sax player: sax shaped like a fireman's axe, tank-top, suspenders, stubble, cigar",
    'guitarist': "Guitarist, slick and thin: slicked hair, pencil mustache, hollow-body electric guitar, sparkling teeth",
    'drummer': "Drummer, short round and hyperactive: four rubber-hose arms, cymbal-hat, drumsticks",
    'bassist': "Bassist, very tall and cool: sunglasses at night, long coat, P-Bass, wisps of smoke",
    'vocalist': "Vocalist, a glamorous diva: long gown, huge expressive mouth, chrome microphone",
}
PARTS = {
    'head': 'head with neck stub (no face features except ears/hair/skin; face is a separate overlay)', 'torso': 'torso from neck to hips',
    'arm_upper_back': 'upper arm (far side)', 'arm_lower_back': 'lower arm (far side)', 'hand_back': 'gloved hand (far side)',
    'arm_upper_front': 'upper arm (near side)', 'arm_lower_front': 'lower arm (near side)', 'hand_front': 'gloved hand (near side)',
    'leg_upper_back': 'upper leg (far side)', 'leg_lower_back': 'lower leg (far side)', 'foot_back': 'shoe (far side)',
    'leg_upper_front': 'upper leg (near side)', 'leg_lower_front': 'lower leg (near side)', 'foot_front': 'shoe (near side)',
    'instrument': 'the instrument alone', 'hat': 'the hat alone',
    'face_neutral': 'face overlay: eyes and mouth, neutral expression', 'face_hurt': 'face overlay: eyes and mouth, hurt/wincing expression',
    'face_shout': 'face overlay: eyes and mouth, shouting/playing expression',
}
EXPR = {'neutral': 'neutral', 'angry': 'angry', 'smile': 'smiling', 'surprised': 'surprised', 'hurt': 'hurt'}
STAGES = {
    'axeman': 'back-alley loading dock behind a jazz club at night, rain, neon "AXE" sign',
    'guitarist': 'rooftop stage with a radio tower, lightning storm',
    'drummer': 'underground drum pit with a spinning stage and a giant kick drum',
    'bassist': 'foggy pier and harbor club at night',
    'vocalist': 'grand theatre stage with red curtains and spotlights',
}
LAYERS = ['sky / far wall (fixed, full frame)', 'far skyline / far set strip (transparent above)', 'mid set dressing strip (transparent above)',
          'near set dressing strip (transparent above)', 'stage floor strip']
CUTS = {
    'cut_intro_1': 'the sleeping city at night, humming neon, panel 1 of the intro',
    'cut_intro_2': 'five shuttered jazz clubs, the Midnight Quintet silhouetted, panel 2 of the intro',
    'cut_intro_3': 'Striker with trumpet and cap stepping into the rain, panel 3 of the intro',
    'cut_ending_1': 'the curtain falls, the curse fades, the Quintet playing together',
    'cut_ending_2': 'six musicians on stage, Striker counting in, THE END',
}

def main():
    out = []
    def add(id_, prompt, size, cat):
        out.append({'id': id_, 'prompt': f'{STYLE} {prompt}', 'size': size, 'category': cat, 'status': 'todo'})
    for c, desc in CHARS.items():
        for p, pdesc in PARTS.items():
            if p == 'hat' and c in ('axeman', 'guitarist', 'vocalist'):
                continue
            add(f'{c}_{p}', f'{desc}. {pdesc}. {PART_RULES}', '1024x1024', 'sprites')
        for e, edesc in EXPR.items():
            add(f'por_{c}_{e}', f'Bust portrait of {desc}, {edesc} expression, facing right, {PART_RULES}', '1024x1024', 'portraits')
    for b, st in STAGES.items():
        for i, L in enumerate(LAYERS):
            rule = BG_RULES if i == 0 else 'wide strip, flat solid magenta background #FF00FF where transparent, no text.'
            add(f'bg_{b}_{i}', f'Parallax layer {i} ({L}) of: {st}. {rule}', '2400x1080' if i else '1920x1080', 'backgrounds')
        add(f'cut_{b}_intro', f'Story panel: Striker arrives at {st}, confronted by {CHARS[b]}. {BG_RULES}', '1280x620', 'cutscenes')
        add(f'cut_{b}_outro', f'Story panel: {CHARS[b]} defeated and humbled, Striker standing over the stage. {BG_RULES}', '1280x620', 'cutscenes')
        add(f'ui_marker_{b}', f'Map marker icon: tiny club facade for {st}. {PART_RULES}', '256x256', 'ui')
    add('bg_title', f'Jazz club exterior at night with neon marquee, wet street, {BG_RULES}', '1920x1080', 'backgrounds')
    add('bg_map', f'Stylised night city map seen from above, art-deco street grid, river, five club districts, {BG_RULES}', '1920x1080', 'backgrounds')
    for k, v in CUTS.items():
        add(k, f'Story panel: {v}. {BG_RULES}', '1280x620', 'cutscenes')
    for lang, title in [('en', 'JAZZ STRIKER'), ('tr', 'JAZZ STRIKER'), ('hi', 'JAZZ STRIKER')]:
        add(f'ui_logo_{lang}', f'Title logo reading exactly "{title}" in art-deco brass lettering with a trumpet, text allowed, {PART_RULES}', '1600x600', 'ui')
    add('ui_note_full', f'HUD icon: a gold music note, {PART_RULES}', '256x256', 'ui')
    add('ui_note_empty', f'HUD icon: an empty outlined music note, {PART_RULES}', '256x256', 'ui')
    add('ui_marker_striker', f'Tiny head icon of Striker for a progress bar, {PART_RULES}', '256x256', 'ui')
    add('fx_note_shot', f'A single cream music-note projectile, {PART_RULES}', '256x256', 'fx')
    add('fx_note_shot_beat', f'A single hot-pink music-note projectile with a glow, {PART_RULES}', '256x256', 'fx')
    add('vocalist_mouth_sheet', f'Sprite sheet 4x2 of the Vocalist\'s giant disembodied mouth opening progressively from closed to a yawning glowing throat, red lips, cream teeth, {PART_RULES}', '2048x1024', 'fx')
    path = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'prompts.json')
    with open(path, 'w', encoding='utf-8') as f:
        json.dump(out, f, indent=2, ensure_ascii=False)
        f.write('\n')
    print(f'wrote {len(out)} prompts -> {path}')

if __name__ == '__main__':
    main()
