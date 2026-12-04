"""Author a scenario in War Camp, export/import it and launch each supported mode."""
import json
import os
from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright

with sync_playwright() as pw, TemporaryDirectory() as tmp:
    browser = pw.chromium.launch(channel='chrome', args=['--enable-gpu', '--use-angle=d3d11'])
    page = browser.new_page(viewport={'width': 1280, 'height': 800})
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    url = os.getenv('KINGDOMS_URL', 'http://127.0.0.1:5173/')
    field = lambda name: page.locator(f'[data-map="{name}"]')
    page.goto(url)
    page.locator('[data-act=map-editor]').click()
    field('archipelago').click()
    field('name').fill('Test Archipelago')
    field('era').select_option('3')
    board = field('canvas')
    for _ in range(8):
        board.press('ArrowRight')
        board.press('ArrowDown')
    field('brush').select_option('h')
    board.press('Enter')
    assert 'Hill' in board.get_attribute('aria-label')
    field('undo').click()
    assert 'Grass' in board.get_attribute('aria-label')
    field('brush').select_option('trigger')
    field('at').fill('1')
    field('kind').select_option('boss')
    board.press('Enter')
    with page.expect_download() as download:
        field('export').click()
    file = Path(tmp) / download.value.suggested_filename
    download.value.save_as(file)
    scenario = json.loads(file.read_text())
    assert scenario['triggers'][0]['kind'] == 'boss'
    assert scenario['tiles'].count('g') == round(scenario['size'] ** 2 * .2)
    for mode in ['Sandbox', 'Skirmish', 'Endless', 'Wave Defense']:
        page.goto(url)
        page.locator('[data-act=map-editor]').click()
        field('file').set_input_files(file)
        page.wait_for_function("document.querySelector('[data-map=status]').textContent==='Scenario imported.'")
        field('mode').select_option(mode)
        await_render = """async () => {
          const {Valley}=await import('/src/kingdoms/valley.js');
          const render=Valley.prototype.render;
          Valley.prototype.render=function(...args){render.apply(this,args);window.editorGame=this.state;};
        }"""
        page.evaluate(await_render)
        field('play').click()
        page.wait_for_function('window.editorGame?.scenarioCursor===1')
        result = page.evaluate("""async () => {
          const {decode} = await import('/src/kingdoms/saves.js');
          const s=decode(JSON.stringify(editorGame));
          return [s.mode,s.era,s.scenario.name,s.scenarioCursor,s.units.some(u=>u.boss)];
        }""")
        assert result == [mode, 3, 'Test Archipelago', 1, True], result
        print(f'{mode} passed scenario import, launch, boss trigger and save round trip', flush=True)
    assert not errors, errors
    browser.close()
