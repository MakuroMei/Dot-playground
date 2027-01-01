import json
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

root=Path(__file__).resolve().parents[1]
catalog=json.loads((root/"pages-catalog.json").read_text())
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=sys.argv[1],args=["--no-sandbox"])
    page=browser.new_page(viewport={"width":320,"height":680},is_mobile=True,has_touch=True,offline=True,device_scale_factor=1)
    errors,network=[],[]
    page.on("pageerror",lambda err:errors.append(str(err)))
    page.on("request",lambda req:network.append(req.url) if not req.url.startswith("file:") else None)
    landing=(root/"docs/index.html").as_uri()
    page.goto(landing)
    cards=page.locator(".card")
    expect(cards).to_have_count(len(catalog))
    for kind in ("game","tool","experiment"):
        page.locator(f'[data-filter="{kind}"]').tap()
        expect(page.locator(".card:visible")).to_have_count(sum(e["kind"]==kind for e in catalog))
    page.locator('[data-filter="all"]').tap()
    search=page.locator("#search")
    search.fill("量字")
    expect(page.locator(".card:visible")).to_have_count(1)
    expect(page.locator(".card:visible")).to_contain_text("貼前量字")
    search.fill("no-match-999999")
    expect(page.locator(".card:visible")).to_have_count(0)
    expect(page.locator("#status")).to_contain_text("找不到")
    search.fill("")
    assert page.evaluate("document.documentElement.scrollWidth===window.innerWidth")
    if len(sys.argv)>2:page.screenshot(path=sys.argv[2],full_page=False)
    for entry in catalog:
        page.goto(landing)
        card=page.locator(f'a.card[href="{entry["path"]}"]')
        card.tap()
        page.wait_for_url((root/"docs"/entry["path"]).as_uri())
        assert page.url==(root/"docs"/entry["path"]).as_uri(),entry
        assert entry["title"].split("？")[0] in page.title() or page.locator("h1").count()>0,entry
    page.goto(landing)
    feature_path=root/"pages-feature.json"
    if feature_path.exists():
        feature=json.loads(feature_path.read_text())
        if feature["atCatalogHead"]==max(catalog,key=lambda e:int(e["id"]))["id"]:
            item=next(e for e in catalog if e["id"]==feature["id"])
            expect(page.locator(".latest-update a")).to_have_text("最近更新："+item["title"])
            page.locator(".latest-update a").tap()
            page.wait_for_url((root/"docs"/item["path"]).as_uri())
        else: expect(page.locator(".latest-update")).to_have_count(0)
    assert not errors and not network,(errors,network)
    print(f"Opened {len(catalog)} links; mobile search, category filters, no overflow or external requests passed.")
