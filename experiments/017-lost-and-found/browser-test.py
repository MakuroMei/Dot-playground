import sys
from functools import lru_cache
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

@lru_cache(None)
def win(rows, hist, k):
    possible = [r for r in rows if sum(((r >> q) & 1) != a for q, a in hist) <= 1]
    if len(possible) <= 1: return True
    if not k: return False
    return any(all(win(rows, hist+((q,a),), k-1) for a in (0,1)) for q in range(5))

root=Path(__file__).resolve().parent
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=sys.argv[1],args=["--no-sandbox"])
    page=browser.new_page(viewport={"width":320,"height":680},is_mobile=True,has_touch=True,offline=True,device_scale_factor=1)
    page.add_init_script("Math.random=()=>0.5")
    errors,network=[],[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("request",lambda r:network.append(r.url) if not r.url.startswith("file:") else None)
    page.goto((root/"index.html").as_uri())
    bags=page.locator(".bag")
    questions=page.locator("#questions button")
    expect(bags).to_have_count(4)
    expect(questions).to_have_count(5)
    expect(page.locator("#count")).to_have_text("0 / 5")
    expect(page.locator("#result")).to_be_hidden()
    bags.nth(0).locator("button").tap()
    expect(page.locator("#result-title")).to_have_text("還錯袋了！")
    expect(page.locator("#result-text")).to_contain_text("C 袋")
    expect(questions.first).to_be_disabled()
    page.locator("#again").tap()
    expect(page.locator("#result")).to_be_hidden()
    for q in [0,0,0]:
        questions.nth(q).tap()
    expect(page.locator("#count")).to_have_text("3 / 5")
    expect(questions.first).to_contain_text("已問 3 次")
    expect(page.locator("#history li")).to_have_count(3)
    expect(page.locator("#last-answer")).to_have_text("最新回覆：紅色吊牌／沒有")
    expect(page.locator("#possible-now")).to_have_text("仍可能：B 袋、C 袋（2 袋）")
    expect(page.locator("#history .wrong")).to_have_count(0)
    page.locator("#new").tap()
    expect(page.locator("#last-answer")).to_have_text("尚未詢問")
    for case,rows,goal in [(0,(0,3,5,24),5),(1,(0,7,25,30),5),(2,(0,1,2,4),7)]:
        page.locator("#case").select_option(str(case))
        page.locator("#new").tap()
        hist=()
        for t in range(goal):
            possible=[i for i,r in enumerate(rows) if sum(((r>>q)&1)!=a for q,a in hist)<=1]
            if len(possible)==1: break
            if case==1: q=t
            else: q=next(q for q in range(5) if all(win(rows,hist+((q,a),),goal-t-1) for a in (0,1)))
            if t==0:
                questions.nth(q).focus()
                page.keyboard.press("Enter")
            else: questions.nth(q).tap()
            actual=page.locator("#history li").last.inner_text()
            a=int(actual.endswith("：有"))
            assert a==(((rows[2]>>q)&1)^int(t+1==(goal+1)//2)),(case,t,actual)
            hist+=((q,a),)
            expected=[sum(((r>>j)&1)!=v for j,v in hist) for r in rows]
            assert [int(bags.nth(i).get_attribute("data-state")) for i in range(4)]==[min(x,2) for x in expected]
        expect(page.locator("#remaining")).to_have_text("1 / 4")
        expect(bags.nth(0).locator("button")).to_be_disabled()
        bags.nth(2).locator("button").tap()
        expect(page.locator("#result-title")).to_have_text("確定無誤，物歸原主！")
        expect(page.locator("#result-text")).to_contain_text("本案達標")
        expect(page.locator("#history .wrong")).to_have_count(int(len(hist)>=(goal+1)//2))
        page.locator("#strategy summary").tap()
        expect(page.locator("#strategy-list li").first).to_be_visible()
        assert 1<=page.locator("#strategy-list li").count()<=goal
        assert page.evaluate("document.documentElement.scrollWidth===innerWidth")
    page.evaluate("Math.random=(()=>{let x=321;return ()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/2**32)})()")
    page.locator("#case").select_option("3")
    old=bags.locator(".marks").all_inner_texts()
    page.locator("#new").tap()
    assert old!=bags.locator(".marks").all_inner_texts()
    expect(page.locator("#result")).to_be_hidden()
    expect(page.locator("#strategy")).not_to_have_attribute("open","")
    for _ in range(12):questions.first.tap()
    expect(questions.first).to_be_disabled()
    expect(page.locator("#count")).to_contain_text("12 /")
    page.locator("#case").select_option("0")
    expect(questions.first).to_be_enabled()
    expect(page.locator("#count")).to_have_text("0 / 5")
    assert not errors and not network,(errors,network)
    assert page.evaluate("document.documentElement.scrollWidth===innerWidth")
    if len(sys.argv)>2:page.screenshot(path=sys.argv[2],full_page=True)
    print("320px offline: early wrong return, repeat checks, three certified cases, fixed wrong reply, strategy replay, random case, reset, 12-check cap, keyboard/touch, no overflow/network passed.")
    browser.close()
