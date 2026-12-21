# Add the assistant to voiceai.ekstep.org

The website runs on WordPress. Three small additions are needed. Replace `YOUR-DEPLOYMENT` with your Vercel URL (for example `ekstep-voice-ai-guide.vercel.app`) or custom domain.

## Step 1. Load the script on every page

Add this once, just before `</body>` on all pages:

```html
<script src="https://YOUR-DEPLOYMENT/voice-ai-guide.js" defer></script>
```

**WordPress options (pick one):**

- **WPCode plugin** (easiest, no theme edits): Code Snippets > Header & Footer > paste into **Footer** > Save.
- **Theme file**: Appearance > Theme File Editor > `footer.php`, paste just above `<?php wp_footer(); ?>` or `</body>`. Use a child theme so updates do not overwrite it.
- **functions.php** (child theme):

```php
add_action('wp_enqueue_scripts', function () {
  wp_enqueue_script('voice-ai-guide', 'https://YOUR-DEPLOYMENT/voice-ai-guide.js', [], null, ['strategy' => 'defer', 'in_footer' => true]);
});
```

This alone adds the persistent floating **Talk to Voice AI** button at the bottom-right of every page.

## Step 2. Hero button

Next to the existing hero call-to-action, add a **Custom HTML** block (Gutenberg) or HTML widget (Elementor) containing:

```html
<voice-ai-cta variant="hero"></voice-ai-cta>
```

To match your existing button size exactly, set these on the page (Additional CSS in the Customizer):

```css
voice-ai-cta {
  --vai-cta-height: 52px;          /* match your hero button height */
  --vai-cta-padding: 0 28px 0 20px;
  --vai-cta-font-size: 18.7px;     /* keep at 18.7px+ bold for white-on-gradient contrast */
  --vai-cta-radius: 999px;
}
```

**If the builder strips custom tags**, use any existing button and add the attributes instead:

```html
<a href="#" data-vai-open data-vai-placement="hero">Talk to Voice AI</a>
```

## Step 3. Join Us button

In the Join Us section:

```html
<voice-ai-cta variant="joinus" label="Talk about your use case"></voice-ai-cta>
```

It opens the same assistant with collaboration suggestions. Attribute alternative:

```html
<a href="#" data-vai-open data-vai-placement="joinus" data-vai-context="joinus">Talk about your use case</a>
```

## Step 4. Check section detection (2 minutes)

The assistant changes its suggestions as visitors scroll, and its navigation cards scroll to sections and stories. It finds them in this order:

1. `data-vai-section="..."` and `data-vai-story="..."` attributes (most reliable)
2. Ids already on the site: `#carouselExampleIndicators`, `#infrastructure`, `#partners`, `#programmes`, `#team`, `#events`, `#resources`, `#joinus`
3. Heading text such as "Our Stories", "Use Case Deployments", "MahaVISTAAR", "Sarlaben", "BlueDots", "Bhili"

The Stories and Use Case Deployments sections had no ids in the public HTML, so add attributes to their wrappers if heading matching misses (Advanced > HTML attributes in Elementor, or Additional CSS class plus an HTML block in Gutenberg):

| Element | Attribute |
|---|---|
| Our Stories section | `data-vai-section="stories"` |
| Use Case Deployments section | `data-vai-section="deployments"` |
| MahaVISTAAR card | `data-vai-story="mahavistaar"` |
| Sarlaben card | `data-vai-story="sarlaben"` |
| BlueDots card | `data-vai-story="bluedots"` |
| Bhili story card | `data-vai-story="bhili"` |

Or map them in one place without editing sections:

```html
<script>
  window.VoiceAIGuideConfig = {
    sections: { stories: '.stories-wrap', deployments: '#usecase-slider' },
    stories:  { sarlaben: '.card-sarlaben' }
  };
</script>
<script src="https://YOUR-DEPLOYMENT/voice-ai-guide.js" defer></script>
```

## Agentic navigation (on by default)

When a visitor asks about something, the guide scrolls the page to it while it answers, briefly highlights it, and shows "Showing ..." in the panel. Examples: "Tell me about Sarlaben" scrolls to the Sarlaben card, "What is VoicERA?" scrolls to Open Infrastructure, "How can I collaborate?" scrolls to Join Us. On mobile the sheet folds down to its header so the page is visible; tapping the header brings it back. The conversation and microphone stay active throughout.

Safety rules built in: it only scrolls the current page (never opens tabs or follows links by itself), only to targets in the allowlist (`lib/actions.js`), at most once per answer, and never from words inside the page or the model's free text.

Settings:

```html
<!-- turn it off (cards still appear; visitors click to go) -->
<script src="https://YOUR-DEPLOYMENT/voice-ai-guide.js" data-auto-navigate="false" defer></script>

<!-- the site has a sticky header: leave this many pixels above the section -->
<script src="https://YOUR-DEPLOYMENT/voice-ai-guide.js" data-scroll-offset="100" defer></script>
```

Or at runtime: `VoiceAIGuide.setAutoNavigate(false)`.

It depends on Step 4 above: the guide can only scroll to sections and cards it can find on the page.

## Options

| Script attribute | Default | Purpose |
|---|---|---|
| `data-floating="false"` | on | hide the floating button (keep hero and Join Us only) |
| `data-bottom-offset="88"` | 24 | lift the floating button on desktop (cookie bar, chat widget) |
| `data-mobile-bottom-offset="80"` | 16 | lift it on mobile (bottom nav bars) |
| `data-lang="hi-IN"` | en-IN | default conversation language |
| `data-auto-navigate="false"` | on | stop automatic scrolling to the section being discussed |
| `data-scroll-offset="100"` | 90 | pixels left above a section when scrolling (sticky header height) |
| `data-api="https://..."` | script origin | API location if different from the script's host |

JavaScript API for custom buttons: `VoiceAIGuide.open({ placement: 'custom', context: 'joinus' })`, `VoiceAIGuide.ask('What is VoicERA?')`, `VoiceAIGuide.setLanguage('ta-IN')`, `VoiceAIGuide.on('state', fn)`.

## Google Analytics (optional)

Events also fire in the page as a browser event, so you can forward them to GA4 without collecting content:

```html
<script>
  window.addEventListener('voiceaiguide:analytics', (e) => {
    if (window.gtag) gtag('event', 'vai_' + e.detail.name, e.detail);
  });
</script>
```

## Security headers (only if the site sets them)

If the site sends a Content-Security-Policy, add:

```
script-src  https://YOUR-DEPLOYMENT;
connect-src https://YOUR-DEPLOYMENT;
```

`worker-src blob:` is helpful but optional (without it the widget falls back to an older audio API). If the site sends `Permissions-Policy`, it must allow `microphone=(self)`. The site must be served over HTTPS, which it is.

## Caching and performance

The script is about 83 KB unminified (about 22 KB gzipped), loads with `defer`, adds no fonts or images, and does nothing until a visitor clicks. If a caching or optimisation plugin (WP Rocket, Autoptimize) combines scripts, exclude `voice-ai-guide.js` so it keeps loading from Vercel.

## Rollback

Remove the script line (and the two buttons). To pause without touching the site, set `VOICE_ASSISTANT_DISABLED=true` in Vercel and redeploy: buttons stay, and the panel explains that voice is paused and offers the team email.
