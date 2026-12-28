"""Run: python before-send-browser.py /path/to/chromium (requires Playwright)."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright, expect

def fixture(name, blob):
    return {"name": name, "mimeType": "application/octet-stream", "buffer": blob}

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=sys.argv[1], args=["--no-sandbox"])
    context = browser.new_context(viewport={"width": 320, "height": 740}, is_mobile=True,
                                  has_touch=True, offline=True)
    page = context.new_page()
    errors, network = [], []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("request", lambda r: network.append(r.url) if r.url.startswith(("https:", "http:")) else None)
    page.goto(Path(__file__).with_name("index.html").resolve().as_uri())
    page.get_by_role("button", name="跑一組示範").tap()
    expect(page.get_by_role("status")).to_contain_text("示範：已讀取 3／3")
    expect(page.get_by_role("heading", name="副本第 1 組")).to_be_visible()
    files = [
        fixture("原稿.bin", bytes([0,31])),
        fixture("同大小不同資料.bin", bytes([1,0])),
        fixture("副本_" + "a"*130 + ".bin", bytes([0,31])),
    ]
    page.locator("#pick").set_input_files(files)
    expect(page.get_by_role("status")).to_have_text("已讀取 3／3 個檔案。完全相同：1 組；同組多出的副本：1 份。")
    expect(page.get_by_role("listitem").filter(has_text="同大小不同資料")).to_be_visible()
    assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
    expect(page.locator("#report")).to_contain_text("可少帶 2 位元組")
    page.get_by_role("button", name="清除結果").tap()
    expect(page.get_by_role("status")).to_have_text("已清除結果。")
    expect(page.locator("#report section")).to_have_count(0)
    page.locator("#pick").set_input_files(files)
    expect(page.get_by_role("heading", name="副本第 1 組")).to_be_visible()
    payload = b"0" * (1024*1024) + b"A"
    page.locator("#pick").set_input_files([fixture("跨段A.bin",payload),fixture("跨段B.bin",payload[:-1]+b"B"),fixture("跨段C.bin",payload)])
    expect(page.get_by_role("status")).to_contain_text("完全相同：1 組")
    expect(page.locator("#report")).to_contain_text("可少帶 1,048,577 位元組")
    expect(page.get_by_role("listitem").filter(has_text="跨段B.bin")).to_be_visible()
    assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
    if len(sys.argv)>2: page.screenshot(path=sys.argv[2],full_page=True)
    assert not errors, errors
    assert not network, network
    browser.close()
print("Offline Chromium check passed at 320 px; not a physical Android test.")

