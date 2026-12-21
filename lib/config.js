// Central configuration. Every value comes from environment variables so that
// nothing secret ships to the browser. See .env.example for documentation.
import { createHash } from 'node:crypto';

const num = (v, d) => {
  const n = Number(v);
  return Number.isFinite(n) && v !== '' && v !== undefined ? n : d;
};
const list = (v) => (v || '').split(',').map((s) => s.trim()).filter(Boolean);

const sarvamKey = process.env.SARVAM_API_KEY || '';

export const cfg = {
  // Provider
  provider: process.env.VOICE_PROVIDER || 'sarvam',
  sarvamKey,
  sarvamBase: (process.env.SARVAM_BASE_URL || 'https://api.sarvam.ai').replace(/\/$/, ''),
  sttModel: process.env.SARVAM_STT_MODEL || 'saaras:v4',
  sttMode: process.env.SARVAM_STT_MODE || 'transcribe',
  llmModel: process.env.SARVAM_LLM_MODEL || 'sarvam-105b-conversations',
  llmMaxTokens: num(process.env.SARVAM_LLM_MAX_TOKENS, 260),
  llmTemperature: num(process.env.SARVAM_LLM_TEMPERATURE, 0.4),
  ttsModel: process.env.SARVAM_TTS_MODEL || 'bulbul:v3',
  ttsSpeaker: process.env.SARVAM_TTS_SPEAKER || 'priya',
  ttsPace: num(process.env.SARVAM_TTS_PACE, 1.0),
  ttsSampleRate: num(process.env.SARVAM_TTS_SAMPLE_RATE, 22050),
  ttsDictId: process.env.SARVAM_TTS_DICT_ID || '',

  // Security
  sessionSecret:
    process.env.SESSION_SECRET ||
    (sarvamKey ? createHash('sha256').update('vai-session:' + sarvamKey).digest('hex') : 'dev-only-secret'),
  allowedOrigins: list(process.env.ALLOWED_ORIGINS),
  adminToken: process.env.ADMIN_TOKEN || '',
  killSwitch: process.env.VOICE_ASSISTANT_DISABLED === 'true',

  // Limits
  sessionSeconds: num(process.env.SESSION_MAX_SECONDS, 300),
  inactivitySeconds: num(process.env.SESSION_INACTIVITY_SECONDS, 60),
  maxTurns: num(process.env.SESSION_MAX_TURNS, 30),
  maxConcurrent: num(process.env.MAX_CONCURRENT_SESSIONS, 25),
  sessionsPerIpPerHour: num(process.env.SESSIONS_PER_IP_PER_HOUR, 8),
  requestsPerSessionPerMinute: num(process.env.REQUESTS_PER_SESSION_PER_MINUTE, 40),
  monthlyBudgetInr: num(process.env.MONTHLY_BUDGET_INR, 1500),

  // Prices in INR, used for cost estimates only (verify on your Sarvam dashboard)
  price: {
    sttPerHour: num(process.env.PRICE_STT_PER_HOUR_INR, 30),
    ttsPer10kChars: num(process.env.PRICE_TTS_PER_10K_CHARS_INR, 30),
    llmInPerMTok: num(process.env.PRICE_LLM_INPUT_PER_M_TOKENS_INR, 10),
    llmOutPerMTok: num(process.env.PRICE_LLM_OUTPUT_PER_M_TOKENS_INR, 25),
  },

  // Storage (optional, recommended in production)
  upstashUrl: process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || '',
  upstashToken: process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || '',
};

/** Development mode: no provider credentials. The API refuses voice calls and says so. */
export const devMode = !cfg.sarvamKey;

export const LANGUAGES = [
  { code: 'en-IN', name: 'English', native: 'English' },
  { code: 'hi-IN', name: 'Hindi', native: 'हिन्दी' },
  { code: 'kn-IN', name: 'Kannada', native: 'ಕನ್ನಡ' },
  { code: 'mr-IN', name: 'Marathi', native: 'मराठी' },
  { code: 'gu-IN', name: 'Gujarati', native: 'ગુજરાતી' },
  { code: 'ta-IN', name: 'Tamil', native: 'தமிழ்' },
  { code: 'te-IN', name: 'Telugu', native: 'తెలుగు' },
  { code: 'bn-IN', name: 'Bengali', native: 'বাংলা' },
  { code: 'ml-IN', name: 'Malayalam', native: 'മലയാളം' },
  { code: 'pa-IN', name: 'Punjabi', native: 'ਪੰਜਾਬੀ' },
  { code: 'od-IN', name: 'Odia', native: 'ଓଡ଼ିଆ' },
];
export const LANG_CODES = new Set(LANGUAGES.map((l) => l.code));
export const langInfo = (code) => LANGUAGES.find((l) => l.code === code) || LANGUAGES[0];

// Localised opening greeting. Have a native speaker review before launch.
export const GREETINGS = {
  'en-IN': "Hi! I'm EkStep's Voice AI guide. What would you like to know about us?",
  'hi-IN': 'नमस्ते! मैं EkStep की Voice AI गाइड हूँ। आप हमारे बारे में क्या जानना चाहेंगे?',
  'kn-IN': 'ನಮಸ್ಕಾರ! ನಾನು EkStep ನ Voice AI ಮಾರ್ಗದರ್ಶಿ. ನಮ್ಮ ಬಗ್ಗೆ ನೀವು ಏನು ತಿಳಿಯಲು ಬಯಸುತ್ತೀರಿ?',
  'mr-IN': 'नमस्कार! मी EkStep ची Voice AI मार्गदर्शक आहे. आमच्याबद्दल तुम्हाला काय जाणून घ्यायला आवडेल?',
  'gu-IN': 'નમસ્તે! હું EkStep ની Voice AI માર્ગદર્શક છું. તમે અમારા વિશે શું જાણવા માંગો છો?',
  'ta-IN': 'வணக்கம்! நான் EkStep-இன் Voice AI வழிகாட்டி. எங்களைப் பற்றி என்ன தெரிந்துகொள்ள விரும்புகிறீர்கள்?',
  'te-IN': 'నమస్కారం! నేను EkStep యొక్క Voice AI గైడ్‌ని. మా గురించి మీరు ఏమి తెలుసుకోవాలనుకుంటున్నారు?',
  'bn-IN': 'নমস্কার! আমি EkStep-এর Voice AI গাইড। আমাদের সম্পর্কে আপনি কী জানতে চান?',
  'ml-IN': 'നമസ്കാരം! ഞാൻ EkStep-ന്റെ Voice AI ഗൈഡ് ആണ്. ഞങ്ങളെക്കുറിച്ച് എന്താണ് അറിയാൻ ആഗ്രഹിക്കുന്നത്?',
  'pa-IN': 'ਸਤ ਸ੍ਰੀ ਅਕਾਲ! ਮੈਂ EkStep ਦੀ Voice AI ਗਾਈਡ ਹਾਂ। ਤੁਸੀਂ ਸਾਡੇ ਬਾਰੇ ਕੀ ਜਾਣਨਾ ਚਾਹੋਗੇ?',
  'od-IN': "ନମସ୍କାର! ମୁଁ EkStep ର Voice AI ଗାଇଡ୍। ଆମ ବିଷୟରେ ଆପଣ କ'ଣ ଜାଣିବାକୁ ଚାହାଁନ୍ତି?",
};
