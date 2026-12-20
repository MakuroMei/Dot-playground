import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=sys.argv[1], args=["--no-sandbox"])
    page = browser.new_page(viewport={"width": 320, "height": 660}, is_mobile=True,
                            has_touch=True, offline=True, device_scale_factor=1)
    errors, network = [], []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("request", lambda req: network.append(req.url) if not req.url.startswith("file:") else None)
    page.add_init_script("let s=34; Math.random=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/2**32;};")
    page.goto(Path(__file__).with_name("index.html").as_uri())
    page.locator("#start").tap()
    assert page.locator("#round").inner_text() == "第 1／6 輪"
    assert page.locator("#round").evaluate("e=>e===document.activeElement")
    def col(s):
        return page.locator(s).evaluate("e=>getComputedStyle(e).backgroundColor")
    def shade(s):
        return int(col(s).split("(")[1].split(",")[0])
    assert shade("#a") != shade("#b")
    old = shade("#b")
    page.locator("#up").tap()
    assert shade("#b") == old + 1
    page.locator("#value").press("ArrowLeft")
    assert shade("#b") == old
    box = page.locator("#value").bounding_box()
    page.touchscreen.tap(box["x"]+box["width"]*.73, box["y"]+box["height"]*.5)
    assert shade("#b") != old
    expected = []
    for i in range(6):
        expected.append((col("#left"), col("#right"), col("#a"), col("#b")))
        page.locator("#lock").tap()
    assert page.locator("#resultTitle").evaluate("e=>e===document.activeElement")
    cells = page.locator("#rows td").all_text_contents()
    def rgb(s):
        return int(s.split("(")[1].split(",")[0])
    def signed(n):
        return "−"+str(-n) if n<0 else "+"+str(n) if n>0 else "0"
    assert sorted(cells) == sorted(signed(rgb(b)-rgb(a)) for _,_,a,b in expected)
    for i,(l,r,a,b) in enumerate(expected):
        page.locator("#pick").select_option(str(i))
        assert tuple(col(s) for s in ("#rl","#rr","#ra","#rb")) == (l,r,a,b)
        assert page.locator("#codes").inner_text().endswith(signed(rgb(b)-rgb(a)))
        page.locator("#swap").tap()
        assert col("#rl") == col("#rr") == "rgb(128, 128, 128)"
        assert (col("#ra"),col("#rb")) == (a,b)
    assert page.evaluate("document.documentElement.scrollWidth === window.innerWidth")
    page.locator("#again").tap()
    assert page.locator("#round").inner_text() == "第 1／6 輪"
    assert not page.locator("#results").is_visible()
    assert not errors and not network, (errors,network)
    if len(sys.argv)>2:
        page.screenshot(path=sys.argv[2], full_page=True)
    print("Chromium 320px offline: touch, keyboard, six trials, review, backdrop toggle, restart, no overflow or requests.")
