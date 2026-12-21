import json
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=sys.argv[1], args=["--no-sandbox"])
    page = browser.new_page(viewport={"width":320,"height":680}, is_mobile=True,
                            has_touch=True, offline=True, device_scale_factor=1)
    page.set_default_timeout(5000)
    errors, network = [], []
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.on("request", lambda req: network.append(req.url) if not req.url.startswith("file:") else None)
    page.goto(Path(__file__).with_name("index.html").as_uri())
    status=page.locator("#status")
    page.locator("#demo").tap()
    expect(status).to_contain_text("改號 2 層")
    expect(status).to_contain_text("反轉 0 對")
    expect(page.locator("#result")).to_contain_text("新版未配對：002")
    def send(side, data, filename):
        page.locator(side).set_input_files({"name":filename,"mimeType":"application/json",
                                            "buffer":json.dumps(data).encode()})
    def doc(names, width=320):
        return {"canvas":{"width":width,"height":200},"layers":[{"id":str(i+1),"name":n} for i,n in enumerate(names)]}
    chooser=page.expect_file_chooser()
    with chooser as event:
        page.locator("#left").tap()
    event.value.set_files({"name":"old.json","mimeType":"application/json","buffer":json.dumps(doc(["one","two","dup","dup"])).encode()})
    send("#right",doc(["two","one","dup","cloud"],640),"new.json")
    page.locator("#compare").press("Enter")
    expect(status).to_contain_text("反轉 1 對")
    expect(status).to_contain_text("畫布資料不同")
    expect(page.locator("#result")).to_contain_text("重複內容，無法一對一確認")
    expect(page.locator("#result")).to_contain_text("新版未配對：4")
    assert page.evaluate("document.documentElement.scrollWidth === window.innerWidth")
    if len(sys.argv)>2:
        page.screenshot(path=sys.argv[2],full_page=True)
    page.locator("#right").set_input_files({"name":"bad.json","mimeType":"application/json","buffer":b"{"})
    page.locator("#compare").tap()
    expect(status).to_contain_text("無法讀取 JSON")
    expect(page.locator("#result section")).to_have_count(0)
    page.evaluate("""() => { File.prototype.text=function() {
      return new Promise(resolve=>{(window.finishes??=[]).push(()=>resolve('{"layers":[]}'));});
    }; }""")
    page.locator("#compare").tap()
    expect(status).to_contain_text("讀取中")
    page.locator("#clear").tap()
    page.evaluate("window.finishes.forEach(f=>f())")
    expect(status).to_be_empty()
    assert page.locator("#left").evaluate("e=>e.files.length")==0
    assert page.locator("#right").evaluate("e=>e.files.length")==0
    assert not errors and not network,(errors, network)
    print("Chromium mobile offline: file chooser, parsed files, inversions, duplicates, malformed input, pending clear, no overflow or requests")
