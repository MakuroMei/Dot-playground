"""Usage: python browser-test.py /path/to/chromium [screenshot.png]."""
import sys
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=sys.argv[1],args=["--no-sandbox","--disable-dev-shm-usage"])
    context=browser.new_context(viewport={"width":320,"height":640},is_mobile=True,has_touch=True,offline=True)
    page=context.new_page()
    errors,requests=[],[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("request",lambda r:requests.append(r.url) if not r.url.startswith("file:") else None)
    page.goto(Path(__file__).with_name("index.html").resolve().as_uri())
    pad=page.locator("#pad")
    status=page.locator("#status")
    dash=page.locator("#marks line")
    expect(status).to_contain_text("9.0 格")
    expect(status).to_contain_text("172.7 格")
    expect(dash).to_have_count(1)
    if len(sys.argv)>2: page.screenshot(path=sys.argv[2],full_page=True)
    assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
    page.locator("#compare").press("Space")
    expect(dash).to_have_count(0)
    page.locator("#compare").press("Space")
    expect(dash).to_have_count(1)

    pad.scroll_into_view_if_needed()
    box=pad.bounding_box()
    cdp=context.new_cdp_session(page)
    def emit(kind,*points):
        cdp.send("Input.dispatchTouchEvent",{"type":kind,"touchPoints":[
            {"id":i,"x":x,"y":y} for i,x,y in points]})
    def xy(i,x,y):
        return i, box["x"]+box["width"]*x, box["y"]+box["height"]*y
    emit("touchStart",xy(1,.19,.31))
    emit("touchMove",xy(1,.22,.31))
    emit("touchStart",xy(1,.22,.31),xy(2,.74,.65))
    expect(status).to_contain_text("目前 2 指")
    emit("touchMove",xy(1,.22,.31),xy(2,.77,.65))
    emit("touchEnd",xy(1,.22,.31))
    expect(status).to_contain_text("目前 1 指")
    emit("touchMove",xy(2,.80,.65))
    expect(dash).to_have_count(1)
    expect(page.locator("#marks polyline")).to_have_count(2)
    emit("touchEnd")
    expect(status).to_contain_text("目前 0 指")
    expect(page.locator("#log")).to_contain_text("放開 #2")

    # Swiping from the margin does not start a trace and still scrolls.
    page.evaluate("scrollTo(0,0)")
    emit("touchStart",(3,2,560))
    emit("touchMove",(3,2,520))
    emit("touchMove",(3,2,400))
    emit("touchMove",(3,2,280))
    emit("touchEnd")
    page.wait_for_function("scrollY > 0")
    expect(page.locator("#marks polyline")).to_have_count(2)
    page.locator("#clear").tap()
    expect(page.locator("#marks polyline")).to_have_count(0)
    page.locator("#demo").tap()
    expect(status).to_contain_text("內建示範")
    assert not errors and not requests,(errors,requests)
    browser.close()
print("PASS: offline 320px, two Chrome touch contacts, lift-one trace, keyboard toggle, outside scroll, clear/demo.")
