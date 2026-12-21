/*! EkStep Voice AI Guide v1.0.1 | Zero dependencies */
(function () {
  'use strict';
  if (window.VoiceAIGuide) return;

  // ---------------------------------------------------------------------------
  // Configuration (script data-attributes or window.VoiceAIGuideConfig)
  // ---------------------------------------------------------------------------
  var script = document.currentScript;
  var ds = (script && script.dataset) || {};
  var gc = window.VoiceAIGuideConfig || {};
  var scriptOrigin = script && script.src ? new URL(script.src, location.href).origin : location.origin;
  var qs = location.search || '';

  var OPTS = {
    api: String(gc.api || ds.api || scriptOrigin).replace(/\/$/, ''),
    floating: (gc.floating !== undefined ? gc.floating : ds.floating) !== false && ds.floating !== 'false',
    preview: gc.preview === true || ds.preview === 'true' || /[?&]vai-preview=1/.test(qs),
    debug: gc.debug === true || ds.debug === 'true' || /[?&]vai-debug=1/.test(qs),
    // Agentic navigation: scroll the page to the section the visitor asks about.
    autoNavigate: gc.autoNavigate !== false && ds.autoNavigate !== 'false',
    // Space to leave above a section when scrolling (height of a sticky site header).
    scrollOffset: Number(gc.scrollOffset != null ? gc.scrollOffset : ds.scrollOffset || 90),
    bottomOffset: Number(gc.bottomOffset || ds.bottomOffset || 24),
    mobileBottomOffset: Number(gc.mobileBottomOffset || ds.mobileBottomOffset || 16),
    lang: gc.lang || ds.lang || 'en-IN',
    sections: gc.sections || {},
    stories: gc.stories || {},
  };

  var CONTACT_EMAIL = 'voice@ekstep.org';
  var SITE = 'https://voiceai.ekstep.org/';
  var ALLOWED_HOSTS = ['voiceai.ekstep.org', 'www.youtube.com', 'github.com', 'negd.gov.in', 'www.sarvam.ai'];

  var LANGS = [
    ['en-IN', 'English'], ['hi-IN', 'हिन्दी'], ['kn-IN', 'ಕನ್ನಡ'], ['mr-IN', 'मराठी'], ['gu-IN', 'ગુજરાતી'],
    ['ta-IN', 'தமிழ்'], ['te-IN', 'తెలుగు'], ['bn-IN', 'বাংলা'], ['ml-IN', 'മലയാളം'], ['pa-IN', 'ਪੰਜਾਬੀ'], ['od-IN', 'ଓଡ଼ିଆ'],
  ];
  var LANG_NAME = {};
  LANGS.forEach(function (l) { LANG_NAME[l[0]] = l[1]; });

  var NUDGES = {
    home: ['What is EkStep doing in Voice AI?', 'Where is Voice AI making an impact?', 'How can I build with Voice AI?'],
    stories: ['Tell me the Bhili story.', 'How is Voice AI enabling language inclusion?', 'How are low-resource languages being enabled?'],
    deployments: ['How are farmers using Voice AI?', 'Tell me about Sarlaben.', 'How is BlueDots helping people find jobs?'],
    infrastructure: ['What is VoicERA?', 'How can I build a voice agent?', 'What does a Voice AI deployment cost?'],
    programmes: ['What is Listen At Scale?', 'What is Impact At Scale?', 'How can my organisation participate?'],
    resources: ['Where should I start building?', 'Show me open-source tools.', 'What can I learn from existing deployments?'],
    joinus: ['I have a Voice AI use case.', 'How can I collaborate with EkStep?', 'Connect me with the team.'],
  };
  NUDGES.partners = NUDGES.programmes;
  NUDGES.team = NUDGES.joinus;
  NUDGES.events = NUDGES.home;

  // How to find each website section. Explicit attributes win, then ids, then
  // headings whose text matches. Override with VoiceAIGuideConfig.sections.
  var SECTION_FINDERS = {
    home: { sel: '[data-vai-section="home"], #carouselExampleIndicators, #home', text: [] },
    stories: { sel: '[data-vai-section="stories"], #stories, #our-stories', text: ['our stories'] },
    deployments: { sel: '[data-vai-section="deployments"], #deployments, #use-cases, #usecases', text: ['use case deployments', 'deployments'] },
    infrastructure: { sel: '[data-vai-section="infrastructure"], #infrastructure', text: ['open infrastructure'] },
    partners: { sel: '[data-vai-section="partners"], #partners', text: ['partner ecosystem', 'partners'] },
    programmes: { sel: '[data-vai-section="programmes"], #programmes', text: ['programmes'] },
    team: { sel: '[data-vai-section="team"], #team', text: [] },
    events: { sel: '[data-vai-section="events"], #events', text: [] },
    resources: { sel: '[data-vai-section="resources"], #resources', text: ['resources'] },
    joinus: { sel: '[data-vai-section="joinus"], #joinus, #join-us', text: ['join us'] },
  };
  var SECTION_URLS = {
    home: SITE, infrastructure: SITE + '#infrastructure', partners: SITE + '#partners', programmes: SITE + '#programmes',
    team: SITE + '#team', events: SITE + '#events', resources: SITE + '#resources', joinus: SITE + '#joinus',
  };
  var STORY_NAMES = { mahavistaar: 'mahavistaar', sarlaben: 'sarlaben', bluedots: 'bluedots', bhili: 'bhili' };

  var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var isMobile = function () { return window.matchMedia('(max-width: 640px)').matches; };
  var now = function () { return performance.now(); };

  // ---------------------------------------------------------------------------
  // Icons
  // ---------------------------------------------------------------------------
  function waveIcon(cls) {
    return (
      '<svg class="wave-icon ' + (cls || '') + '" viewBox="0 0 32 32" aria-hidden="true" focusable="false">' +
      '<path d="M7 4.5h18a4.5 4.5 0 0 1 4.5 4.5v11a4.5 4.5 0 0 1-4.5 4.5h-8.2l-5.6 4.3a.6.6 0 0 1-1-.5v-3.8H7A4.5 4.5 0 0 1 2.5 20V9A4.5 4.5 0 0 1 7 4.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>' +
      '<g fill="currentColor">' +
      '<rect class="b b1" x="8.6" y="12.5" width="2.2" height="4" rx="1.1"/>' +
      '<rect class="b b2" x="12" y="10.5" width="2.2" height="8" rx="1.1"/>' +
      '<rect class="b b3" x="15.4" y="8.5" width="2.2" height="12" rx="1.1"/>' +
      '<rect class="b b4" x="18.8" y="10.5" width="2.2" height="8" rx="1.1"/>' +
      '<rect class="b b5" x="22.2" y="12.5" width="2.2" height="4" rx="1.1"/>' +
      '</g></svg>'
    );
  }
  var ICON = {
    min: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    mic: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    micOff: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M4 4l16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    text: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h10" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    end: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6.5" y="6.5" width="11" height="11" rx="2.5" fill="currentColor"/></svg>',
    send: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    globe: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3.5 12h17M12 3.5c2.6 2.6 2.6 14.4 0 17M12 3.5c-2.6 2.6-2.6 14.4 0 17" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
    link: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    mail: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5.5" width="17" height="13" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 7l8 6 8-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  };

  var ORB_SVG =
    '<svg class="orb-svg" viewBox="0 0 220 220" aria-hidden="true" focusable="false">' +
    '<defs>' +
    '<linearGradient id="vai-og" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8EA637"/><stop offset=".55" stop-color="#A9B83C"/><stop offset="1" stop-color="#F2B705"/></linearGradient>' +
    '<radialGradient id="vai-sheen" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#fff" stop-opacity=".38"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/></radialGradient>' +
    '</defs>' +
    '<g class="rings">' +
    '<circle class="ring r3" cx="110" cy="110" r="104" fill="none" stroke="url(#vai-og)" stroke-width="1.5" stroke-opacity=".22"/>' +
    '<circle class="ring r2" cx="110" cy="110" r="91" fill="none" stroke="url(#vai-og)" stroke-width="2" stroke-opacity=".35"/>' +
    '<circle class="ring r1" cx="110" cy="110" r="78" fill="url(#vai-og)" fill-opacity=".16"/>' +
    '</g>' +
    '<circle class="spin" cx="110" cy="110" r="97" fill="none" stroke="url(#vai-og)" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="110 500"/>' +
    '<circle class="core" cx="110" cy="110" r="64" fill="url(#vai-og)"/>' +
    '<circle cx="110" cy="110" r="64" fill="url(#vai-sheen)"/>' +
    '<g class="bars" fill="#fff">' +
    '<rect class="bar" x="74" y="92" width="8" height="36" rx="4"/>' +
    '<rect class="bar" x="90" y="82" width="8" height="56" rx="4"/>' +
    '<rect class="bar" x="106" y="72" width="8" height="76" rx="4"/>' +
    '<rect class="bar" x="122" y="82" width="8" height="56" rx="4"/>' +
    '<rect class="bar" x="138" y="92" width="8" height="36" rx="4"/>' +
    '</g>' +
    '<g class="mute-badge"><circle cx="160" cy="160" r="20" fill="#222"/>' +
    '<g transform="translate(148 148)" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M4 4l16 16"/></g></g>' +
    '</svg>';

  // ---------------------------------------------------------------------------
  // Styles (scoped in Shadow DOM, inherits the website font)
  // ---------------------------------------------------------------------------
  var TOKENS =
    '--vai-teal:#346C73;--vai-olive:#8EA637;--vai-gold:#F2B705;--vai-surface:#F5F7ED;--vai-white:#FFFFFF;--vai-ink:#222222;' +
    '--vai-muted:#5B6166;--vai-line:rgba(34,34,34,.09);' +
    '--vai-g-primary:linear-gradient(110deg,#346C73 0%,#8EA637 100%);' +
    '--vai-g-orb:linear-gradient(135deg,#8EA637 0%,#A9B83C 55%,#F2B705 100%);' +
    '--vai-ease:cubic-bezier(.2,.7,.2,1);';

  var ICON_ANIM_CSS =
    '.wave-icon{width:22px;height:22px;flex:none;overflow:visible}' +
    '.wave-icon .b{transform-box:fill-box;transform-origin:center}' +
    '.wave-icon.animate .b{animation:vai-bar 1.25s var(--vai-ease) infinite}' +
    '.wave-icon.animate .b2{animation-delay:.12s}.wave-icon.animate .b3{animation-delay:.24s}.wave-icon.animate .b4{animation-delay:.36s}.wave-icon.animate .b5{animation-delay:.48s}' +
    '@keyframes vai-bar{0%,100%{transform:scaleY(1)}40%{transform:scaleY(.45)}70%{transform:scaleY(1.15)}}' +
    '@media (prefers-reduced-motion:reduce){.wave-icon .b{animation:none!important}}';

  var CSS =
    ':host{all:initial;font-family:inherit;' + TOKENS + '}' +
    '*{box-sizing:border-box}' +
    'button,select,input{font:inherit;color:inherit}' +
    'button{cursor:pointer}' +
    ':focus-visible{outline:3px solid var(--vai-gold);outline-offset:2px;border-radius:12px}' +
    '[hidden]{display:none!important}' +
    '.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}' +
    ICON_ANIM_CSS +
    // Floating CTA
    '.fab{position:fixed;right:24px;bottom:var(--vai-bottom,24px);z-index:2147483000;display:inline-flex;align-items:center;gap:10px;height:52px;padding:0 20px 0 14px;border:0;border-radius:999px;' +
    'background:var(--vai-g-orb);color:var(--vai-ink);font-weight:600;font-size:15px;letter-spacing:.005em;box-shadow:0 8px 24px rgba(52,108,115,.22),0 1px 2px rgba(34,34,34,.12);' +
    'transition:transform .25s var(--vai-ease),box-shadow .25s var(--vai-ease),opacity .2s}' +
    '.fab:hover{transform:translateY(-2px);box-shadow:0 12px 28px rgba(52,108,115,.28),0 1px 2px rgba(34,34,34,.12)}' +
    '.fab .dot{width:8px;height:8px;border-radius:50%;background:#C62828;box-shadow:0 0 0 3px rgba(255,255,255,.7)}' +
    '.fab.hide{opacity:0;pointer-events:none;transform:translateY(8px)}' +
    // Panel
    '.panel{position:fixed;right:24px;bottom:calc(var(--vai-bottom,24px) + 64px);z-index:2147483001;width:408px;max-height:min(700px,calc(100vh - 112px));display:flex;flex-direction:column;' +
    'background:var(--vai-white);color:var(--vai-ink);border:1px solid var(--vai-line);border-radius:24px;box-shadow:0 24px 64px rgba(34,34,34,.16),0 2px 6px rgba(34,34,34,.06);overflow:hidden;' +
    'opacity:0;transform:translateY(12px) scale(.98);transform-origin:bottom right;pointer-events:none;transition:opacity .24s var(--vai-ease),transform .24s var(--vai-ease)}' +
    '.panel.open{opacity:1;transform:none;pointer-events:auto}.panel:focus{outline:none}' +
    '.grab{display:none}' +
    'header{display:flex;align-items:center;gap:10px;padding:14px 12px 10px 16px}' +
    '.logo{width:34px;height:34px;border-radius:11px;background:var(--vai-g-orb);color:var(--vai-ink);display:grid;place-items:center;flex:none}' +
    '.logo .wave-icon{width:22px;height:22px}' +
    '.titles{flex:1;min-width:0;line-height:1.15}' +
    '.title{font-weight:650;font-size:15px}' +
    '.by{font-size:12px;color:var(--vai-muted)}' +
    '.live{display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:600;color:#9B1C1C;background:#FDECEC;border-radius:999px;padding:4px 9px;margin-right:2px}' +
    '.live i{width:7px;height:7px;border-radius:50%;background:#C62828}' +
    '.iconbtn{width:36px;height:36px;border-radius:12px;border:0;background:transparent;display:grid;place-items:center;color:var(--vai-ink)}' +
    '.iconbtn:hover{background:var(--vai-surface)}' +
    '.iconbtn svg{width:20px;height:20px}' +
    '.body{overflow:auto;padding:0 20px 8px;flex:1;overscroll-behavior:contain}' +
    '.banner{margin:0 0 10px;padding:10px 12px;border-radius:14px;font-size:13px;line-height:1.4;background:#FFF6D6;border:1px solid rgba(242,183,5,.45)}' +
    '.banner b{font-weight:650}' +
    // Stage + orb
    '.stage{display:flex;flex-direction:column;align-items:center;text-align:center;padding:4px 0 6px}' +
    '.orb{width:148px;height:148px;position:relative}' +
    '.orb-svg{width:100%;height:100%;overflow:visible}' +
    '.orb .rings{transform-origin:110px 110px;transition:transform .2s linear}' +
    '.orb .bar{transform-box:fill-box;transform-origin:center;transition:transform .09s linear}' +
    '.orb .spin{opacity:0;transform-origin:110px 110px;transition:opacity .25s}' +
    '.orb .mute-badge{opacity:0;transition:opacity .25s}' +
    '.orb .core{transition:filter .3s}' +
    '[data-state="idle"] .orb .rings{animation:vai-breathe 4.5s ease-in-out infinite}' +
    '[data-state="idle"] .orb .bar{transform:scaleY(.55)}' +
    '[data-state="connecting"] .orb .spin{opacity:1;animation:vai-spin 1.1s linear infinite}' +
    '[data-state="connecting"] .orb .bar{transform:scaleY(.35)}' +
    '[data-state="thinking"] .orb .bar{animation:vai-think 1.2s ease-in-out infinite}' +
    '[data-state="thinking"] .orb .bar:nth-child(2){animation-delay:.15s}[data-state="thinking"] .orb .bar:nth-child(3){animation-delay:.3s}[data-state="thinking"] .orb .bar:nth-child(4){animation-delay:.45s}[data-state="thinking"] .orb .bar:nth-child(5){animation-delay:.6s}' +
    '[data-state="muted"] .orb .bar{transform:scaleY(.2)}[data-state="muted"] .orb .mute-badge{opacity:1}[data-state="muted"] .orb .core{filter:saturate(.55)}' +
    '[data-state="error"] .orb .bar{transform:scaleY(.2)}[data-state="error"] .orb .core{filter:grayscale(.6)}' +
    '@keyframes vai-breathe{0%,100%{transform:scale(.97)}50%{transform:scale(1.03)}}' +
    '@keyframes vai-spin{to{transform:rotate(360deg)}}' +
    '@keyframes vai-think{0%,100%{transform:scaleY(.35)}50%{transform:scaleY(.75)}}' +
    '@media (prefers-reduced-motion:reduce){.orb *{animation:none!important;transition:none!important}[data-state="connecting"] .orb .spin{opacity:1}}' +
    'h2{margin:6px 0 4px;font-size:26px;line-height:1.15;font-weight:700;letter-spacing:-.01em;color:var(--vai-ink)}' +
    '.sub{margin:0;font-size:15px;color:var(--vai-muted);line-height:1.4}' +
    '.status{margin:6px 0 0;font-size:14px;font-weight:600;color:var(--vai-teal)}.status:empty{margin:0}' +
    '.timer{font-size:12px;color:var(--vai-muted);margin-top:2px}.timer:empty{margin:0}' +
    '.langrow{margin-top:12px;display:flex;justify-content:center}' +
    '.langsel{display:inline-flex;align-items:center;gap:6px;height:36px;padding:0 6px 0 12px;border:1px solid var(--vai-line);border-radius:999px;background:var(--vai-white);color:var(--vai-ink)}' +
    '.langsel svg{width:16px;height:16px;color:var(--vai-teal)}' +
    '.langsel select{border:0;background:transparent;height:34px;padding:0 4px;font-size:14px;font-weight:600;appearance:auto;cursor:pointer}' +
    '.langsel select:focus{outline:none}.langsel:focus-within{outline:3px solid var(--vai-gold);outline-offset:2px}' +
    // Caption, transcript, cards
    '.caption{margin:12px 0 2px;padding:12px 14px;border-radius:16px;background:var(--vai-surface);font-size:14.5px;line-height:1.5;text-align:left}' +
    '.caption .you{color:var(--vai-muted);font-size:13px;margin-bottom:4px}' +
    '.transcript{margin:10px 0 0;padding:10px 12px;border:1px solid var(--vai-line);border-radius:16px;max-height:200px;overflow:auto;font-size:13.5px;line-height:1.45;text-align:left}' +
    '.transcript p{margin:0 0 8px}.transcript b{font-weight:650;color:var(--vai-teal)}' +
    '.cards{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}' +
    '.card{display:inline-flex;align-items:center;gap:8px;min-height:40px;padding:8px 12px;border-radius:12px;border:1px solid rgba(52,108,115,.22);background:var(--vai-white);color:var(--vai-teal);font-weight:600;font-size:14px;text-decoration:none;transition:background .2s,border-color .2s}' +
    '.card:hover{background:var(--vai-surface);border-color:var(--vai-teal)}' +
    '.card svg{width:16px;height:16px;flex:none}' +
    '.sources{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}' +
    '.src{font-size:12px;color:var(--vai-muted);text-decoration:none;border-bottom:1px dotted currentColor}' +
    '.src:hover{color:var(--vai-teal)}' +
    // Suggestions
    '.sugs{display:flex;flex-direction:column;gap:8px;margin:8px 0 4px}' +
    '.sugs-label{font-size:12px;font-weight:600;color:var(--vai-muted);text-transform:uppercase;letter-spacing:.06em;margin:14px 0 0}' +
    '.sug{display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;text-align:left;padding:12px 14px;border-radius:14px;border:1px solid rgba(142,166,55,.28);background:var(--vai-surface);color:var(--vai-ink);font-size:14.5px;line-height:1.35;transition:border-color .2s,transform .2s var(--vai-ease),background .2s}' +
    '.sug:hover{border-color:var(--vai-olive);transform:translateX(2px)}' +
    '.sug svg{width:18px;height:18px;color:var(--vai-teal);flex:none}' +
    // Footer actions
    '.foot{padding:10px 20px 16px;border-top:1px solid var(--vai-line);background:var(--vai-white)}' +
    '.primary{display:flex;align-items:center;justify-content:center;gap:10px;width:100%;height:52px;border:0;border-radius:999px;background:var(--vai-g-primary);background-size:140% 100%;background-position:0 0;color:#fff;font-size:18.7px;font-weight:700;letter-spacing:.005em;box-shadow:0 6px 18px rgba(52,108,115,.24);transition:background-position .35s var(--vai-ease),transform .2s var(--vai-ease),box-shadow .2s}' +
    '.primary:hover{background-position:100% 0;transform:translateY(-1px);box-shadow:0 10px 24px rgba(52,108,115,.3)}' +
    '.primary svg{width:22px;height:22px}' +
    '.primary:disabled{opacity:.55;cursor:not-allowed;transform:none}' +
    '.controls{display:flex;align-items:center;justify-content:space-between;gap:8px}' +
    '.ctl{display:flex;flex-direction:column;align-items:center;gap:4px;min-width:64px;padding:6px 4px;border:0;background:transparent;border-radius:14px;font-size:12px;font-weight:600;color:var(--vai-ink)}' +
    '.ctl .ic{width:44px;height:44px;border-radius:50%;display:grid;place-items:center;background:var(--vai-surface);border:1px solid rgba(142,166,55,.3);transition:background .2s}' +
    '.ctl:hover .ic{background:#EBF0DA}' +
    '.ctl[aria-pressed="true"] .ic{background:var(--vai-ink);color:#fff;border-color:var(--vai-ink)}' +
    '.ctl.end .ic{background:var(--vai-ink);color:#fff;border-color:var(--vai-ink)}' +
    '.ctl svg{width:20px;height:20px}' +
    '.ctl select{position:absolute;inset:0;opacity:0;cursor:pointer}' +
    '.ctl.langctl{position:relative}' +
    '.links{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px 12px;margin-top:10px;font-size:13px}' +
    '.linkbtn{border:0;background:none;padding:4px 0;color:var(--vai-teal);font-weight:600;text-decoration:underline;text-underline-offset:3px}' +
    '.switch{display:inline-flex;align-items:center;gap:8px;border:0;background:none;padding:4px 0;color:var(--vai-ink);font-size:13px}' +
    '.switch .tr{width:32px;height:18px;border-radius:999px;background:#D5D9CC;position:relative;transition:background .2s}' +
    '.switch .tr::after{content:"";position:absolute;top:2px;left:2px;width:14px;height:14px;border-radius:50%;background:#fff;transition:transform .2s}' +
    '.switch[aria-checked="true"] .tr{background:var(--vai-teal)}.switch[aria-checked="true"] .tr::after{transform:translateX(14px)}' +
    '.textform{display:flex;gap:8px;margin-top:10px}' +
    '.textform input{flex:1;min-width:0;height:46px;padding:0 14px;border-radius:999px;border:1px solid rgba(52,108,115,.3);background:#fff;font-size:15px}' +
    '.textform input:focus{outline:3px solid var(--vai-gold);outline-offset:1px}' +
    '.textform button{width:46px;height:46px;border-radius:50%;border:0;background:var(--vai-g-primary);color:#fff;display:grid;place-items:center}' +
    '.textform button svg{width:20px;height:20px}' +
    '.errbox{margin-top:12px;padding:12px 14px;border-radius:14px;background:#FDECEC;color:#6B1414;font-size:14px;line-height:1.45;text-align:left}' +
    '.errbox .row{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap}' +
    '.pillbtn{height:38px;padding:0 14px;border-radius:999px;border:1px solid rgba(34,34,34,.18);background:#fff;font-weight:600;font-size:14px}' +
    '.pillbtn.dark{background:var(--vai-ink);color:#fff;border-color:var(--vai-ink)}' +
    '.preview{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin-top:10px}' +
    '.preview button{font-size:11.5px;padding:4px 8px;border-radius:8px;border:1px dashed #B7891A;background:#FFF9E6}' +
    '.debug{margin-top:8px;font:11px/1.4 ui-monospace,Menlo,monospace;color:var(--vai-muted);text-align:left;white-space:pre-wrap}' +
    '.toast{position:absolute;left:50%;top:62px;transform:translateX(-50%);background:var(--vai-ink);color:#fff;font-size:13px;padding:7px 12px;border-radius:999px;opacity:0;transition:opacity .2s;pointer-events:none;white-space:nowrap}' +
    '.toast.show{opacity:1}' +
    // Mobile bottom sheet
    '@media (max-width:640px){' +
    '.fab{right:16px;bottom:calc(var(--vai-bottom-m,16px) + env(safe-area-inset-bottom));height:48px;padding:0 16px 0 12px;font-size:14px}' +
    '.panel{left:0;right:0;bottom:0;width:100%;max-height:80vh;border-radius:24px 24px 0 0;transform:translateY(24px);transform-origin:bottom center;padding-bottom:env(safe-area-inset-bottom)}' +
    '.panel.active{max-height:92vh}' +
    '.grab{display:block;width:40px;height:4px;border-radius:4px;background:#D5D9CC;margin:8px auto 0}' +
    '.orb{width:128px;height:128px}h2{font-size:23px}' +
    '.panel.peek .body,.panel.peek .foot{display:none}' +
    '}' +
    '.panel.peek header{cursor:pointer}';

  // ---------------------------------------------------------------------------
  // Utilities
  // ---------------------------------------------------------------------------
  function h(html) {
    var t = document.createElement('template');
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function isAllowedUrl(u) {
    try {
      var url = new URL(u);
      return url.protocol === 'https:' && ALLOWED_HOSTS.indexOf(url.hostname) >= 0;
    } catch (e) {
      return false;
    }
  }
  function fmtTime(s) {
    s = Math.max(0, Math.ceil(s));
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }
  function cleanForSpeech(t) {
    return String(t || '').replace(/https?:\/\/\S+/g, '').replace(/[*_#`>|~]/g, '').replace(/\s{2,}/g, ' ').trim();
  }

  // ---------------------------------------------------------------------------
  // Analytics: privacy-preserving counters, never conversation content
  // ---------------------------------------------------------------------------
  var aQueue = [];
  var aTimer = null;
  function track(name, props) {
    var ev = Object.assign({ name: name }, props || {});
    aQueue.push(ev);
    try {
      window.dispatchEvent(new CustomEvent('voiceaiguide:analytics', { detail: ev }));
    } catch (e) {}
    if (!aTimer) aTimer = setTimeout(flushAnalytics, 3000);
  }
  function flushAnalytics() {
    aTimer = null;
    if (!aQueue.length) return;
    var batch = aQueue.splice(0, 20);
    var body = JSON.stringify(batch);
    try {
      if (navigator.sendBeacon && navigator.sendBeacon(OPTS.api + '/api/analytics', new Blob([body], { type: 'text/plain' }))) return;
    } catch (e) {}
    fetch(OPTS.api + '/api/analytics', { method: 'POST', body: body, headers: { 'Content-Type': 'text/plain' }, keepalive: true, mode: 'cors', credentials: 'omit' }).catch(function () {});
  }
  window.addEventListener('pagehide', flushAnalytics);

  // ---------------------------------------------------------------------------
  // Audio engine: mic capture + VAD, gapless playback, live levels
  // ---------------------------------------------------------------------------
  var WORKLET_SRC =
    'class C extends AudioWorkletProcessor{constructor(){super();this.b=new Float32Array(1024);this.i=0}' +
    'process(inp){var c=inp[0]&&inp[0][0];if(c){for(var k=0;k<c.length;k++){this.b[this.i++]=c[k];if(this.i===1024){this.port.postMessage(this.b.slice(0));this.i=0}}}return true}}' +
    'registerProcessor("vai-capture",C);';

  function AudioEngine(hooks) {
    this.hooks = hooks;
    this.ctx = null;
    this.stream = null;
    this.sources = [];
    this.nextTime = 0;
    this.muted = false;
    this.resetVad();
  }
  AudioEngine.prototype.ensureCtx = function () {
    if (!this.ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.out = this.ctx.createGain();
      this.outAnalyser = this.ctx.createAnalyser();
      this.outAnalyser.fftSize = 256;
      this.outAnalyser.smoothingTimeConstant = 0.6;
      this.out.connect(this.outAnalyser);
      this.outAnalyser.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  };
  AudioEngine.prototype.resetVad = function () {
    this.noise = 0.004;
    this.inSpeech = false;
    this.speechRun = 0;
    this.silence = 0;
    this.utterMs = 0;
    this.voicedMs = 0;
    this.utter = [];
    this.preroll = [];
    this.prerollMs = 0;
  };
  AudioEngine.prototype.micActive = function () {
    return !!this.stream;
  };
  AudioEngine.prototype.startMic = function () {
    var self = this;
    if (this.stream) return Promise.resolve();
    var ctx = this.ensureCtx();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      return Promise.reject(Object.assign(new Error('Microphone not supported'), { code: 'mic_unsupported' }));
    }
    return navigator.mediaDevices
      .getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } })
      .then(function (stream) {
        self.stream = stream;
        self.src = ctx.createMediaStreamSource(stream);
        self.micAnalyser = ctx.createAnalyser();
        self.micAnalyser.fftSize = 256;
        self.micAnalyser.smoothingTimeConstant = 0.55;
        self.src.connect(self.micAnalyser);
        self.sink = ctx.createGain();
        self.sink.gain.value = 0;
        self.sink.connect(ctx.destination);
        self.resetVad();
        var onFrame = function (f) { self.onFrame(f); };
        var useWorklet = ctx.audioWorklet && window.AudioWorkletNode;
        var p = useWorklet
          ? ctx.audioWorklet
              .addModule(URL.createObjectURL(new Blob([WORKLET_SRC], { type: 'application/javascript' })))
              .then(function () {
                self.node = new AudioWorkletNode(ctx, 'vai-capture');
                self.node.port.onmessage = function (e) { onFrame(e.data); };
              })
          : Promise.reject(new Error('no worklet'));
        return p
          .catch(function () {
            // Fallback for strict CSP (blob: blocked) or older browsers
            self.node = ctx.createScriptProcessor(1024, 1, 1);
            self.node.onaudioprocess = function (e) { onFrame(new Float32Array(e.inputBuffer.getChannelData(0))); };
          })
          .then(function () {
            self.src.connect(self.node);
            self.node.connect(self.sink);
          });
      });
  };
  AudioEngine.prototype.stopMic = function () {
    if (this.stream) this.stream.getTracks().forEach(function (t) { t.stop(); });
    try { this.src && this.src.disconnect(); } catch (e) {}
    try { this.node && this.node.disconnect(); } catch (e) {}
    try { this.sink && this.sink.disconnect(); } catch (e) {}
    this.stream = this.src = this.node = this.sink = this.micAnalyser = null;
    this.resetVad();
  };
  AudioEngine.prototype.setMuted = function (m) {
    this.muted = m;
    if (this.stream) this.stream.getAudioTracks().forEach(function (t) { t.enabled = !m; });
    this.resetVad();
  };
  AudioEngine.prototype.toPcm16k = function (f) {
    var ratio = this.ctx.sampleRate / 16000;
    var n = Math.floor(f.length / ratio);
    var out = new Int16Array(n);
    for (var i = 0; i < n; i++) {
      var a = Math.floor(i * ratio), b = Math.min(f.length, Math.floor((i + 1) * ratio)), s = 0;
      for (var j = a; j < b; j++) s += f[j];
      var v = s / Math.max(1, b - a);
      out[i] = v < 0 ? Math.max(-1, v) * 0x8000 : Math.min(1, v) * 0x7fff;
    }
    return out;
  };
  // Energy-based VAD with an adaptive noise floor. During playback the
  // threshold rises so the assistant's own voice (after echo cancellation)
  // does not trigger barge-in.
  AudioEngine.prototype.onFrame = function (f) {
    if (this.muted || !this.ctx) return;
    var ms = (f.length / this.ctx.sampleRate) * 1000;
    var sum = 0;
    for (var i = 0; i < f.length; i++) sum += f[i] * f[i];
    var rms = Math.sqrt(sum / f.length);
    var pcm = this.toPcm16k(f);
    var playing = this.isPlaying();
    var thr = Math.max(playing ? 0.03 : 0.011, this.noise * (playing ? 4.5 : 2.6));
    var speech = rms > thr;
    if (!this.inSpeech) {
      if (!speech) this.noise = Math.min(0.05, this.noise * 0.96 + rms * 0.04);
      this.speechRun = speech ? this.speechRun + ms : 0;
      this.preroll.push(pcm);
      this.prerollMs += ms;
      while (this.prerollMs > 400 && this.preroll.length > 1) {
        this.preroll.shift();
        this.prerollMs -= ms;
      }
      if (this.speechRun >= (playing ? 220 : 110)) {
        this.inSpeech = true;
        this.utter = this.preroll.slice();
        this.utterMs = this.prerollMs;
        this.voicedMs = this.speechRun;
        this.silence = 0;
        this.preroll = [];
        this.prerollMs = 0;
        this.hooks.onSpeechStart();
      }
      return;
    }
    this.utter.push(pcm);
    this.utterMs += ms;
    if (speech) { this.silence = 0; this.voicedMs += ms; } else this.silence += ms;
    if (this.silence >= 650 || this.utterMs > 25000) {
      var speechEnd = now() - this.silence;
      var voiced = this.voicedMs;
      var chunks = this.utter;
      this.inSpeech = false;
      this.utter = [];
      this.speechRun = 0;
      if (voiced < 280) { this.hooks.onSpeechCancel(); return; }
      this.hooks.onUtterance(encodeWav(chunks), voiced, speechEnd);
    }
  };
  AudioEngine.prototype.isPlaying = function () {
    return !!this.ctx && this.sources.length > 0 && this.ctx.currentTime < this.nextTime + 0.05;
  };
  AudioEngine.prototype.decode = function (ab) {
    var ctx = this.ensureCtx();
    return new Promise(function (res, rej) {
      var p = ctx.decodeAudioData(ab, res, rej);
      if (p && p.then) p.then(res, rej);
    });
  };
  AudioEngine.prototype.schedule = function (buf) {
    var ctx = this.ctx;
    var src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(this.out);
    var at = Math.max(ctx.currentTime + 0.02, this.nextTime);
    src.start(at);
    this.nextTime = at + buf.duration;
    var self = this;
    this.sources.push(src);
    src.onended = function () {
      self.sources = self.sources.filter(function (s) { return s !== src; });
    };
    return { startInMs: (at - ctx.currentTime) * 1000, endInMs: (this.nextTime - ctx.currentTime) * 1000 };
  };
  AudioEngine.prototype.stopPlayback = function () {
    this.sources.forEach(function (s) { try { s.stop(); } catch (e) {} });
    this.sources = [];
    this.nextTime = 0;
  };
  AudioEngine.prototype.levels = function (which) {
    var an = which === 'out' ? this.outAnalyser : this.micAnalyser;
    if (!an) return null;
    var d = new Uint8Array(an.frequencyBinCount);
    an.getByteFrequencyData(d);
    // 5 voice-band buckets (~150 Hz to ~4 kHz)
    var edges = [2, 4, 7, 11, 17, 26];
    var out = [];
    for (var b = 0; b < 5; b++) {
      var s = 0, c = 0;
      for (var i = edges[b]; i < edges[b + 1]; i++) { s += d[i]; c++; }
      out.push(Math.min(1, s / c / 200));
    }
    return out;
  };
  AudioEngine.prototype.close = function () {
    this.stopMic();
    this.stopPlayback();
  };

  function encodeWav(chunks) {
    var len = 0;
    chunks.forEach(function (c) { len += c.length; });
    var buf = new ArrayBuffer(44 + len * 2);
    var v = new DataView(buf);
    var w = function (o, s) { for (var i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    w(0, 'RIFF'); v.setUint32(4, 36 + len * 2, true); w(8, 'WAVE'); w(12, 'fmt ');
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, 16000, true); v.setUint32(28, 32000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
    w(36, 'data'); v.setUint32(40, len * 2, true);
    var off = 44;
    chunks.forEach(function (c) { for (var i = 0; i < c.length; i++, off += 2) v.setInt16(off, c[i], true); });
    return new Blob([buf], { type: 'audio/wav' });
  }

  // Splits streamed text into speakable segments, emitting the first one early.
  function Segmenter(onSeg) {
    this.buf = '';
    this.first = true;
    this.onSeg = onSeg;
  }
  Segmenter.prototype.push = function (t) {
    this.buf += t;
    var m;
    while ((m = /[.!?।॥](["')\]]*)\s/.exec(this.buf))) {
      var end = m.index + m[0].length;
      this.emit(this.buf.slice(0, end));
      this.buf = this.buf.slice(end);
    }
    if (this.first && this.buf.length > 70) {
      var i = Math.max(this.buf.lastIndexOf(', '), this.buf.lastIndexOf('; '), this.buf.lastIndexOf(': '));
      if (i > 28) { this.emit(this.buf.slice(0, i + 1)); this.buf = this.buf.slice(i + 1); }
    }
    if (this.buf.length > 240) {
      var j = this.buf.lastIndexOf(' ', 220);
      if (j > 40) { this.emit(this.buf.slice(0, j)); this.buf = this.buf.slice(j); }
    }
  };
  Segmenter.prototype.emit = function (s) {
    s = s.trim();
    if (s) { this.first = false; this.onSeg(s); }
  };
  Segmenter.prototype.flush = function () {
    this.emit(this.buf);
    this.buf = '';
  };

  // ---------------------------------------------------------------------------
  // The assistant
  // ---------------------------------------------------------------------------
  var STATUS_TEXT = {
    idle: "Let's talk.",
    connecting: 'Connecting…',
    listening: 'Listening to you…',
    thinking: 'One moment…',
    speaking: 'Speaking…',
    muted: 'Microphone off',
    error: 'Something went wrong',
  };

  var ERROR_TEXT = {
    development_mode: 'Development mode: the Sarvam API key is not configured on the server, so live voice is disabled.',
    credits_exhausted: 'Voice conversations are paused right now. You can keep exploring the site or email the team.',
    budget_exhausted: 'Voice conversations are paused for this month. You can keep exploring the site or email the team.',
    disabled: 'Voice conversations are paused right now. You can keep exploring the site or email the team.',
    rate_limited: 'You have started several conversations recently. Please try again a little later.',
    busy: 'The guide is busy with other visitors. Please try again in a minute.',
    provider_busy: 'The voice service is busy. Please try again.',
    mic_denied: 'Microphone access is blocked. Allow it in your browser settings, or type your question instead.',
    mic_unsupported: 'This browser cannot use the microphone here. You can type your question instead.',
    network: 'Connection problem. Check your network and try again.',
    session_expired: 'This conversation reached its time limit. You can start a new one.',
    turn_limit: 'This conversation reached its limit. You can start a new one.',
  };
  var PAUSED_CODES = { credits_exhausted: 1, budget_exhausted: 1, disabled: 1, development_mode: 1 };

  function Guide() {
    this.lang = LANG_NAME[OPTS.lang] ? OPTS.lang : 'en-IN';
    this.section = 'home';
    this.contextSection = null;
    this.status = 'idle';
    this.session = null;
    this.messages = [];
    this.transcriptOn = false;
    this.textMode = false;
    this.muted = false;
    this.gen = 0;
    this.chain = Promise.resolve();
    this.health = null;
    this.followups = null;
    this.carry = '';
    this.paused = false;
    this.lastOpener = null;
    var self = this;
    this.audio = new AudioEngine({
      onSpeechStart: function () { self.onSpeechStart(); },
      onSpeechCancel: function () { self.onSpeechCancel(); },
      onUtterance: function (wav, ms, end) { self.onUtterance(wav, ms, end); },
    });
  }

  Guide.prototype.mount = function () {
    var host = document.createElement('div');
    host.id = 'voice-ai-guide';
    host.style.cssText = '--vai-bottom:' + OPTS.bottomOffset + 'px;--vai-bottom-m:' + OPTS.mobileBottomOffset + 'px';
    document.body.appendChild(host);
    var root = host.attachShadow({ mode: 'open' });
    this.root = root;
    root.appendChild(h('<style>' + CSS + '</style>'));

    var langOptions = LANGS.map(function (l) { return '<option value="' + l[0] + '">' + l[1] + '</option>'; }).join('');

    this.fab = h(
      '<button class="fab" type="button" aria-haspopup="dialog" aria-expanded="false" aria-controls="vai-panel">' +
        waveIcon('animate') + '<span class="fab-label">Talk to Voice AI</span><span class="dot" hidden></span></button>'
    );
    if (!OPTS.floating) this.fab.hidden = true;

    this.panel = h(
      '<section class="panel" id="vai-panel" tabindex="-1" role="dialog" aria-modal="false" aria-labelledby="vai-title" data-state="idle">' +
        '<div class="grab" aria-hidden="true"></div>' +
        '<header>' +
        '<div class="logo">' + waveIcon() + '</div>' +
        '<div class="titles"><div class="title" id="vai-title">Voice AI Guide</div><div class="by">by EkStep</div></div>' +
        '<span class="live" hidden><i></i>Mic on</span>' +
        '<button class="iconbtn btn-min" type="button" aria-label="Minimise">' + ICON.min + '</button>' +
        '<button class="iconbtn btn-close" type="button" aria-label="Close and end conversation">' + ICON.close + '</button>' +
        '</header>' +
        '<div class="toast" role="status" aria-live="polite"></div>' +
        '<div class="body">' +
        '<div class="banner dev" hidden></div>' +
        '<div class="stage">' +
        '<div class="orb">' + ORB_SVG + '</div>' +
        '<h2 class="heading">Let\'s talk.</h2>' +
        '<p class="sub">Discover what Voice AI makes possible.</p>' +
        '<div class="status" role="status" aria-live="polite"></div>' +
        '<div class="timer" aria-live="off"></div>' +
        '<div class="langrow"><label class="langsel">' + ICON.globe + '<span class="sr">Conversation language</span><select class="lang">' + langOptions + '</select></label></div>' +
        '<div class="preview" hidden></div>' +
        '</div>' +
        '<div class="errbox" role="alert" hidden></div>' +
        '<div class="caption" hidden aria-live="polite"></div>' +
        '<div class="cards" hidden></div>' +
        '<div class="sources" hidden></div>' +
        '<div class="transcript" hidden aria-label="Conversation transcript"></div>' +
        '<p class="sugs-label">Try asking</p>' +
        '<div class="sugs"></div>' +
        '<div class="debug" hidden></div>' +
        '</div>' +
        '<div class="foot">' +
        '<button class="primary" type="button">' + ICON.mic + '<span>Start conversation</span></button>' +
        '<div class="controls" hidden>' +
        '<button class="ctl ctl-mute" type="button" aria-pressed="false"><span class="ic">' + ICON.mic + '</span><span class="l">Mute</span></button>' +
        '<label class="ctl langctl"><span class="ic">' + ICON.globe + '</span><span class="l lang-short">EN</span><select class="lang2" aria-label="Switch language">' + langOptions + '</select></label>' +
        '<button class="ctl ctl-trans" type="button" aria-pressed="false"><span class="ic">' + ICON.text + '</span><span class="l">Transcript</span></button>' +
        '<button class="ctl end ctl-end" type="button"><span class="ic">' + ICON.end + '</span><span class="l">End</span></button>' +
        '</div>' +
        '<form class="textform" hidden><label class="sr" for="vai-input">Type your question</label><input id="vai-input" type="text" autocomplete="off" maxlength="500" placeholder="Type your question…"><button type="submit" aria-label="Send">' + ICON.send + '</button></form>' +
        '<div class="links">' +
        '<button class="linkbtn btn-text" type="button">Prefer typing? Use text instead</button>' +
        '<button class="switch btn-ts" type="button" role="switch" aria-checked="false"><span class="tr"></span>Live transcript</button>' +
        '</div>' +
        '</div>' +
        '</section>'
    );
    root.appendChild(this.fab);
    root.appendChild(this.panel);

    var q = this.q = function (s) { return root.querySelector(s); };
    this.el = {
      orb: q('.orb'), bars: root.querySelectorAll('.orb .bar'), rings: q('.orb .rings'), status: q('.status'), timer: q('.timer'),
      heading: q('.heading'), sub: q('.sub'), lang: q('.lang'), lang2: q('.lang2'), langShort: q('.lang-short'), sugs: q('.sugs'),
      sugsLabel: q('.sugs-label'), primary: q('.primary'), controls: q('.controls'), mute: q('.ctl-mute'), trans: q('.ctl-trans'),
      end: q('.ctl-end'), textform: q('.textform'), input: q('#vai-input'), btnText: q('.btn-text'), btnTs: q('.btn-ts'),
      caption: q('.caption'), cards: q('.cards'), sources: q('.sources'), transcript: q('.transcript'), err: q('.errbox'),
      dev: q('.banner.dev'), live: q('.live'), toast: q('.toast'), preview: q('.preview'), debug: q('.debug'), body: q('.body'),
      fabLabel: this.fab.querySelector('.fab-label'), fabDot: this.fab.querySelector('.dot'),
    };
    this.el.lang.value = this.lang;
    this.el.lang2.value = this.lang;
    this.el.langShort.textContent = this.lang.slice(0, 2).toUpperCase();
    this.bind();
    this.renderSuggestions();
    this.setStatus('idle');
    this.observeSections();
    if (OPTS.preview) this.setupPreview();
    if (OPTS.debug) this.el.debug.hidden = false;
  };

  Guide.prototype.bind = function () {
    var self = this, e = this.el;
    this.fab.addEventListener('click', function () {
      if (self.panel.classList.contains('open') && !self.panel.classList.contains('peek')) self.minimise();
      else self.open({ placement: 'floating' });
    });
    this.q('.btn-min').addEventListener('click', function () { self.minimise(); });
    this.q('.btn-close').addEventListener('click', function () { self.close(); });
    this.q('header').addEventListener('click', function (ev) {
      if (self.panel.classList.contains('peek') && !ev.target.closest('button')) self.panel.classList.remove('peek');
    });
    e.primary.addEventListener('click', function () { self.onPrimary(); });
    e.lang.addEventListener('change', function () { self.setLang(e.lang.value, 'selector'); });
    e.lang2.addEventListener('change', function () { self.setLang(e.lang2.value, 'controls'); });
    e.mute.addEventListener('click', function () { self.toggleMute(); });
    e.trans.addEventListener('click', function () { self.toggleTranscript(); });
    e.btnTs.addEventListener('click', function () { self.toggleTranscript(); });
    e.end.addEventListener('click', function () { self.endConversation('user'); });
    e.btnText.addEventListener('click', function () { self.toggleTextMode(); });
    e.textform.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var v = e.input.value.trim();
      if (!v) return;
      e.input.value = '';
      self.askFromUser(v, 'typed');
    });
    this.panel.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') { ev.stopPropagation(); self.minimise(); }
    });
    // Release the microphone if the page is hidden for long (tab switched)
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && self.audio.micActive()) {
        self.hiddenTimer = setTimeout(function () { self.pauseMic('Paused while the tab was in the background'); }, 30000);
      } else clearTimeout(self.hiddenTimer);
    });
  };

  // ----- panel visibility -----
  Guide.prototype.open = function (opts) {
    opts = opts || {};
    this.lastOpener = document.activeElement;
    track('cta_click', { placement: opts.placement || 'custom', section: this.section });
    if (opts.context && NUDGES[opts.context]) {
      this.contextSection = opts.context;
      this.renderSuggestions();
    }
    var wasOpen = this.panel.classList.contains('open');
    this.panel.classList.add('open');
    this.panel.classList.remove('peek');
    this.fab.setAttribute('aria-expanded', 'true');
    if (isMobile()) this.fab.classList.add('hide');
    if (!wasOpen) track('panel_open', { placement: opts.placement || 'custom' });
    this.checkHealth();
    var self = this;
    setTimeout(function () {
      // Focus the dialog itself so screen readers announce it; Tab reaches the controls.
      if (self.textMode) self.el.input.focus();
      else self.panel.focus({ preventScroll: true });
    }, 60);
    this.updateFab();
  };

  Guide.prototype.minimise = function () {
    if (!this.panel.classList.contains('open')) return;
    this.panel.classList.remove('open', 'peek');
    this.fab.setAttribute('aria-expanded', 'false');
    this.fab.classList.remove('hide');
    if (this.session && this.audio.micActive()) this.pauseMic('Conversation paused');
    else this.stopSpeaking();
    track('panel_minimise', {});
    this.updateFab();
    if (this.lastOpener && this.lastOpener.focus) try { this.lastOpener.focus({ preventScroll: true }); } catch (e) {}
  };

  Guide.prototype.close = function () {
    this.endConversation('closed');
    this.panel.classList.remove('open', 'peek');
    this.fab.setAttribute('aria-expanded', 'false');
    this.fab.classList.remove('hide');
    this.contextSection = null;
    this.renderSuggestions();
    track('panel_close', {});
    this.updateFab();
    if (this.lastOpener && this.lastOpener.focus) try { this.lastOpener.focus({ preventScroll: true }); } catch (e) {}
  };

  Guide.prototype.updateFab = function () {
    var micOn = this.audio.micActive() && !this.muted;
    this.el.fabDot.hidden = !micOn;
    this.el.live.hidden = !micOn;
    var label = this.paused && this.session ? 'Resume conversation' : 'Talk to Voice AI';
    this.el.fabLabel.textContent = label;
    this.fab.setAttribute('aria-label', micOn ? label + ' (microphone on)' : label);
  };

  // ----- health / dev mode -----
  Guide.prototype.checkHealth = function () {
    var self = this;
    if (this.health) return Promise.resolve(this.health);
    return fetch(OPTS.api + '/api/health', { mode: 'cors', credentials: 'omit' })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        self.health = j;
        if (j.mode === 'development') {
          self.el.dev.hidden = false;
          self.el.dev.innerHTML = '<b>Development mode.</b> The voice service is not connected (no Sarvam API key on the server). Nothing you see here is a live voice response.';
          self.el.primary.disabled = true;
        } else if (j.mode === 'paused') {
          self.showError('disabled');
        }
        return j;
      })
      .catch(function () {
        self.health = null;
      });
  };

  // ----- API -----
  Guide.prototype.api = function (path, o) {
    o = o || {};
    var self = this;
    var headers = Object.assign({}, o.headers || {});
    if (this.session && this.session.token) headers.Authorization = 'Bearer ' + this.session.token;
    var body = o.body;
    if (body && !(body instanceof Blob) && typeof body !== 'string') {
      headers['Content-Type'] = 'application/json';
      body = JSON.stringify(body);
    }
    var attempt = function (n) {
      return fetch(OPTS.api + path, { method: o.method || 'POST', headers: headers, body: body, signal: o.signal, mode: 'cors', credentials: 'omit', keepalive: !!o.keepalive })
        .catch(function (err) {
          if (err && err.name === 'AbortError') throw err;
          if (n < 1 && !o.noRetry) return new Promise(function (r) { setTimeout(r, 400); }).then(function () { return attempt(n + 1); });
          throw Object.assign(new Error('network'), { code: 'network' });
        })
        .then(function (r) {
          if (r.ok) return o.raw ? r : r.json();
          return r.json().catch(function () { return {}; }).then(function (j) {
            var code = j.error || 'http_' + r.status;
            if (code === 'session_expired' || code === 'no_session' || code === 'bad_session') self.sessionExpired();
            throw Object.assign(new Error(j.message || 'Request failed'), { code: code, status: r.status });
          });
        });
    };
    return attempt(0);
  };

  Guide.prototype.ensureSession = function () {
    var self = this;
    if (this.session && this.session.expiresAt > Date.now() + 5000) return Promise.resolve(this.session);
    this.setStatus('connecting');
    return this.api('/api/session', { body: { lang: this.lang }, noRetry: false }).then(function (s) {
      self.session = Object.assign({}, s, { startedAt: Date.now() });
      self.greeted = false;
      self.messages = [];
      self.startTimers();
      track('conversation_start', { lang: self.lang, section: self.section });
      return self.session;
    });
  };

  // ----- timers: 5-minute cap, inactivity -----
  Guide.prototype.startTimers = function () {
    var self = this;
    clearInterval(this.tick);
    this.lastActivity = Date.now();
    this.nudged = false;
    this.tick = setInterval(function () {
      if (!self.session) return clearInterval(self.tick);
      var left = (self.session.startedAt + self.session.maxSeconds * 1000 - Date.now()) / 1000;
      self.el.timer.textContent = left <= 60 ? fmtTime(left) + ' left in this conversation' : '';
      if (left <= 0) {
        track('session_limit', {});
        self.endConversation('limit');
        self.showError('session_expired');
        return;
      }
      if (self.paused || self.status === 'speaking' || self.status === 'thinking') { self.lastActivity = Date.now(); return; }
      var idle = (Date.now() - self.lastActivity) / 1000;
      var limit = self.session.inactivitySeconds || 60;
      if (idle > limit / 2 && !self.nudged) {
        self.nudged = true;
        self.toast('Still there? Ask me anything, or pick a suggestion.');
      }
      if (idle > limit) {
        self.endConversation('inactive');
        self.toast('Conversation ended after a quiet minute.');
      }
    }, 1000);
  };
  Guide.prototype.activity = function () {
    this.lastActivity = Date.now();
    this.nudged = false;
  };

  // ----- state -----
  Guide.prototype.setStatus = function (s, detail) {
    var prev = this.status;
    this.status = s;
    this.panel.dataset.state = s;
    var label = s === 'idle' && this.session ? (this.paused ? 'Paused' : 'Ready when you are') : STATUS_TEXT[s];
    if (s === 'listening' && !this.audio.micActive()) label = 'Tap below to reply by voice';
    var started = !!this.session;
    // Once a conversation starts the heading carries the state; the status line only adds detail.
    this.el.status.textContent = detail || (started ? (s === 'listening' && !this.audio.micActive() ? label : '') : s === 'idle' ? '' : label);
    this.el.heading.textContent = started ? (s === 'idle' ? (this.paused ? 'Paused' : "Let's talk.") : STATUS_TEXT[s]) : "Let's talk.";
    this.el.sub.hidden = started;
    this.panel.classList.toggle('active', started);
    var voiceOn = this.audio.micActive();
    this.el.primary.hidden = voiceOn && !this.paused;
    this.el.controls.hidden = !(voiceOn && !this.paused);
    this.el.btnTs.hidden = !this.el.controls.hidden; // the controls row has its own transcript button
    var lbl = this.el.primary.querySelector('span');
    lbl.textContent = this.paused && this.session ? 'Resume conversation' : started ? 'Reply by voice' : 'Start conversation';
    if (s !== 'error') this.el.err.hidden = true;
    if (s === 'listening' || s === 'speaking') this.startMeter();
    else this.stopMeter();
    if (prev !== s) this.emit('state', s);
    this.updateFab();
  };

  // Real audio levels only: microphone while listening, generated audio while speaking.
  Guide.prototype.startMeter = function () {
    if (this.raf) return;
    var self = this;
    var loop = function () {
      self.raf = requestAnimationFrame(loop);
      var src = self.status === 'speaking' ? 'out' : self.status === 'listening' ? 'mic' : null;
      var lv = src && !self.previewLevels ? self.audio.levels(src) : self.previewLevels ? self.previewLevels() : null;
      if (!lv) { self.resetMeter(); return; }
      var avg = 0;
      for (var i = 0; i < 5; i++) {
        var order = [3, 1, 0, 2, 4][i];
        var v = 0.22 + lv[order] * 0.95;
        self.el.bars[i].style.transform = 'scaleY(' + Math.min(1.2, v).toFixed(3) + ')';
        avg += lv[i];
      }
      if (!reducedMotion) self.el.rings.style.transform = 'scale(' + (1 + (avg / 5) * 0.12).toFixed(3) + ')';
    };
    loop();
  };
  Guide.prototype.stopMeter = function () {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = null;
    this.resetMeter();
  };
  Guide.prototype.resetMeter = function () {
    for (var i = 0; i < this.el.bars.length; i++) this.el.bars[i].style.transform = '';
    this.el.rings.style.transform = '';
  };

  // ----- primary flow -----
  Guide.prototype.onPrimary = function () {
    var self = this;
    this.audio.ensureCtx(); // created inside the click, so audio may play
    this.ensureSession()
      .then(function () {
        self.setStatus('connecting', 'Waiting for microphone permission…');
        return self.audio.startMic();
      })
      .then(function () {
        self.paused = false;
        self.muted = false;
        self.setMuteUi();
        self.activity();
        self.setStatus('listening');
        if (!self.greeted) {
          self.greeted = true;
          var g = self.session.greeting;
          self.messages.push({ role: 'assistant', content: g });
          self.addTranscript('Guide', g);
          self.showCaption(null, g);
          self.speakTurn([g], ++self.gen, null, null);
        }
      })
      .catch(function (err) {
        if (err && (err.name === 'NotAllowedError' || err.name === 'SecurityError')) {
          track('mic_denied', {});
          return self.showError('mic_denied');
        }
        if (err && err.name === 'NotFoundError') return self.showError('mic_unsupported');
        self.showError(err && err.code);
      });
  };

  Guide.prototype.pauseMic = function (why) {
    this.interrupt('pause');
    this.audio.stopMic();
    this.paused = true;
    this.setStatus('idle', why);
  };

  Guide.prototype.toggleMute = function () {
    this.muted = !this.muted;
    this.audio.setMuted(this.muted);
    this.setMuteUi();
    this.setStatus(this.muted ? 'muted' : 'listening');
  };
  Guide.prototype.setMuteUi = function () {
    this.el.mute.setAttribute('aria-pressed', String(this.muted));
    this.el.mute.querySelector('.ic').innerHTML = this.muted ? ICON.micOff : ICON.mic;
    this.el.mute.querySelector('.l').textContent = this.muted ? 'Unmute' : 'Mute';
    this.updateFab();
  };

  Guide.prototype.toggleTranscript = function () {
    this.transcriptOn = !this.transcriptOn;
    this.el.transcript.hidden = !this.transcriptOn || !this.el.transcript.childElementCount;
    this.el.trans.setAttribute('aria-pressed', String(this.transcriptOn));
    this.el.btnTs.setAttribute('aria-checked', String(this.transcriptOn));
  };

  Guide.prototype.toggleTextMode = function () {
    this.textMode = !this.textMode;
    this.el.textform.hidden = !this.textMode;
    this.el.btnText.textContent = this.textMode ? 'Prefer voice? Use your microphone' : 'Prefer typing? Use text instead';
    if (this.textMode) {
      track('text_mode', {});
      if (this.audio.micActive()) this.pauseMic('Text mode');
      this.el.input.focus();
    }
  };

  Guide.prototype.setLang = function (code, source) {
    if (!LANG_NAME[code] || code === this.lang) return;
    this.lang = code;
    this.el.lang.value = code;
    this.el.lang2.value = code;
    this.el.langShort.textContent = code.slice(0, 2).toUpperCase();
    track('language_select', { lang: code, mode: source || 'selector' });
    if (this.session) this.toast('Now speaking ' + LANG_NAME[code]);
  };

  // ----- voice pipeline -----
  Guide.prototype.onSpeechStart = function () {
    this.activity();
    if (this.status === 'speaking' || this.status === 'thinking') this.interrupt('barge-in');
    if (this.status !== 'listening') this.setStatus('listening');
  };
  Guide.prototype.onSpeechCancel = function () {};

  Guide.prototype.interrupt = function (why) {
    var t0 = now();
    var hadAudio = this.turnAudioStarted;
    this.gen++;
    if (this.turnAbort) this.turnAbort.abort();
    this.turnAbort = null;
    this.audio.stopPlayback();
    this.chain = Promise.resolve();
    if (this.status === 'thinking' && !hadAudio) {
      // The visitor kept talking: merge with what they said before.
      var last = this.messages[this.messages.length - 1];
      if (last && last.role === 'user') this.carry = this.messages.pop().content;
    } else if (this.partialReply) {
      this.messages.push({ role: 'assistant', content: this.partialReply + ' …' });
    }
    this.partialReply = '';
    if (why === 'barge-in') track('interruption', { outcome: 'stopped', ms: now() - t0 });
  };

  Guide.prototype.stopSpeaking = function () {
    if (this.status === 'speaking' || this.status === 'thinking') this.interrupt('stop');
  };

  Guide.prototype.onUtterance = function (wav, voicedMs, speechEnd) {
    var self = this;
    if (!this.session) return;
    this.activity();
    var gen = ++this.gen;
    var ac = new AbortController();
    this.turnAbort = ac;
    this.turnAudioStarted = false;
    this.setStatus('thinking');
    var tStt = now();
    this.api('/api/stt', { body: wav, headers: { 'Content-Type': 'audio/wav', 'X-VAI-Lang': this.lang }, signal: ac.signal })
      .then(function (r) {
        if (gen !== self.gen) return;
        self.timing = { stt: Math.round(now() - tStt) };
        var heard = (r.transcript || '').trim();
        if (heard && self.isNoise(heard)) {
          track('noise_ignored', {});
          heard = '';
        }
        var text = ((self.carry ? self.carry + ' ' : '') + heard).trim();
        self.carry = '';
        if (!text) {
          self.setStatus('listening', "Sorry, I didn't catch that.");
          return;
        }
        self.ask(text, { gen: gen, signal: ac.signal, t0: speechEnd, speak: true });
      })
      .catch(function (err) {
        if (err.name === 'AbortError' || gen !== self.gen) return;
        self.turnError(err);
      });
  };

  // Ignore filler sounds and the guide's own voice leaking back into the microphone.
  Guide.prototype.isNoise = function (t) {
    var clean = t.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
    if (clean.replace(/\s/g, '').length < 2) return true;
    if (/^(h+m+|u+m+|u+h+|a+h+|e+r+|o+h+|m+)( (h+m+|u+m+|u+h+|a+h+|m+))*$/.test(clean)) return true;
    var last = null;
    for (var i = this.messages.length - 1; i >= 0; i--) if (this.messages[i].role === 'assistant') { last = this.messages[i].content; break; }
    if (!last) return false;
    var words = clean.split(' ');
    if (words.length < 4) return false;
    var said = ' ' + last.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ') + ' ';
    var overlap = words.filter(function (w) { return said.indexOf(' ' + w + ' ') >= 0; }).length;
    return overlap / words.length >= 0.8; // mostly the guide's own words: echo
  };

  Guide.prototype.askFromUser = function (text, how) {
    var self = this;
    this.audio.ensureCtx();
    if (this.status === 'speaking' || this.status === 'thinking') this.interrupt('new-question');
    var speak = !this.textMode;
    this.ensureSession()
      .then(function () {
        var gen = ++self.gen;
        var ac = new AbortController();
        self.turnAbort = ac;
        self.turnAudioStarted = false;
        self.greeted = true; // a question replaces the greeting
        self.timing = {};
        self.ask(text, { gen: gen, signal: ac.signal, t0: now(), speak: speak, how: how });
      })
      .catch(function (err) { self.showError(err && err.code); });
  };

  Guide.prototype.ask = function (text, o) {
    var self = this;
    var gen = o.gen;
    this.activity();
    this.messages.push({ role: 'user', content: text });
    this.addTranscript('You', text);
    this.showCaption(text, '');
    this.clearCards();
    this.setStatus('thinking');
    var reply = '';
    this.partialReply = '';
    var segs = [];
    var tChat = now();
    var seg = new Segmenter(function (s) {
      segs.push(s);
      if (o.speak) self.enqueueTts(s, gen, o.signal, o.t0);
    });
    var actions = [], sources = [], followups = null, endAfter = null;
    return this.api('/api/chat', {
      raw: true,
      signal: o.signal,
      body: { messages: this.messages.slice(-12), lang: this.lang, section: this.currentSection(), mode: o.speak ? 'voice' : 'text' },
    })
      .then(function (res) {
        return readSse(res, function (ev, data) {
          if (gen !== self.gen) return;
          if (ev === 'meta') { sources = data.sources || []; followups = data.followups || null; }
          else if (ev === 'lang') self.setLang(data.code, 'voice');
          else if (ev === 'navigate') self.autoNavigate(data.action, gen);
          else if (ev === 'scope') track('off_topic', { category: data.category, lang: self.lang });
          else if (ev === 'end') endAfter = data.reason;
          else if (ev === 'delta') {
            if (!reply && self.timing) self.timing.firstToken = Math.round(now() - tChat);
            reply += data.text;
            self.partialReply = reply;
            self.showCaption(text, reply);
            seg.push(data.text);
          } else if (ev === 'actions') actions = data.actions || [];
          else if (ev === 'error') throw Object.assign(new Error(data.message), { code: data.error });
          else if (ev === 'done' && self.timing) self.timing.server = data;
        });
      })
      .then(function () {
        if (gen !== self.gen) return;
        seg.flush();
        reply = reply.trim();
        self.partialReply = '';
        if (reply) {
          self.messages.push({ role: 'assistant', content: reply });
          self.addTranscript('Guide', reply);
        }
        self.renderCards(actions, sources);
        if (followups && followups.length) { self.followups = followups; self.renderSuggestions(); }
        var after = function () {
          if (endAfter && gen === self.gen) {
            // The guide ended the conversation (repeated off-topic or abusive messages).
            self.endConversation('scope_' + endAfter);
            self.toast('Conversation ended');
            return;
          }
          self.finishTurn(gen);
        };
        if (!o.speak || !segs.length) return after();
        return self.chain.then(function () { return self.waitPlayback(gen); }).then(after);
      })
      .catch(function (err) {
        if (err.name === 'AbortError' || gen !== self.gen) return;
        self.turnError(err);
      });
  };

  Guide.prototype.enqueueTts = function (text, gen, signal, t0) {
    var self = this;
    var say = cleanForSpeech(text);
    if (!say) return;
    var tTts = now();
    var p = this.api('/api/tts', { raw: true, body: { text: say, lang: this.lang }, signal: signal })
      .then(function (r) { return r.arrayBuffer(); })
      .then(function (ab) { return self.audio.decode(ab); });
    p.catch(function () {}); // handled in chain
    this.chain = this.chain
      .then(function () { return p; })
      .then(function (buf) {
        if (gen !== self.gen) return;
        var t = self.audio.schedule(buf);
        if (!self.turnAudioStarted) {
          self.turnAudioStarted = true;
          var firstAudible = now() + t.startInMs - t0;
          if (self.timing) { self.timing.tts = Math.round(now() - tTts); self.timing.firstAudible = Math.round(firstAudible); }
          track('latency', { ms: firstAudible, lang: self.lang });
          self.renderDebug();
          setTimeout(function () { if (gen === self.gen) self.setStatus('speaking'); }, Math.max(0, t.startInMs));
        }
      })
      .catch(function (err) {
        if (err && err.name === 'AbortError') return;
        if (gen !== self.gen) return;
        self.toast('Audio unavailable, showing text instead');
        track('error', { code: (err && err.code) || 'tts_failed' });
      });
  };

  Guide.prototype.waitPlayback = function (gen) {
    var self = this;
    return new Promise(function (resolve) {
      var check = function () {
        if (gen !== self.gen || !self.audio.isPlaying()) return resolve();
        setTimeout(check, 120);
      };
      check();
    });
  };

  Guide.prototype.finishTurn = function (gen) {
    if (gen !== this.gen) return;
    this.turnAbort = null;
    this.activity();
    if (this.audio.micActive() && !this.paused) this.setStatus(this.muted ? 'muted' : 'listening');
    else this.setStatus('idle', this.textMode ? 'Ask another question' : 'Tap below to reply by voice');
    this.renderDebug();
  };

  Guide.prototype.speakTurn = function (texts, gen, signal, t0) {
    var self = this;
    this.turnAudioStarted = false;
    texts.forEach(function (t) { self.enqueueTts(t, gen, signal, t0 || now()); });
    return this.chain.then(function () { return self.waitPlayback(gen); }).then(function () { self.finishTurn(gen); });
  };

  Guide.prototype.turnError = function (err) {
    track('error', { code: (err && err.code) || 'unknown' });
    this.showError(err && err.code);
  };

  Guide.prototype.sessionExpired = function () {
    if (!this.session) return;
    this.endConversation('expired');
  };

  Guide.prototype.endConversation = function (reason) {
    var had = !!this.session;
    this.interrupt('end');
    this.audio.stopMic();
    clearInterval(this.tick);
    if (this.session) {
      var token = this.session.token;
      fetch(OPTS.api + '/api/end', { method: 'POST', headers: { Authorization: 'Bearer ' + token }, keepalive: true, mode: 'cors', credentials: 'omit' }).catch(function () {});
      var dur = (Date.now() - this.session.startedAt) / 1000;
      track(reason === 'user' || reason === 'closed' || reason === 'limit' ? 'conversation_complete' : 'conversation_abandon', { reason: reason, ms: dur * 1000, lang: this.lang });
    }
    this.session = null;
    this.paused = false;
    this.muted = false;
    this.messages = []; // nothing is retained after the conversation ends
    this.followups = null;
    this.carry = '';
    this.el.transcript.innerHTML = '';
    this.el.transcript.hidden = true;
    this.el.caption.hidden = true;
    this.el.timer.textContent = '';
    this.clearCards();
    this.setMuteUi();
    this.renderSuggestions();
    this.setStatus('idle', had && reason === 'user' ? 'Conversation ended. Start a new one anytime.' : '');
  };

  // ----- rendering -----
  Guide.prototype.showError = function (code) {
    var self = this;
    code = code || 'network';
    var msg = ERROR_TEXT[code] || 'Something went wrong. Please try again.';
    if (code === 'development_mode') {
      this.el.dev.hidden = false;
      this.el.dev.innerHTML = '<b>Development mode.</b> ' + esc(msg);
      this.el.primary.disabled = true;
      this.setStatus('idle');
      return;
    }
    if (code === 'session_expired' || code === 'turn_limit') {
      this.endConversation('limit');
    } else {
      this.interrupt('error');
    }
    this.setStatus('error', '');
    var paused = !!PAUSED_CODES[code];
    this.el.err.hidden = false;
    this.el.err.innerHTML =
      esc(msg) +
      '<div class="row">' +
      (paused ? '' : '<button class="pillbtn dark" type="button" data-act="retry">Try again</button>') +
      (paused || this.textMode ? '' : '<button class="pillbtn" type="button" data-act="text">Use text instead</button>') +
      (paused ? '<a class="pillbtn" style="display:inline-flex;align-items:center;text-decoration:none;color:inherit" href="mailto:' + CONTACT_EMAIL + '">Email ' + CONTACT_EMAIL + '</a>' : '') +
      '</div>';
    var r = this.el.err.querySelector('[data-act="retry"]');
    if (r) r.addEventListener('click', function () { self.el.err.hidden = true; self.setStatus('idle'); if (code === 'mic_denied' || self.audio.micActive() || self.session) self.onPrimary(); });
    var t = this.el.err.querySelector('[data-act="text"]');
    if (t) t.addEventListener('click', function () { self.el.err.hidden = true; self.setStatus('idle'); if (!self.textMode) self.toggleTextMode(); });
  };

  Guide.prototype.showCaption = function (you, guide) {
    var c = this.el.caption;
    c.hidden = !(you || guide);
    c.innerHTML = (you ? '<div class="you">You: ' + esc(you) + '</div>' : '') + (guide ? '<div>' + esc(guide) + '</div>' : '');
  };

  Guide.prototype.addTranscript = function (who, text) {
    var p = document.createElement('p');
    p.innerHTML = '<b>' + esc(who) + ':</b> ' + esc(text);
    this.el.transcript.appendChild(p);
    this.el.transcript.scrollTop = this.el.transcript.scrollHeight;
    if (this.transcriptOn) this.el.transcript.hidden = false;
  };

  Guide.prototype.clearCards = function () {
    this.el.cards.innerHTML = '';
    this.el.cards.hidden = true;
    this.el.sources.innerHTML = '';
    this.el.sources.hidden = true;
  };

  Guide.prototype.renderCards = function (actions, sources) {
    var self = this;
    this.clearCards();
    (actions || []).forEach(function (a) {
      if (a.kind === 'open' && !isAllowedUrl(a.url)) return;
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'card';
      b.innerHTML = (a.kind === 'open' ? ICON.link : a.kind === 'contact' ? ICON.mail : ICON.arrow) + '<span>' + esc(a.label) + '</span>';
      b.addEventListener('click', function () { self.runAction(a); });
      self.el.cards.appendChild(b);
    });
    this.el.cards.hidden = !this.el.cards.childElementCount;
    (sources || []).forEach(function (s) {
      if (!isAllowedUrl(s.url)) return;
      var a = document.createElement('a');
      a.className = 'src';
      a.href = s.url;
      a.target = '_blank';
      a.rel = 'noopener';
      a.textContent = 'Source: ' + s.title;
      a.title = 'Verified ' + s.updated;
      self.el.sources.appendChild(a);
    });
    this.el.sources.hidden = !this.el.sources.childElementCount;
  };

  Guide.prototype.runAction = function (a) {
    track('navigation_action', { action: a.id, section: this.section });
    if (a.kind === 'open') {
      if (isAllowedUrl(a.url)) window.open(a.url, '_blank', 'noopener');
      return;
    }
    if (a.kind === 'contact') {
      track('collaboration_click', { placement: 'assistant' });
      this.renderContactCard();
    }
    var el = (a.story && findStory(a.story)) || findSection(a.section);
    if (el) {
      this.scrollToEl(el);
      if (isMobile() && a.kind !== 'contact') this.panel.classList.add('peek');
    } else if (SECTION_URLS[a.section] && location.hostname !== 'voiceai.ekstep.org') {
      window.open(SECTION_URLS[a.section], '_blank', 'noopener');
    } else if (SECTION_URLS[a.section]) {
      // Different page of the site: open in a new tab to keep this conversation alive.
      window.open(SECTION_URLS[a.section], '_blank', 'noopener');
    }
  };

  // Called while the guide is answering: scrolls to the section the question is about.
  // Only allowlisted actions arrive here, it only scrolls the current page (never opens
  // tabs or follows links by itself), and it acts at most once per answer.
  Guide.prototype.autoNavigate = function (a, gen) {
    if (!OPTS.autoNavigate || !a || gen !== this.gen || this.navGen === gen) return;
    if (a.kind !== 'scroll' && a.kind !== 'contact') return;
    var el = (a.story && findStory(a.story)) || findSection(a.section);
    if (!el) return; // not on this page: the card still lets the visitor go there
    this.navGen = gen;
    this.scrollToEl(el, true);
    this.toast(a.label.replace(/^(Explore|Go to|See|Browse|Meet|Read)\s+/i, 'Showing '));
    if (isMobile()) this.panel.classList.add('peek'); // let the visitor see the page; tap the header to expand
    track('navigation_action', { action: a.id, section: this.section, mode: 'auto' });
  };

  Guide.prototype.scrollToEl = function (el, highlight) {
    var top = el.getBoundingClientRect().top + window.pageYOffset - OPTS.scrollOffset;
    window.scrollTo({ top: Math.max(0, top), behavior: reducedMotion ? 'auto' : 'smooth' });
    if (highlight && !reducedMotion && el.animate) {
      setTimeout(function () {
        el.animate(
          [{ boxShadow: '0 0 0 0 rgba(242,183,5,0)' }, { boxShadow: '0 0 0 6px rgba(242,183,5,.55)' }, { boxShadow: '0 0 0 0 rgba(242,183,5,0)' }],
          { duration: 1600, easing: 'ease-out' }
        );
      }, 450);
    }
  };

  Guide.prototype.renderContactCard = function () {
    if (this.el.cards.querySelector('.mail')) return;
    var m = document.createElement('a');
    m.className = 'card mail';
    m.href = 'mailto:' + CONTACT_EMAIL + '?subject=' + encodeURIComponent('Voice AI use case');
    m.innerHTML = ICON.mail + '<span>Email ' + CONTACT_EMAIL + '</span>';
    m.addEventListener('click', function () { track('collaboration_click', { placement: 'email' }); });
    this.el.cards.appendChild(m);
    this.el.cards.hidden = false;
  };

  Guide.prototype.renderSuggestions = function () {
    var self = this;
    var list = this.followups || NUDGES[this.contextSection || this.section] || NUDGES.home;
    this.el.sugsLabel.textContent = this.followups ? 'You could also ask' : 'Try asking';
    this.el.sugs.innerHTML = '';
    list.slice(0, 3).forEach(function (text) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'sug';
      b.innerHTML = '<span>' + esc(text) + '</span>' + ICON.arrow;
      b.addEventListener('click', function () {
        track('suggestion_click', { section: self.contextSection || self.section, mode: self.followups ? 'followup' : 'nudge' });
        if (/connect me with the team/i.test(text)) { track('collaboration_click', { placement: 'suggestion' }); }
        self.askFromUser(text, 'suggestion');
      });
      self.el.sugs.appendChild(b);
    });
  };

  Guide.prototype.toast = function (msg) {
    var t = this.el.toast;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2600);
  };

  Guide.prototype.renderDebug = function () {
    if (!OPTS.debug || !this.timing) return;
    var t = this.timing;
    this.el.debug.textContent =
      'last turn  stt ' + (t.stt || '-') + 'ms · llm first token ' + (t.firstToken || '-') + 'ms · tts ' + (t.tts || '-') + 'ms\nfirst audible after speech end: ' + (t.firstAudible || '-') + 'ms';
  };

  // ----- website sections -----
  Guide.prototype.currentSection = function () {
    return this.contextSection || this.section;
  };

  Guide.prototype.observeSections = function () {
    var self = this;
    if (!('IntersectionObserver' in window)) return;
    var ratios = {};
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (en) { ratios[en.target.__vaiKey] = en.isIntersecting ? en.intersectionRatio : 0; });
        var best = 'home', bestR = 0;
        Object.keys(ratios).forEach(function (k) { if (ratios[k] > bestR) { bestR = ratios[k]; best = k; } });
        if (bestR > 0 && best !== self.section) {
          self.section = best;
          if (!self.followups && !self.contextSection) self.renderSuggestions();
        }
      },
      { threshold: [0, 0.15, 0.3, 0.5, 0.75] }
    );
    var attach = function () {
      Object.keys(SECTION_FINDERS).forEach(function (k) {
        var el = findSection(k);
        if (el && !el.__vaiKey) { el.__vaiKey = k; io.observe(el); }
      });
    };
    attach();
    setTimeout(attach, 2500); // late-rendered sections
  };

  function findSection(key) {
    var custom = OPTS.sections[key];
    if (custom) { var c = document.querySelector(custom); if (c) return c; }
    var f = SECTION_FINDERS[key];
    if (!f) return null;
    var el = document.querySelector(f.sel);
    if (el) return el;
    if (!f.text.length) return null;
    var heads = document.querySelectorAll('h1,h2,h3');
    for (var i = 0; i < heads.length; i++) {
      var t = heads[i].textContent.trim().toLowerCase();
      if (f.text.indexOf(t) >= 0) return heads[i].closest('section') || heads[i];
    }
    return null;
  }

  function findStory(key) {
    var custom = OPTS.stories[key];
    if (custom) { var c = document.querySelector(custom); if (c) return c; }
    var el = document.querySelector('[data-vai-story="' + key + '"]');
    if (el) return el;
    var name = STORY_NAMES[key];
    var heads = document.querySelectorAll('h1,h2,h3,h4,h5');
    for (var i = 0; i < heads.length; i++) {
      var t = heads[i].textContent.replace(/\s+/g, '').toLowerCase();
      if (name && t.indexOf(name) >= 0) return heads[i].closest('article,.card,section') || heads[i];
    }
    return null;
  }

  // ----- design preview (explicitly labelled, never shown in production) -----
  Guide.prototype.setupPreview = function () {
    var self = this;
    var p = this.el.preview;
    p.hidden = false;
    p.innerHTML = '<span style="width:100%;font-size:11.5px;font-weight:650;color:#7A5B00">Design preview · simulated states, not a live voice response</span>';
    ['idle', 'connecting', 'listening', 'thinking', 'speaking', 'muted', 'error'].forEach(function (s) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = s;
      b.addEventListener('click', function () {
        self.previewLevels = s === 'listening' || s === 'speaking' ? function () {
          var t = now() / 1000;
          return [0, 1, 2, 3, 4].map(function (i) { return 0.35 + 0.35 * Math.abs(Math.sin(t * (2.2 + i * 0.7) + i)); });
        } : null;
        if (s === 'error') return self.showError('network');
        self.el.err.hidden = true;
        self.setStatus(s);
        self.el.status.textContent = STATUS_TEXT[s] + ' (preview)';
      });
      p.appendChild(b);
    });
  };

  // ----- events for host pages -----
  var listeners = {};
  Guide.prototype.emit = function (name, data) {
    (listeners[name] || []).forEach(function (cb) { try { cb(data); } catch (e) {} });
  };

  // ---------------------------------------------------------------------------
  // SSE reader
  // ---------------------------------------------------------------------------
  function readSse(res, onEvent) {
    var reader = res.body.getReader();
    var dec = new TextDecoder();
    var buf = '';
    function pump() {
      return reader.read().then(function (r) {
        if (r.done) return;
        buf += dec.decode(r.value, { stream: true });
        var idx;
        while ((idx = buf.indexOf('\n\n')) >= 0) {
          var block = buf.slice(0, idx);
          buf = buf.slice(idx + 2);
          var ev = 'message', data = '';
          block.split('\n').forEach(function (line) {
            if (line.indexOf('event:') === 0) ev = line.slice(6).trim();
            else if (line.indexOf('data:') === 0) data += line.slice(5).trim();
          });
          if (data) onEvent(ev, JSON.parse(data));
        }
        return pump();
      });
    }
    return pump();
  }

  // ---------------------------------------------------------------------------
  // <voice-ai-cta> : hero / Join Us / inline buttons that open the same assistant
  // ---------------------------------------------------------------------------
  if (window.customElements && !customElements.get('voice-ai-cta')) {
    class CtaEl extends HTMLElement {}
    CtaEl.prototype.connectedCallback = function () {
      if (this.shadowRoot) return;
      var variant = this.getAttribute('variant') || 'hero';
      var label = this.getAttribute('label') || (variant === 'joinus' ? 'Talk about your use case' : 'Talk to Voice AI');
      var context = this.getAttribute('context') || (variant === 'joinus' ? 'joinus' : '');
      var sr = this.attachShadow({ mode: 'open' });
      sr.innerHTML =
        '<style>:host{display:inline-block;font-family:inherit;' + TOKENS + '}' + ICON_ANIM_CSS +
        'button{all:unset;box-sizing:border-box;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:10px;' +
        'height:var(--vai-cta-height,52px);padding:var(--vai-cta-padding,0 28px 0 20px);border-radius:var(--vai-cta-radius,999px);' +
        'background:var(--vai-g-primary);background-size:140% 100%;background-position:0 0;color:#fff;font-family:inherit;' +
        'font-size:var(--vai-cta-font-size,18.7px);font-weight:700;letter-spacing:.005em;white-space:nowrap;' +
        'box-shadow:0 6px 18px rgba(52,108,115,.24);transition:background-position .35s var(--vai-ease),transform .2s var(--vai-ease),box-shadow .2s}' +
        'button:hover{background-position:100% 0;transform:translateY(-1px);box-shadow:0 10px 24px rgba(52,108,115,.3)}' +
        'button:focus-visible{outline:3px solid var(--vai-gold);outline-offset:3px}' +
        ':host([variant="joinus"]) button{background:var(--vai-g-orb);color:var(--vai-ink)}' +
        ':host([block]) {display:block}:host([block]) button{width:100%}' +
        '</style><button type="button" part="button">' + waveIcon('animate') + '<span>' + esc(label) + '</span></button>';
      var self = this;
      sr.querySelector('button').addEventListener('click', function () {
        if (variant === 'joinus') track('collaboration_click', { placement: 'joinus_cta' });
        api.open({ placement: variant, context: context || undefined });
        void self;
      });
    };
    customElements.define('voice-ai-cta', CtaEl);
  }

  // ---------------------------------------------------------------------------
  // Boot + public API
  // ---------------------------------------------------------------------------
  var guide = null;
  function boot() {
    if (guide) return guide;
    guide = new Guide();
    guide.mount();
    return guide;
  }

  var api = {
    version: '1.0.1',
    open: function (o) { boot().open(o || {}); },
    close: function () { boot().close(); },
    minimise: function () { boot().minimise(); },
    startConversation: function () { var g = boot(); g.open({ placement: 'api' }); g.onPrimary(); },
    ask: function (text) { var g = boot(); g.open({ placement: 'api' }); g.askFromUser(String(text).slice(0, 500), 'api'); },
    setLanguage: function (code) { boot().setLang(code, 'api'); },
    setAutoNavigate: function (on) { OPTS.autoNavigate = !!on; },
    on: function (name, cb) { (listeners[name] = listeners[name] || []).push(cb); },
  };
  window.VoiceAIGuide = api;

  // Any element with data-vai-open opens the assistant (works without custom elements)
  document.addEventListener('click', function (ev) {
    var t = ev.target && ev.target.closest && ev.target.closest('[data-vai-open]');
    if (!t) return;
    ev.preventDefault();
    var placement = t.getAttribute('data-vai-placement') || 'custom';
    if (placement === 'joinus') track('collaboration_click', { placement: 'joinus_cta' });
    api.open({ placement: placement, context: t.getAttribute('data-vai-context') || undefined });
  });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
