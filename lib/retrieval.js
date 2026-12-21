// Lightweight lexical retrieval over the knowledge base (no embeddings, no
// dependencies). Indic-script aliases on each document let questions asked in
// other languages still find the right topic. Because the knowledge base is
// small, low-confidence queries fall back to the full set so the model always
// has grounded material to answer from.
import { KNOWLEDGE } from './knowledge.js';
import { SITE_CONTENT, SYNCED_AT } from './site-content.js';

const STOP = new Set(
  'a an and are as at be by can do does for from how i in is it me my of on or our show tell the this to us we what where which who why with you your about voice ai using use used being'.split(' ')
);

export function tokenize(s) {
  return (s || '')
    .toLowerCase()
    .normalize('NFC')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((t) => t && t.length > 1 && !STOP.has(t));
}

function buildIndex(docs, weighted) {
  const index = docs.map((d) => {
    const fields = weighted
      ? [[tokenize(d.title), 3], [tokenize(d.keywords), 2], [tokenize(d.aliases), 3], [tokenize(d.text), 1]]
      : [[tokenize(d.title), 2], [tokenize(d.text), 1]];
    const tf = new Map();
    for (const [toks, w] of fields) for (const t of toks) tf.set(t, (tf.get(t) || 0) + w);
    return { doc: d, tf };
  });
  const df = new Map();
  for (const { tf } of index) for (const t of tf.keys()) df.set(t, (df.get(t) || 0) + 1);
  return { index, df, n: index.length || 1, saturate: !weighted };
}

// Curated facts (lib/knowledge.js) and text synced from the website (lib/site-content.js)
const CURATED = buildIndex(KNOWLEDGE, true);
const SITE = buildIndex(SITE_CONTENT, false);

function scoreDoc(qTokens, entry, idx) {
  let s = 0;
  for (const q of qTokens) {
    let hit = entry.tf.get(q) || 0;
    // prefix match for inflected / partial words ("farmers" ~ "farmer")
    if (!hit && q.length >= 5) {
      for (const [t, w] of entry.tf) if (t.length >= 5 && (t.startsWith(q.slice(0, 5)) || q.startsWith(t))) { hit = w * 0.6; break; }
    }
    if (idx.saturate) hit = Math.min(hit, 3); // long website chunks should not win on length alone
    if (hit) s += hit * Math.log(1 + idx.n / (idx.df.get(q) || 1));
  }
  return s;
}

function rank(idx, q, section, k, min) {
  return idx.index
    .map((e) => {
      let s = scoreDoc(q, e, idx);
      if (section && e.doc.section === section && s > 0) s += 0.5; // light boost for page context
      return { doc: e.doc, score: s };
    })
    .sort((a, b) => b.score - a.score)
    .filter((x) => x.score > min)
    .slice(0, k);
}

export function retrieve(query, { k = 4, section } = {}) {
  const q = tokenize(query);
  const top = rank(CURATED, q, section, k, 1.2);
  const site = rank(SITE, q, section, 3, 2.5);
  return { hits: top, site, confident: top.length > 0 && top[0].score > 2.5 };
}

/**
 * Where to scroll automatically for this question. Curated topics win; a strong
 * match in synced website text falls back to that text's section.
 */
export function pickNavigation({ hits, site, confident }) {
  if (confident && hits[0].doc.navigate) return hits[0].doc.navigate;
  if (site[0] && site[0].score > 4 && site[0].doc.section) return 'nav-' + site[0].doc.section;
  return null;
}

/** Build the grounding context string for the prompt. */
export function buildContext(query, section) {
  const r = retrieve(query, { section });
  const docs = r.confident ? r.hits.map((h) => h.doc) : KNOWLEDGE; // small KB: include all when unsure
  const fmt = (d) => `[${d.id}] ${d.title} (source: ${d.url}, verified ${d.updated})\n${d.text}`;
  let context = docs.map(fmt).join('\n\n');
  if (r.site.length) context += '\n\n## From the website (synced ' + SYNCED_AT + ')\n' + r.site.map((h) => fmt(h.doc)).join('\n\n');
  return { context, hits: r.hits, site: r.site, confident: r.confident, docs, navigate: pickNavigation(r) };
}
