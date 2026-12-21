// Website knowledge. Every fact below was taken from the public pages listed in
// `url`, retrieved on `updated`. Edit this file (or regenerate it) whenever the
// website changes. Do NOT add numbers, partners or costs that are not published.
//
// Fields:
//   id        unique id
//   title     short title (shown as a source chip)
//   url       public source URL (shown visually, never read aloud)
//   updated   date the content was verified
//   section   website section key the topic belongs to
//   keywords  English retrieval terms
//   aliases   names in Indic scripts / spoken variants, helps retrieval for non-English questions
//   text      grounded facts the model may use
//   navigate  action id the assistant scrolls to automatically when this topic is asked about (null = stay)
//   actions   ids from lib/actions.js offered as cards when this topic comes up
//   followups follow-up questions to suggest after this topic

const SITE = 'https://voiceai.ekstep.org/';
const UPDATED = '2026-12-14';

export const KNOWLEDGE = [
  {
    id: 'mission',
    title: 'What EkStep does in Voice AI',
    url: SITE,
    updated: UPDATED,
    section: 'home',
    keywords: 'ekstep voice ai mission purpose what why work foundation about stall adoption clarity',
    aliases: 'एकस्टेप ಏಕ್‌ಸ್ಟೆಪ್ એકસ્ટેપ ஏக்ஸ்டெப் ఏక్‌స్టెప్',
    text:
      "EkStep Foundation's Voice AI work addresses why Voice AI projects stall. The most common reason is not technology: the technology works, the models are good enough and the cost is manageable. What stalls adoption is a lack of clarity on what has already been built, where deployments failed, what it costs end to end, and how to restart without rebuilding from scratch. The website highlights 25+ citizen-facing deployments, a community of 1000+ members, and a full-stack cost benchmark of under ₹1 per minute.",
    navigate: null,
    actions: ['nav-deployments', 'nav-infrastructure'],
    followups: ['Where is Voice AI making an impact?', 'What is VoicERA?', 'How can I build with Voice AI?'],
  },
  {
    id: 'mahavistaar',
    title: 'MahaVISTAAR',
    url: SITE,
    updated: UPDATED,
    section: 'deployments',
    keywords: 'mahavistaar maharashtra farmers agriculture crops pests inputs schemes vistaar dpi advisory',
    aliases: 'महाविस्तार महाविस्तार शेतकरी किसान ಮಹಾವಿಸ್ತಾರ',
    text:
      'MahaVISTAAR was launched in May 2025 by the Government of Maharashtra in collaboration with EkStep Foundation, as part of the VISTAAR Digital Public Infrastructure initiative. Farmers get voice-call advice in their own language on crops, pests, inputs and government schemes.',
    navigate: 'open-mahavistaar',
    actions: ['open-mahavistaar', 'use-case-repo'],
    followups: ['Tell me about Sarlaben.', 'How is BlueDots helping people find jobs?', 'What does a Voice AI deployment cost?'],
  },
  {
    id: 'sarlaben',
    title: 'Sarlaben by AMUL',
    url: SITE,
    updated: UPDATED,
    section: 'deployments',
    keywords: 'sarlaben amul dairy farmers gujarat gujarati cattle health breeding fodder milk',
    aliases: 'सरलाबेन સરલાબેન અમૂલ अमूल डेयरी',
    text:
      'Sarlaben by AMUL, launched in February 2026, is an AI-powered advisory assistant developed in partnership with EkStep Foundation. It serves 3.6 million dairy farmers across 18,600 villages in Gujarat. Farmers call and speak in Gujarati, and get advice on cattle health, breeding and fodder.',
    navigate: 'open-sarlaben',
    actions: ['open-sarlaben', 'use-case-repo'],
    followups: ['How are farmers using Voice AI?', 'Tell me about MahaVISTAAR.', 'How can I build a voice agent?'],
  },
  {
    id: 'bluedots',
    title: 'BlueDots',
    url: SITE,
    updated: UPDATED,
    section: 'deployments',
    keywords: 'bluedots blue dots jobs employment hiring candidates ghaziabad local job market discovery',
    aliases: 'ब्लूडॉट्स ब्लू डॉट्स नौकरी रोजगार',
    text:
      'BlueDots is an EkStep Foundation initiative that uses Voice AI to make local job markets discoverable. In Ghaziabad it surfaced 10,000+ local job openings and cut candidate sourcing time from over two weeks to under two days.',
    navigate: 'open-bluedots',
    actions: ['open-bluedots', 'use-case-repo'],
    followups: ['How are farmers using Voice AI?', 'Show me the use case repository.', 'How can my organisation participate?'],
  },
  {
    id: 'bhili',
    title: 'The Bhili story',
    url: SITE,
    updated: UPDATED,
    section: 'stories',
    keywords: 'bhili story low resource language tribal inclusion dialect building voice language ai',
    aliases: 'भीली भिली बोली',
    text:
      'The Bhili story is about building voice and language AI for low-resource languages. The website features it with a video and a downloadable story document in the Resources section.',
    navigate: 'open-bhili',
    actions: ['open-bhili', 'watch-bhili-video', 'nav-resources'],
    followups: ['How are low-resource languages being enabled?', 'What is AI4Bharat?', 'Where should I start building?'],
  },
  {
    id: 'language-inclusion',
    title: 'Language inclusion and AI4Bharat',
    url: 'https://voiceai.ekstep.org/?p=12',
    updated: UPDATED,
    section: 'stories',
    keywords: 'language inclusion low resource languages indic 22 languages ai4bharat open source models indicconformer indictrans3 indicf5 speech data',
    aliases: 'भाषा भाषाएँ ಭಾಷೆ ভাষা மொழி భాష',
    text:
      'AI4Bharat, a VoicERA partner, provides open-source AI models for voice assistants, real-time translation and speech recognition across the 22 scheduled Indian languages: IndicConformer for speech-to-text, IndicTrans3 for translation and IndicF5 for text-to-speech. The site lists 450k+ model downloads, 17k+ hours of speech data and an MIT licence. Application areas include healthcare, education, citizen support and government systems. The Bhili story shows this work for a low-resource language.',
    navigate: 'nav-stories',
    actions: ['open-bhili', 'nav-infrastructure'],
    followups: ['Tell me the Bhili story.', 'What is VoicERA?', 'Show me open-source tools.'],
  },
  {
    id: 'voicera',
    title: 'VoicERA open infrastructure',
    url: 'https://voiceai.ekstep.org/?p=12',
    updated: UPDATED,
    section: 'infrastructure',
    keywords: 'voicera open infrastructure stack open source end to end telephony asr tts llm orchestration agent builder bhashini on prem cloud data sovereignty github',
    aliases: 'वॉइसएरा वॉयसएरा voice era voicera',
    text:
      'VoicERA is an open-source, end-to-end Voice AI infrastructure for population-scale deployments. It combines telephony, speech models, LLMs and agent orchestration, with real-time streaming audio and predictable response times. It is fully open source with no vendor lock-in, works across multiple telephony providers, speech engines and LLMs, and can run on-premise or in the cloud for organisations with strict data-sovereignty needs. It is deployed on BHASHINI national infrastructure and includes an agent builder, prompt orchestration, analytics and monitoring. VoicERA was launched at the India AI Impact Summit 2026, led by the Digital India BHASHINI Division with EkStep Foundation, in collaboration with COSS, IIIT Bengaluru and AI4Bharat. The code is on GitHub.',
    navigate: 'nav-infrastructure',
    actions: ['voicera-github', 'nav-infrastructure', 'voicera-launch'],
    followups: ['How can I build a voice agent?', 'What does a Voice AI deployment cost?', 'Where should I start building?'],
  },
  {
    id: 'listen-at-scale',
    title: 'Listen At Scale',
    url: 'https://voiceai.ekstep.org/?p=15',
    updated: UPDATED,
    section: 'programmes',
    keywords: 'listen at scale programme program grant minutes sarvam ai4bharat 20 organisations 31 days citizens',
    aliases: 'लिसन एट स्केल',
    text:
      'Listen At Scale was hosted by EkStep Foundation, with Sarvam as technology partner and AI4Bharat as knowledge partner. Between January and February 2026, twenty organisations (state governments, central ministries and non-profits) deployed Voice AI agents in healthcare, agriculture, governance, skilling and civic engagement. Each received a grant of 5 lakh Voice AI minutes. Combined, the programme used 7.4 million Voice AI minutes and reached about 5 million unique citizens. The agents spoke local languages, asked structured questions and turned responses into data institutions could act on.',
    navigate: 'nav-programmes',
    actions: ['nav-programmes', 'sarvam-impact-report'],
    followups: ['What is Impact At Scale?', 'How can my organisation participate?', 'Where is Voice AI making an impact?'],
  },
  {
    id: 'impact-at-scale',
    title: 'Impact At Scale',
    url: 'https://voiceai.ekstep.org/?p=15',
    updated: UPDATED,
    section: 'programmes',
    keywords: 'impact at scale programme program 100 days unlimited minutes under 1 rupee per minute raya vocallabs samora',
    aliases: 'इम्पैक्ट एट स्केल',
    text:
      'Impact At Scale is hosted by EkStep Foundation, with Raya, VocalLabs and Samora.ai as community partners. For a 100-day period any organisation could deploy Voice AI agents for any use case with no minute cap, priced under ₹1 per minute end to end. The site lists 50+ active use cases and 20+ organisations, and counting.',
    navigate: 'nav-programmes',
    actions: ['nav-programmes', 'contact-team'],
    followups: ['What is Listen At Scale?', 'How can my organisation participate?', 'What does a Voice AI deployment cost?'],
  },
  {
    id: 'cost',
    title: 'Voice AI deployment cost',
    url: SITE,
    updated: UPDATED,
    section: 'infrastructure',
    keywords: 'cost price pricing rupee per minute budget cheap affordable benchmark how much',
    aliases: 'कीमत लागत खर्च किंमत ખર્ચ ವೆಚ್ಚ செலவு ఖర్చు',
    text:
      'The website cites a full-stack cost benchmark of under ₹1 per minute, and the Impact At Scale programme offered end-to-end access at under ₹1 per minute. No other cost breakdown is published on the site, so detailed estimates for a specific deployment should come from the EkStep team.',
    navigate: null,
    actions: ['nav-programmes', 'contact-team'],
    followups: ['What is Impact At Scale?', 'What is VoicERA?', 'Connect me with the team.'],
  },
  {
    id: 'partners',
    title: 'Partner ecosystem',
    url: SITE + '#partners',
    updated: UPDATED,
    section: 'partners',
    keywords: 'partners ecosystem collaborators sarvam ai4bharat bhashini coss iiit bengaluru raya vocallabs samora nvidia',
    aliases: 'साझेदार भागीदार',
    text:
      'Partners named on the website include Sarvam (technology partner for Listen At Scale), AI4Bharat (knowledge partner and VoicERA partner), and Raya, VocalLabs and Samora.ai (community partners for Impact At Scale). VoicERA was launched with the Digital India BHASHINI Division, COSS and IIIT Bengaluru. EkStep hosted the event "Voice AI: Making the Best Work for India" with NVIDIA as technology partner.',
    navigate: 'nav-partners',
    actions: ['nav-partners', 'nav-events'],
    followups: ['What is Listen At Scale?', 'What is VoicERA?', 'How can I collaborate with EkStep?'],
  },
  {
    id: 'resources',
    title: 'Resources',
    url: 'https://voiceai.ekstep.org/?p=17',
    updated: UPDATED,
    section: 'resources',
    keywords: 'resources guide documentation start building beginner tech stack starter kit learnings telephony procure open source tools documents',
    aliases: 'संसाधन गाइड',
    text:
      'The Resources section lists: How to Start Your First Voice AI (guide, beginner); a guide to choosing a cloud telephony partner and procuring a Voice AI deployment; Understanding the Voice AI Tech Stack (architecture, intermediate); the Open Voice AI Stack Starter Kit (tool); and Voice AI Learnings from Real Projects (all levels). It also has documents on low-resource language AI adoption, a Frugal AI Hub, the Bhili story and The Readiness Gap. For open-source code, VoicERA is on GitHub.',
    navigate: 'nav-resources',
    actions: ['nav-resources', 'voicera-github'],
    followups: ['How can I build a voice agent?', 'What can I learn from existing deployments?', 'What is VoicERA?'],
  },
  {
    id: 'use-cases',
    title: 'Use case repository',
    url: 'https://voiceai.ekstep.org/case-studies-detail/',
    updated: UPDATED,
    section: 'deployments',
    keywords: 'use case repository examples deployments case studies samples learn existing healthcare railway jobs loan ecommerce ayushman jal jeevan',
    aliases: 'उपयोग उदाहरण',
    text:
      'The use case repository has audio samples from 21 deployments, including Jal Jeevan Mission, Lend a Hand India, DEPwD, a house-search product demo, loan EMI recovery calls, an enterprise assistant, e-commerce delivery issue resolution, Indian Railway inbound support, entry-level manufacturing job screening, BlueDots job discovery, Civis, the Ayushman card delivery scheme, CEGIS, AI Sachiv G by Piramal Foundation, Gram Vaani, the National Health Authority, Swataleem, the Maharashtra and Karnataka agriculture departments, Amul AI and MahaVISTAAR AI.',
    navigate: 'nav-deployments',
    actions: ['use-case-repo', 'nav-deployments'],
    followups: ['How are farmers using Voice AI?', 'How is BlueDots helping people find jobs?', 'Where should I start building?'],
  },
  {
    id: 'join',
    title: 'Join Us and contact',
    url: SITE + '#joinus',
    updated: UPDATED,
    section: 'joinus',
    keywords: 'join collaborate contact team email partner participate use case community connect organisation work with collaboration',
    aliases: 'संपर्क जुड़ें सहयोग',
    text:
      'The Join Us section invites people to be part of building Voice AI for real-world use, with access to programmes, partners and tools to move from idea to deployment. The community includes 1000+ Voice and AI startups, founders and developers, 50+ social and non-profit enterprises, 20+ VC partners, and 100+ researchers and academics. The team can be reached at voice@ekstep.org.',
    navigate: 'nav-joinus',
    actions: ['contact-team', 'nav-joinus'],
    followups: ['What is Impact At Scale?', 'Where should I start building?', 'Show me the use case repository.'],
  },
  {
    id: 'team',
    title: 'Voice AI team members',
    url: 'https://voiceai.ekstep.org/?p=15',
    updated: UPDATED,
    section: 'team',
    keywords: 'people who runs head lead manager members staff santosh bala pranava',
    aliases: 'टीम',
    text:
      'The Voice AI team listed on the website includes Santosh Kevlani (Head, Voice and Language AI), BalaKrishnan A (Senior Programme Manager) and Pranava C Hiremath (Product Manager).',
    navigate: 'nav-team',
    actions: ['nav-team', 'contact-team'],
    followups: ['How can I collaborate with EkStep?', 'What is Listen At Scale?', 'What is VoicERA?'],
  },
  {
    id: 'events',
    title: 'Events',
    url: SITE + '#events',
    updated: UPDATED,
    section: 'events',
    keywords: 'events summit roundtable meetup making the best work for india nvidia india ai impact summit',
    aliases: 'कार्यक्रम',
    text:
      'Events on the website include "Voice AI: Making the Best Work for India", hosted by EkStep Foundation with NVIDIA as technology partner, the India AI Impact Summit, and ongoing Voice AI roundtables.',
    navigate: 'nav-events',
    actions: ['nav-events'],
    followups: ['What is VoicERA?', 'How can I collaborate with EkStep?', 'Where is Voice AI making an impact?'],
  },
  {
    id: 'bharatvistaar',
    title: 'BharatVISTAAR',
    url: SITE,
    updated: UPDATED,
    section: 'deployments',
    keywords: 'bharatvistaar bharat vistaar national',
    aliases: 'भारतविस्तार भारत विस्तार',
    text:
      'No verified details about BharatVISTAAR are published on the Voice AI website yet. Say so, mention MahaVISTAAR as the published VISTAAR example, and offer to connect the visitor with the team.',
    navigate: null,
    actions: ['open-mahavistaar', 'contact-team'],
    followups: ['Tell me about MahaVISTAAR.', 'Connect me with the team.', 'Where is Voice AI making an impact?'],
  },
  {
    id: 'assistant',
    title: 'About this assistant',
    url: SITE,
    updated: UPDATED,
    section: 'home',
    keywords: 'who are you assistant ai bot how do you work sarvam privacy data recording human',
    aliases: '',
    text:
      'This Voice AI Guide is an AI assistant, not a human representative of EkStep. It runs on Sarvam speech recognition, speech generation and language models. It does not keep recordings of the conversation.',
    navigate: null,
    actions: [],
    followups: ['What is EkStep doing in Voice AI?', 'How can I build with Voice AI?', 'Where is Voice AI making an impact?'],
  },
];
