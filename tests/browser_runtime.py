"""Use the desktop GPU locally and bundled Chromium on software-rendered CI runners."""
import os

def launch_browser(playwright, extra=()):
    if os.getenv('KINGDOMS_SOFTWARE_WEBGL')=='1':
        return playwright.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader',*extra])
    return playwright.chromium.launch(channel='chrome',args=['--enable-gpu','--use-angle=d3d11',*extra])

def game_page(browser, width, height):
    software = os.getenv('KINGDOMS_SOFTWARE_WEBGL') == '1'
    page = browser.new_page(viewport={'width': width, 'height': height},
                            device_scale_factor=.5 if software else 1)
    if software:
        page.set_default_timeout(90000)
        page.add_init_script("""if (!localStorage.getItem('kingdoms.settings.8')) {
            localStorage.setItem('kingdoms.settings.8', JSON.stringify({
                shadows:false, reflections:'Off', water:false, terrain:'Low',
                lighting:false, aa:'Off', bloom:false, ao:false, geometry:false,
                overlay:false, terrainTextures:false, shader:false, effects:'Low',
                clutter:false, animation:'Low', fps:'30 FPS', resolution:'75% Scale'
            }));
        }""")
    return page
