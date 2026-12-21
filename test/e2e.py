# End-to-end browser test against the dev server + mock Sarvam.
# python3 test/e2e.py  (expects servers on :3000 live-mock and :3001 dev mode)
import sys, time, json
from playwright.sync_api import sync_playwright

OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp/shots'
import os; os.makedirs(OUT, exist_ok=True)
results = []
if not os.path.exists('/tmp/fake-speech.wav'):
    import subprocess; subprocess.run([sys.executable, os.path.join(os.path.dirname(__file__), 'make_fake_speech.py')], check=True)
def check(name, cond, extra=''):
    results.append((name, bool(cond), extra)); print(('PASS ' if cond else 'FAIL ') + name, extra)

with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream',
                                 '--use-file-for-fake-audio-capture=/tmp/fake-speech.wav', '--autoplay-policy=no-user-gesture-required'])
    ctx = b.new_context(viewport={'width': 1366, 'height': 860}, permissions=['microphone'])
    page = ctx.new_page()
    logs = []
    page.on('console', lambda m: logs.append(m.type + ': ' + m.text))
    page.on('pageerror', lambda e: logs.append('PAGEERROR: ' + str(e)))
    page.goto('http://localhost:3000/demo.html?vai-debug=1')
    page.wait_for_timeout(800)
    page.screenshot(path=f'{OUT}/01-desktop-closed.png')
    host = page.locator('#voice-ai-guide')
    check('widget mounted', host.count() == 1)
    check('no autoplay/automatic open', page.evaluate("!document.querySelector('#voice-ai-guide').shadowRoot.querySelector('.panel').classList.contains('open')"))

    # Open via hero CTA
    page.locator('voice-ai-cta[variant=hero]').click()
    page.wait_for_timeout(500)
    panel_open = page.evaluate("document.querySelector('#voice-ai-guide').shadowRoot.querySelector('.panel').classList.contains('open')")
    check('hero CTA opens panel', panel_open)
    sugs = page.evaluate("[...document.querySelector('#voice-ai-guide').shadowRoot.querySelectorAll('.sug span')].map(s=>s.textContent)")
    check('homepage nudges', sugs[0] == 'What is EkStep doing in Voice AI?', str(sugs))
    page.screenshot(path=f'{OUT}/02-desktop-panel-idle.png')

    # Suggested question (no mic)
    page.evaluate("document.querySelector('#voice-ai-guide').shadowRoot.querySelectorAll('.sug')[0].click()")
    states = []
    for i in range(60):
        st = page.evaluate("document.querySelector('#voice-ai-guide').shadowRoot.querySelector('.panel').dataset.state")
        if not states or states[-1] != st: states.append(st)
        if i == 12: page.screenshot(path=f'{OUT}/03-desktop-speaking.png')
        page.wait_for_timeout(150)
    check('suggestion runs thinking->speaking->idle', 'thinking' in states and 'speaking' in states and states[-1] == 'idle', str(states))
    cards = page.evaluate("[...document.querySelector('#voice-ai-guide').shadowRoot.querySelectorAll('.cards .card')].map(c=>c.textContent)")
    check('validated action cards rendered', cards == ['Explore MahaVISTAAR', 'Explore Sarlaben'], str(cards))
    cap = page.evaluate("document.querySelector('#voice-ai-guide').shadowRoot.querySelector('.caption').textContent")
    check('action tag hidden from caption', '[[' not in cap and 'MahaVISTAAR' in cap, cap[:120])
    mic = page.evaluate("!!document.querySelector('#voice-ai-guide').shadowRoot.querySelector('.live').hidden")
    check('mic not opened by suggestion', mic)
    page.screenshot(path=f'{OUT}/04-desktop-after-answer.png')

    # Agentic navigation: the answer scrolled the page by itself (model tag -> MahaVISTAAR)
    auto = page.evaluate("Math.abs(document.querySelector('[data-vai-story=mahavistaar]').getBoundingClientRect().top) < 260")
    check('auto-navigates to the section while answering', auto)
    # Typed question: retrieval picks Sarlaben before the answer finishes
    page.evaluate("window.scrollTo(0,0)")
    page.evaluate("VoiceAIGuide.ask('Tell me about Sarlaben')")
    page.wait_for_timeout(1500)
    auto2 = page.evaluate("Math.abs(document.querySelector('[data-vai-story=sarlaben]').getBoundingClientRect().top) < 260")
    check('auto-navigates on a typed question (early, from retrieval)', auto2)
    page.wait_for_timeout(4500)
    page.screenshot(path=f'{OUT}/04b-desktop-auto-nav.png')
    page.evaluate("window.scrollTo(0,0)")

    # Navigation action (card click)
    page.evaluate("document.querySelector('#voice-ai-guide').shadowRoot.querySelectorAll('.cards .card')[1].click()")
    page.wait_for_timeout(1200)
    y = page.evaluate("Math.abs(document.querySelector('[data-vai-story=sarlaben]').getBoundingClientRect().top) < 200")
    check('navigation scrolls to Sarlaben', y)

    # Voice conversation with fake mic
    page.evaluate("document.querySelector('#voice-ai-guide').shadowRoot.querySelector('.primary').click()")
    seen = []
    for i in range(140):
        st = page.evaluate("document.querySelector('#voice-ai-guide').shadowRoot.querySelector('.panel').dataset.state")
        if not seen or seen[-1] != st: seen.append(st)
        if st == 'listening' and 'shot5' not in globals():
            globals()['shot5'] = 1; page.wait_for_timeout(1500); page.screenshot(path=f'{OUT}/05-desktop-listening.png')
        page.wait_for_timeout(100)
    check('voice: greeting then listening/thinking/speaking cycle', seen.count('speaking') >= 2 and 'listening' in seen and 'thinking' in seen, str(seen))
    live = page.evaluate("!document.querySelector('#voice-ai-guide').shadowRoot.querySelector('.live').hidden")
    check('mic-active indicator shown', live)
    dbg = page.evaluate("document.querySelector('#voice-ai-guide').shadowRoot.querySelector('.debug').textContent")
    check('latency measured', 'first audible after speech end' in dbg, dbg.replace('\n', ' | '))
    page.screenshot(path=f'{OUT}/06-desktop-active.png')

    # Language switch without restart
    page.evaluate("const s=document.querySelector('#voice-ai-guide').shadowRoot.querySelector('.lang2'); s.value='hi-IN'; s.dispatchEvent(new Event('change'))")
    sess = page.evaluate("document.querySelector('#voice-ai-guide').shadowRoot.querySelector('.ctl-end').closest('.controls').hidden")
    check('language switch keeps session', sess is False)

    # Transcript toggle
    page.evaluate("document.querySelector('#voice-ai-guide').shadowRoot.querySelector('.ctl-trans').click()")
    page.wait_for_timeout(300)
    page.screenshot(path=f'{OUT}/07-desktop-transcript.png')

    # Minimise releases mic, then end
    page.evaluate("VoiceAIGuide.minimise()")
    page.wait_for_timeout(300)
    tracks = page.evaluate("document.querySelector('#voice-ai-guide').shadowRoot.querySelector('.fab .dot').hidden")
    check('minimise releases microphone', tracks)
    fablabel = page.evaluate("document.querySelector('#voice-ai-guide').shadowRoot.querySelector('.fab-label').textContent")
    check('floating CTA offers resume', fablabel == 'Resume conversation', fablabel)
    page.evaluate("VoiceAIGuide.open({placement:'floating'})")
    page.evaluate("document.querySelector('#voice-ai-guide').shadowRoot.querySelector('.btn-close').click()")
    page.wait_for_timeout(300)

    # Scope guard in the UI: off-topic question gets the fixed reply, no navigation
    page.evaluate("window.scrollTo(0,0)")
    page.evaluate("VoiceAIGuide.ask('Tell me a joke')")
    page.wait_for_timeout(2500)
    cap = page.evaluate("document.querySelector('#voice-ai-guide').shadowRoot.querySelector('.caption').textContent")
    check('off-topic question gets the scope reply (in the current language)', ('only help with EkStep' in cap or 'सिर्फ़ EkStep' in cap), cap[:90])
    check('off-topic question does not navigate', page.evaluate("window.scrollY") < 50)
    page.evaluate("document.querySelector('#voice-ai-guide').shadowRoot.querySelector('.btn-close').click()")
    page.wait_for_timeout(300)

    # Join Us CTA context
    page.locator('voice-ai-cta[variant=joinus]').click()
    page.wait_for_timeout(400)
    sugs = page.evaluate("[...document.querySelector('#voice-ai-guide').shadowRoot.querySelectorAll('.sug span')].map(s=>s.textContent)")
    check('Join Us CTA opens collaboration nudges', sugs[0] == 'I have a Voice AI use case.', str(sugs))
    page.screenshot(path=f'{OUT}/08-desktop-joinus.png')
    errs = [l for l in logs if 'PAGEERROR' in l or l.startswith('error')]
    check('no page errors', not errs, str(errs[:3]))

    # Preview states
    page2 = ctx.new_page()
    page2.goto('http://localhost:3000/demo.html?vai-preview=1')
    page2.wait_for_timeout(500)
    page2.evaluate("VoiceAIGuide.open({})")
    for s in ['connecting', 'thinking', 'muted', 'error']:
        page2.evaluate(f"[...document.querySelector('#voice-ai-guide').shadowRoot.querySelectorAll('.preview button')].find(b=>b.textContent=='{s}').click()")
        page2.wait_for_timeout(350)
        page2.screenshot(path=f'{OUT}/09-preview-{s}.png', clip={'x': 1366-440, 'y': 0, 'width': 440, 'height': 860})

    # Mobile
    m = b.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True, permissions=['microphone'])
    mp = m.new_page()
    mp.goto('http://localhost:3000/demo.html')
    mp.wait_for_timeout(600)
    mp.screenshot(path=f'{OUT}/10-mobile-closed.png')
    mp.evaluate("document.querySelector('#voice-ai-guide').shadowRoot.querySelector('.fab').click()")
    mp.wait_for_timeout(500)
    mp.screenshot(path=f'{OUT}/11-mobile-sheet.png')

    # Dev mode labelling
    d = ctx.new_page()
    d.goto('http://localhost:3001/demo.html')
    d.wait_for_timeout(400)
    d.evaluate("VoiceAIGuide.open({})")
    d.wait_for_timeout(600)
    banner = d.evaluate("document.querySelector('#voice-ai-guide').shadowRoot.querySelector('.banner.dev').textContent")
    disabled = d.evaluate("document.querySelector('#voice-ai-guide').shadowRoot.querySelector('.primary').disabled")
    check('development mode clearly labelled and voice disabled', 'Development mode' in banner and disabled, banner[:80])
    d.screenshot(path=f'{OUT}/12-dev-mode.png', clip={'x': 1366-440, 'y': 0, 'width': 440, 'height': 860})
    b.close()

print('\nconsole tail:', '\n'.join(logs[-8:]))
fails = [r for r in results if not r[1]]
print(f'\n{len(results)-len(fails)}/{len(results)} checks passed')
sys.exit(1 if fails else 0)
