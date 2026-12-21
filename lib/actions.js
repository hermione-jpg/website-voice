// Allowlisted assistant actions. The model can only *reference* these ids; the
// server validates every id and the widget validates targets again before acting.
// Never add a URL here that has not been checked by a person.
//
// kind:
//   scroll  smooth-scroll to a website section (`section`) or element (`story`)
//   open    open a verified URL in a new tab (keeps the conversation alive)
//   contact show the Join Us section and a mailto button

export const ACTIONS = {
  'nav-home': { label: 'Go to the homepage', kind: 'scroll', section: 'home' },
  'nav-stories': { label: 'Explore Our Stories', kind: 'scroll', section: 'stories' },
  'nav-deployments': { label: 'Explore deployments', kind: 'scroll', section: 'deployments' },
  'nav-infrastructure': { label: 'Explore Open Infrastructure', kind: 'scroll', section: 'infrastructure' },
  'nav-partners': { label: 'See partners', kind: 'scroll', section: 'partners' },
  'nav-programmes': { label: 'Explore Programmes', kind: 'scroll', section: 'programmes' },
  'nav-team': { label: 'Meet the team', kind: 'scroll', section: 'team' },
  'nav-events': { label: 'See events', kind: 'scroll', section: 'events' },
  'nav-resources': { label: 'Browse Resources', kind: 'scroll', section: 'resources' },
  'nav-joinus': { label: 'Go to Join Us', kind: 'scroll', section: 'joinus' },

  'open-mahavistaar': { label: 'Explore MahaVISTAAR', kind: 'scroll', section: 'deployments', story: 'mahavistaar' },
  'open-sarlaben': { label: 'Explore Sarlaben', kind: 'scroll', section: 'deployments', story: 'sarlaben' },
  'open-bluedots': { label: 'Explore BlueDots', kind: 'scroll', section: 'deployments', story: 'bluedots' },
  'open-bhili': { label: 'Read the Bhili story', kind: 'scroll', section: 'stories', story: 'bhili' },

  'watch-bhili-video': { label: 'Watch the Bhili story', kind: 'open', url: 'https://www.youtube.com/watch?v=I7HPTtFiQlo' },
  'use-case-repo': { label: 'Open the use case repository', kind: 'open', url: 'https://voiceai.ekstep.org/case-studies-detail/' },
  'voicera-github': { label: 'VoicERA on GitHub', kind: 'open', url: 'https://github.com/COSS-India/voicera_mono_repository' },
  'voicera-launch': {
    label: 'VoicERA launch announcement',
    kind: 'open',
    url: 'https://negd.gov.in/press_release/voicera-launched-on-bhashini-national-infrastructure-at-india-ai-impact-summit-2026/',
  },
  'sarvam-impact-report': { label: 'Listen At Scale impact report', kind: 'open', url: 'https://www.sarvam.ai/stories/ekstep' },

  'contact-team': { label: 'Connect with the team', kind: 'contact', section: 'joinus', email: 'voice@ekstep.org' },
};

export const ALLOWED_HOSTS = ['voiceai.ekstep.org', 'www.youtube.com', 'github.com', 'negd.gov.in', 'www.sarvam.ai'];

export function resolveActions(ids, max = 3) {
  const out = [];
  for (const raw of ids || []) {
    const id = String(raw).trim().toLowerCase();
    const a = ACTIONS[id];
    if (!a || out.some((x) => x.id === id)) continue;
    if (a.url) {
      try {
        const u = new URL(a.url);
        if (u.protocol !== 'https:' || !ALLOWED_HOSTS.includes(u.hostname)) continue;
      } catch {
        continue;
      }
    }
    out.push({ id, ...a });
    if (out.length >= max) break;
  }
  return out;
}
