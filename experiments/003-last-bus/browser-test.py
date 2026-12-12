"""Offline mobile Chromium smoke test. Usage: python browser-test.py /path/to/chromium"""
import sys
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=sys.argv[1], args=["--no-sandbox", "--disable-dev-shm-usage"])
    context = browser.new_context(viewport={"width": 320, "height": 700},
                                  is_mobile=True, has_touch=True, offline=True)
    page = context.new_page()
    errors, network = [], []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("request", lambda request: network.append(request.url) if not request.url.startswith("file:") else None)
    page.goto(Path(__file__).with_name("index.html").resolve().as_uri())
    expect(page.locator("#turn")).to_have_text("第 1／8 回合")
    expect(page.locator("#mission")).to_have_value("0")
    expect(page.locator("#routes")).to_contain_text("到期")
    assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
    assert all(button.bounding_box()["width"] >= 44 for button in page.locator(".route").all())
    # Take a suboptimal first turn, then pass so the outcome must expose a rewind.
    page.locator('[data-r="1"]').tap()
    expect(page.locator('[data-r="1"]')).to_be_disabled()
    expect(page.locator("#notice")).to_contain_text("山線載走")
    for _ in range(7):
        page.locator("#wait").tap()
    expect(page.locator("#compare")).to_have_text("最佳 19 人；先載最多 16 人，先救最急 16 人。")
    expect(page.locator("#fork")).to_contain_text("第 1 回合")
    expect(page.locator("#fork")).to_contain_text("多 4 人")
    page.locator("#reveal").tap()
    expect(page.locator("#solution p")).to_have_count(8)
    page.locator("#reveal").tap()
    expect(page.locator("#solution")).to_be_hidden()
    page.locator("#rewind").tap()
    expect(page.locator("#turn")).to_have_text("第 1／8 回合")
    expect(page.locator("#stats")).to_contain_text("上車 0")
    for r in "01012012":
        page.locator(f'[data-r="{r}"]').tap()
    expect(page.locator("#result")).to_have_text("達到理論最高分！")
    expect(page.locator("#rewind")).to_be_hidden()
    expect(page.locator("#wait")).to_be_disabled()
    # Switch missions and use the keyboard for a turn, then reset.
    page.locator("#mission").select_option("1")
    expect(page.locator("#forecast")).to_be_visible()
    page.locator('[data-r="0"]').press("Enter")
    expect(page.locator("#turn")).to_have_text("第 2／8 回合")
    page.locator("#reset").tap()
    expect(page.locator("#turn")).to_have_text("第 1／8 回合")
    assert not errors and not network, (errors, network)
    if len(sys.argv)>2:
        page.screenshot(path=sys.argv[2], full_page=True)
    browser.close()
    print("PASS: 320px touch layout, offline dispatch, cooldown, rewind, optimal win, keyboard, mission switch and reset.")
