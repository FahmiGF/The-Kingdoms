import os
import json
from playwright.sync_api import expect, sync_playwright
from browser_runtime import launch_browser, game_page

with sync_playwright() as pw:
    browser=launch_browser(pw, ['--disable-background-timer-throttling','--disable-renderer-backgrounding'])
    pages=[game_page(browser, 1280, 800) for _ in range(2)]
    errors=[]
    if os.getenv('KINGDOMS_SOFTWARE_WEBGL')=='1':
        # Both WebGL clients share the runner's CPU. Present four frames per second
        # while the server, command receipts and reconnect timer run at real time.
        for page in pages:
            page.add_init_script('''{
                const raf=window.requestAnimationFrame.bind(window);
                window.requestAnimationFrame=callback=>raf(now=>setTimeout(()=>callback(performance.now()),250));
            }''')
    for page in pages:
        page.bring_to_front()
        page.on('pageerror',lambda error: errors.append(str(error)))
        page.goto(os.getenv('KINGDOMS_URL','http://127.0.0.1:5173/'), wait_until='commit')
        if page is pages[0]:
            page.evaluate('''async()=>{const {awardSeason}=await import('/src/data/SeasonalEpochs.ts');awardSeason(localStorage,'TEST',10,false);}''')
            page.locator('[data-act=season]').click()
            page.locator('[data-act=regalia][data-value="Silver Hart"]').click()
            page.wait_for_function("document.querySelector('[data-act=regalia][data-value=\"Silver Hart\"]').textContent==='Equipped'")
            page.keyboard.press('Escape')
        page.locator('[data-act=multi]').click()
    a,b=pages
    def observe_socket(socket):
        def log_order(frame):
            message=json.loads(frame)
            if message.get('type') in ('order','error','receipt'):
                print(message, flush=True)
            elif message.get('type') in ('resume','joined','snapshot','replaced'):
                print('Multiplayer',message['type'],flush=True)
        socket.on('framesent',log_order)
        socket.on('framereceived',log_order)
    b.on('websocket',observe_socket)
    a.bring_to_front()
    a.locator('[data-room=host]').click()
    a.wait_for_function("document.querySelector('[data-room-title]').textContent.length>6")
    code=a.locator('[data-room-title]').inner_text().split()[-1]
    b.bring_to_front()
    b.locator('[data-room-code]').fill(code)
    b.locator('[data-room=join]').click()
    b.wait_for_function("document.querySelector('[data-room-seats]').textContent.includes('♘')")
    for page in pages: page.locator('[data-room=ready]').click()
    a.locator('[data-room=start]').click()
    for page in pages:page.locator('.arena-hud').wait_for(state='visible')
    b.bring_to_front()
    b.locator('[data-net=unit]').select_option('Crossbowman')
    b.locator('[data-net=train]').click()
    expect(b.locator('[data-net=feedback]')).to_have_text('Research Crossbow Engineering',timeout=90000)
    b.locator('[data-net=technology]').select_option('Fletching')
    b.locator('[data-net=research]').click()
    expect(b.locator('[data-net=feedback]')).to_have_text('Order accepted',timeout=90000)
    b.reload(wait_until='commit')
    b.locator('.arena-hud').wait_for(state='visible')
    b.wait_for_function("document.querySelector('[data-net=faction]').textContent.includes('Goblins')")
    assert code in b.locator('[data-net=faction]').inner_text()
    for page in pages:
        page.locator('[data-net=leave]').click()
        page.locator('[data-act=multi]').wait_for(state='visible')
    assert not errors,errors
    browser.close()
    print('War Camp host/join, ready, match rendering, purchase validation, research and refresh reconnect passed.')
