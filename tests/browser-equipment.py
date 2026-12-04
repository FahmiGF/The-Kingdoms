"""Exercise the founding appointment, H panel and personally tailored equipment from the hub."""
from playwright.sync_api import sync_playwright
from browser_runtime import launch_browser

with sync_playwright() as pw:
    browser = launch_browser(pw)
    page = browser.new_page(viewport={'width': 1280, 'height': 800})
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto('http://127.0.0.1:5173/')
    page.locator('[data-act=start]').click()
    page.locator('[data-act=sandbox]').click()
    page.keyboard.press('k')
    page.locator('[data-act=cmd-view][data-value="Admiral Yi Sun-sin"]').click()
    page.locator('[data-act=cmd-select]').click()
    page.keyboard.press('Escape')
    page.keyboard.press('h')
    page.locator('#body [data-act=equipment]').first.click()
    page.wait_for_selector('.gear-slot')
    assert page.locator('.gear-slot').count() == 4
    assert page.locator('.gear-slot h3').first.inner_text() == "Recruit's Bamboo Bow"
    page.locator('.gear-slot summary').first.click()
    assert page.get_by_text('Bow of the Immortal Admiral', exact=True).is_visible()
    assert page.get_by_text('Ignites enemy sails for 4 seconds').is_visible()
    assert page.locator('.gear-slot').first.locator('[data-act=gear-craft]').is_disabled()
    assert not errors, errors
    browser.close()
    print('Appointed Yi Sun-sin and inspected all four equipment slots through the live Heroes panel.')
