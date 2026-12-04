"""Use the desktop GPU locally and bundled Chromium on software-rendered CI runners."""
import os

def launch_browser(playwright, extra=()):
    if os.getenv('KINGDOMS_SOFTWARE_WEBGL')=='1':
        return playwright.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader',*extra])
    return playwright.chromium.launch(channel='chrome',args=['--enable-gpu','--use-angle=d3d11',*extra])
