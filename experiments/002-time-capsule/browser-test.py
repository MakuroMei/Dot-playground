from pathlib import Path
from playwright.sync_api import sync_playwright, expect
import sys
root=Path(__file__).parent
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=sys.argv[1], args=['--no-sandbox','--disable-dev-shm-usage','--no-zygote','--single-process'])
    page=b.new_page(viewport={'width':320,'height':780},is_mobile=True,has_touch=True,offline=True)
    errors=[]
    reqs=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.on('request',lambda e: reqs.append(e.url))
    page.goto((root/'index.html').as_uri())
    grid=page.locator('#grid .cell')
    pixels=lambda: grid.evaluate_all("(ns) => ns.map(n => Number(n.classList.contains('on'))).join('')")
    start=pixels()
    assert len(start)==56
    assert page.evaluate('document.documentElement.scrollWidth === innerWidth && innerWidth === 320')
    page.locator('#reveal').tap()
    expect(page.locator('#generation')).to_have_text('第 24 代')
    assert pixels()=='00111100011111101101101111111111111111111101101110000001'
    page.locator('#time').focus()
    page.keyboard.press('ArrowLeft')
    expect(page.locator('#generation')).to_have_text('第 23 代')
    page.locator('#reset').tap()
    assert pixels()==start
    page.get_by_text('畫一張自己的圖').tap()
    page.locator('#clear').tap()
    page.locator('#editor button').nth(0).tap()
    page.locator('#editor button').nth(55).tap()
    page.locator('#seal').tap()
    page.locator('#reveal').tap()
    assert pixels()=='1'+'0'*54+'1'
    page.locator('#preset').tap()
    assert pixels()==start
    assert not errors and not [u for u in reqs if not u.startswith('file:')], (errors,reqs)
    b.close()
print('PASS: offline headless Chromium at 320px, touch controls, keyboard scrub, editable target and exact reset')
