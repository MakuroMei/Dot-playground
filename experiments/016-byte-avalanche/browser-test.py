import sys
from pathlib import Path
from playwright.sync_api import sync_playwright,expect

def file(name,data):
    return {"name":name,"mimeType":"application/octet-stream","buffer":data}

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=sys.argv[1],args=["--no-sandbox"])
    page=browser.new_page(viewport={"width":320,"height":700},is_mobile=True,has_touch=True,offline=True)
    errors,network=[],[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("request",lambda r:network.append(r.url) if not r.url.startswith("file:") else None)
    page.goto(Path(__file__).with_name("index.html").as_uri())
    expect(page.locator("#result")).to_be_hidden()
    page.locator("#insert").tap()
    expect(page.locator("#fixedNeed")).to_have_text("須提供 130,049 B")
    expect(page.locator("#rollingNeed")).to_have_text("須提供 1,640 B")
    expect(page.locator("#conclusion")).to_contain_text("128,409 B")
    assert page.evaluate("document.querySelector('#fixedMap').getContext('2d').getImageData(590,10,1,1).data[0]===255")
    assert page.evaluate("document.querySelector('#rollingMap').getContext('2d').getImageData(590,10,1,1).data[0]===130")
    if len(sys.argv)>2: page.screenshot(path=sys.argv[2],full_page=True)
    page.locator("#remove").tap()
    expect(page.locator("#rollingNeed")).to_have_text("須提供 1,638 B")
    page.locator("#replace").press("Enter")
    expect(page.locator("#fixedNeed")).to_have_text("須提供 1,024 B")
    expect(page.locator("#conclusion")).to_contain_text("固定切塊少提供 615 B")
    a=b"x"*1024+b"y"*1024
    page.locator("#old").set_input_files(file("old.bin",a))
    expect(page.locator("#result")).to_be_hidden()
    expect(page.locator("#compare")).to_be_disabled()
    page.locator("#new").set_input_files(file("new.bin",a))
    page.locator("#compare").tap()
    expect(page.locator("#fixedNeed")).to_have_text("須提供 0 B")
    expect(page.locator("#rollingNeed")).to_have_text("須提供 0 B")
    page.locator("#new").set_input_files(file("empty.bin",b""))
    page.locator("#compare").tap()
    expect(page.locator("#fixedReuse")).to_contain_text("不適用")
    page.locator("#clear").tap()
    expect(page.locator("#compare")).to_be_disabled()
    expect(page.locator("#result")).to_be_hidden()
    expect(page.locator("#status")).to_have_text("已清除。")
    assert page.evaluate("document.documentElement.scrollWidth===innerWidth")
    assert not errors and not network,(errors,network)
    print("320px offline: three demos, canvas colors, keyboard, file picker, empty file, clear, no overflow or network passed.")
    browser.close()
