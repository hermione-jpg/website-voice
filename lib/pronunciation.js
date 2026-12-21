// Applied to text right before speech synthesis only; on-screen text is unchanged.
// Tune these after auditioning (public/audition.html). For finer control create a
// Sarvam pronunciation dictionary and set SARVAM_TTS_DICT_ID.
const LATIN = [
  [/\bEkStep\b/gi, 'Ek Step'],
  [/\bVoicERA\b/g, 'Voice Era'],
  [/\bAI4Bharat\b/gi, 'A I for Bharat'],
  [/\bMahaVISTAAR\b/gi, 'Maha Vistaar'],
  [/\bBharatVISTAAR\b/gi, 'Bharat Vistaar'],
  [/\bBlueDots\b/gi, 'Blue Dots'],
  [/\bSarlaben\b/gi, 'Sarla ben'],
  [/\bBHASHINI\b/g, 'Bhashini'],
  [/\bAMUL\b/g, 'Amul'],
  [/\bIIIT\b/g, 'triple I T'],
  [/\bLLMs?\b/g, (m) => (m.endsWith('s') ? 'L L Ms' : 'L L M')],
  [/\bASR\b/g, 'A S R'],
  [/\bTTS\b/g, 'T T S'],
];

// Devanagari spellings help Hindi and Marathi voices.
const DEVANAGARI = [
  [/\bEkStep\b/gi, 'एकस्टेप'],
  [/\bVoicERA\b/g, 'वॉइस एरा'],
  [/\bAI4Bharat\b/gi, 'ए आई फ़ॉर भारत'],
  [/\bMahaVISTAAR\b/gi, 'महाविस्तार'],
  [/\bBharatVISTAAR\b/gi, 'भारतविस्तार'],
  [/\bBlueDots\b/gi, 'ब्लू डॉट्स'],
  [/\bSarlaben\b/gi, 'सरलाबेन'],
  [/\bVoice AI\b/gi, 'वॉइस ए आई'],
];

export function forSpeech(text, lang) {
  let t = String(text || '')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '')
    .replace(/[*_#`>|~]/g, '')
    .replace(/\[\[[^\]]*\]\]/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
  const table = lang === 'hi-IN' || lang === 'mr-IN' ? [...DEVANAGARI, ...LATIN] : LATIN;
  for (const [re, rep] of table) t = t.replace(re, rep);
  return t;
}
