"""Usage: python browser-test.py /path/to/chromium [screenshot.png]."""
import sys
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=sys.argv[1],args=["--no-sandbox","--disable-dev-shm-usage"])
    c=browser.new_context(viewport={"width":320,"height":740},is_mobile=True,has_touch=True,offline=True,
                          permissions=["clipboard-read","clipboard-write"])
    page=c.new_page()
    requests,errors=[],[]
    page.on("request",lambda r:requests.append(r.url) if not r.url.startswith("file:") else None)
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.goto(Path(__file__).with_name("index.html").resolve().as_uri())
    expect(page.locator("#inspect")).to_be_hidden()
    page.locator("#yes").press("Enter")
    expect(page.locator("#answer")).to_contain_text("4.237")
    expect(page.locator("#status")).to_be_focused()
    expect(page.locator("#fg")).to_have_value("#676767")
    expect(page.locator("#status")).to_contain_text("不可能")
    assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
    page.locator("#split").tap()
    expect(page.locator("#pa")).to_have_css("color","rgb(255, 255, 255)")
    expect(page.locator("#pb")).to_have_css("color","rgb(0, 0, 0)")
    if len(sys.argv)>2:
        page.screenshot(path=sys.argv[2],full_page=True)
    page.locator("#copyA").tap()
    expect(page.locator("#copyState")).to_contain_text("已複製 #FFFFFF")
    assert page.evaluate("navigator.clipboard.readText()")=="#FFFFFF"
    page.evaluate("Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:()=>Promise.reject(Error('denied'))}})")
    page.locator("#copyB").tap()
    expect(page.locator("#manual")).to_have_value("#000000")
    expect(page.locator("#manual")).to_be_focused()
    assert page.locator("#manual").evaluate("(e)=>e.selectionEnd-e.selectionStart")==7
    page.locator("#bw").tap()
    expect(page.locator("#manual")).to_be_hidden()
    expect(page.locator("#gray")).to_contain_text("#757575")
    page.locator("#gray").tap()
    expect(page.locator("#status")).to_contain_text("兩邊都達標")
    page.locator("#fg").fill("#767676")
    expect(page.locator("#status")).to_contain_text("兩邊都達標")
    page.locator("#a").fill("oops")
    expect(page.locator("#status")).to_contain_text("請輸入")
    expect(page.locator("#split")).to_be_disabled()
    page.locator("#near").tap()
    expect(page.locator("#status")).to_contain_text("不可能")
    assert not requests and not errors,(requests,errors)
    browser.close()
print("PASS: offline 320px, keyboard/touch, presets and invalid input, swatches, clipboard and selection fallback.")
