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
    page.clock.install()
    page.goto(Path(__file__).with_name("index.html").resolve().as_uri())
    start, tap, phase = map(page.locator, ["#start","#tap","#phase"])
    assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
    page.locator("#speed").select_option("120")
    start.tap()
    expect(tap).to_be_disabled()
    page.clock.run_for(2300)
    expect(tap).to_be_disabled()
    page.clock.run_for(300)
    expect(tap).to_be_enabled()
    expect(page.locator("#lamp")).to_have_text("○")
    # Target each real interaction with the virtual clock, not a direct call to the UI handler.
    for i in range(8):
        delta = page.evaluate("(i) => Math.round(run.anchor + 500 * (i+1) - performance.now())",i)
        if delta > 0:
            page.clock.run_for(delta)
        if i == 1:
            tap.press("Enter")
        else:
            tap.tap()
    expect(page.locator("#heading")).to_have_text("你的八拍")
    expect(page.locator("#plot circle")).to_have_count(8)
    bpm=float(page.locator("#tempo").text_content().split()[0])
    assert 116 < bpm < 124, bpm
    if len(sys.argv)>2:
        page.screenshot(path=sys.argv[2], full_page=True)
    page.locator("#examples summary").tap()
    page.locator('[data-ex="jitter"]').tap()
    expect(page.locator("#example-info")).to_contain_text("70 ms")
    expect(page.locator("#tempo")).not_to_have_text("96 BPM")
    start.tap()
    expect(page.locator("#results")).to_be_hidden()
    start.tap()
    expect(phase).to_contain_text("已停止")
    start.tap()
    page.clock.run_for(11000)
    expect(phase).to_contain_text("時間到了")
    expect(tap).to_be_disabled()
    # At 96 BPM, quantify the displayed guide, not just the scoring code.
    page.locator("#speed").select_option("96")
    page.evaluate("""() => {
      window.cueTimes=[];
      new MutationObserver(() => {
        if (/^[1-5]$/.test(document.querySelector('#lamp').textContent)) cueTimes.push(performance.now());
      }).observe(document.querySelector('#lamp'), {childList:true});
    }""")
    start.tap()
    page.clock.run_for(3200)
    expect(tap).to_be_enabled()
    cues=page.evaluate("cueTimes")
    assert len(cues)==5, cues
    assert abs((cues[-1]-cues[0])/4-625)<=5, cues
    start.tap()
    start.tap()
    # Simulate a clearly missed cue without affecting the other checks.
    page.clock.fast_forward(1000)
    expect(phase).to_contain_text("畫面延遲")
    expect(tap).to_be_disabled()
    assert not requests and not errors, (requests,errors)
    browser.close()
print("PASS: 320px offline, cue countdown, real touch/keyboard, chart, examples, cancel, timeout.")
