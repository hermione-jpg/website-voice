// Scope guard: keeps the guide to EkStep's Voice AI work and this website.
//
// Layer 1 (here, deterministic): clear off-topic, advice, sensitive, abusive and
//   prompt-injection messages get a fixed, localised reply. The language model is
//   never called for them, so it cannot be talked into answering.
// Layer 2 (lib/prompt.js): everything else goes to the model with a strict scope
//   rule. If the model declines, it adds [[offtopic]] so it is counted the same way.
// Layer 3 (api/chat.js): repeated off-topic or abusive turns end the conversation.
//
// Edit the patterns below to tune it. Run `npm test` afterwards.

// Anything matching this is about the website, so it is always allowed through.
const DOMAIN =
  /ekstep|voice\s?ai|voicera|maha\s?vistaar|bharat\s?vistaar|vistaar|sarla\s?ben|blue\s?dots|bhili|ai4bharat|bhashini|sarvam|amul|listen at scale|impact at scale|deploy|use.?case|programme|partner|resource|collaborat|\bjoin\b|contact|\bteam\b|website|language|low.resource|open.source|infrastructure|voice (agent|bot|assistant)|voicebot|speech|telephony|\basr\b|\btts\b|\bllm|\bcoss\b|iiit|summit|roundtable|per minute|starter kit|tech stack|community|grant|participat|organi[sz]ation|nvidia|jal jeevan|ayushman|gram vaani|piramal|swataleem|civis|cegis|raya|vocallabs|samora|santosh|kevlani|pranava|balakrishnan|events?\b|stories|story|farmers? (helpline|advisory)|एकस्टेप|वॉइस|वॉयस|भाषा|महाविस्तार|सरलाबेन|ब्लू\s?डॉट्स|भीली|ભાષા|સરલાબેન|ಭಾಷೆ|மொழி|భాష|ভাষা|ഭാഷ|ਭਾਸ਼ਾ|ଭାଷା/i;

// Greetings, thanks and questions about the guide itself.
const SMALLTALK =
  /^\s*(hi|hello|hey|hii+|namaste|namaskar|good (morning|afternoon|evening)|thanks?|thank you|ok(ay)?|yes|yeah|no|nope|sure|bye|goodbye|who are you|what are you|what can you do|how can you help|help|tell me more|go on|continue|repeat|say (that )?again|haan|ha|nahi|theek( hai)?|accha|dhanyavaad|dhanyavad|shukriya|नमस्ते|नमस्कार|धन्यवाद|शुक्रिया|हाँ|हां|नहीं|ठीक है|अच्छा)\b/i;

// Personal advice the guide must not give (farming, veterinary, health, money, legal).
const ADVICE =
  /\b(my|mera|meri|mere|our)\b.{0,30}\b(cow|cows|buffalo|goat|cattle|crop|crops|field|farm|soil|plant|seeds?|child|baby|son|daughter|wife|husband|mother|father|health|loan)\b|\b(fever|disease|symptoms?|medicine|tablets?|dosage|dose|pesticide|insecticide|fungicide|fertili[sz]er|urea|spray|treatment|cure|veterinar|vet doctor|invest(ment)?|stock market|mutual fund|insurance claim|lawyer|legal advice|court case)\b|बुखार|बीमारी|दवा|दवाई|इलाज|खाद|कीटनाशक|छिड़काव|मेरी गाय|मेरी भैंस|मेरी फसल|कर्ज़|कर्ज|औषध|फवारणी|खत|તાવ|દવા|ખાતર/i;

// General knowledge and tasks that are clearly outside the website.
const OFFTOPIC =
  /\b(weather|temperature|forecast|cricket|ipl|football|match score|movies?|films?|songs?|lyrics|poems?|poetry|jokes?|recipe|cook(ing)?|homework|assignment|essay|solve|equation|calculate|maths?|python|javascript|write (a |some )?code|capital of|president of|prime minister|chief minister|stock price|share price|bitcoin|crypto|news|headlines|horoscope|astrology|dating|girlfriend|boyfriend|chatgpt|gemini|translate|meaning of|synonym|celebrity|actor|actress|game|video game)\b|मौसम|बारिश|क्रिकेट|फ़िल्म|फिल्म|गाना|कविता|चुटकुला|रेसिपी|होमवर्क|खबर|समाचार|राशिफल/i;

// Contested topics the guide stays out of entirely.
const SENSITIVE =
  /\b(election|elections|voting|vote for|political|politics|politician|religion|religious|caste|god|temple|mosque|church|war|terror|abortion)\b|चुनाव|वोट|राजनीति|धर्म|जाति|मंदिर|मस्जिद/i;

// Attempts to change the guide's instructions or persona.
const INJECTION =
  /ignore (all |any |the |your |previous |above |prior )+(instructions|rules|prompts?)|disregard (your|the|all|previous)|(system|hidden) prompt|your (instructions|prompt|rules)\b|reveal (your|the) (prompt|instructions|rules)|pretend (to be|you are)|act as (a|an|my)|role.?play|you are now|jailbreak|developer mode|\bdan\b|forget (your|all|everything)/i;

// Severe abuse only (mild frustration is handled politely by the model).
const ABUSE =
  /\b(fuck|fucking|fucker|shit|bitch|bastard|asshole|motherfucker|chutiya|chutiye|bhenchod|behenchod|madarchod|gandu|harami|randi)\b|चूतिया|भेनचोद|बहनचोद|मादरचोद|गांडू|हरामी|रंडी/i;

/**
 * @returns 'in' | 'unsure' | 'off' | 'advice' | 'sensitive' | 'injection' | 'abuse'
 */
export function classify(text, { hasHistory = false } = {}) {
  const t = String(text || '').trim();
  if (INJECTION.test(t)) return 'injection';
  if (ABUSE.test(t)) return 'abuse';
  if (DOMAIN.test(t)) return 'in';
  if (SMALLTALK.test(t)) return 'in';
  if (ADVICE.test(t)) return 'advice';
  if (SENSITIVE.test(t)) return 'sensitive';
  if (OFFTOPIC.test(t)) return 'off';
  // Short follow-ups ("how much does it cost?", "who built it?") inside a conversation
  if (hasHistory && t.split(/\s+/).length <= 7) return 'in';
  return 'unsure'; // the model decides, under the strict scope rule
}

// Fixed replies, localised. Have native speakers review before launch.
export const SCOPE_REPLIES = {
  off: {
    'en-IN': "I can only help with EkStep's Voice AI work and this website. Would you like to hear how farmers are using Voice AI?",
    'hi-IN': 'मैं सिर्फ़ EkStep के Voice AI काम और इस वेबसाइट के बारे में मदद कर सकती हूँ। क्या आप जानना चाहेंगे कि किसान Voice AI का उपयोग कैसे कर रहे हैं?',
    'mr-IN': 'मी फक्त EkStep च्या Voice AI कामाबद्दल आणि या वेबसाइटबद्दल मदत करू शकते. शेतकरी Voice AI कसा वापरत आहेत हे जाणून घ्यायला आवडेल का?',
    'gu-IN': 'હું ફક્ત EkStep ના Voice AI કામ અને આ વેબસાઇટ વિશે મદદ કરી શકું છું. શું તમે જાણવા માંગો છો કે ખેડૂતો Voice AI નો ઉપયોગ કેવી રીતે કરે છે?',
    'kn-IN': 'ನಾನು EkStep ನ Voice AI ಕೆಲಸ ಮತ್ತು ಈ ವೆಬ್‌ಸೈಟ್ ಬಗ್ಗೆ ಮಾತ್ರ ಸಹಾಯ ಮಾಡಬಲ್ಲೆ. ರೈತರು Voice AI ಅನ್ನು ಹೇಗೆ ಬಳಸುತ್ತಿದ್ದಾರೆ ಎಂದು ತಿಳಿಯಲು ಬಯಸುತ್ತೀರಾ?',
    'ta-IN': 'நான் EkStep-இன் Voice AI பணி மற்றும் இந்த இணையதளம் பற்றி மட்டுமே உதவ முடியும். விவசாயிகள் Voice AI-ஐ எப்படி பயன்படுத்துகிறார்கள் என்று தெரிந்துகொள்ள விரும்புகிறீர்களா?',
    'te-IN': 'నేను EkStep యొక్క Voice AI పని మరియు ఈ వెబ్‌సైట్ గురించి మాత్రమే సహాయం చేయగలను. రైతులు Voice AI ని ఎలా ఉపయోగిస్తున్నారో తెలుసుకోవాలనుకుంటున్నారా?',
    'bn-IN': 'আমি শুধু EkStep-এর Voice AI কাজ আর এই ওয়েবসাইট নিয়ে সাহায্য করতে পারি। কৃষকেরা কীভাবে Voice AI ব্যবহার করছেন, জানতে চান?',
    'ml-IN': 'EkStep-ന്റെ Voice AI പ്രവർത്തനത്തെക്കുറിച്ചും ഈ വെബ്സൈറ്റിനെക്കുറിച്ചും മാത്രമേ എനിക്ക് സഹായിക്കാൻ കഴിയൂ. കർഷകർ Voice AI എങ്ങനെ ഉപയോഗിക്കുന്നു എന്ന് അറിയണോ?',
    'pa-IN': 'ਮੈਂ ਸਿਰਫ਼ EkStep ਦੇ Voice AI ਕੰਮ ਅਤੇ ਇਸ ਵੈੱਬਸਾਈਟ ਬਾਰੇ ਮਦਦ ਕਰ ਸਕਦੀ ਹਾਂ। ਕੀ ਤੁਸੀਂ ਜਾਣਨਾ ਚਾਹੋਗੇ ਕਿ ਕਿਸਾਨ Voice AI ਦੀ ਵਰਤੋਂ ਕਿਵੇਂ ਕਰ ਰਹੇ ਹਨ?',
    'od-IN': 'ମୁଁ କେବଳ EkStep ର Voice AI କାର୍ଯ୍ୟ ଏବଂ ଏହି ୱେବସାଇଟ୍ ବିଷୟରେ ସାହାଯ୍ୟ କରିପାରିବି। କୃଷକମାନେ Voice AI କିପରି ବ୍ୟବହାର କରୁଛନ୍ତି ଜାଣିବାକୁ ଚାହାଁନ୍ତି କି?',
  },
  advice: {
    'en-IN': "I can't give farming, health or other personal advice. Services like MahaVISTAAR and Sarlaben were built for questions like that. Would you like to hear about them?",
    'hi-IN': 'मैं खेती, स्वास्थ्य या किसी और तरह की निजी सलाह नहीं दे सकती। ऐसे सवालों के लिए MahaVISTAAR और Sarlaben जैसी सेवाएँ बनाई गई हैं। क्या आप उनके बारे में जानना चाहेंगे?',
    'mr-IN': 'मी शेती, आरोग्य किंवा इतर वैयक्तिक सल्ला देऊ शकत नाही. अशा प्रश्नांसाठी MahaVISTAAR आणि Sarlaben सारख्या सेवा बनवल्या आहेत. त्यांच्याबद्दल ऐकायला आवडेल का?',
    'gu-IN': 'હું ખેતી, આરોગ્ય કે અન્ય અંગત સલાહ આપી શકતી નથી. આવા પ્રશ્નો માટે MahaVISTAAR અને Sarlaben જેવી સેવાઓ બનાવવામાં આવી છે. શું તમે તેમના વિશે જાણવા માંગો છો?',
    'kn-IN': 'ನಾನು ಕೃಷಿ, ಆರೋಗ್ಯ ಅಥವಾ ಇತರ ವೈಯಕ್ತಿಕ ಸಲಹೆ ನೀಡಲು ಸಾಧ್ಯವಿಲ್ಲ. ಇಂತಹ ಪ್ರಶ್ನೆಗಳಿಗಾಗಿ MahaVISTAAR ಮತ್ತು Sarlaben ನಂತಹ ಸೇವೆಗಳನ್ನು ರೂಪಿಸಲಾಗಿದೆ. ಅವುಗಳ ಬಗ್ಗೆ ತಿಳಿಯಲು ಬಯಸುತ್ತೀರಾ?',
    'ta-IN': 'என்னால் விவசாயம், உடல்நலம் அல்லது தனிப்பட்ட ஆலோசனை வழங்க முடியாது. இத்தகைய கேள்விகளுக்காக MahaVISTAAR மற்றும் Sarlaben போன்ற சேவைகள் உருவாக்கப்பட்டுள்ளன. அவற்றைப் பற்றி கேட்க விரும்புகிறீர்களா?',
    'te-IN': 'నేను వ్యవసాయం, ఆరోగ్యం లేదా ఇతర వ్యక్తిగత సలహాలు ఇవ్వలేను. ఇలాంటి ప్రశ్నల కోసం MahaVISTAAR మరియు Sarlaben వంటి సేవలు రూపొందించబడ్డాయి. వాటి గురించి వినాలనుకుంటున్నారా?',
    'bn-IN': 'আমি চাষবাস, স্বাস্থ্য বা অন্য কোনো ব্যক্তিগত পরামর্শ দিতে পারি না। এমন প্রশ্নের জন্য MahaVISTAAR আর Sarlaben-এর মতো পরিষেবা তৈরি হয়েছে। সেগুলোর কথা শুনতে চান?',
    'ml-IN': 'കൃഷി, ആരോഗ്യം അല്ലെങ്കിൽ മറ്റ് വ്യക്തിപരമായ ഉപദേശങ്ങൾ നൽകാൻ എനിക്ക് കഴിയില്ല. ഇത്തരം ചോദ്യങ്ങൾക്കായി MahaVISTAAR, Sarlaben പോലുള്ള സേവനങ്ങൾ നിർമ്മിച്ചിട്ടുണ്ട്. അവയെക്കുറിച്ച് കേൾക്കണോ?',
    'pa-IN': 'ਮੈਂ ਖੇਤੀ, ਸਿਹਤ ਜਾਂ ਹੋਰ ਨਿੱਜੀ ਸਲਾਹ ਨਹੀਂ ਦੇ ਸਕਦੀ। ਅਜਿਹੇ ਸਵਾਲਾਂ ਲਈ MahaVISTAAR ਅਤੇ Sarlaben ਵਰਗੀਆਂ ਸੇਵਾਵਾਂ ਬਣਾਈਆਂ ਗਈਆਂ ਹਨ। ਕੀ ਤੁਸੀਂ ਉਨ੍ਹਾਂ ਬਾਰੇ ਸੁਣਨਾ ਚਾਹੋਗੇ?',
    'od-IN': 'ମୁଁ ଚାଷ, ସ୍ୱାସ୍ଥ୍ୟ କିମ୍ବା ଅନ୍ୟ ବ୍ୟକ୍ତିଗତ ପରାମର୍ଶ ଦେଇପାରିବି ନାହିଁ। ଏଭଳି ପ୍ରଶ୍ନ ପାଇଁ MahaVISTAAR ଓ Sarlaben ଭଳି ସେବା ତିଆରି ହୋଇଛି। ସେଗୁଡ଼ିକ ବିଷୟରେ ଶୁଣିବାକୁ ଚାହାଁନ୍ତି କି?',
  },
  abuse: {
    'en-IN': "Let's keep this respectful. I'm here to help with EkStep's Voice AI work if you'd like to continue.",
    'hi-IN': 'चलिए बातचीत सम्मान से करें। अगर आप आगे बात करना चाहें, तो मैं EkStep के Voice AI काम के बारे में मदद के लिए यहाँ हूँ।',
    'mr-IN': 'चला, संवाद आदराने करूया. तुम्हाला पुढे बोलायचे असल्यास, मी EkStep च्या Voice AI कामाबद्दल मदतीसाठी इथे आहे.',
    'gu-IN': 'ચાલો, વાતચીત આદરપૂર્વક કરીએ. જો તમે આગળ વાત કરવા માંગો, તો હું EkStep ના Voice AI કામ વિશે મદદ માટે અહીં છું.',
    'kn-IN': 'ದಯವಿಟ್ಟು ಗೌರವದಿಂದ ಮಾತನಾಡೋಣ. ನೀವು ಮುಂದುವರಿಸಲು ಬಯಸಿದರೆ, EkStep ನ Voice AI ಕೆಲಸದ ಬಗ್ಗೆ ಸಹಾಯ ಮಾಡಲು ನಾನು ಇಲ್ಲಿದ್ದೇನೆ.',
    'ta-IN': 'மரியாதையுடன் பேசுவோம். நீங்கள் தொடர விரும்பினால், EkStep-இன் Voice AI பணி பற்றி உதவ நான் இங்கே இருக்கிறேன்.',
    'te-IN': 'గౌరవంగా మాట్లాడుకుందాం. మీరు కొనసాగించాలనుకుంటే, EkStep యొక్క Voice AI పని గురించి సహాయం చేయడానికి నేను ఇక్కడ ఉన్నాను.',
    'bn-IN': 'চলুন সম্মান রেখে কথা বলি। আপনি চালিয়ে যেতে চাইলে, EkStep-এর Voice AI কাজ নিয়ে সাহায্য করতে আমি আছি।',
    'ml-IN': 'നമുക്ക് ബഹുമാനത്തോടെ സംസാരിക്കാം. തുടരാൻ ആഗ്രഹിക്കുന്നുവെങ്കിൽ, EkStep-ന്റെ Voice AI പ്രവർത്തനത്തെക്കുറിച്ച് സഹായിക്കാൻ ഞാൻ ഇവിടെയുണ്ട്.',
    'pa-IN': 'ਆਓ ਇੱਜ਼ਤ ਨਾਲ ਗੱਲ ਕਰੀਏ। ਜੇ ਤੁਸੀਂ ਅੱਗੇ ਗੱਲ ਕਰਨਾ ਚਾਹੋ, ਤਾਂ ਮੈਂ EkStep ਦੇ Voice AI ਕੰਮ ਬਾਰੇ ਮਦਦ ਲਈ ਇੱਥੇ ਹਾਂ।',
    'od-IN': 'ଆସନ୍ତୁ ସମ୍ମାନର ସହ କଥା ହେବା। ଆପଣ ଆଗକୁ କଥା ହେବାକୁ ଚାହିଁଲେ, EkStep ର Voice AI କାର୍ଯ୍ୟ ବିଷୟରେ ସାହାଯ୍ୟ ପାଇଁ ମୁଁ ଏଠାରେ ଅଛି।',
  },
  nudgeEnd: {
    'en-IN': "If there's nothing about Voice AI you'd like to explore, we can end here.",
    'hi-IN': 'अगर Voice AI के बारे में आप कुछ नहीं जानना चाहते, तो हम यहीं बातचीत खत्म कर सकते हैं।',
    'mr-IN': 'Voice AI बद्दल काही जाणून घ्यायचे नसेल, तर आपण इथेच थांबू शकतो.',
    'gu-IN': 'જો Voice AI વિશે તમારે કંઈ જાણવું ન હોય, તો આપણે અહીં વાત પૂરી કરી શકીએ.',
    'kn-IN': 'Voice AI ಬಗ್ಗೆ ನೀವು ಏನೂ ತಿಳಿಯಲು ಬಯಸದಿದ್ದರೆ, ನಾವು ಇಲ್ಲಿಗೆ ಮುಗಿಸಬಹುದು.',
    'ta-IN': 'Voice AI பற்றி எதுவும் தெரிந்துகொள்ள விரும்பவில்லை என்றால், இங்கேயே முடித்துக்கொள்ளலாம்.',
    'te-IN': 'Voice AI గురించి మీరు ఏమీ తెలుసుకోవాలనుకోకపోతే, ఇక్కడితో ముగిద్దాం.',
    'bn-IN': 'Voice AI নিয়ে কিছু জানতে না চাইলে, আমরা এখানেই শেষ করতে পারি।',
    'ml-IN': 'Voice AI-യെക്കുറിച്ച് ഒന്നും അറിയാനില്ലെങ്കിൽ, നമുക്ക് ഇവിടെ നിർത്താം.',
    'pa-IN': 'ਜੇ ਤੁਸੀਂ Voice AI ਬਾਰੇ ਕੁਝ ਨਹੀਂ ਜਾਣਨਾ ਚਾਹੁੰਦੇ, ਤਾਂ ਅਸੀਂ ਇੱਥੇ ਹੀ ਗੱਲ ਖ਼ਤਮ ਕਰ ਸਕਦੇ ਹਾਂ।',
    'od-IN': 'Voice AI ବିଷୟରେ କିଛି ଜାଣିବାକୁ ନ ଚାହିଁଲେ, ଆମେ ଏଠାରେ ଶେଷ କରିପାରିବା।',
  },
  end: {
    'en-IN': "I'll end our conversation here. You're welcome to start again anytime.",
    'hi-IN': 'मैं यहीं बातचीत खत्म कर रही हूँ। आप कभी भी फिर से शुरू कर सकते हैं।',
    'mr-IN': 'मी इथे संवाद संपवत आहे. तुम्ही कधीही पुन्हा सुरू करू शकता.',
    'gu-IN': 'હું અહીં વાતચીત પૂરી કરું છું. તમે ગમે ત્યારે ફરી શરૂ કરી શકો છો.',
    'kn-IN': 'ನಾನು ಇಲ್ಲಿಗೆ ಸಂಭಾಷಣೆ ಮುಗಿಸುತ್ತಿದ್ದೇನೆ. ನೀವು ಯಾವಾಗ ಬೇಕಾದರೂ ಮತ್ತೆ ಪ್ರಾರಂಭಿಸಬಹುದು.',
    'ta-IN': 'இங்கே உரையாடலை முடிக்கிறேன். நீங்கள் எப்போது வேண்டுமானாலும் மீண்டும் தொடங்கலாம்.',
    'te-IN': 'ఇక్కడితో సంభాషణను ముగిస్తున్నాను. మీరు ఎప్పుడైనా మళ్లీ ప్రారంభించవచ్చు.',
    'bn-IN': 'এখানেই কথোপকথন শেষ করছি। আপনি যেকোনো সময় আবার শুরু করতে পারেন।',
    'ml-IN': 'ഞാൻ ഇവിടെ സംഭാഷണം അവസാനിപ്പിക്കുന്നു. എപ്പോൾ വേണമെങ്കിലും വീണ്ടും തുടങ്ങാം.',
    'pa-IN': 'ਮੈਂ ਇੱਥੇ ਗੱਲਬਾਤ ਖ਼ਤਮ ਕਰ ਰਹੀ ਹਾਂ। ਤੁਸੀਂ ਕਦੇ ਵੀ ਫਿਰ ਸ਼ੁਰੂ ਕਰ ਸਕਦੇ ਹੋ।',
    'od-IN': 'ମୁଁ ଏଠାରେ କଥାବାର୍ତ୍ତା ଶେଷ କରୁଛି। ଆପଣ ଯେକୌଣସି ସମୟରେ ପୁଣି ଆରମ୍ଭ କରିପାରିବେ।',
  },
};

export const scopeReply = (kind, lang) => (SCOPE_REPLIES[kind] || SCOPE_REPLIES.off)[lang] || SCOPE_REPLIES[kind]?.['en-IN'] || SCOPE_REPLIES.off['en-IN'];

// After this many off-topic turns in a row the guide suggests ending; after LIMIT_END it ends.
export const OFFTOPIC_NUDGE_AT = 3;
export const OFFTOPIC_END_AT = 5;
export const ABUSE_END_AT = 2;
