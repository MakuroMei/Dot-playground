"""Usage: python browser-test.py /path/to/chromium [screenshot.png]."""
import sys
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=sys.argv[1], args=["--no-sandbox", "--disable-dev-shm-usage"])
    page = browser.new_page(viewport={"width":320,"height":740}, is_mobile=True, has_touch=True, offline=True)
    requests, errors = [], []
    page.on("request", lambda r: requests.append(r.url) if not r.url.startswith("file:") else None)
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(Path(__file__).with_name("index.html").resolve().as_uri())
    summary = page.locator("#summary")
    expect(summary).to_contain_text("先貼上")
    page.locator("#sample").select_option("space")
    expect(page.locator("#results")).to_contain_text("零寬空格")
    expect(page.locator("#results")).to_contain_text("U+200B")
    assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
    if len(sys.argv)>2:
        page.screenshot(path=sys.argv[2], full_page=True)
    page.locator("#sample").select_option("accent")
    expect(page.locator("#results")).to_contain_text("U+0301")
    page.locator("#nfc").tap()
    expect(summary).to_contain_text("轉成 NFC 後相同")
    expect(page.locator("#b")).to_have_value("cafe\u0301")
    page.locator("#sample").select_option("emoji")
    expect(page.locator("#results")).to_contain_text("U+FE0F")
    page.locator("#a").fill("<script>alert(1)</script>")
    page.locator("#b").fill("\u202e🫠")
    expect(summary).to_contain_text("已修改")
    page.locator("#compare").press("Enter")
    expect(page.locator("#results")).to_contain_text("U+202E")
    expect(page.locator("#results")).to_contain_text("U+1FAE0")
    expect(page.locator("#results script")).to_have_count(0)
    page.locator("#a").fill("x"*12001)
    page.locator("#compare").tap()
    expect(summary).to_contain_text("文字太長")
    page.locator("#clear").tap()
    expect(page.locator("#a")).to_have_value("")
    expect(page.locator("#b")).to_have_value("")
    assert not requests and not errors, (requests,errors)
    browser.close()
print("PASS: offline 320px, three samples, unchanged NFC input, safe text rendering, bound and clear.")
