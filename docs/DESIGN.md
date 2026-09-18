# JAZZ STRIKER — Design Bible (v2, rebuild)

## 1. Pitch
1930s film-noir jazz **boss rush** in the rubber-hose cartoon style (Fleischer). You are **Striker**, a young trumpet player. Five members of the cursed **Midnight Quintet** hold the city's nightclubs hostage; you beat each one in a "battle of the bands". Combat is **beat-synced**: every attack, dodge and parry lands harder when it lands on the beat.

Platform: desktop browser, HTML5 Canvas 2D, 1920×1080 logical resolution (letterboxed scale). All art is AI-generated raster (WebP), animated as **cut-out puppets** (parts + code-driven skeleton) plus a few hand-picked frame sheets (Vocalist mouth).

## 2. Visual style anchor (prefix of EVERY image prompt)
> 1930s rubber-hose cartoon in the style of classic Fleischer Studios animation, hand-inked bold black outlines, cel-shaded flat colors, limited vintage palette (cream #F3E9D2, ink black #16130F, brass gold #C9A227, deep burgundy #6B1F2A, smoky teal #2F6F73, dusty rose #C97B84), subtle film grain, film noir jazz club mood, dramatic spotlight lighting.

Rules: no text unless explicitly asked (title logo, signs are OK when asked), no watermark, no drop shadow on ground for cut-out parts, **flat solid magenta background #FF00FF** for any part/sprite (chroma-keyed later). Backgrounds are 16:9, full bleed, no magenta.

Post-process in engine unifies everything: film grain + vignette + slight warm tint + subtle gate weave.

## 3. Cast

### Striker (player)
Lanky young trumpet player. Pie-cut eyes, newsboy cap, pinstripe vest over cream shirt, teal bow tie, big white gloves, spats shoes, brass trumpet used as a weapon (fires music notes). Confident, cocky grin. Canonical reference: `assets/ref/striker_master.png` (facing right).

### The Midnight Quintet (bosses, in order)
| # | Boss | Look | Stage | Signature |
|---|------|------|-------|-----------|
| 1 | **Axeman** | Hulking baritone-sax player, sax shaped like a fireman's axe, tank-top, suspenders, stubble, cigar | Back-alley loading dock behind a club, rain, neon "AXE" sign | Ground slams, sound-wave arcs, charging sax swing |
| 2 | **Guitarist** | Slick, thin, slicked hair, pencil mustache, hollow-body electric guitar, sparkling teeth | Rooftop stage with radio tower, lightning storm | Lightning riffs (vertical bolts on the beat), string-shot bullets, amp feedback rings |
| 3 | **Drummer** | Short, round, hyperactive, four-armed rubber-hose arms, cymbal-hat | Underground drum pit, spinning stage, giant kick drum | Cymbal discs, rolling drumsticks, shockwave rings on downbeats |
| 4 | **Bassist** | Very tall, cool, sunglasses at night, long coat, P-Bass, smoke | Foggy pier / harbor club at night | Low-frequency floor waves, slow heavy notes, bass-drop screen shake |
| 5 | **Vocalist** | Glamorous diva, long gown, huge expressive mouth, chrome mic | Grand theatre stage, red curtains, spotlights | **Giant mouth** travels along the ground with a glowing pass-through window; scream cones; note swarm |

## 4. Mechanics (unchanged from v26 spirit)
- BPM per stage (Axeman 100, Guitarist 128, Drummer 140, Bassist 92, Vocalist 116). Beat clock drives boss attacks, backgrounds pulse, UI pulses.
- Player: run, jump, dash (i-frames), shoot (hold), **parry** (jump-slap on pink/beat objects; on-beat parry = +1 card), super "Solo" (3 cards → screen-clearing trumpet blast).
- On-beat hits deal ×1.5; off-beat ×1.0. On-beat window ±90 ms.
- HP 3 (notes), boss HP bar hidden until stage end (Cuphead-style progress card).
- Boss phases: 3 each; phase change = cinematic zoom + palette flash.
- Death: cinematic film-burn death screen with progress bar and boss taunt.
- Win: score **ticket stub** popup (time, parries, on-beat %, HP left → grade S/A/B/C).
- Story mode: intro cutscene → level select map → per-boss intro dialogue → fight → per-boss outro → ending.
- Admin mode: PIN `1930` (from settings) → level unlock, invincible, frame stepper, asset viewer.
- i18n: EN, TR, HI. All text in code; images carry no text (except title logo, which is an image per language: 3 files).

## 5. Scenes
1. **Boot** (loader with vinyl record spinner)
2. **Title** (logo, "Press any key", background: club exterior night)
3. **Main menu** (Story / Boss Rush / Options / Credits) art-deco panels
4. **Story cutscenes** (panel + dialogue portraits, film-reel frame)
5. **Level select map** (night city map, 5 club markers)
6. **Boss intro** ("READY? WALLOP!" style card → "ON THE BEAT!")
7. **Fight** (5-layer parallax, puppets, particles, beat UI)
8. **Death** (film-burn, progress meter)
9. **Results** (ticket stub)
10. **Options / Credits**

## 6. Puppet rig (per humanoid character)
Parts, each a separate magenta-keyed image, facing RIGHT: `head`, `torso`, `arm_upper_back`, `arm_lower_back`, `hand_back`, `arm_upper_front`, `arm_lower_front`, `hand_front`, `leg_upper_back`, `leg_lower_back`, `foot_back`, `leg_upper_front`, `leg_lower_front`, `foot_front`, `instrument`, `hat` (optional). Facing left = mirror whole rig (instrument re-drawn on correct hand). Mouth/eyes swap sets for expressions: `face_neutral`, `face_hurt`, `face_shout`.

Animation clips are code (idle bob, run cycle, jump, dash, hit, shoot recoil, death) driven by deterministic `t` and BPM.

## 7. Repo layout
```
index.html
src/
  main.js            boot
  engine/            loop, input, assets, audio, beat, camera, postfx, puppet, particles, parallax, i18n, save
  scenes/            boot, title, menu, story, map, intro, fight, death, results, options, credits
  bosses/            axeman.js guitarist.js drummer.js bassist.js vocalist.js (data-driven patterns)
  ui/                hud, ticket, dialogue, deco panels
  data/              stages.json, story.json, strings.{en,tr,hi}.json
assets/
  manifest.json      id → {src, w, h, pivot}
  sprites/ portraits/ backgrounds/ ui/ audio/
tools/
  process_assets.py  chroma key → alpha, trim, webp, manifest
  prompts.json       every image: id, prompt, size, category, status
docs/DESIGN.md
```
