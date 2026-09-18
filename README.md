# Jazz Striker

1930s film-noir jazz boss rush in the rubber-hose cartoon style. HTML5 Canvas 2D,
vanilla JS ES modules, Vite. Design bible: [`docs/DESIGN.md`](docs/DESIGN.md).

## Run

```sh
npm install
npm run dev        # http://localhost:5173
npm run build      # -> dist/ (copies assets/ alongside)
npm run preview    # serve dist/ on http://localhost:4173
```

Controls: Arrows/WASD move, Z/Space jump (press again in the air on a **pink** object to parry),
X shoot (hold), C/Shift dash (i-frames), V super "Solo" (3 cards), Esc pause, Tab skip cutscene.
Options > Admin PIN `1930` unlocks: unlock all stages, invincible, frame stepper (P pause, `.` step),
hitboxes (F1), asset viewer.

The game runs with **zero images present**: every id missing from `assets/manifest.json`
(or failing to load) renders as a colored placeholder labelled with the id. Audio is optional
too; without music a synthesized metronome marks the beat.

## Asset pipeline

Art is generated as JPGs on a flat magenta `#FF00FF` background into `raw/` (prompts for every id
are in `tools/prompts.json`, regenerate with `python3 tools/gen_prompts.py`). The build is then:

```sh
pip install --break-system-packages pillow numpy scipy
python3 tools/make_kits.py                 # key raw/<name>_parts.jpg -> docs/parts/<name>_kit.png (numbered components + grid)
#   look at the kit sheets and write tools/part_map.json (component -> part id, pivots, joints)
python3 tools/build_art.py                 # masters, parts+rigs, portraits, mouth sheet, backgrounds, title/map/markers/notes
python3 tools/preview_rig.py               # docs/parts/<name>_rig[_pose].png: rest + bent pose with joint markers
```

`build_art.py` writes WebP files under `assets/{ref,sprites,portraits,backgrounds,ui}`, the manifest
(`{src, w, h, pivot:[x,y], frames?:{cols,rows,count}}`, pivot = the joint the part rotates about) and
`src/data/rigs.json`: per character the bone tree (offsets in sheet px measured from `part_map.json`
attach points, z order, per-face head images). `puppet.createRig(prefix)` uses the art rig when one
exists and falls back to the placeholder humanoid otherwise. Stages with painted backgrounds list
their four parallax layers (`bg_<stage>_0..3`, depth 0.15/0.5/0.9/1.25) and `bgBottom` in
`src/data/stages.json`; `ground` is the measured stage-floor edge. The `tempbg`, `hud` and `panels` sections (`tools/compose.py`) are
deterministic compositions from the existing art: temporary 4-layer stages for Drummer/Bassist/Vocalist
(until paintings exist), HUD note icons + per-language logos, and the 15 `cut_*` story panels (rig
poses rendered in Python, spotlights, rain, film grain + vignette). `tools/process_assets.py` is the
older generic key/split tool and still works for one-off sheets. Audio goes in `assets/audio/` and is
listed under `"audio": { "music_axeman": { "src": "music_axeman.mp3" } }` in the manifest.

## Layout

```
index.html  src/main.js
src/engine/   loop input assets audio beat camera postfx puppet particles parallax attacks bossctl player scene i18n save rng
src/scenes/   boot title menu story map intro fight death results options credits assets(viewer)
src/bosses/   axeman guitarist drummer bassist vocalist  (data + generator patterns)
src/ui/       hud ticket dialogue deco
src/data/     stages.json story.json strings.{en,tr,hi}.json assetIds.js
assets/       manifest.json sprites/ portraits/ backgrounds/ ui/ audio/
tools/        process_assets.py gen_prompts.py prompts.json smoke_test.py
```

`tools/smoke_test.py` drives the built game with Playwright (title > menu > map > fights > death >
results > credits), saves screenshots to `docs/shots/` and fails on any console error.
