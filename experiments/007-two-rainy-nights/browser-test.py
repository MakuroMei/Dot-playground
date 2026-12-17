"""Usage: python browser-test.py /path/to/chromium [screenshot.png]."""
import sys
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=sys.argv[1],args=["--no-sandbox","--disable-dev-shm-usage"])
    context=browser.new_context(viewport={"width":320,"height":740},is_mobile=True,has_touch=True,offline=True)
    errors,requests=[],[]
    def open_game(random):
        page=context.new_page()
        page.add_init_script(f"Math.random=()=>{random}")
        page.on("pageerror",lambda e:errors.append(str(e)))
        page.on("request",lambda r:requests.append(r.url) if not r.url.startswith("file:") else None)
        page.goto(Path(__file__).with_name("index.html").resolve().as_uri())
        return page
    a,b=open_game(0.1),open_game(0.9)
    expect(a.locator("#scenario")).to_have_text("今晚：尚未揭曉")
    expect(a.locator("#review")).to_be_hidden()
    assert a.locator("main").inner_text()==b.locator("main").inner_text()
    a.locator("#stories summary").tap()
    b.locator("#stories summary").tap()
    assert a.locator("main").inner_text()==b.locator("main").inner_text()
    assert b.evaluate("document.documentElement.scrollWidth===innerWidth")
    a.locator("#stories summary").tap()
    b.locator("#stories summary").tap()
    a.locator("[data-r='0']").tap()
    b.locator("[data-r='0']").press("Enter")
    expect(a.locator("#scenario")).to_have_text("今晚：停雨")
    expect(b.locator("#scenario")).to_have_text("今晚：大雨")
    expect(a.locator("#turn")).to_contain_text("第 2")
    expect(a.locator("[data-r='0']")).to_be_disabled()
    assert a.locator("#arrivals").inner_text()!=b.locator("#arrivals").inner_text()

    def finish(page):
        actions=page.evaluate("solve(g,s).path")
        for r in actions:
            page.locator("#wait" if r==3 else f"[data-r='{r}']").tap()
    finish(a)
    expect(a.locator("#result")).to_contain_text("18 人")
    expect(a.locator("#matrix .chosen")).to_contain_text("20.5")
    expect(a.locator("#lesson")).to_contain_text("先選 夜市")
    a.locator("#alternate").tap()
    expect(a.locator("#turn")).to_contain_text("第 2")
    expect(a.locator("#notice")).to_contain_text("已保留第一回合「港邊」")
    expect(a.locator("#scenario")).to_have_text("今晚：大雨")
    finish(a)
    expect(a.locator("#result")).to_contain_text("23 人")
    expect(a.locator("#records")).to_contain_text("停雨：18 人；大雨：23 人")
    assert a.evaluate("document.documentElement.scrollWidth===innerWidth")
    if len(sys.argv)>2: a.screenshot(path=sys.argv[2],full_page=True)
    a.locator("#reset").tap()
    expect(a.locator("#turn")).to_contain_text("第 1")
    expect(a.locator("#review")).to_be_hidden()
    assert not errors and not requests,(errors,requests)
    browser.close()
print("PASS: offline 320px, both hidden openings, reveal, touch/keyboard, opposite-world replay and reset.")
