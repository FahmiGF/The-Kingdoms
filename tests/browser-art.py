"""Verify packed tiles used by the live kingdom ribbon and Build drawer."""
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chrome", args=["--enable-gpu"])
    page = browser.new_page(viewport={"width": 1280, "height": 800})
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(os.getenv("KINGDOMS_URL", "http://127.0.0.1:5173/"))
    page.evaluate("async()=>await (await import('/src/data/ArtDef.ts')).artReady")
    page.locator("[data-act=start]").click()
    page.locator("[data-act=sandbox]").click()
    page.locator("#resource-bar img").first.wait_for()
    page.locator("[data-act=build]").first.click()
    page.locator("#rail img").first.wait_for()
    count = page.evaluate("""async () => {
      const images = [...document.querySelectorAll('#resource-bar img,#rail img')];
      const urls = new Set();
      for (const image of images) {
        const style = getComputedStyle(image);
        if (!style.backgroundImage.includes('/icons/atlas-')) throw Error(image.outerHTML);
        urls.add(style.backgroundImage.slice(5,-2));
      }
      for(const url of urls) {
        const atlas = new Image();atlas.src = url;await atlas.decode();
        if (![2048,4096].includes(atlas.width) || atlas.width!==atlas.height) throw Error(url);
      }
      return images.length;
    }""")
    assert count >= 12 and not errors, (count, errors)
    print(f"Verified {count} live atlas sprites across the ribbon and Build drawer.")
    browser.close()
