// Deterministic intent detection for language switching. Runs before the model
// so switching never depends on model output.
const LANG_WORDS = {
  'en-IN': ['english', 'अंग्रेज़ी', 'अंग्रेजी', 'इंग्लिश', 'ಇಂಗ್ಲಿಷ್', 'ઇંગ્લિશ', 'ஆங்கிலம்', 'ఇంగ్లీష్', 'ইংরেজি', 'ഇംഗ്ലീഷ്', 'ਅੰਗਰੇਜ਼ੀ', 'ଇଂରାଜୀ'],
  'hi-IN': ['hindi', 'हिंदी', 'हिन्दी'],
  'kn-IN': ['kannada', 'ಕನ್ನಡ', 'कन्नड़'],
  'mr-IN': ['marathi', 'मराठी', 'मराठीत'],
  'gu-IN': ['gujarati', 'ગુજરાતી', 'गुजराती'],
  'ta-IN': ['tamil', 'தமிழ்', 'तमिल'],
  'te-IN': ['telugu', 'తెలుగు', 'तेलुगु'],
  'bn-IN': ['bengali', 'bangla', 'বাংলা', 'बंगाली', 'बांग्ला'],
  'ml-IN': ['malayalam', 'മലയാളം', 'मलयालम'],
  'pa-IN': ['punjabi', 'ਪੰਜਾਬੀ', 'पंजाबी'],
  'od-IN': ['odia', 'oriya', 'ଓଡ଼ିଆ', 'ओड़िया', 'उड़िया'],
};

// Phrases that signal "please speak in X" across languages.
const SWITCH_CUES =
  /(speak|talk|reply|answer|switch|change|continue|respond|mein|में|मध्ये|मधे|ಲ್ಲಿ|ಮಾತನಾಡಿ|માં|ல்|లో|তে|ൽ|ਵਿੱਚ|ରେ|बोलो|बोलिए|बोला|बात|language|भाषा)/i;

export function detectLanguageSwitch(text, current) {
  const t = (text || '').toLowerCase();
  if (t.length > 120) return null; // long questions are content, not commands
  for (const [code, words] of Object.entries(LANG_WORDS)) {
    if (code === current) continue;
    if (words.some((w) => t.includes(w.toLowerCase())) && SWITCH_CUES.test(t)) return code;
  }
  return null;
}
