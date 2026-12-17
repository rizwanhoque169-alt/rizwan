/* RIZWAN GPT — knowledge base (used by Demo Mode, and as the fallback when the live AI is unavailable).
   Edit this file to change what the assistant knows. Nothing here is sent anywhere.
   - ui:        interface text per language
   - intents:   keys (words the visitor may type, any language, lower-case; "word*" = prefix match)
                answer[lang] = { text, actions }  (actions: href | scroll | ask)
   - fallback:  used when nothing matches (honest "Demo Mode" message)                       */
window.RIZWAN_GPT_KB = (function () {
  var C = { email: 'rizwanulhoque51@gmail.com', phone: '9800061981' };

  /* reusable action buttons (label per language) */
  var A = {
    skills:   { scroll: 'skills',   label: { en: 'Go to Skills', bn: 'স্কিল দেখুন', hi: 'स्किल्स देखें' } },
    projects: { scroll: 'projects', label: { en: 'Go to Selected Work', bn: 'প্রজেক্ট দেখুন', hi: 'प्रोजेक्ट देखें' } },
    about:    { href: 'about.html',       label: { en: 'Open About page', bn: 'About পেজ খুলুন', hi: 'About पेज खोलें' } },
    contact:  { href: 'Rizwan-Zone.html', label: { en: 'Open Contact page', bn: 'যোগাযোগ পেজ খুলুন', hi: 'संपर्क पेज खोलें' } },
    mail:     { href: 'mailto:' + C.email, label: { en: 'Send email', bn: 'ইমেইল পাঠান', hi: 'ईमेल भेजें' } },
    call:     { href: 'tel:' + C.phone, label: { en: 'Call', bn: 'কল করুন', hi: 'कॉल करें' } },
    html:     { href: 'labs/html-lab.html', label: { en: 'HTML Lab', bn: 'HTML ল্যাব', hi: 'HTML लैब' } },
    css:      { href: 'labs/css-lab.html', label: { en: 'CSS Lab', bn: 'CSS ল্যাব', hi: 'CSS लैब' } },
    js:       { href: 'labs/javascript-lab.html', label: { en: 'JavaScript Lab', bn: 'JavaScript ল্যাব', hi: 'JavaScript लैब' } },
    gsap:     { href: 'labs/gsap-lab.html', label: { en: 'GSAP Lab', bn: 'GSAP ল্যাব', hi: 'GSAP लैब' } },
    rcs:      { href: 'projects/rizwan-creative-studio.html', label: { en: 'Open Rizwan Creative Studio', bn: 'Rizwan Creative Studio খুলুন', hi: 'Rizwan Creative Studio खोलें' } },
    mv:       { href: 'projects/motionverse.html', label: { en: 'Open MotionVerse 3D', bn: 'MotionVerse 3D খুলুন', hi: 'MotionVerse 3D खोलें' } },
    sd:       { href: 'projects/smartdesk.html', label: { en: 'Open SmartDesk', bn: 'SmartDesk খুলুন', hi: 'SmartDesk खोलें' } },
    pc:       { href: 'projects/pixelcraft.html', label: { en: 'Open PixelCraft Digital', bn: 'PixelCraft Digital খুলুন', hi: 'PixelCraft Digital खोलें' } },
    askProjects: { ask: 'projects', label: { en: 'See all projects', bn: 'সব প্রজেক্ট', hi: 'सभी प्रोजेक्ट' } },
    askLabs:     { ask: 'labs',     label: { en: 'About Code Labs', bn: 'কোড ল্যাব সম্পর্কে', hi: 'कोड लैब के बारे में' } },
    askContact:  { ask: 'contact',  label: { en: 'How to contact', bn: 'যোগাযোগ', hi: 'संपर्क' } },
    askSkills:   { ask: 'skills',   label: { en: 'Skills', bn: 'স্কিল', hi: 'स्किल्स' } }
  };

  var ui = {
    en: { title: 'RIZWAN GPT', sub: 'Portfolio assistant · Demo Mode', placeholder: 'Ask about Rizwan, projects, skills, coding…', send: 'Send', minimize: 'Minimize chat', restore: 'Expand chat', close: 'Close chat', clear: 'New chat', open: 'Open RIZWAN GPT chat', typing: 'RIZWAN GPT is thinking…', note: 'Demo Mode: answers come from a built-in knowledge base. Live AI is not connected right now.', noteAI: 'Live AI (powered by Google Gemini) – answers can be wrong. If the AI is unavailable I switch to Demo Mode.', subAI: 'Live AI · Google Gemini', subOff: 'Demo Mode · AI unavailable', aiDown: 'The live AI is temporarily unavailable, so I am answering in Demo Mode.', aiBusy: 'The AI is busy or rate-limited. Please wait a moment – meanwhile answering in Demo Mode.', aiQuota: 'The AI usage quota has been reached. Please try again in a few minutes – answering in Demo Mode for now.', aiTag: 'GEMINI AI', demoTag: 'DEMO', langChanged: 'Language changed to English.', tryAsking: 'Try asking:', you: 'You', bot: 'RIZWAN GPT', langLabel: 'Language', copy: 'Copy response', copied: 'Copied!' },
    bn: { title: 'RIZWAN GPT', sub: 'পোর্টফোলিও অ্যাসিস্ট্যান্ট · ডেমো মোড', placeholder: 'রিজওয়ান, প্রজেক্ট, স্কিল বা কোডিং প্রশ্ন করুন…', send: 'পাঠান', minimize: 'চ্যাট ছোট করুন', restore: 'চ্যাট বড় করুন', close: 'চ্যাট বন্ধ করুন', clear: 'নতুন চ্যাট', open: 'RIZWAN GPT চ্যাট খুলুন', typing: 'RIZWAN GPT ভাবছে…', note: 'ডেমো মোড: উত্তরগুলো বিল্ট-ইন নলেজ বেস থেকে আসে। এই মুহূর্তে লাইভ এআই যুক্ত নেই।', noteAI: 'লাইভ এআই (Google Gemini চালিত) – উত্তর ভুল হতে পারে। এআই না পেলে আমি ডেমো মোডে চলে যাই।', subAI: 'লাইভ এআই · গুগল জেমিনাই', subOff: 'ডেমো মোড · এআই পাওয়া যাচ্ছে না', aiDown: 'লাইভ এআই সাময়িক অনুপলব্ধ, তাই আমি ডেমো মোডে উত্তর দিচ্ছি।', aiBusy: 'এআই ব্যস্ত অথবা রেট লিমিট হয়েছে। কিছুক্ষণ পর চেষ্টা করুন – ততক্ষণ ডেমো মোডে উত্তর দিচ্ছি।', aiQuota: 'এআই কোটা শেষ হয়ে গেছে। অনুগ্রহ করে কিছু মিনিট পর আবার চেষ্টা করুন – এখন ডেমো মোডে উত্তর দিচ্ছি।', aiTag: 'জেমিনাই AI', demoTag: 'ডেমো', langChanged: 'ভাষা বাংলা করা হয়েছে।', tryAsking: 'জিজ্ঞাসা করে দেখুন:', you: 'আপনি', bot: 'RIZWAN GPT', langLabel: 'ভাষা', copy: 'উত্তর কপি করুন', copied: 'কপি হয়েছে!' },
    hi: { title: 'RIZWAN GPT', sub: 'पोर्टफ़ोलियो असिस्टेंट · डेमो मोड', placeholder: 'रिज़वान, प्रोजेक्ट्स, स्किल्स या कोडिंग के बारे में पूछें…', send: 'भेजें', minimize: 'चैट छोटा करें', restore: 'चैट बड़ा करें', close: 'चैट बंद करें', clear: 'नई चैट', open: 'RIZWAN GPT चैट खोलें', typing: 'RIZWAN GPT सोच रहा है…', note: 'डेमो मोड: जवाब बिल्ट-इन नॉलेज बेस से आते हैं। अभी लाइव AI जुड़ा नहीं है।', noteAI: 'लाइव AI (Google Gemini द्वारा संचालित) – जवाब गलत हो सकते हैं। AI उपलब्ध न हो तो मैं डेमो मोड में चला जाता हूँ।', subAI: 'लाइव AI · गूगल जेमिनी', subOff: 'डेमो मोड · AI उपलब्ध नहीं', aiDown: 'लाइव AI अभी उपलब्ध नहीं है, इसलिए मैं डेमो मोड में जवाब दे रहा हूँ।', aiBusy: 'AI व्यस्त है या संदेश सीमा पूरी हो गई है। कृपया थोड़ी देर बाद पुनः प्रयास करें।', aiQuota: 'AI कोटा समाप्त हो गया है। कृपया कुछ मिनट बाद पुनः प्रयास करें – अभी डेमो मोड में जवाब दे रहा हूँ।', aiTag: 'जेमिनी AI', demoTag: 'डेमो', langChanged: 'भाषा हिन्दी कर दी गई है।', tryAsking: 'ये पूछकर देखें:', you: 'आप', bot: 'RIZWAN GPT', langLabel: 'भाषा', copy: 'कॉपी करें', copied: 'कॉपी हो गया!' }
  };

  var welcome = {
    en: { text: "Hi! I'm **RIZWAN GPT**, the assistant of Rizwan Hoque's portfolio. I can answer questions about his skills, projects, Code Labs and how to use this website.\n\nI'm in **Demo Mode** (a built-in knowledge base), not a live AI model." },
    bn: { text: "হ্যালো! আমি **RIZWAN GPT** — রিজওয়ান হকের পোর্টফোলিওর অ্যাসিস্ট্যান্ট। আমি তাঁর স্কিল, প্রজেক্ট, কোড ল্যাব এবং এই ওয়েবসাইট কীভাবে ব্যবহার করবেন — এসব বিষয়ে উত্তর দিতে পারি।\n\nআমি **ডেমো মোডে** আছি (বিল্ট-ইন নলেজ বেস), লাইভ এআই মডেল নই।" },
    hi: { text: "नमस्ते! मैं **RIZWAN GPT** हूँ — रिज़वान हक़ के पोर्टफ़ोलियो का असिस्टेंट। मैं उनकी स्किल्स, प्रोजेक्ट्स, कोड लैब और इस वेबसाइट के इस्तेमाल के बारे में जवाब दे सकता हूँ।\n\nमैं **डेमो मोड** में हूँ (बिल्ट-इन नॉलेज बेस), लाइव AI मॉडल नहीं।" }
  };
  /* shown instead when the live AI backend is configured */
  var welcomeAI = {
    en: { text: "Hi! I'm **RIZWAN GPT**, the live AI assistant of Rizwanul Hoque's portfolio, powered by **Google Gemini**.\n\nAsk me about his projects, skills, Code Labs – or ask general knowledge, programming, debugging, and everyday questions!\n\nIf the AI is unreachable I switch smoothly to **Demo Mode**." },
    bn: { text: "হ্যালো! আমি **RIZWAN GPT** — রিজওয়ানুল হকের পোর্টফোলিওর লাইভ এআই অ্যাসিস্ট্যান্ট, চালিত **Google Gemini** দ্বারা।\n\nতাঁর প্রজেক্ট, স্কিল ও কোড ল্যাব সম্পর্কে — বা সাধারণ জ্ঞান, কোডিং ও যেকোনো বিষয়ে প্রশ্ন করুন!\n\nএআই না পাওয়া গেলে আমি স্বাচ্ছন্দ্যে **ডেমো মোডে** উত্তর দেব।" },
    hi: { text: "नमस्ते! मैं **RIZWAN GPT** हूँ — रिज़वानुल हक़ के पोर्टफ़ोलियो का लाइव AI असिस्टेंट, **Google Gemini** द्वारा संचालित।\n\nउनके प्रोजेक्ट्स, स्किल्स और कोड लैब के बारे में — या कोई भी सामान्य ज्ञान, प्रोग्रामिंग और सवाल पूछिए!\n\nAI उपलब्ध न हो तो मैं सहजता से **डेमो मोड** में उत्तर देता हूँ।" }
  };

  /* suggested questions: id = intent that answers it */
  var suggestions = [
    { id: 'creator',    label: { en: 'Who created you?', bn: 'আপনাকে কে তৈরি করেছেন?', hi: 'आपको किसने बनाया?' } },
    { id: 'skills',     label: { en: "What are Rizwan's skills?", bn: 'রিজওয়ানের স্কিল কী কী?', hi: 'रिज़वान की स्किल्स क्या हैं?' } },
    { id: 'projects',   label: { en: 'Show me the projects', bn: 'প্রজেক্টগুলো দেখান', hi: 'प्रोजेक्ट्स दिखाइए' } },
    { id: 'labs',       label: { en: 'How do the Code Labs work?', bn: 'কোড ল্যাব কীভাবে কাজ করে?', hi: 'कोड लैब कैसे काम करती हैं?' } },
    { id: 'navigation', label: { en: 'How do I navigate this site?', bn: 'সাইটে কীভাবে ঘুরব?', hi: 'साइट पर नेविगेट कैसे करें?' } },
    { id: 'contact',    label: { en: 'How can I contact Rizwan?', bn: 'রিজওয়ানের সঙ্গে যোগাযোগ কীভাবে করব?', hi: 'रिज़वान से संपर्क कैसे करें?' } }
  ];

  var intents = [
    { id: 'greeting',
      keys: { en: ['hi', 'hello', 'hey', 'hii', 'good morning', 'good evening', 'namaste', 'namaskar', 'salam', 'assalamu alaikum'], bn: ['হ্যালো', 'হাই', 'নমস্কার', 'আসসালামু আলাইকুম', 'সালাম', 'হেই'], hi: ['नमस्ते', 'हेलो', 'हैलो', 'हाय', 'प्रणाम', 'सलाम'] },
      answer: {
        en: { text: 'Hello! 👋 How can I help you today? You can ask about Rizwan, his skills, projects, the Code Labs, or how to use this website.', actions: [A.askSkills, A.askProjects, A.askContact] },
        bn: { text: 'হ্যালো! 👋 আজ আমি আপনাকে কীভাবে সাহায্য করতে পারি? রিজওয়ান, তাঁর স্কিল, প্রজেক্ট, কোড ল্যাব বা এই ওয়েবসাইট ব্যবহার সম্পর্কে জিজ্ঞাসা করতে পারেন।', actions: [A.askSkills, A.askProjects, A.askContact] },
        hi: { text: 'नमस्ते! 👋 मैं आपकी क्या मदद कर सकता हूँ? आप रिज़वान, उनकी स्किल्स, प्रोजेक्ट्स, कोड लैब या इस वेबसाइट के इस्तेमाल के बारे में पूछ सकते हैं।', actions: [A.askSkills, A.askProjects, A.askContact] } } },

    { id: 'identity',
      keys: { en: ['who are you', 'your name', 'what are you', 'rizwan gpt', 'introduce yourself', 'tumi ke', 'apni ke', 'aap kaun', 'tum kaun', 'tera naam', 'tomar nam', 'apnar nam'], bn: ['তুমি কে', 'আপনি কে', 'তোমার নাম', 'আপনার নাম', 'তুই কে', 'পরিচয়'], hi: ['आप कौन', 'तुम कौन', 'तुम्हारा नाम', 'आपका नाम', 'अपना परिचय', 'परिचय'] },
      answer: {
        en: { text: "I'm **RIZWAN GPT**, a floating assistant on Rizwan Hoque's portfolio.\n\nRight now I'm in **Demo Mode**: I answer from a built-in knowledge base (his skills, projects, Code Labs, navigation and contact), not from a live AI model. When the live AI backend is connected, I can also answer general questions." },
        bn: { text: 'আমি **RIZWAN GPT**, রিজওয়ান হকের পোর্টফোলিওর একটি ভাসমান অ্যাসিস্ট্যান্ট।\n\nএই মুহূর্তে আমি **ডেমো মোডে** আছি: তাঁর স্কিল, প্রজেক্ট, কোড ল্যাব, নেভিগেশন ও যোগাযোগ সম্পর্কে বিল্ট-ইন নলেজ বেস থেকে উত্তর দিই — লাইভ এআই মডেল থেকে নয়। লাইভ এআই ব্যাকএন্ড সংযুক্ত থাকলে আমি সাধারণ প্রশ্নেরও উত্তর দিতে পারি।' },
        hi: { text: 'मैं **RIZWAN GPT** हूँ, रिज़वान हक़ के पोर्टफ़ोलियो पर मौजूद एक फ़्लोटिंग असिस्टेंट।\n\nअभी मैं **डेमो मोड** में हूँ: उनकी स्किल्स, प्रोजेक्ट्स, कोड लैब, नेविगेशन और संपर्क के बारे में बिल्ट-इन नॉलेज बेस से जवाब देता हूँ — लाइव AI मॉडल से नहीं। लाइव AI बैकएंड जुड़ा हो तो मैं सामान्य सवालों के जवाब भी दे सकता हूँ।' } } },

    { id: 'creator',
      keys: { en: ['who created', 'who made', 'who built', 'who developed', 'who designed', 'creator', 'your developer', 'who is rizwan', 'about rizwan', 'rizwan hoque', 'rizwanul', 'the owner', 'kisne banaya', 'ke banalo', 'ke toiri'], bn: ['কে তৈরি', 'কে বানিয়েছে', 'কে বানাল', 'কে বানিয়েছেন', 'স্রষ্টা', 'নির্মাতা', 'রিজওয়ান', 'রিজওয়ানুল', 'ডেভেলপার কে', 'কার তৈরি'], hi: ['किसने बनाया', 'किसने बनाई', 'निर्माता', 'क्रिएटर', 'रिज़वान', 'रिजवान', 'डेवलपर कौन', 'किसका बनाया'] },
      answer: {
        en: { text: "RIZWAN GPT was created by **Rizwan Hoque** (Rizwanul Hoque), an aspiring web developer who builds responsive websites and interactive experiences.\n\nHis skills: HTML, CSS, JavaScript, Git/GitHub and GSAP animation. This assistant is a free demo inside his portfolio.", actions: [A.skills, A.askProjects, A.askContact] },
        bn: { text: 'RIZWAN GPT তৈরি করেছেন **রিজওয়ান হক** (রিজওয়ানুল হক) — একজন উদীয়মান ওয়েব ডেভেলপার, যিনি রেসপন্সিভ ওয়েবসাইট ও ইন্টারঅ্যাক্টিভ অভিজ্ঞতা তৈরি করেন।\n\nতাঁর স্কিল: HTML, CSS, JavaScript, Git/GitHub এবং GSAP অ্যানিমেশন। এই অ্যাসিস্ট্যান্ট তাঁর পোর্টফোলিওর একটি ফ্রি ডেমো।', actions: [A.skills, A.askProjects, A.askContact] },
        hi: { text: 'RIZWAN GPT को **रिज़वान हक़** (रिज़वानुल हक़) ने बनाया है — एक उभरते वेब डेवलपर, जो रिस्पॉन्सिव वेबसाइट और इंटरैक्टिव एक्सपीरियंस बनाते हैं।\n\nउनकी स्किल्स: HTML, CSS, JavaScript, Git/GitHub और GSAP एनिमेशन। यह असिस्टेंट उनके पोर्टफ़ोलियो का एक फ़्री डेमो है।', actions: [A.skills, A.askProjects, A.askContact] } } },

    { id: 'skills',
      keys: { en: ['skill*', 'technolog*', 'tech stack', 'what can rizwan do', 'expertise', 'html', 'css', 'javascript', 'js', 'git', 'github', 'gsap', 'animation*', 'stack', 'language* does', 'dokkhota', 'skill ki'], bn: ['স্কিল', 'দক্ষতা', 'দক্ষ', 'কী কী জানে', 'কি কি জানে', 'প্রযুক্তি', 'অ্যানিমেশন', 'এনিমেশন'], hi: ['स्किल', 'स्किल्स', 'कौशल', 'हुनर', 'क्या आता है', 'तकनीक', 'एनिमेशन', 'एनीमेशन'] },
      answer: {
        en: { text: "Rizwan's skills:\n• HTML\n• CSS\n• JavaScript\n• Git & GitHub\n• GSAP & scroll-based animation\n\nYou can try four of them yourself in the Code Labs (open the Skills cards).", actions: [A.skills, A.html, A.css, A.js, A.gsap] },
        bn: { text: 'রিজওয়ানের স্কিল:\n• HTML\n• CSS\n• JavaScript\n• Git ও GitHub\n• GSAP ও স্ক্রল-ভিত্তিক অ্যানিমেশন\n\nএর মধ্যে চারটি আপনি নিজে কোড ল্যাবে চেষ্টা করতে পারেন (Skills কার্ড খুলুন)।', actions: [A.skills, A.html, A.css, A.js, A.gsap] },
        hi: { text: 'रिज़वान की स्किल्स:\n• HTML\n• CSS\n• JavaScript\n• Git और GitHub\n• GSAP और स्क्रॉल-आधारित एनिमेशन\n\nइनमें से चार को आप खुद कोड लैब में आज़मा सकते हैं (Skills कार्ड खोलें)।', actions: [A.skills, A.html, A.css, A.js, A.gsap] } } },

    { id: 'projects',
      keys: { en: ['project*', 'selected work', 'his work', 'works', 'portfolio work', 'demo*', 'what has rizwan built', 'projects list', 'prokolpo', 'project dekhao'], bn: ['প্রজেক্ট', 'প্রকল্প', 'কাজগুলো', 'কাজ দেখ', 'ডেমো'], hi: ['प्रोजेक्ट', 'प्रोजेक्ट्स', 'परियोजना', 'काम दिखा', 'डेमो'] },
      answer: {
        en: { text: "The Selected Work section has four project concepts (frontend demos, no backend):\n• **Rizwan Creative Studio** — Personal Portfolio Website\n• **MotionVerse 3D** — Animation & Interactive Web\n• **SmartDesk Web App** — Interactive Web Application\n• **PixelCraft Digital** — Creative Web Experience\n\nEach card has a Live Demo button. They are concepts, not finished client work.", actions: [A.rcs, A.mv, A.sd, A.pc] },
        bn: { text: 'Selected Work অংশে চারটি প্রজেক্ট কনসেপ্ট আছে (ফ্রন্টএন্ড ডেমো, ব্যাকএন্ড নেই):\n• **Rizwan Creative Studio** — পার্সোনাল পোর্টফোলিও ওয়েবসাইট\n• **MotionVerse 3D** — অ্যানিমেশন ও ইন্টারঅ্যাক্টিভ ওয়েব\n• **SmartDesk Web App** — ইন্টারঅ্যাক্টিভ ওয়েব অ্যাপ্লিকেশন\n• **PixelCraft Digital** — ক্রিয়েটিভ ওয়েব এক্সপেরিয়েন্স\n\nপ্রতিটি কার্ডে Live Demo বাটন আছে। এগুলো কনসেপ্ট, সম্পূর্ণ ক্লায়েন্ট প্রজেক্ট নয়।', actions: [A.rcs, A.mv, A.sd, A.pc] },
        hi: { text: 'Selected Work सेक्शन में चार प्रोजेक्ट कॉन्सेप्ट हैं (फ़्रंटएंड डेमो, बैकएंड नहीं):\n• **Rizwan Creative Studio** — पर्सनल पोर्टफ़ोलियो वेबसाइट\n• **MotionVerse 3D** — एनिमेशन और इंटरैक्टिव वेब\n• **SmartDesk Web App** — इंटरैक्टिव वेब एप्लिकेशन\n• **PixelCraft Digital** — क्रिएटिव वेब एक्सपीरियंस\n\nहर कार्ड में Live Demo बटन है। ये कॉन्सेप्ट हैं, पूरे क्लाइंट प्रोजेक्ट नहीं।', actions: [A.rcs, A.mv, A.sd, A.pc] } } },

    { id: 'rcs',
      keys: { en: ['rizwan creative studio', 'creative studio'], bn: ['ক্রিয়েটিভ স্টুডিও'], hi: ['क्रिएटिव स्टूडियो'] },
      answer: {
        en: { text: "**Rizwan Creative Studio** — a personal portfolio website concept (Web Design & Development). The demo has a portrait hero, an interactive skills selector, links to the other demos and a contact form that opens your email app.", actions: [A.rcs, A.askProjects] },
        bn: { text: '**Rizwan Creative Studio** — একটি পার্সোনাল পোর্টফোলিও ওয়েবসাইট কনসেপ্ট (ওয়েব ডিজাইন ও ডেভেলপমেন্ট)। ডেমোতে পোর্ট্রেটসহ হিরো, ইন্টারঅ্যাক্টিভ স্কিল সিলেক্টর, অন্য ডেমোগুলোর লিংক এবং আপনার ইমেইল অ্যাপ খোলে এমন কন্ট্যাক্ট ফর্ম আছে।', actions: [A.rcs, A.askProjects] },
        hi: { text: '**Rizwan Creative Studio** — एक पर्सनल पोर्टफ़ोलियो वेबसाइट कॉन्सेप्ट (वेब डिज़ाइन और डेवलपमेंट)। डेमो में पोर्ट्रेट वाला हीरो, इंटरैक्टिव स्किल सिलेक्टर, बाकी डेमो के लिंक और ऐसा कॉन्टैक्ट फ़ॉर्म है जो आपका ईमेल ऐप खोलता है।', actions: [A.rcs, A.askProjects] } } },

    { id: 'mv',
      keys: { en: ['motionverse', 'motion verse', 'motionverse 3d', '3d'], bn: ['মোশনভার্স', 'মোশন ভার্স'], hi: ['मोशनवर्स', 'मोशन वर्स'] },
      answer: {
        en: { text: "**MotionVerse 3D** — Animation & Interactive Web. A frontend demo with a 3D-style starfield and glowing ring that react to your finger or mouse, speed / warp / colour controls, and cards that tilt toward your pointer.", actions: [A.mv, A.askProjects] },
        bn: { text: '**MotionVerse 3D** — অ্যানিমেশন ও ইন্টারঅ্যাক্টিভ ওয়েব। এটি একটি ফ্রন্টএন্ড ডেমো: আঙুল বা মাউসের সঙ্গে সাড়া দেওয়া ৩ডি-স্টাইল স্টারফিল্ড ও জ্বলজ্বলে রিং, স্পিড/ওয়ার্প/কালার কন্ট্রোল এবং পয়েন্টারের দিকে হেলে পড়া কার্ড।', actions: [A.mv, A.askProjects] },
        hi: { text: '**MotionVerse 3D** — एनिमेशन और इंटरैक्टिव वेब। यह एक फ़्रंटएंड डेमो है: उंगली या माउस पर प्रतिक्रिया देने वाला 3D-स्टाइल स्टारफ़ील्ड और चमकती रिंग, स्पीड/वार्प/कलर कंट्रोल और पॉइंटर की ओर झुकने वाले कार्ड।', actions: [A.mv, A.askProjects] } } },

    { id: 'sd',
      keys: { en: ['smartdesk', 'smart desk', 'task app', 'todo', 'to-do', 'dashboard'], bn: ['স্মার্টডেস্ক', 'স্মার্ট ডেস্ক', 'ড্যাশবোর্ড'], hi: ['स्मार्टडेस्क', 'स्मार्ट डेस्क', 'डैशबोर्ड'] },
      answer: {
        en: { text: "**SmartDesk Web App** — Interactive Web Application. A task-dashboard demo: add, complete, filter and delete tasks and watch the stats and progress bar update. Data is saved only in your own browser.", actions: [A.sd, A.askProjects] },
        bn: { text: '**SmartDesk Web App** — ইন্টারঅ্যাক্টিভ ওয়েব অ্যাপ্লিকেশন। একটি টাস্ক-ড্যাশবোর্ড ডেমো: টাস্ক যোগ, সম্পন্ন, ফিল্টার ও মুছুন এবং পরিসংখ্যান ও প্রগ্রেস বার বদলাতে দেখুন। ডেটা শুধু আপনার নিজের ব্রাউজারে সংরক্ষিত হয়।', actions: [A.sd, A.askProjects] },
        hi: { text: '**SmartDesk Web App** — इंटरैक्टिव वेब एप्लिकेशन। एक टास्क-डैशबोर्ड डेमो: टास्क जोड़ें, पूरा करें, फ़िल्टर करें और हटाएँ, और आँकड़े व प्रोग्रेस बार बदलते देखें। डेटा सिर्फ़ आपके अपने ब्राउज़र में सेव होता है।', actions: [A.sd, A.askProjects] } } },

    { id: 'pc',
      keys: { en: ['pixelcraft', 'pixel craft', 'agency', 'gallery'], bn: ['পিক্সেলক্রাফট', 'পিক্সেল ক্রাফট', 'গ্যালারি'], hi: ['पिक्सेलक्राफ्ट', 'पिक्सेल क्राफ्ट', 'गैलरी'] },
      answer: {
        en: { text: "**PixelCraft Digital** — Creative Web Experience. A concept agency website with a mobile menu, service tabs, a filterable portfolio gallery (Web Design / Branding / Motion) with preview windows, and a demo contact form that sends nothing.", actions: [A.pc, A.askProjects] },
        bn: { text: '**PixelCraft Digital** — ক্রিয়েটিভ ওয়েব এক্সপেরিয়েন্স। একটি কনসেপ্ট এজেন্সি ওয়েবসাইট: মোবাইল মেনু, সার্ভিস ট্যাব, ফিল্টারযোগ্য পোর্টফোলিও গ্যালারি (Web Design / Branding / Motion) প্রিভিউ উইন্ডোসহ, এবং একটি ডেমো কন্ট্যাক্ট ফর্ম যা কিছুই পাঠায় না।', actions: [A.pc, A.askProjects] },
        hi: { text: '**PixelCraft Digital** — क्रिएटिव वेब एक्सपीरियंस। एक कॉन्सेप्ट एजेंसी वेबसाइट: मोबाइल मेन्यू, सर्विस टैब, फ़िल्टर होने वाली पोर्टफ़ोलियो गैलरी (Web Design / Branding / Motion) प्रीव्यू विंडो के साथ, और एक डेमो कॉन्टैक्ट फ़ॉर्म जो कुछ भेजता नहीं।', actions: [A.pc, A.askProjects] } } },

    { id: 'labs',
      keys: { en: ['html lab', 'css lab', 'javascript lab', 'js lab', 'gsap lab', 'lab', 'labs', 'code lab*', 'editor*', 'practice code', 'run code', 'try code', 'playground', 'sandbox'], bn: ['ল্যাব', 'কোড ল্যাব', 'এডিটর', 'কোড চালান', 'কোড লিখ'], hi: ['लैब', 'कोड लैब', 'एडिटर', 'कोड चला', 'कोड लिख'] },
      answer: {
        en: { text: "The **Code Labs** are real editors that run in your browser:\n• HTML Lab, CSS Lab, JavaScript Lab (with console output and error messages) and GSAP Animation Lab\n• Buttons: Run, Reset, Copy Code, Save Code, Load Saved\n• Your code runs in a sandboxed frame, separate from the portfolio\n• Saved code stays only in this browser/device\n• The GSAP lab needs internet to load GSAP\n\nOpen them from the Skills cards, or use the buttons below.", actions: [A.html, A.css, A.js, A.gsap, A.skills] },
        bn: { text: '**কোড ল্যাব** হলো আপনার ব্রাউজারেই চলা আসল এডিটর:\n• HTML ল্যাব, CSS ল্যাব, JavaScript ল্যাব (কনসোল আউটপুট ও এরর মেসেজসহ) এবং GSAP অ্যানিমেশন ল্যাব\n• বাটন: Run, Reset, Copy Code, Save Code, Load Saved\n• আপনার কোড পোর্টফোলিও থেকে আলাদা স্যান্ডবক্স ফ্রেমে চলে\n• সেভ করা কোড শুধু এই ব্রাউজার/ডিভাইসে থাকে\n• GSAP ল্যাব লোড করতে ইন্টারনেট লাগে\n\nSkills কার্ড থেকে বা নিচের বাটন দিয়ে খুলুন।', actions: [A.html, A.css, A.js, A.gsap, A.skills] },
        hi: { text: '**कोड लैब** असली एडिटर हैं जो आपके ब्राउज़र में चलते हैं:\n• HTML लैब, CSS लैब, JavaScript लैब (कंसोल आउटपुट और एरर मैसेज के साथ) और GSAP एनिमेशन लैब\n• बटन: Run, Reset, Copy Code, Save Code, Load Saved\n• आपका कोड पोर्टफ़ोलियो से अलग सैंडबॉक्स फ़्रेम में चलता है\n• सेव किया कोड सिर्फ़ इसी ब्राउज़र/डिवाइस में रहता है\n• GSAP लैब को GSAP लोड करने के लिए इंटरनेट चाहिए\n\nSkills कार्ड से या नीचे के बटन से खोलें।', actions: [A.html, A.css, A.js, A.gsap, A.skills] } } },

    { id: 'navigation',
      keys: { en: ['navigat*', 'menu', 'how to use', 'how do i use', 'how does this site', 'how to use this website', 'where is', 'where can i find', 'sections', 'guide', 'tour', 'kivabe use', 'kaise use'], bn: ['নেভিগেশন', 'মেনু', 'কীভাবে ব্যবহার', 'কিভাবে ব্যবহার', 'কোথায় পাব', 'সাইটে কীভাবে', 'সাইটে কিভাবে', 'ঘুরব', 'গাইড'], hi: ['नेविगेट', 'नेविगेशन', 'मेन्यू', 'कैसे इस्तेमाल', 'कैसे इस्तमाल', 'कहाँ मिलेगा', 'साइट पर कैसे', 'गाइड'] },
      answer: {
        en: { text: "How this website works:\n• The top menu has **About, Skills, Projects, Contact**\n• **Skills** cards open the Code Labs\n• **Selected Work** cards open demo pages with Live Demo; View Code says the source is not connected yet\n• **Contact** opens the Contact page (QR card, email, phone) with a Back to Portfolio button\n• The browser Back button returns to the welcome page", actions: [A.about, A.skills, A.projects, A.contact] },
        bn: { text: 'এই ওয়েবসাইট যেভাবে কাজ করে:\n• উপরের মেনুতে আছে **About, Skills, Projects, Contact**\n• **Skills** কার্ড খুললে কোড ল্যাব খোলে\n• **Selected Work** কার্ডে Live Demo দিলে ডেমো পেজ খোলে; View Code জানায় সোর্স কোড এখনো সংযুক্ত নয়\n• **Contact** খুললে কন্ট্যাক্ট পেজ (QR কার্ড, ইমেইল, ফোন) আসে, সঙ্গে Back to Portfolio বাটন\n• ব্রাউজারের Back বাটন চাপলে ওয়েলকাম পেজে ফেরা যায়', actions: [A.about, A.skills, A.projects, A.contact] },
        hi: { text: 'यह वेबसाइट ऐसे काम करती है:\n• ऊपर के मेन्यू में **About, Skills, Projects, Contact** हैं\n• **Skills** कार्ड खोलने पर कोड लैब खुलती हैं\n• **Selected Work** कार्ड में Live Demo से डेमो पेज खुलता है; View Code बताता है कि सोर्स कोड अभी जुड़ा नहीं है\n• **Contact** खोलने पर कॉन्टैक्ट पेज (QR कार्ड, ईमेल, फ़ोन) खुलता है, साथ में Back to Portfolio बटन\n• ब्राउज़र का Back बटन वेलकम पेज पर वापस ले जाता है', actions: [A.about, A.skills, A.projects, A.contact] } } },

    { id: 'contact',
      keys: { en: ['contact*', 'email', 'e-mail', 'mail', 'phone', 'phone number', 'mobile number', 'whatsapp number', 'call', 'reach', 'get in touch', 'talk to rizwan', 'whatsapp', 'instagram', 'qr'], bn: ['যোগাযোগ', 'ইমেইল', 'ইমেল', 'ফোন', 'নম্বর', 'নাম্বার', 'কল', 'ইনস্টাগ্রাম', 'কিউআর'], hi: ['संपर्क', 'सम्पर्क', 'ईमेल', 'फ़ोन', 'फोन', 'नंबर', 'नम्बर', 'कॉल', 'इंस्टाग्राम', 'क्यूआर'] },
      answer: {
        en: { text: 'You can contact Rizwan here:\n• Email: **' + C.email + '**\n• Phone: **' + C.phone + '**\n\nThe Contact page also has his Instagram QR card (scan it with another phone).', actions: [A.contact, A.mail, A.call] },
        bn: { text: 'রিজওয়ানের সঙ্গে যোগাযোগ করতে পারেন:\n• ইমেইল: **' + C.email + '**\n• ফোন: **' + C.phone + '**\n\nContact পেজে তাঁর Instagram QR কার্ডও আছে (অন্য ফোন দিয়ে স্ক্যান করুন)।', actions: [A.contact, A.mail, A.call] },
        hi: { text: 'आप रिज़वान से यहाँ संपर्क कर सकते हैं:\n• ईमेल: **' + C.email + '**\n• फ़ोन: **' + C.phone + '**\n\nContact पेज पर उनका Instagram QR कार्ड भी है (दूसरे फ़ोन से स्कैन करें)।', actions: [A.contact, A.mail, A.call] } } },

    { id: 'about',
      keys: { en: ['about section', 'about this site', 'about this website', 'about the portfolio', 'what is this website', 'what is this site', 'what is this portfolio'], bn: ['এই সাইট', 'এই ওয়েবসাইট', 'এই পোর্টফোলিও', 'অ্যাবাউট'], hi: ['यह साइट', 'यह वेबसाइट', 'यह पोर्टफ़ोलियो', 'यह पोर्टफोलियो', 'अबाउट'] },
      answer: {
        en: { text: "This is the portfolio of **Rizwan Hoque**, an aspiring web developer. It has a scroll-animated hero, an About section, Skills (which open Code Labs), Selected Work (demo pages) and a Contact page.", actions: [A.about, A.skills, A.projects] },
        bn: { text: 'এটি **রিজওয়ান হক**-এর পোর্টফোলিও — একজন উদীয়মান ওয়েব ডেভেলপার। এখানে আছে স্ক্রল-অ্যানিমেটেড হিরো, About, Skills (যেগুলো কোড ল্যাব খোলে), Selected Work (ডেমো পেজ) এবং একটি Contact পেজ।', actions: [A.about, A.skills, A.projects] },
        hi: { text: 'यह **रिज़वान हक़** का पोर्टफ़ोलियो है — एक उभरते वेब डेवलपर। इसमें स्क्रॉल-एनिमेटेड हीरो, About, Skills (जो कोड लैब खोलती हैं), Selected Work (डेमो पेज) और एक Contact पेज है।', actions: [A.about, A.skills, A.projects] } } },

    { id: 'language',
      keys: { en: ['language*', 'bengali', 'bangla', 'hindi', 'english', 'speak', 'translate'], bn: ['ভাষা', 'বাংলা', 'হিন্দি', 'ইংরেজি', 'ইংলিশ'], hi: ['भाषा', 'बंगाली', 'हिन्दी', 'हिंदी', 'अंग्रेज़ी', 'अंग्रेजी'] },
      answer: {
        en: { text: 'I understand **English, Bengali (বাংলা) and Hindi (हिन्दी)**. Use the EN / বাং / हिं buttons in the header, or simply type in your language and I will reply in it.' },
        bn: { text: 'আমি **ইংরেজি, বাংলা ও হিন্দি** বুঝি। হেডারের EN / বাং / हिं বাটন ব্যবহার করুন, অথবা আপনার ভাষায় লিখুন — আমি সেই ভাষাতেই উত্তর দেব।' },
        hi: { text: 'मैं **अंग्रेज़ी, बंगाली (বাংলা) और हिन्दी** समझता हूँ। हेडर के EN / বাং / हिं बटन इस्तेमाल करें, या बस अपनी भाषा में लिखें — मैं उसी भाषा में जवाब दूँगा।' } } },

    { id: 'ai',
      keys: { en: ['are you ai', 'are you real', 'are you chatgpt', 'chatgpt', 'openai', 'gemini', 'google gemini', 'gpt', 'llm', 'real ai', 'artificial intelligence', 'language model', 'phase 2', 'api', 'are you a bot', 'bot'], bn: ['তুমি কি এআই', 'আপনি কি এআই', 'এআই', 'জেমিনাই', 'চ্যাটজিপিটি', 'বট', 'আসল এআই'], hi: ['क्या आप एआई', 'क्या तुम एआई', 'एआई', 'जेमिनी', 'चैटजीपीटी', 'बॉट', 'असली एआई'] },
      answer: {
        en: { text: "In **Live AI Mode**, I am powered by Google Gemini via the backend. I can answer complex coding, technical, and general questions. In **Demo Mode**, I answer offline from a local verified knowledge base." },
        bn: { text: "**লাইভ এআই মোডে** আমি ব্যাকএন্ডের মাধ্যমে Google Gemini দ্বারা পরিচালিত। আমি প্রোগ্রামিং, টেকনিক্যাল ও সাধারণ যেকোনো প্রশ্নের বুদ্ধিমান উত্তর দিতে পারি। **ডেমো মোডে** আমি অফলাইনে লোকাল নলেজ বেস থেকে উত্তর দিই।" },
        hi: { text: "**लाइव AI मोड** में मैं बैकएंड के ज़रिए Google Gemini द्वारा संचालित हूँ। मैं जटिल कोडिंग और सामान्य सवालों के जवाब दे सकता हूँ। **डेमो मोड** में मैं ऑफ़लाइन नॉलेज बेस से जवाब देता हूँ।" } } },

    { id: 'unknownPersonal',
      keys: { en: ['hire', 'freelance', 'available', 'availability', 'salary', 'rate', 'price', 'cost', 'experience', 'education', 'qualification*', 'degree', 'age', 'old is', 'where does', 'where do you live', 'location', 'address', 'client*', 'award*', 'certificate*', 'job'], bn: ['নিয়োগ', 'ফ্রিল্যান্স', 'বেতন', 'অভিজ্ঞতা', 'শিক্ষা', 'যোগ্যতা', 'বয়স', 'ঠিকানা', 'কোথায় থাকে', 'ক্লায়েন্ট', 'পুরস্কার', 'সার্টিফিকেট', 'চাকরি'], hi: ['नौकरी', 'हायर', 'फ्रीलांस', 'सैलरी', 'वेतन', 'अनुभव', 'शिक्षा', 'योग्यता', 'उम्र', 'पता', 'कहाँ रहते', 'क्लाइंट', 'पुरस्कार', 'सर्टिफिकेट'] },
      answer: {
        en: { text: "I don't have verified information about that, because the portfolio doesn't list it, and I won't guess.\n\nPlease ask Rizwan directly:\n• Email: **" + C.email + "**\n• Phone: **" + C.phone + "**", actions: [A.contact, A.mail, A.call] },
        bn: { text: 'এ বিষয়ে আমার কাছে যাচাই করা তথ্য নেই, কারণ পোর্টফোলিওতে তা দেওয়া নেই — আর আমি আন্দাজে বলব না।\n\nদয়া করে সরাসরি রিজওয়ানকে জিজ্ঞাসা করুন:\n• ইমেইল: **' + C.email + '**\n• ফোন: **' + C.phone + '**', actions: [A.contact, A.mail, A.call] },
        hi: { text: 'इस बारे में मेरे पास पुष्ट जानकारी नहीं है, क्योंकि पोर्टफ़ोलियो में यह नहीं दी गई है — और मैं अंदाज़ा नहीं लगाऊँगा।\n\nकृपया सीधे रिज़वान से पूछें:\n• ईमेल: **' + C.email + '**\n• फ़ोन: **' + C.phone + '**', actions: [A.contact, A.mail, A.call] } } },

    { id: 'help',
      keys: { en: ['help', 'what can you do', 'what do you know', 'options', 'commands', 'features'], bn: ['সাহায্য', 'কী করতে পারো', 'কি করতে পারো', 'কী করতে পারেন', 'কি করতে পারেন'], hi: ['मदद', 'क्या कर सकते', 'क्या कर सकती', 'क्या जानते'] },
      answer: {
        en: { text: 'I can help with:\n• Who created this site and assistant\n• Rizwan\'s skills\n• The four projects\n• The Code Labs (HTML, CSS, JavaScript, GSAP)\n• How to navigate the website\n• How to contact Rizwan', actions: [A.askSkills, A.askProjects, A.askLabs, A.askContact] },
        bn: { text: 'আমি সাহায্য করতে পারি:\n• এই সাইট ও অ্যাসিস্ট্যান্টের স্রষ্টা কে\n• রিজওয়ানের স্কিল\n• চারটি প্রজেক্ট\n• কোড ল্যাব (HTML, CSS, JavaScript, GSAP)\n• ওয়েবসাইটে কীভাবে ঘুরবেন\n• রিজওয়ানের সঙ্গে কীভাবে যোগাযোগ করবেন', actions: [A.askSkills, A.askProjects, A.askLabs, A.askContact] },
        hi: { text: 'मैं इनमें मदद कर सकता हूँ:\n• इस साइट और असिस्टेंट को किसने बनाया\n• रिज़वान की स्किल्स\n• चारों प्रोजेक्ट\n• कोड लैब (HTML, CSS, JavaScript, GSAP)\n• वेबसाइट पर नेविगेट कैसे करें\n• रिज़वान से संपर्क कैसे करें', actions: [A.askSkills, A.askProjects, A.askLabs, A.askContact] } } },

    { id: 'thanks',
      keys: { en: ['thanks', 'thank you', 'thx', 'great', 'nice', 'awesome', 'dhonnobad', 'shukriya', 'dhanyavad'], bn: ['ধন্যবাদ', 'থ্যাংক', 'শুক্রিয়া', 'দারুণ', 'অসাধারণ'], hi: ['धन्यवाद', 'शुक्रिया', 'थैंक', 'बढ़िया', 'शानदार'] },
      answer: {
        en: { text: "You're welcome! 😊 Ask me anything else about Rizwan's portfolio." },
        bn: { text: 'আপনাকেও ধন্যবাদ! 😊 রিজওয়ানের পোর্টফোলিও নিয়ে আর কিছু জানতে চাইলে জিজ্ঞাসা করুন।' },
        hi: { text: 'आपका स्वागत है! 😊 रिज़वान के पोर्टफ़ोलियो के बारे में और कुछ पूछना हो तो पूछिए।' } } },

    { id: 'bye',
      keys: { en: ['bye', 'goodbye', 'see you', 'good night'], bn: ['বিদায়', 'আবার দেখা হবে', 'শুভ রাত্রি'], hi: ['अलविदा', 'फिर मिलेंगे', 'शुभ रात्रि', 'बाय'] },
      answer: {
        en: { text: 'Goodbye! 👋 Thanks for visiting Rizwan\'s portfolio.' },
        bn: { text: 'বিদায়! 👋 রিজওয়ানের পোর্টফোলিও দেখার জন্য ধন্যবাদ।' },
        hi: { text: 'अलविदा! 👋 रिज़वान का पोर्टफ़ोलियो देखने के लिए धन्यवाद।' } } }
  ];

  var fallback = {
    en: { text: "Sorry, I can't answer that in **Demo Mode** – live AI is not connected right now. I only know Rizwan's portfolio topics here (skills, projects, Code Labs, navigation, contact).\n\nTry one of these:", actions: [A.askSkills, A.askProjects, A.askLabs, A.askContact] },
    bn: { text: 'দুঃখিত, **ডেমো মোডে** আমি এর উত্তর দিতে পারছি না — এই মুহূর্তে লাইভ এআই যুক্ত নেই। এখানে আমি শুধু রিজওয়ানের পোর্টফোলিওর বিষয় (স্কিল, প্রজেক্ট, কোড ল্যাব, নেভিগেশন, যোগাযোগ) জানি।\n\nএগুলো চেষ্টা করুন:', actions: [A.askSkills, A.askProjects, A.askLabs, A.askContact] },
    hi: { text: 'माफ़ कीजिए, **डेमो मोड** में मैं इसका जवाब नहीं दे सकता — अभी लाइव AI जुड़ा नहीं है। यहाँ मैं सिर्फ़ रिज़वान के पोर्टफ़ोलियो के विषय (स्किल्स, प्रोजेक्ट्स, कोड लैब, नेविगेशन, संपर्क) जानता हूँ।\n\nइनमें से कुछ आज़माएँ:', actions: [A.askSkills, A.askProjects, A.askLabs, A.askContact] }
  };

  return { version: 2, contact: C, languages: { en: 'EN', bn: 'বাং', hi: 'हिं' }, ui: ui, welcome: welcome, welcomeAI: welcomeAI, suggestions: suggestions, intents: intents, fallback: fallback };
})();
