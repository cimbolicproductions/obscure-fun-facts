"""Checks the built page in a real browser. Run `npm run dev` first, then: python test/page.py [phone|desktop|small|side] [folder for pictures]"""
import datetime, json, sys, urllib.request
from playwright.sync_api import sync_playwright

BASE = 'http://localhost:4180/'
SIZES = {'phone': (390, 844, True), 'desktop': (1440, 900, False), 'small': (320, 568, True), 'side': (844, 390, True)}
name = sys.argv[1] if len(sys.argv) > 1 else 'phone'
shots = sys.argv[2] if len(sys.argv) > 2 else None
width, height, touch = SIZES[name]
IDS = json.load(urllib.request.urlopen(BASE + 'index.json'))
START = [one for one in IDS if one.startswith('start')]
DATED = [one for one in IDS if not one.startswith('start')]
LAST = max(DATED)
failed = []

def check(what, good, detail=''):
    print(('ok    ' if good else 'FAIL  ') + what + ('' if good else f'  {detail}'))
    if not good: failed.append(what)

with sync_playwright() as p:
    browser = p.chromium.launch()
    def open_page(day, path='', **extra):
        context = browser.new_context(viewport={'width': width, 'height': height}, has_touch=touch, is_mobile=touch, device_scale_factor=2 if touch else 1, **extra)
        page = context.new_page()
        page.problems, page.asked = [], []
        page.on('console', lambda m: page.problems.append(m.text) if m.type in ('error', 'warning') else None)
        page.on('pageerror', lambda e: page.problems.append(str(e)))
        page.on('request', lambda r: page.asked.append(r.url))
        page.clock.set_fixed_time(datetime.datetime.fromisoformat(day + 'T12:00:00'))
        page.goto(BASE + path, wait_until='networkidle')
        return page
    where = lambda page: page.locator('#where').inner_text().replace('\n', ' ')
    now = lambda page: page.locator('.slide:not([inert]) h2').inner_text()
    settle = lambda page: page.wait_for_timeout(650)

    page = open_page(LAST)
    total = len(IDS)
    check('opens on the newest Animals fact', where(page) == f'Today 1 of {total}' and page.locator('#tabs [aria-current]').inner_text() == 'Animals', where(page))
    row = page.evaluate("() => ['.name h1', '.name a', '#tabs'].map((one) => { const { left, right, top, bottom } = document.querySelector(one).getBoundingClientRect(); return [left, right, top, bottom]; })")
    check('the name, the hub link and the tabs do not touch', row[0][1] < row[1][0] and row[1][1] <= width and (row[1][1] < row[2][0] or row[0][3] <= row[2][2] + 1), str(row))
    check('the name fits on 1 line', page.evaluate("() => { const one = document.querySelector('h1'); const range = document.createRange(); range.selectNodeContents(one); return new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size; }") == 1)
    check('the hub link points to the hub', page.locator('.name a').get_attribute('href').endswith('/homeschool-tools/'))
    check('the newest fact comes first', page.url.endswith('/') or '#/animals' in page.url, page.url)
    first = now(page)
    check('only nearby facts load', len([u for u in page.asked if '/facts/' in u]) == 3, str(len([u for u in page.asked if '/facts/' in u])))
    page.locator('#older').click(); settle(page)
    check('the right arrow goes to the day before', where(page) == f'Yesterday 2 of {total}' and now(page) != first, where(page))
    page.locator('#newer').click(); settle(page)
    check('the left arrow goes back', now(page) == first)
    check('the left arrow is off on the newest fact', page.locator('#newer').get_attribute('aria-disabled') == 'true')
    for _ in range(3): page.locator('#older').click()
    page.wait_for_timeout(1100)
    check('3 quick presses move 3 facts', f'4 of {total}' in where(page), where(page))
    page.keyboard.press('ArrowLeft'); settle(page)
    check('the arrow keys work', f'3 of {total}' in where(page), where(page))
    page.keyboard.press('End'); settle(page)
    check('End goes to the oldest, and right stops there', where(page) == f'First set {total} of {total}' and page.locator('#older').get_attribute('aria-disabled') == 'true', where(page))
    page.locator('#jump').evaluate("(one) => { one.value = 5; one.dispatchEvent(new Event('input', { bubbles: true })); }"); settle(page)
    check('the strip jumps', f'6 of {total}' in where(page), where(page))
    spot = now(page)
    colors = set()
    for tab in ('History', 'Inventions', 'Society'):
        page.get_by_role('link', name=tab, exact=True).click(); settle(page)
        colors.add(page.evaluate('getComputedStyle(document.body).backgroundColor'))
        check(f'{tab} opens on today', page.locator('#tabs [aria-current]').inner_text() == tab and 'Today 1 of' in where(page), where(page))
    check('each tab has its own color', len(colors) == 3)
    page.get_by_role('link', name='Animals', exact=True).click(); settle(page)
    check('Animals remembers its place', now(page) == spot)
    page.get_by_role('link', name='Animals', exact=True).click(); settle(page)
    check('pressing the open tab goes to today', now(page) == first)
    check('1 slide can be reached by keyboard and screen reader', page.locator('.slide:not([inert])').count() == 1)
    if touch:
        cdp = page.context.new_cdp_session(page)
        def swipe(x0, y0, x1, y1):
            cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x0, 'y': y0}]})
            for step in range(1, 13):
                cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x0 + (x1 - x0) * step / 12, 'y': y0 + (y1 - y0) * step / 12}]})
                page.wait_for_timeout(12)
            cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
            page.wait_for_timeout(900)
        middle = height / 2
        swipe(width * .85, middle, width * .2, middle)
        check('a swipe turns 1 page', f'2 of {total}' in where(page) and now(page) != first, where(page))
        swipe(width * .5, middle + 60, width * .5, middle - 60)
        check('scrolling down does not turn the page', f'2 of {total}' in where(page), where(page))
        swipe(width * .2, middle, width * .85, middle)
        check('a swipe back returns', now(page) == first, where(page))
    page.keyboard.press('ArrowRight'); page.keyboard.press('ArrowRight'); settle(page)
    kept = now(page)
    page.set_viewport_size({'width': width + 137, 'height': height}); settle(page)
    check('turning the phone or resizing keeps the fact', now(page) == kept and abs(page.evaluate('document.getElementById("facts").scrollLeft / document.getElementById("facts").clientWidth') - 2) < .02)
    page.set_viewport_size({'width': width, 'height': height}); settle(page)
    page.reload(wait_until='networkidle'); settle(page)
    check('the link keeps the fact after a reload', now(page) == kept, page.url)
    check('no errors', not page.problems, str(page.problems))

    page = open_page(DATED[-1])
    check('later days are hidden', where(page) == f'Today 1 of {1 + len(START)}', where(page))
    check('later days are not asked for', not any(f'/facts/{one}' in u for one in DATED[:-1] for u in page.asked))
    late = (datetime.date.fromisoformat(LAST) + datetime.timedelta(days=4)).isoformat()
    page = open_page(late)
    check('a late day still shows the last fact, with its true date', f'1 of {total}' in where(page) and 'Today' not in where(page), where(page))

    page = open_page(LAST)
    page.route('**/facts/*.json', lambda route: route.abort())
    page.keyboard.press('End'); settle(page)
    broken = page.locator('.slide:not([inert]) button').count() == 1
    page.unroute('**/facts/*.json')
    page.locator('.slide:not([inert]) button').click(); settle(page)
    check('a fact that did not load can be tried again', broken and page.locator('.slide:not([inert]) h2').count() == 1)

    page = open_page(LAST, reduced_motion='reduce')
    page.locator('#older').click(); page.wait_for_timeout(120)
    check('reduced motion jumps with no slide', f'2 of {total}' in where(page), where(page))

    # Every fact, in every tab: the picture loads, nothing sticks out, and targets are big enough.
    page = open_page(LAST)
    tall = []
    for tab in ('animals', 'history', 'inventions', 'society'):
        page.locator(f'#tabs [data-tab={tab}]').click()
        for at, one in enumerate(IDS):
            page.wait_for_function("document.querySelector('.slide:not([inert]) img')?.complete && document.querySelector('.slide:not([inert]) img').naturalWidth > 0", timeout=8000)
            page.wait_for_timeout(180)
            seen = page.evaluate("""() => { const slide = document.querySelector('.slide:not([inert])'); const all = [...slide.querySelectorAll('h2,p,.sheet')].map((x) => x.getBoundingClientRect());
              const mark = slide.querySelector('.mark').getBoundingClientRect(); const middle = mark.left + mark.width / 2;
              return { out: middle + slide.querySelector('.mark').clientWidth / 2 > innerWidth || all.some((r) => r.left < -1 || r.right > innerWidth + 1), wide: document.documentElement.scrollWidth > innerWidth, over: slide.scrollHeight - slide.clientHeight, id: slide.dataset.index }; }""")
            if seen['out'] or seen['wide'] or int(seen['id']) != at: check(f'{tab} {one} fits', False, str(seen))
            if seen['over'] > 2: tall.append((seen['over'], tab, one))
            if shots: page.screenshot(path=f'{shots}/{name}-{tab}-{at:02d}.png')
            if at < total - 1: page.keyboard.press('ArrowRight'); page.wait_for_function(f"document.querySelector('.slide:not([inert])').dataset.index === '{at + 1}'")
    check('every picture loads and fits the width', True)
    print(f'      {len(tall)} of {total * 4} facts scroll down a little. The most: {max(tall, default=(0,))[0]}px')
    small = page.evaluate("[...document.querySelectorAll('.tabs a, .turn')].filter((x) => { const r = x.getBoundingClientRect(); return r.height < 38 || r.width < 44; }).length")
    check('tabs and arrows are big enough to press', small == 0, str(small))
    check('no errors on any fact', not page.problems, str(page.problems[:3]))
    browser.close()
print(f'\n{name}: ' + ('all good' if not failed else f'{len(failed)} failed'))
sys.exit(bool(failed))
