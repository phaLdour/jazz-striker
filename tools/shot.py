#!/usr/bin/env python3
"""Quick screenshot helper for art iteration: starts vite preview, jumps to scenes via window.JAZZ
and saves PNGs. Usage: python3 tools/shot.py OUTDIR [fight:axeman fight:vocalist title map story death results ...]"""
import os
import subprocess
import sys
import time

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def main():
    out = sys.argv[1]
    what = sys.argv[2:] or ['title', 'fight:axeman']
    os.makedirs(out, exist_ok=True)
    server = subprocess.Popen(['npx', 'vite', 'preview', '--host', '127.0.0.1', '--port', '4174', '--strictPort'],
                              cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(2.0)
    errors = []
    try:
        with sync_playwright() as p:
            exe = '/opt/pw-browsers/chromium-1194/chrome-linux/chrome'
            browser = p.chromium.launch(executable_path=exe if os.path.exists(exe) else None, args=['--autoplay-policy=no-user-gesture-required'])
            page = browser.new_page(viewport={'width': 1920, 'height': 1080})
            page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.goto('http://127.0.0.1:4174/')
            page.wait_for_function('window.JAZZ && window.JAZZ.scenes.currentName === "title"', timeout=20000)
            page.evaluate("window.JAZZ.admin.invincible = true")
            for w in what:
                kind, _, arg = w.partition(':')
                if kind == 'title':
                    page.wait_for_timeout(800)
                    page.screenshot(path=os.path.join(out, 'title.png'))
                elif kind == 'map':
                    page.evaluate("window.JAZZ.scenes.set('map', {mode: 'story'})")
                    page.wait_for_timeout(600)
                    page.screenshot(path=os.path.join(out, 'map.png'))
                elif kind == 'story':
                    boss = arg or 'axeman'
                    page.evaluate(f"window.JAZZ.scenes.set('story', {{chapter: {{boss: '{boss}', part: 'intro'}}, next: {{scene: 'map', params: {{}}}}}})")
                    page.wait_for_timeout(1500)
                    page.screenshot(path=os.path.join(out, f'story_{boss}.png'))
                    page.keyboard.press('Enter'); page.wait_for_timeout(1200)
                    page.screenshot(path=os.path.join(out, f'story_{boss}_2.png'))
                elif kind == 'fight':
                    boss = arg or 'axeman'
                    page.evaluate(f"window.JAZZ.scenes.set('fight', {{bossId: '{boss}', mode: 'story'}})")
                    page.wait_for_timeout(2700)
                    page.screenshot(path=os.path.join(out, f'fight_{boss}_idle.png'))
                    page.keyboard.down('ArrowRight'); page.keyboard.down('KeyX')
                    page.wait_for_timeout(700)
                    page.screenshot(path=os.path.join(out, f'fight_{boss}_run_shoot.png'))
                    page.keyboard.up('ArrowRight')
                    page.keyboard.press('KeyZ')
                    page.wait_for_timeout(250)
                    page.screenshot(path=os.path.join(out, f'fight_{boss}_jump.png'))
                    page.keyboard.up('KeyX')
                    page.wait_for_timeout(3500)
                    page.screenshot(path=os.path.join(out, f'fight_{boss}_attack.png'))
                    page.wait_for_timeout(2500)
                    page.screenshot(path=os.path.join(out, f'fight_{boss}_attack2.png'))
                elif kind == 'poses':
                    boss = arg or 'axeman'
                    page.evaluate(f"window.JAZZ.scenes.set('fight', {{bossId: '{boss}', mode: 'story'}})")
                    page.wait_for_timeout(2600)
                    # freeze the boss AI: no attacks, just clips
                    page.evaluate("(() => { const f = window.JAZZ.scenes.scenes.fight; f.boss.cooldownUntil = 1e9; f.boss.gen = null; f.boss.state = 'idle'; f.hazards.length = 0; })()")
                    from PIL import Image
                    tiles = []
                    for clip in ['bossIdle', 'bossWindup', 'bossSlam', 'bossCharge', 'bossHit', 'bossSing', 'bossJump']:
                        page.evaluate(f"(() => {{ const f = window.JAZZ.scenes.scenes.fight; f.boss.setClip('{clip}'); f.boss.clipUntil = 1e9; f.hazards.length = 0; }})()")
                        page.wait_for_timeout(380)
                        page.screenshot(path=os.path.join(out, '_tmp.png'))
                        bx = page.evaluate("window.JAZZ.scenes.scenes.fight.boss.x")
                        im = Image.open(os.path.join(out, '_tmp.png')).crop((int(bx) - 330, 250, int(bx) + 330, 900))
                        tiles.append(im)
                    for clip in ['idle', 'run', 'jump', 'fall', 'dash', 'hit', 'shoot', 'death']:
                        page.evaluate(f"(() => {{ const f = window.JAZZ.scenes.scenes.fight; f.player.controlsLocked = true; f.player.puppet.setClip('{clip}', f.t); f.player._lockClip = '{clip}'; }})()")
                        page.evaluate("(() => { const f = window.JAZZ.scenes.scenes.fight; const p = f.player; if (!p._patched) { p._patched = true; const u = p.update.bind(p); p.update = (dt, F, input) => { u(dt, F, input); if (p._lockClip) { p.puppet.setClip(p._lockClip, p.puppet.clipStart); p.puppet.update(F.t, F.beat.phase(F.t)); } }; } })()")
                        page.wait_for_timeout(900 if clip == 'death' else 250)
                        page.screenshot(path=os.path.join(out, '_tmp.png'))
                        px = page.evaluate("window.JAZZ.scenes.scenes.fight.player.x")
                        im = Image.open(os.path.join(out, '_tmp.png')).crop((int(px) - 200, 500, int(px) + 200, 900))
                        tiles.append(im)
                    sheet = Image.new('RGB', (660 * 7, 650 + 400))
                    for i, im in enumerate(tiles[:7]):
                        sheet.paste(im, (i * 660, 0))
                    for i, im in enumerate(tiles[7:]):
                        sheet.paste(im, (i * 420, 650))
                    sheet.save(os.path.join(out, f'poses_{boss}.png'))
                elif kind == 'mouth':
                    page.evaluate("window.JAZZ.scenes.set('fight', {bossId: 'vocalist', mode: 'story'})")
                    page.wait_for_timeout(2600)
                    page.evaluate("(() => { const f = window.JAZZ.scenes.scenes.fight; f.hazards.push(f.boss._context().make.travelingMouth({x: 900, dir: -1, speed: 0, life: 30})); })()")
                    for i in range(4):
                        page.wait_for_timeout(330)
                        page.screenshot(path=os.path.join(out, f'mouth_{i}.png'))
                elif kind == 'death':
                    page.evaluate("window.JAZZ.admin.invincible = false")
                    page.evaluate("window.JAZZ.scenes.set('fight', {bossId: 'axeman', mode: 'story'})")
                    page.wait_for_timeout(2600)
                    page.evaluate("(() => { const f = window.JAZZ.scenes.scenes.fight; f.player.hp = 1; f.player.invulnUntil = 0; f.player.hurt(f); })()")
                    page.wait_for_timeout(900)
                    page.screenshot(path=os.path.join(out, 'player_death.png'))
                    page.wait_for_function('window.JAZZ.scenes.currentName === "death" && !window.JAZZ.scenes.busy', timeout=15000)
                    page.wait_for_timeout(2200)
                    page.screenshot(path=os.path.join(out, 'death.png'))
                    page.evaluate("window.JAZZ.admin.invincible = true")
                elif kind == 'results':
                    page.evaluate("window.JAZZ.scenes.set('fight', {bossId: 'axeman', mode: 'story'})")
                    page.wait_for_timeout(2600)
                    page.evaluate("(() => { const f = window.JAZZ.scenes.scenes.fight; f.stats.parries = 4; f.stats.hits = 40; f.stats.onBeatHits = 28; f.boss.damage(f.boss.hp + 1, true); })()")
                    page.wait_for_timeout(1200)
                    page.screenshot(path=os.path.join(out, 'boss_ko.png'))
                    page.wait_for_function('window.JAZZ.scenes.currentName === "results" && !window.JAZZ.scenes.busy', timeout=15000)
                    page.wait_for_timeout(1800)
                    page.screenshot(path=os.path.join(out, 'results.png'))
                elif kind == 'credits':
                    page.evaluate("window.JAZZ.scenes.set('credits')")
                    page.wait_for_timeout(1500)
                    page.screenshot(path=os.path.join(out, 'credits.png'))
                elif kind == 'assets':
                    page.evaluate("window.JAZZ.scenes.set('assets')")
                    page.wait_for_timeout(500)
                    page.screenshot(path=os.path.join(out, 'assets.png'))
            browser.close()
    finally:
        server.terminate()
    if errors:
        print('CONSOLE ERRORS:')
        for e in errors:
            print('  ', e)
    else:
        print('no console errors')


if __name__ == '__main__':
    main()
