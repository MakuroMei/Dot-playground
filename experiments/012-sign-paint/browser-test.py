import sys
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=sys.argv[1],args=["--no-sandbox"])
    page=browser.new_page(viewport={"width":320,"height":700},is_mobile=True,has_touch=True,
                          device_scale_factor=1,offline=True)
    errors, network=[],[]
    page.on("pageerror", lambda e:errors.append(str(e)))
    page.on("request",lambda r:network.append(r.url) if not r.url.startswith("file:") else None)
    page.add_init_script("let s=42; Math.random=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/2**32;}")
    page.goto(Path(__file__).with_name("index.html").as_uri())
    status=page.locator("#status")
    actual=page.locator("#actual button")
    apply=page.locator("#apply")
    def bits(board):
        return page.locator(board+" .tile").all_text_contents()
    def preview(kind,i,ink,keyboard=False):
        page.locator("#brush").select_option(str(kind))
        page.locator("#ink").select_option(str(ink))
        if keyboard: actual.nth(i).press("Enter")
        else: actual.nth(i).tap()
    def paint(kind,i,ink,keyboard=False):
        before=bits("#actual")
        preview(kind,i,ink,keyboard)
        assert bits("#actual")==before
        expect(apply).to_be_enabled()
        if keyboard: apply.press("Enter")
        else: apply.tap()
    start=bits("#actual")
    for i in (3,12,15):
        preview(3,i,1)
        expect(apply).to_be_disabled()
        expect(status).to_contain_text("放不下")
    paint(0,1,1,True)
    expect(status).to_contain_text("已刷 1 筆")
    page.locator("#undo").tap()
    assert bits("#actual")==start
    paint(0,1,1);paint(0,12,0)
    preview(3,6,0)
    expect(status).to_contain_text("蓋掉 1 格")
    expect(page.locator("#actual .hit")).to_have_count(1)
    if len(sys.argv)>2: page.screenshot(path=sys.argv[2],full_page=True)
    apply.tap()
    paint(1,4,1)
    assert bits("#actual")==bits("#target")
    expect(status).to_contain_text("已刷 4 筆")
    expect(status).to_contain_text("最少筆數")
    page.locator("#reveal summary").tap()
    assert page.locator("#reveal").get_attribute("open") is not None
    page.locator("#care").tap()
    assert page.locator("#reveal").get_attribute("open") is None
    assert bits("#actual")==start
    paint(0,1,1);paint(0,12,0)
    preview(3,6,0)
    expect(status).to_contain_text("保護模式擋下")
    expect(apply).to_be_disabled()
    paint(0,10,0);paint(0,11,0);paint(1,4,1)
    assert bits("#actual")==bits("#target")
    expect(status).to_contain_text("已刷 5 筆")
    expect(status).to_contain_text("最少筆數")
    page.locator("#stage").select_option("2")
    expect(status).to_contain_text("已刷 0 筆")
    assert "8 筆" in page.locator("#answer").text_content()
    page.locator("#care").tap()
    page.locator("#stage").select_option("3")
    expect(page.locator("#challenge")).to_be_visible()
    expect(page.locator("#comparison")).to_be_hidden()
    expect(status).to_contain_text("6／16 格")
    for kind,i,ink in [(2,0,0),(1,8,1),(2,1,0),(1,4,1),(0,11,0)]:
        paint(kind,i,ink)
    expect(status).to_contain_text("已刷 5 筆")
    expect(page.locator("#comparison")).to_be_visible()
    page.locator("#comparison summary").tap()
    page.locator("#replay-next").tap()
    expect(page.locator("#route-a-note")).to_contain_text("8／16")
    expect(page.locator("#route-b-note")).to_contain_text("9／16")
    for _ in range(5):
        page.locator("#replay-next").tap()
    expect(page.locator("#replay-result")).to_be_visible()
    assert bits("#route-a")==bits("#target")==bits("#route-b")==bits("#actual")
    expect(page.locator("#replay-next")).to_be_disabled()
    if len(sys.argv)>2: page.screenshot(path=sys.argv[2],full_page=True)
    page.locator("#replay-back").tap()
    expect(page.locator("#replay-result")).to_be_hidden()
    page.locator("#undo").tap()
    expect(page.locator("#comparison")).to_be_hidden()
    page.locator("#reset").tap()
    for kind,i,ink in [(1,4,1),(2,0,0),(1,8,1),(2,1,0),(1,4,1),(0,11,0)]:
        paint(kind,i,ink)
    expect(status).to_contain_text("已刷 6 筆")
    expect(page.locator("#comparison")).to_be_visible()
    assert page.locator("#comparison").get_attribute("open") is None
    page.locator("#random").tap()
    expect(page.locator("#stage")).to_have_value("4")
    original=bits("#actual");goal=bits("#target");minimum=page.locator("#answer").text_content()
    assert original!=goal
    page.locator("#care").tap()
    assert bits("#actual")==original and bits("#target")==goal
    assert page.locator("#answer").text_content()==minimum
    page.locator("#reset").tap()
    assert bits("#actual")==original
    page.locator("#random").tap()
    expect(page.locator("#stage option")).to_have_count(5)
    assert bits("#actual")!=bits("#target")
    page.locator("#stage").select_option("3")
    expect(status).to_contain_text("6／16 格")
    expect(page.locator("#comparison")).to_be_hidden()
    assert page.evaluate("document.documentElement.scrollWidth===window.innerWidth")
    assert not errors and not network,(errors,network)
    print("Chromium 320px offline: preview, 3 blocked anchors, 4/5/6-stroke wins, challenge replay, undo, keyboard, protected and random orders, no overflow or requests.")
