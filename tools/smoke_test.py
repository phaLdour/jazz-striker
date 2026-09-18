"""
Playwright smoke test: loads the built game (vite preview), walks
title -> menu -> map -> Axeman fight, takes screenshots into docs/shots/
and fails if any console error appears.

  npx vite build && python3 tools/smoke_test.py [--url http://localhost:4173/]
"""
import argparse
import os
import subprocess
import sys
import time

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS = os.path.join(ROOT, 'docs', 'shots')


def art_tour(page, shot):
    """Screenshots that exercise the real art: title composition, map markers/portrait, story
    portraits, Axeman + Guitarist stages (parallax layers), Vocalist with the mouth sheet,
    player death, death screen and results."""
    page.evaluate("window.JAZZ.admin.invincible = true")
    page.evaluate("window.JAZZ.scenes.set('title')")
    page.wait_for_timeout(900)
    shot('art_01_title')
    page.evaluate("window.JAZZ.scenes.set('map', {mode: 'story'})")
    page.wait_for_timeout(600)
    shot('art_02_map')
    page.evaluate("window.JAZZ.scenes.set('story', {chapter: {boss: 'axeman', part: 'intro'}, next: {scene: 'map', params: {}}})")
    page.wait_for_timeout(1400)
    shot('art_03_story_axeman')
    page.keyboard.press('Enter')
    page.wait_for_timeout(1200)
    shot('art_03b_story_striker')
    # story intro (3 composed panels) and ending
    page.evaluate("window.JAZZ.scenes.set('story', {chapter: 'intro', next: {scene: 'map', params: {}}})")
    for k in range(3):
        page.evaluate(f"(() => {{ const s = window.JAZZ.scenes.scenes.story; s.idx = {k}; s._startPanel(); }})()")
        page.wait_for_timeout(1200)
        shot(f'art_04{"abc"[k]}_story_intro_{k + 1}')
    page.evaluate("window.JAZZ.scenes.set('story', {chapter: 'ending', next: {scene: 'menu', params: {}}})")
    page.wait_for_timeout(1200)
    shot('art_05_story_ending')
    for boss in ['drummer', 'bassist', 'vocalist']:
        page.evaluate(f"window.JAZZ.scenes.set('story', {{chapter: {{boss: '{boss}', part: 'outro'}}, next: {{scene: 'map', params: {{}}}}}})")
        page.wait_for_timeout(1200)
        shot(f'art_06_story_{boss}_outro')
    for i, boss in enumerate(['axeman', 'guitarist']):
        page.evaluate(f"window.JAZZ.scenes.set('fight', {{bossId: '{boss}', mode: 'story'}})")
        page.wait_for_timeout(2700)
        shot(f'art_1{i}_fight_{boss}')
        page.keyboard.down('ArrowRight'); page.keyboard.down('KeyX')
        page.wait_for_timeout(800)
        page.keyboard.press('KeyZ')
        page.wait_for_timeout(300)
        shot(f'art_1{i}b_fight_{boss}_action')
        page.keyboard.up('ArrowRight'); page.keyboard.up('KeyX')
        page.wait_for_timeout(3500)
        shot(f'art_1{i}c_fight_{boss}_pattern')
    for boss in ['drummer', 'bassist']:
        page.evaluate(f"window.JAZZ.scenes.set('fight', {{bossId: '{boss}', mode: 'story'}})")
        page.wait_for_timeout(2700)
        shot(f'art_12_fight_{boss}')
    # Vocalist: spawn the traveling mouth and catch it open and closed
    page.evaluate("window.JAZZ.scenes.set('fight', {bossId: 'vocalist', mode: 'story'})")
    page.wait_for_timeout(2700)
    shot('art_20_fight_vocalist')
    page.evaluate("(() => { const f = window.JAZZ.scenes.scenes.fight; f.hazards.push(f.boss._context().make.travelingMouth({x: 900, dir: -1, speed: 0, life: 30})); })()")
    page.wait_for_function("(() => { const f = window.JAZZ.scenes.scenes.fight; const m = f.hazards.find(h => h.frame !== undefined); return m && m.frame >= 4; })()", timeout=8000)
    shot('art_21_vocalist_mouth_open')
    page.wait_for_function("(() => { const f = window.JAZZ.scenes.scenes.fight; const m = f.hazards.find(h => h.frame !== undefined); return m && m.frame <= 1; })()", timeout=8000)
    shot('art_22_vocalist_mouth_closed')
    # player death
    page.evaluate("window.JAZZ.admin.invincible = false")
    page.evaluate("window.JAZZ.scenes.set('fight', {bossId: 'axeman', mode: 'story'})")
    page.wait_for_timeout(2600)
    page.evaluate("(() => { const f = window.JAZZ.scenes.scenes.fight; f.player.hp = 1; f.player.invulnUntil = 0; f.player.hurt(f); })()")
    page.wait_for_timeout(1000)
    shot('art_30_player_death')
    page.wait_for_function('window.JAZZ.scenes.currentName === "death" && !window.JAZZ.scenes.busy', timeout=15000)
    page.wait_for_timeout(2200)
    shot('art_31_death_screen')
    # results
    page.evaluate("window.JAZZ.scenes.set('fight', {bossId: 'guitarist', mode: 'story'})")
    page.wait_for_timeout(2600)
    page.evaluate("(() => { const f = window.JAZZ.scenes.scenes.fight; f.stats.parries = 4; f.stats.hits = 40; f.stats.onBeatHits = 28; f.boss.damage(f.boss.hp + 1, true); })()")
    page.wait_for_timeout(1300)
    shot('art_32_boss_ko')
    page.wait_for_function('window.JAZZ.scenes.currentName === "results" && !window.JAZZ.scenes.busy', timeout=15000)
    page.wait_for_timeout(1800)
    shot('art_33_results')
    page.evaluate("window.JAZZ.scenes.set('credits')")
    page.wait_for_timeout(1500)
    shot('art_34_credits')
    page.evaluate("window.JAZZ.scenes.set('assets')")
    page.wait_for_timeout(500)
    shot('art_35_asset_viewer')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--url', default='http://127.0.0.1:4173/')
    ap.add_argument('--no-server', action='store_true')
    args = ap.parse_args()
    os.makedirs(SHOTS, exist_ok=True)

    server = None
    if not args.no_server:
        server = subprocess.Popen(['npx', 'vite', 'preview', '--host', '127.0.0.1', '--port', '4173', '--strictPort'],
                                  cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        time.sleep(2.5)

    errors = []
    try:
        with sync_playwright() as p:
            exe = None
            for cand in ('/opt/pw-browsers/chromium-1194/chrome-linux/chrome',):
                if os.path.exists(cand):
                    exe = cand
            browser = p.chromium.launch(executable_path=exe, args=['--autoplay-policy=no-user-gesture-required'])
            page = browser.new_page(viewport={'width': 1920, 'height': 1080})
            page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.goto(args.url)
            page.wait_for_function('window.JAZZ && window.JAZZ.scenes.currentName', timeout=15000)

            def shot(name):
                page.screenshot(path=os.path.join(SHOTS, name + '.png'))
                print('shot', name, 'scene =', page.evaluate('window.JAZZ.scenes.currentName'))

            def wait_scene(name, timeout=15000):
                page.wait_for_function(f'window.JAZZ.scenes.currentName === "{name}" && !window.JAZZ.scenes.busy', timeout=timeout)

            page.wait_for_timeout(400)
            shot('01_boot')
            wait_scene('title')
            page.wait_for_timeout(600)
            shot('02_title')
            page.keyboard.press('Enter')
            wait_scene('menu')
            page.wait_for_timeout(500)
            shot('03_menu')
            # Options: check language switching (TR) and admin PIN, then back.
            page.keyboard.press('ArrowDown'); page.keyboard.press('ArrowDown'); page.keyboard.press('Enter')
            wait_scene('options')
            page.keyboard.press('ArrowRight')
            page.wait_for_timeout(300)
            shot('04_options_tr')
            page.keyboard.press('ArrowRight')  # -> HI
            page.wait_for_timeout(300)
            shot('04b_options_hi')
            page.keyboard.press('ArrowRight')  # -> back to EN
            # admin pin
            for _ in range(5):
                page.keyboard.press('ArrowDown')
            page.keyboard.press('Enter')
            page.keyboard.type('1930')
            page.wait_for_timeout(400)
            shot('05_options_admin')
            page.keyboard.press('Escape')
            wait_scene('menu')
            # Story -> intro cutscene -> map
            page.keyboard.press('ArrowUp'); page.keyboard.press('ArrowUp')
            page.keyboard.press('Enter')
            wait_scene('story')
            page.wait_for_timeout(1500)
            shot('06_story_intro')
            page.keyboard.press('Tab')
            wait_scene('map')
            page.wait_for_timeout(500)
            shot('07_map')
            page.keyboard.press('Enter')
            wait_scene('story')
            page.wait_for_timeout(1200)
            shot('08_story_axeman')
            page.keyboard.press('Tab')
            wait_scene('intro')
            page.wait_for_timeout(700)
            shot('09_intro_card')
            wait_scene('fight', timeout=20000)
            page.wait_for_timeout(2600)
            shot('10_fight_start')
            # play a little: run right + shoot, jump, dash
            page.keyboard.down('ArrowRight'); page.keyboard.down('KeyX')
            page.wait_for_timeout(900)
            page.keyboard.press('KeyZ')
            page.wait_for_timeout(500)
            shot('11_fight_action')
            page.keyboard.press('KeyC')
            page.wait_for_timeout(1500)
            page.keyboard.up('ArrowRight')
            page.wait_for_timeout(1500)
            shot('12_fight_later')
            page.keyboard.up('KeyX')
            # let the boss run patterns for a bit
            page.wait_for_timeout(4000)
            shot('13_fight_patterns')
            state = page.evaluate('({scene: window.JAZZ.scenes.currentName, hp: window.JAZZ.scenes.scenes.fight.player.hp, bossHp: window.JAZZ.scenes.scenes.fight.boss.hp, attack: window.JAZZ.scenes.scenes.fight.boss.currentAttack})')
            print('state', state)

            # ---- Extended tour (admin-assisted): every boss, death, results, rush, credits, asset viewer ----
            page.evaluate("window.JAZZ.admin.invincible = true")
            for i, boss in enumerate(['guitarist', 'drummer', 'bassist', 'vocalist']):
                page.evaluate(f"window.JAZZ.scenes.set('fight', {{bossId: '{boss}', mode: 'story'}})")
                page.wait_for_timeout(3200)
                page.keyboard.down('KeyX')
                page.wait_for_timeout(5500)
                shot(f'2{i}_fight_{boss}')
                page.keyboard.up('KeyX')
                # force phase 3 by dropping boss HP, watch the transition
                page.evaluate("(() => { const f = window.JAZZ.scenes.scenes.fight; f.boss.hp = f.boss.maxHp * 0.3; })()")
                page.wait_for_timeout(900)
                shot(f'2{i}b_phase_{boss}')
                page.wait_for_timeout(5000)
                shot(f'2{i}c_p3_{boss}')
            # Death screen: turn invincibility off and kill the player
            page.evaluate("window.JAZZ.admin.invincible = false")
            page.evaluate("window.JAZZ.scenes.set('fight', {bossId: 'axeman', mode: 'story'})")
            page.wait_for_timeout(2600)
            page.evaluate("(() => { const f = window.JAZZ.scenes.scenes.fight; f.player.hp = 1; f.player.invulnUntil = 0; f.player.hurt(f); })()")
            page.wait_for_timeout(1000)
            shot('30_player_death')
            wait_scene('death')
            page.wait_for_timeout(2200)
            shot('31_death_screen')
            # Results: win against axeman
            page.evaluate("window.JAZZ.scenes.set('fight', {bossId: 'axeman', mode: 'story'})")
            page.wait_for_timeout(2600)
            page.evaluate("(() => { const f = window.JAZZ.scenes.scenes.fight; f.stats.parries = 4; f.stats.hits = 40; f.stats.onBeatHits = 28; f.boss.damage(f.boss.hp + 1, true); })()")
            page.wait_for_timeout(1200)
            shot('32_boss_ko')
            wait_scene('results')
            page.wait_for_timeout(1800)
            shot('33_results')
            page.keyboard.press('Enter')
            wait_scene('story')
            page.wait_for_timeout(1200)
            shot('34_story_outro')
            page.keyboard.press('Tab')
            wait_scene('map')
            page.wait_for_timeout(400)
            shot('35_map_cleared')
            # Boss rush entry
            page.keyboard.press('Escape')
            wait_scene('menu')
            page.keyboard.press('ArrowDown'); page.keyboard.press('Enter')
            wait_scene('map')
            page.wait_for_timeout(300)
            shot('36_map_rush')
            page.keyboard.press('Escape')
            wait_scene('menu')
            # credits
            page.keyboard.press('ArrowDown'); page.keyboard.press('ArrowDown'); page.keyboard.press('Enter')
            wait_scene('credits')
            page.wait_for_timeout(1500)
            shot('37_credits')
            page.keyboard.press('Escape')
            wait_scene('menu')
            # asset viewer
            page.evaluate("window.JAZZ.scenes.set('assets')")
            page.wait_for_timeout(400)
            shot('38_asset_viewer')
            # ending cutscene
            page.evaluate("window.JAZZ.scenes.set('story', {chapter: 'ending', next: {scene: 'menu', params: {}}})")
            page.wait_for_timeout(1500)
            shot('39_ending')
            # language check in-fight (TR)
            page.evaluate("window.JAZZ.setLang('tr'); window.JAZZ.scenes.set('intro', {bossId: 'drummer'})")
            page.wait_for_timeout(600)
            shot('40_intro_tr')
            page.evaluate("window.JAZZ.setLang('en')")

            # ---- Art pass: the same scenes with the real assets, saved as art_*.png ----
            art_tour(page, shot)
            browser.close()
    except Exception as ex:
        print('TEST FAILED:', type(ex).__name__, str(ex).splitlines()[0])
        errors.append('test failure: ' + str(ex).splitlines()[0])
    finally:
        if server:
            server.terminate()
    if errors:
        print('CONSOLE ERRORS:')
        for e in errors:
            print('  ', e)
        sys.exit(1)
    print('OK: no console errors')


if __name__ == '__main__':
    main()
