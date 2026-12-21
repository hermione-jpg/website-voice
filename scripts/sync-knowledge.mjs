// Pulls text from the live website into lib/site-content.js so the assistant
// can answer from what the site currently says.
//
//   npm run sync-knowledge                      (default pages below)
//   npm run sync-knowledge -- https://voiceai.ekstep.org/some-page/
//   SITE_PAGES="url1,url2" npm run sync-knowledge
//
// It also runs automatically on every Vercel deploy (see vercel.json). If the
// site cannot be reached, the previous lib/site-content.js is kept unchanged.
//
// Zero dependencies: simple HTML-to-text with section and heading tracking.
import { writeFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const DEFAULT_PAGES = [
  'https://voiceai.ekstep.org/',
  'https://voiceai.ekstep.org/case-studies-detail/',
  'https://voiceai.ekstep.org/?p=12',
  'https://voiceai.ekstep.org/?p=15',
  'https://voiceai.ekstep.org/?p=17',
];

// Element ids on the site, mapped to the assistant's section names.
// Add an entry when the site gets a new section id.
const SECTION_IDS = {
  carouselexampleindicators: 'home', home: 'home',
  stories: 'stories', 'our-stories': 'stories',
  deployments: 'deployments', 'use-cases': 'deployments', usecases: 'deployments',
  infrastructure: 'infrastructure', partners: 'partners', programmes: 'programmes',
  team: 'team', events: 'events', resources: 'resources', joinus: 'joinus', 'join-us': 'joinus',
};
// Headings that also mark a section (when the site has no id there).
const SECTION_HEADINGS = {
  'our stories': 'stories', 'use case deployments': 'deployments', 'open infrastructure': 'infrastructure',
  'partner ecosystem': 'partners', programmes: 'programmes', resources: 'resources', 'join us': 'joinus',
};
// Text that should never become knowledge (navigation, cookie banners, placeholders).
const SKIP = [/^anthorpc$/i, /^(home|menu|close|read more|learn more|know more|view all|next|previous)$/i, /cookie/i];

const MIN_CHARS = 40;
const MAX_CHARS = 1200;

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', ndash: '-', mdash: '-', hellip: '…', rupee: '₹' };
const decode = (t) =>
  t
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, n) => ENTITIES[n.toLowerCase()] ?? m);

export function extract(html, url) {
  html = html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<!doctype[^>]*>/gi, '')
    .replace(/<head\b[\s\S]*?<\/head>/gi, ' ')
    .replace(/<(script|style|noscript|svg|iframe|template|nav|form)\b[\s\S]*?<\/\1>/gi, ' ');
  const chunks = [];
  let section = 'home';
  let anchor = '';
  let heading = '';
  let headingBuf = null;
  let text = '';
  const flush = () => {
    const body = text.replace(/\s+/g, ' ').trim();
    text = '';
    if (body.length < MIN_CHARS) return;
    for (let i = 0; i < body.length; i += MAX_CHARS) {
      chunks.push({ section, anchor, heading, text: body.slice(i, i + MAX_CHARS) });
    }
  };
  const re = /<(\/?)([a-z0-9]+)([^>]*)>|([^<]+)/gi;
  let m;
  while ((m = re.exec(html))) {
    const [, close, tagRaw, attrs, txt] = m;
    if (txt !== undefined) {
      const t = decode(txt).replace(/\s+/g, ' ');
      if (!t.trim() || SKIP.some((r) => r.test(t.trim()))) continue;
      if (headingBuf !== null) headingBuf += t;
      else text += t;
      continue;
    }
    const tag = tagRaw.toLowerCase();
    if (!close) {
      const id = /\bid\s*=\s*["']([^"']+)["']/i.exec(attrs)?.[1];
      const vai = /\bdata-vai-section\s*=\s*["']([^"']+)["']/i.exec(attrs)?.[1];
      if (vai || (id && SECTION_IDS[id.toLowerCase()])) {
        flush();
        section = vai || SECTION_IDS[id.toLowerCase()];
        anchor = id || '';
      }
      if (/^h[1-4]$/.test(tag)) { flush(); headingBuf = ''; }
      if (/^(p|li|div|section|article|br|tr|h5|h6)$/.test(tag)) text += ' ';
    } else if (/^h[1-4]$/.test(tag) && headingBuf !== null) {
      heading = headingBuf.replace(/\s+/g, ' ').trim();
      headingBuf = null;
      const s = SECTION_HEADINGS[heading.toLowerCase()];
      if (s) section = s;
      if (heading) text += heading + '. ';
    }
  }
  flush();
  // de-duplicate (sliders and carousels repeat content)
  const seen = new Set();
  return chunks
    .filter((c) => {
      const key = c.text.slice(0, 160);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .map((c, i) => ({
      id: `site-${new URL(url).pathname.replace(/\W+/g, '') || 'home'}${new URL(url).search.replace(/\W+/g, '')}-${i}`,
      title: c.heading || 'EkStep Voice AI website',
      url: url + (c.anchor && !url.includes('#') ? '#' + c.anchor : ''),
      section: c.section,
      text: c.text,
    }));
}

async function main() {
  const args = process.argv.slice(2).filter((a) => a.startsWith('http'));
  const pages = args.length ? args : process.env.SITE_PAGES ? process.env.SITE_PAGES.split(',').map((s) => s.trim()) : DEFAULT_PAGES;
  const today = new Date().toISOString().slice(0, 10);
  const all = [];
  let ok = 0;
  for (const url of pages) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': 'EkStep-VoiceAIGuide-Sync/1.0' }, signal: AbortSignal.timeout(15000) });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const chunks = extract(await res.text(), url).map((c) => ({ ...c, updated: today }));
      all.push(...chunks);
      ok++;
      console.log(`✓ ${url}  ${chunks.length} chunks`);
    } catch (e) {
      console.warn(`✗ ${url}  ${e.message}`);
    }
  }
  if (!ok || !all.length) {
    console.warn('No pages could be read. Keeping the existing lib/site-content.js.');
    return;
  }
  const file =
    '// AUTO-GENERATED by scripts/sync-knowledge.mjs. Do not edit by hand: edit lib/knowledge.js\n' +
    '// for curated facts, or change the website and re-run `npm run sync-knowledge`.\n' +
    `export const SYNCED_AT = ${JSON.stringify(today)};\n` +
    `export const SITE_CONTENT = ${JSON.stringify(all, null, 2)};\n`;
  await writeFile(join(root, 'lib', 'site-content.js'), file);
  console.log(`Wrote lib/site-content.js (${all.length} chunks from ${ok} page${ok > 1 ? 's' : ''}).`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main();
