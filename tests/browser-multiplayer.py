import os
from playwright.sync_api import sync_playwright
from browser_runtime import launch_browser

with sync_playwright() as pw:
    browser=launch_browser(pw, ['--disable-background-timer-throttling','--disable-renderer-backgrounding'])
    scale=.5 if os.getenv('KINGDOMS_SOFTWARE_WEBGL')=='1' else 1
    pages=[browser.new_page(viewport={'width':1280,'height':800},device_scale_factor=scale) for _ in range(2)]
    errors=[]
    for page in pages:
        page.on('pageerror',lambda error: errors.append(str(error)))
        page.goto(os.getenv('KINGDOMS_URL','http://127.0.0.1:5173/'))
        if page is pages[0]:
            page.evaluate('''async()=>{const {awardSeason}=await import('/src/data/SeasonalEpochs.ts');awardSeason(localStorage,'TEST',10,false);}''')
            page.locator('[data-act=season]').click()
            page.locator('[data-act=regalia][data-value="Silver Hart"]').click()
            page.wait_for_function("document.querySelector('[data-act=regalia][data-value=\"Silver Hart\"]').textContent==='Equipped'")
            page.keyboard.press('Escape')
        page.locator('[data-act=multi]').click()
    a,b=pages
    a.locator('[data-room=host]').click()
    a.wait_for_function("document.querySelector('[data-room-title]').textContent.length>6")
    code=a.locator('[data-room-title]').inner_text().split()[-1]
    b.locator('[data-room-code]').fill(code)
    b.locator('[data-room=join]').click()
    b.wait_for_function("document.querySelector('[data-room-seats]').textContent.includes('♘')")
    for page in pages: page.locator('[data-room=ready]').click()
    a.locator('[data-room=start]').click()
    for page in pages:page.locator('.arena-hud').wait_for(state='visible')
    b.locator('[data-net=unit]').select_option('Crossbowman')
    b.locator('[data-net=train]').click()
    b.wait_for_function("document.querySelector('[data-net=feedback]').textContent.includes('Research')")
    b.locator('[data-net=research]').click()
    b.wait_for_function("document.querySelector('[data-net=feedback]').textContent==='Order accepted'")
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
