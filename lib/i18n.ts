// Fixed UI and voice-prompt strings for the visitor experience, pre-translated so
// they cost no API calls and work offline. Missing keys fall back to English.
import type { LangCode } from "./languages";

export type PhraseKey =
  | "next" | "back" | "repeat" | "hearOwner" | "step" | "of" | "holdToAsk" | "arrived" | "showMap"
  | "askOwner" | "chooseLang" | "confirmLang" | "noise" | "tapMic" | "unsure" | "yes" | "no"
  | "error" | "whichLandmark" | "listening" | "thinking" | "waitingOwner" | "ownerReplied"
  | "houseRules" | "youArrived" | "away" | "emergency" | "important" | "thanks" | "notConfirmed"
  | "fallback" | "ownerSaid" | "gpsOff" | "clarify" | "talkOwner" | "talkOwnerHint" | "holdToTalk"
  | "sent" | "close" | "stillLost" | "arrivedRules" | "checkIntro" | "offline" | "autoplay" | "detecting" | "start" | "micBlocked" | "examples" | "replayAll"
  | "oRoute" | "oReadback" | "oConfirm" | "oRules" | "oChanged" | "oPin" | "oSaved" | "oNoRules"
  | "typeMessage" | "send";

type Dict = Partial<Record<PhraseKey, string>>;

const en: Record<PhraseKey, string> = {
  next: "Next", back: "Back", repeat: "Repeat", hearOwner: "Hear owner say it", step: "Step", of: "of",
  holdToAsk: "Hold to ask", arrived: "I've arrived", showMap: "Show map", askOwner: "Ask owner",
  chooseLang: "Say your language, or say anything.", confirmLang: "{lang}, okay?",
  noise: "Too much noise. Hold the phone closer and say it again.", tapMic: "Tap the mic when ready.",
  unsure: "I'm not sure. Shall I ask the owner?", yes: "Yes", no: "No",
  error: "Something went wrong. The directions are on screen.", whichLandmark: "Which landmark can you see?",
  listening: "Listening", thinking: "Thinking", waitingOwner: "Asked the owner. Waiting for a reply.",
  ownerReplied: "The owner replied", houseRules: "House rules", youArrived: "You have arrived",
  away: "away", emergency: "Emergency route", important: "Important", thanks: "Thank you.",
  notConfirmed: "Please listen once more.", fallback: "We'll use {to} because {from} voice isn't available yet.",
  ownerSaid: "Owner's words", gpsOff: "Location is off",
  clarify: "Are you at the {a} or at the {b}?", talkOwner: "Talk to the owner",
  talkOwnerHint: "Your voice is translated for the owner. Their reply plays in your language.",
  holdToTalk: "Hold to talk", sent: "Sent", close: "Close", stillLost: "Still lost?",
  arrivedRules: "Before you go in, please listen to the house rules.", checkIntro: "Quick check.",
  offline: "Offline. Directions saved on this phone still work.", autoplay: "Playing the full route",
  detecting: "Finding your language", start: "Start", micBlocked: "Microphone is blocked. Use the buttons below.",
  examples: "Try: \u201cI'm at the temple, where now?\u201d", replayAll: "Play full route again",
  oRoute: "Tell me how to reach your home from the nearest main road.",
  oReadback: "I understood {n} steps.", oConfirm: "Say correct, or tell me what to change.",
  oRules: "Anything visitors should know?", oChanged: "Updated step {n}.",
  oPin: "Check the pin on the map. Drag it to your gate.", oSaved: "Saved. Share your link with visitors.",
  oNoRules: "No house rules. You can add them later.",
  typeMessage: "Or type a message", send: "Send",
};

const T: Record<LangCode, Dict> = {
  "en-IN": en,
  "hi-IN": {
    offline: "ऑफ़लाइन। इस फ़ोन में सेव रास्ता अब भी चलेगा।", autoplay: "पूरा रास्ता चल रहा है", typeMessage: "या मैसेज लिखें", send: "भेजें",
    oRoute: "मुख्य सड़क से आपके घर तक कैसे पहुँचें, बताइए।", oReadback: "मैंने {n} कदम समझे।", oConfirm: "सही है तो \"सही\" बोलिए, या बताइए क्या बदलना है।", oRules: "मेहमानों को कुछ बताना है?", oChanged: "कदम {n} बदल दिया।", oPin: "नक्शे पर पिन देखिए। उसे अपने गेट तक खींचिए।", oSaved: "सेव हो गया। अपना लिंक मेहमानों को भेजिए।",
    start: "शुरू करें", examples: "जैसे: \u201cमंदिर पे हूँ, अब किधर?\u201d", micBlocked: "माइक बंद है। नीचे के बटन इस्तेमाल करें।", replayAll: "पूरा रास्ता फिर से सुनें",
    clarify: "क्या आप {a} पर हैं या {b} पर?", talkOwner: "मालिक से बात करें", holdToTalk: "बोलने के लिए दबाकर रखें", sent: "भेज दिया", close: "बंद करें", stillLost: "अब भी रास्ता नहीं मिला?", arrivedRules: "अंदर जाने से पहले घर के नियम सुनिए।", checkIntro: "एक छोटा सवाल।", talkOwnerHint: "आपकी आवाज़ मालिक की भाषा में जाएगी। जवाब आपकी भाषा में सुनाई देगा।",
    next: "आगे", back: "पीछे", repeat: "फिर से", hearOwner: "मालिक की आवाज़ सुनें", step: "कदम", of: "में से",
    holdToAsk: "पूछने के लिए दबाकर रखें", arrived: "मैं पहुँच गया", showMap: "नक्शा दिखाएँ", askOwner: "मालिक से पूछें",
    chooseLang: "अपनी भाषा बोलिए, या कुछ भी बोलिए।", confirmLang: "{lang}, ठीक है?",
    noise: "बहुत शोर है। फ़ोन पास रखकर फिर से बोलिए।", tapMic: "तैयार हों तो माइक दबाइए।",
    unsure: "मुझे पक्का नहीं पता। क्या मैं मालिक से पूछूँ?", yes: "हाँ", no: "नहीं",
    error: "कुछ गड़बड़ हुई। रास्ता स्क्रीन पर है।", whichLandmark: "आपको कौन सी जगह दिख रही है?",
    listening: "सुन रहा हूँ", thinking: "सोच रहा हूँ", waitingOwner: "मालिक से पूछा है। जवाब का इंतज़ार है।",
    ownerReplied: "मालिक ने जवाब दिया", houseRules: "घर के नियम", youArrived: "आप पहुँच गए",
    away: "दूर", emergency: "इमरजेंसी रास्ता", important: "ज़रूरी", thanks: "धन्यवाद।",
    notConfirmed: "कृपया एक बार और सुनिए।", ownerSaid: "मालिक के शब्द", gpsOff: "लोकेशन बंद है",
  },
  "kn-IN": {
    offline: "ಆಫ್‌ಲೈನ್. ಈ ಫೋನ್‌ನಲ್ಲಿ ಉಳಿಸಿದ ದಾರಿ ಈಗಲೂ ಕೆಲಸ ಮಾಡುತ್ತದೆ.", autoplay: "ಪೂರ್ತಿ ದಾರಿ ಪ್ಲೇ ಆಗುತ್ತಿದೆ", typeMessage: "ಅಥವಾ ಸಂದೇಶ ಟೈಪ್ ಮಾಡಿ", send: "ಕಳುಹಿಸಿ",
    oRoute: "ಹತ್ತಿರದ ಮುಖ್ಯ ರಸ್ತೆಯಿಂದ ನಿಮ್ಮ ಮನೆಗೆ ಹೇಗೆ ಬರುವುದು ಎಂದು ಹೇಳಿ.", oReadback: "ನಾನು {n} ಹಂತಗಳನ್ನು ಅರ್ಥಮಾಡಿಕೊಂಡೆ.", oConfirm: "ಸರಿ ಇದ್ದರೆ \"ಸರಿ\" ಎನ್ನಿ, ಅಥವಾ ಏನು ಬದಲಾಯಿಸಬೇಕು ಹೇಳಿ.", oRules: "ಬರುವವರಿಗೆ ಏನಾದರೂ ತಿಳಿಸಬೇಕೇ?", oChanged: "ಹಂತ {n} ಬದಲಾಯಿಸಲಾಗಿದೆ.", oPin: "ನಕ್ಷೆಯಲ್ಲಿ ಪಿನ್ ನೋಡಿ. ಅದನ್ನು ನಿಮ್ಮ ಗೇಟ್‌ಗೆ ಎಳೆಯಿರಿ.", oSaved: "ಸೇವ್ ಆಯಿತು. ನಿಮ್ಮ ಲಿಂಕ್ ಹಂಚಿಕೊಳ್ಳಿ.",
    start: "ಶುರು ಮಾಡಿ", examples: "ಉದಾ: \u201cದೇವಸ್ಥಾನದ ಹತ್ತಿರ ಇದ್ದೇನೆ, ಈಗ ಎಲ್ಲಿ?\u201d", micBlocked: "ಮೈಕ್ ಬ್ಲಾಕ್ ಆಗಿದೆ. ಕೆಳಗಿನ ಬಟನ್ ಬಳಸಿ.", replayAll: "ಪೂರ್ತಿ ದಾರಿ ಮತ್ತೆ ಕೇಳಿ",
    clarify: "ನೀವು {a} ಹತ್ತಿರ ಇದ್ದೀರಾ ಅಥವಾ {b} ಹತ್ತಿರ?", talkOwner: "ಮಾಲೀಕರ ಜೊತೆ ಮಾತನಾಡಿ", holdToTalk: "ಮಾತನಾಡಲು ಒತ್ತಿ ಹಿಡಿಯಿರಿ", sent: "ಕಳುಹಿಸಲಾಗಿದೆ", close: "ಮುಚ್ಚಿ", stillLost: "ಇನ್ನೂ ದಾರಿ ಸಿಗಲಿಲ್ಲವೇ?", arrivedRules: "ಒಳಗೆ ಹೋಗುವ ಮೊದಲು ಮನೆಯ ನಿಯಮಗಳನ್ನು ಕೇಳಿ.", checkIntro: "ಒಂದು ಚಿಕ್ಕ ಪ್ರಶ್ನೆ.", talkOwnerHint: "ನಿಮ್ಮ ಮಾತು ಮಾಲೀಕರ ಭಾಷೆಗೆ ಅನುವಾದವಾಗುತ್ತದೆ. ಉತ್ತರ ನಿಮ್ಮ ಭಾಷೆಯಲ್ಲಿ ಕೇಳುತ್ತದೆ.",
    next: "ಮುಂದೆ", back: "ಹಿಂದೆ", repeat: "ಮತ್ತೆ", hearOwner: "ಮಾಲೀಕರ ಧ್ವನಿ ಕೇಳಿ", step: "ಹಂತ", of: "ರಲ್ಲಿ",
    holdToAsk: "ಕೇಳಲು ಒತ್ತಿ ಹಿಡಿಯಿರಿ", arrived: "ನಾನು ತಲುಪಿದೆ", showMap: "ನಕ್ಷೆ ತೋರಿಸಿ", askOwner: "ಮಾಲೀಕರನ್ನು ಕೇಳಿ",
    chooseLang: "ನಿಮ್ಮ ಭಾಷೆ ಹೇಳಿ, ಅಥವಾ ಏನಾದರೂ ಹೇಳಿ.", confirmLang: "{lang}, ಸರಿನಾ?",
    noise: "ತುಂಬಾ ಗದ್ದಲ ಇದೆ. ಫೋನ್ ಹತ್ತಿರ ಹಿಡಿದು ಮತ್ತೆ ಹೇಳಿ.", tapMic: "ಸಿದ್ಧವಾದಾಗ ಮೈಕ್ ಒತ್ತಿ.",
    unsure: "ನನಗೆ ಖಚಿತವಿಲ್ಲ. ಮಾಲೀಕರನ್ನು ಕೇಳಲೇ?", yes: "ಹೌದು", no: "ಬೇಡ",
    error: "ಏನೋ ತಪ್ಪಾಯಿತು. ದಾರಿ ಪರದೆಯ ಮೇಲಿದೆ.", whichLandmark: "ನಿಮಗೆ ಯಾವ ಜಾಗ ಕಾಣುತ್ತಿದೆ?",
    listening: "ಕೇಳುತ್ತಿದ್ದೇನೆ", thinking: "ಯೋಚಿಸುತ್ತಿದ್ದೇನೆ", waitingOwner: "ಮಾಲೀಕರನ್ನು ಕೇಳಿದ್ದೇನೆ. ಉತ್ತರಕ್ಕೆ ಕಾಯುತ್ತಿದ್ದೇನೆ.",
    ownerReplied: "ಮಾಲೀಕರು ಉತ್ತರಿಸಿದ್ದಾರೆ", houseRules: "ಮನೆಯ ನಿಯಮಗಳು", youArrived: "ನೀವು ತಲುಪಿದ್ದೀರಿ",
    away: "ದೂರ", emergency: "ತುರ್ತು ದಾರಿ", important: "ಮುಖ್ಯ", thanks: "ಧನ್ಯವಾದ.",
    notConfirmed: "ದಯವಿಟ್ಟು ಇನ್ನೊಮ್ಮೆ ಕೇಳಿ.", ownerSaid: "ಮಾಲೀಕರ ಮಾತು", gpsOff: "ಲೊಕೇಶನ್ ಆಫ್ ಆಗಿದೆ",
  },
  "bn-IN": {
    offline: "অফলাইন। এই ফোনে সেভ করা রাস্তা এখনও চলবে।", autoplay: "পুরো রাস্তা চলছে", typeMessage: "অথবা মেসেজ লিখুন", send: "পাঠান",
    oRoute: "মেন রোড থেকে আপনার বাড়িতে কীভাবে আসতে হয়, বলুন।", oReadback: "আমি {n}টা ধাপ বুঝেছি।", oConfirm: "ঠিক থাকলে \"ঠিক আছে\" বলুন, বা বলুন কী বদলাতে হবে।", oRules: "অতিথিদের কিছু জানানোর আছে?", oChanged: "ধাপ {n} বদলানো হয়েছে।", oPin: "ম্যাপে পিনটা দেখুন। গেট পর্যন্ত টেনে আনুন।", oSaved: "সেভ হয়েছে। আপনার লিংক শেয়ার করুন।",
    start: "শুরু করুন", examples: "যেমন: \u201cমন্দিরের কাছে আছি, এখন কোন দিকে?\u201d", micBlocked: "মাইক বন্ধ আছে। নিচের বোতামগুলো ব্যবহার করুন।", replayAll: "পুরো রাস্তা আবার শুনুন",
    clarify: "আপনি কি {a}-এর কাছে আছেন, না {b}-এর কাছে?", talkOwner: "মালিকের সাথে কথা বলুন", holdToTalk: "কথা বলতে চেপে ধরুন", sent: "পাঠানো হয়েছে", close: "বন্ধ করুন", stillLost: "এখনও রাস্তা পাচ্ছেন না?", arrivedRules: "ভেতরে যাওয়ার আগে বাড়ির নিয়মগুলো শুনুন।", checkIntro: "একটা ছোট প্রশ্ন।", talkOwnerHint: "আপনার কথা মালিকের ভাষায় অনুবাদ হবে। উত্তর আপনার ভাষায় শুনবেন।",
    next: "পরেরটা", back: "আগেরটা", repeat: "আরেকবার", hearOwner: "মালিকের গলায় শুনুন", step: "ধাপ", of: "এর মধ্যে",
    holdToAsk: "জিজ্ঞেস করতে চেপে ধরুন", arrived: "পৌঁছে গেছি", showMap: "ম্যাপ দেখান", askOwner: "মালিককে জিজ্ঞেস করুন",
    chooseLang: "আপনার ভাষা বলুন, বা যা খুশি বলুন।", confirmLang: "{lang}, ঠিক আছে?",
    noise: "খুব আওয়াজ। ফোন কাছে ধরে আবার বলুন।", tapMic: "তৈরি হলে মাইক টিপুন।",
    unsure: "আমি নিশ্চিত নই। মালিককে জিজ্ঞেস করব?", yes: "হ্যাঁ", no: "না",
    error: "কিছু একটা সমস্যা হয়েছে। রাস্তা স্ক্রিনে আছে।", whichLandmark: "আপনি কোন জায়গাটা দেখতে পাচ্ছেন?",
    listening: "শুনছি", thinking: "ভাবছি", waitingOwner: "মালিককে জিজ্ঞেস করেছি। উত্তরের অপেক্ষা।",
    ownerReplied: "মালিক উত্তর দিয়েছেন", houseRules: "বাড়ির নিয়ম", youArrived: "আপনি পৌঁছে গেছেন",
    away: "দূরে", emergency: "জরুরি রাস্তা", important: "জরুরি", thanks: "ধন্যবাদ।",
    notConfirmed: "দয়া করে আরেকবার শুনুন।", ownerSaid: "মালিকের কথা", gpsOff: "লোকেশন বন্ধ",
  },
  "ta-IN": {
    talkOwnerHint: "உங்கள் குரல் உரிமையாளரின் மொழியில் மொழிபெயர்க்கப்படும். பதில் உங்கள் மொழியில் கேட்கும்.", sent: "அனுப்பப்பட்டது", close: "மூடு", checkIntro: "ஒரு சிறிய கேள்வி.", offline: "ஆஃப்லைன். இந்த போனில் சேமித்த வழி இன்னும் வேலை செய்யும்.", autoplay: "முழு வழியும் ஒலிக்கிறது", micBlocked: "மைக் தடுக்கப்பட்டுள்ளது. கீழே உள்ள பட்டன்களைப் பயன்படுத்துங்கள்.", examples: "உதா: “கோவில் அருகில் இருக்கிறேன், இப்போ எங்கே?”", replayAll: "முழு வழியையும் மீண்டும் கேளுங்கள்", typeMessage: "அல்லது செய்தியை டைப் செய்யுங்கள்", send: "அனுப்பு",
    oRoute: "அருகிலுள்ள மெயின் ரோட்டிலிருந்து உங்கள் வீட்டுக்கு எப்படி வருவது என்று சொல்லுங்கள்.", oReadback: "நான் {n} படிகளைப் புரிந்துகொண்டேன்.", oConfirm: "சரி என்றால் \"சரி\" என்று சொல்லுங்கள், அல்லது என்ன மாற்ற வேண்டும் என்று சொல்லுங்கள்.", oRules: "வருபவர்கள் தெரிந்துகொள்ள வேண்டியது ஏதாவது?", oChanged: "படி {n} மாற்றப்பட்டது.", oPin: "வரைபடத்தில் பின்னைப் பாருங்கள். அதை உங்கள் கேட்டுக்கு இழுக்கவும்.", oSaved: "சேமிக்கப்பட்டது. உங்கள் லிங்கைப் பகிருங்கள்.",
    start: "தொடங்கு",
    clarify: "நீங்கள் {a} அருகில் இருக்கிறீர்களா, அல்லது {b} அருகிலா?", talkOwner: "உரிமையாளரிடம் பேசுங்கள்", holdToTalk: "பேச அழுத்திப் பிடியுங்கள்", stillLost: "இன்னும் வழி தெரியவில்லையா?", arrivedRules: "உள்ளே செல்லும் முன் வீட்டு விதிகளைக் கேளுங்கள்.",
    next: "அடுத்து", back: "முந்தைய", repeat: "மீண்டும்", hearOwner: "உரிமையாளர் குரலில் கேளுங்கள்", step: "படி", of: "இல்",
    holdToAsk: "கேட்க அழுத்திப் பிடியுங்கள்", arrived: "வந்துவிட்டேன்", showMap: "வரைபடம் காட்டு", askOwner: "உரிமையாளரிடம் கேளுங்கள்",
    chooseLang: "உங்கள் மொழியைச் சொல்லுங்கள், அல்லது ஏதாவது சொல்லுங்கள்.", confirmLang: "{lang}, சரியா?",
    noise: "அதிக சத்தம். போனை அருகில் வைத்து மீண்டும் சொல்லுங்கள்.", tapMic: "தயாரானதும் மைக்கை அழுத்துங்கள்.",
    unsure: "எனக்கு உறுதியாகத் தெரியவில்லை. உரிமையாளரிடம் கேட்கட்டுமா?", yes: "ஆம்", no: "வேண்டாம்",
    error: "ஏதோ தவறு நடந்தது. வழி திரையில் உள்ளது.", whichLandmark: "உங்களுக்கு எந்த இடம் தெரிகிறது?",
    listening: "கேட்கிறேன்", thinking: "யோசிக்கிறேன்", waitingOwner: "உரிமையாளரிடம் கேட்டுள்ளேன். பதிலுக்குக் காத்திருக்கிறேன்.",
    ownerReplied: "உரிமையாளர் பதில் அளித்தார்", houseRules: "வீட்டு விதிகள்", youArrived: "நீங்கள் வந்துவிட்டீர்கள்",
    away: "தொலைவில்", emergency: "அவசர வழி", important: "முக்கியம்", thanks: "நன்றி.",
    notConfirmed: "தயவுசெய்து மீண்டும் கேளுங்கள்.", ownerSaid: "உரிமையாளரின் வார்த்தைகள்", gpsOff: "லொகேஷன் ஆஃப்",
  },
  "te-IN": {
    talkOwnerHint: "మీ మాట యజమాని భాషలోకి అనువదించబడుతుంది. జవాబు మీ భాషలో వినిపిస్తుంది.", sent: "పంపబడింది", close: "మూసివేయండి", checkIntro: "ఒక చిన్న ప్రశ్న.", offline: "ఆఫ్‌లైన్. ఈ ఫోన్‌లో సేవ్ చేసిన దారి ఇంకా పని చేస్తుంది.", autoplay: "పూర్తి దారి ప్లే అవుతోంది", micBlocked: "మైక్ బ్లాక్ అయింది. కింది బటన్లు ఉపయోగించండి.", examples: "ఉదా: “గుడి దగ్గర ఉన్నాను, ఇప్పుడు ఎటు?”", replayAll: "పూర్తి దారి మళ్ళీ వినండి", typeMessage: "లేదా మెసేజ్ టైప్ చేయండి", send: "పంపండి",
    oRoute: "దగ్గరి మెయిన్ రోడ్ నుండి మీ ఇంటికి ఎలా రావాలో చెప్పండి.", oReadback: "నేను {n} దశలు అర్థం చేసుకున్నాను.", oConfirm: "సరైతే \"సరే\" అనండి, లేదా ఏమి మార్చాలో చెప్పండి.", oRules: "వచ్చేవారికి ఏమైనా చెప్పాలా?", oChanged: "దశ {n} మార్చబడింది.", oPin: "మ్యాప్‌లో పిన్ చూడండి. దాన్ని మీ గేట్ వరకు లాగండి.", oSaved: "సేవ్ అయింది. మీ లింక్ షేర్ చేయండి.",
    start: "ప్రారంభించండి",
    clarify: "మీరు {a} దగ్గర ఉన్నారా, లేక {b} దగ్గరా?", talkOwner: "యజమానితో మాట్లాడండి", holdToTalk: "మాట్లాడడానికి నొక్కి పట్టుకోండి", stillLost: "ఇంకా దారి దొరకలేదా?", arrivedRules: "లోపలికి వెళ్ళే ముందు ఇంటి నియమాలు వినండి.",
    next: "తర్వాత", back: "వెనుక", repeat: "మళ్ళీ", hearOwner: "యజమాని గొంతులో వినండి", step: "దశ", of: "లో",
    holdToAsk: "అడగడానికి నొక్కి పట్టుకోండి", arrived: "చేరుకున్నాను", showMap: "మ్యాప్ చూపించు", askOwner: "యజమానిని అడగండి",
    chooseLang: "మీ భాష చెప్పండి, లేదా ఏదైనా చెప్పండి.", confirmLang: "{lang}, సరేనా?",
    noise: "చాలా శబ్దం ఉంది. ఫోన్ దగ్గరగా పట్టుకుని మళ్ళీ చెప్పండి.", tapMic: "సిద్ధంగా ఉన్నప్పుడు మైక్ నొక్కండి.",
    unsure: "నాకు ఖచ్చితంగా తెలియదు. యజమానిని అడగనా?", yes: "అవును", no: "వద్దు",
    error: "ఏదో తప్పు జరిగింది. దారి స్క్రీన్‌పై ఉంది.", whichLandmark: "మీకు ఏ ప్రదేశం కనిపిస్తోంది?",
    listening: "వింటున్నాను", thinking: "ఆలోచిస్తున్నాను", waitingOwner: "యజమానిని అడిగాను. జవాబు కోసం ఎదురుచూస్తున్నాను.",
    ownerReplied: "యజమాని జవాబిచ్చారు", houseRules: "ఇంటి నియమాలు", youArrived: "మీరు చేరుకున్నారు",
    away: "దూరంలో", emergency: "అత్యవసర దారి", important: "ముఖ్యం", thanks: "ధన్యవాదాలు.",
    notConfirmed: "దయచేసి మరోసారి వినండి.", ownerSaid: "యజమాని మాటలు", gpsOff: "లొకేషన్ ఆఫ్‌లో ఉంది",
  },
  "mr-IN": {
    talkOwnerHint: "तुमचा आवाज मालकाच्या भाषेत अनुवादित होईल. उत्तर तुमच्या भाषेत ऐकू येईल.", sent: "पाठवले", close: "बंद करा", checkIntro: "एक छोटा प्रश्न.", offline: "ऑफलाइन. या फोनमध्ये सेव्ह केलेला रस्ता अजूनही चालेल.", autoplay: "पूर्ण रस्ता वाजत आहे", micBlocked: "माइक बंद आहे. खालची बटणे वापरा.", examples: "उदा: “मंदिराजवळ आहे, आता कुठे?”", replayAll: "पूर्ण रस्ता पुन्हा ऐका", typeMessage: "किंवा मेसेज टाइप करा", send: "पाठवा",
    oRoute: "जवळच्या मुख्य रस्त्यापासून तुमच्या घरी कसे यायचे ते सांगा.", oReadback: "मला {n} पायऱ्या समजल्या.", oConfirm: "बरोबर असेल तर \"बरोबर\" म्हणा, किंवा काय बदलायचे ते सांगा.", oRules: "पाहुण्यांना काही सांगायचे आहे का?", oChanged: "पायरी {n} बदलली.", oPin: "नकाशावर पिन तपासा. ती तुमच्या गेटपर्यंत ओढा.", oSaved: "सेव्ह झाले. तुमची लिंक शेअर करा.",
    start: "सुरू करा",
    clarify: "तुम्ही {a} जवळ आहात की {b} जवळ?", talkOwner: "मालकाशी बोला", holdToTalk: "बोलण्यासाठी दाबून धरा", stillLost: "अजूनही रस्ता सापडत नाही?", arrivedRules: "आत जाण्यापूर्वी घराचे नियम ऐका.",
    next: "पुढे", back: "मागे", repeat: "पुन्हा", hearOwner: "मालकाच्या आवाजात ऐका", step: "पायरी", of: "पैकी",
    holdToAsk: "विचारण्यासाठी दाबून धरा", arrived: "मी पोहोचलो", showMap: "नकाशा दाखवा", askOwner: "मालकाला विचारा",
    chooseLang: "तुमची भाषा सांगा, किंवा काहीही बोला.", confirmLang: "{lang}, बरोबर?",
    noise: "खूप आवाज आहे. फोन जवळ धरून पुन्हा बोला.", tapMic: "तयार झाल्यावर माइक दाबा.",
    unsure: "मला खात्री नाही. मालकाला विचारू का?", yes: "हो", no: "नाही",
    error: "काहीतरी चुकले. रस्ता स्क्रीनवर आहे.", whichLandmark: "तुम्हाला कोणती खूण दिसत आहे?",
    listening: "ऐकत आहे", thinking: "विचार करत आहे", waitingOwner: "मालकाला विचारले आहे. उत्तराची वाट पाहत आहे.",
    ownerReplied: "मालकाने उत्तर दिले", houseRules: "घराचे नियम", youArrived: "तुम्ही पोहोचलात",
    away: "दूर", emergency: "आपत्कालीन रस्ता", important: "महत्त्वाचे", thanks: "धन्यवाद.",
    notConfirmed: "कृपया पुन्हा एकदा ऐका.", ownerSaid: "मालकाचे शब्द", gpsOff: "लोकेशन बंद आहे",
  },
  "ml-IN": {
    clarify: "നിങ്ങൾ {a} അടുത്താണോ, അതോ {b} അടുത്തോ?", talkOwner: "ഉടമയോട് സംസാരിക്കുക", talkOwnerHint: "നിങ്ങളുടെ ശബ്ദം ഉടമയുടെ ഭാഷയിലേക്ക് വിവർത്തനം ചെയ്യും. മറുപടി നിങ്ങളുടെ ഭാഷയിൽ കേൾക്കാം.", holdToTalk: "സംസാരിക്കാൻ അമർത്തിപ്പിടിക്കുക", sent: "അയച്ചു", close: "അടയ്ക്കുക", stillLost: "ഇപ്പോഴും വഴി കിട്ടിയില്ലേ?", arrivedRules: "അകത്ത് കയറുന്നതിന് മുമ്പ് വീട്ടിലെ നിയമങ്ങൾ കേൾക്കൂ.", checkIntro: "ഒരു ചെറിയ ചോദ്യം.", offline: "ഓഫ്‌ലൈൻ. ഈ ഫോണിൽ സേവ് ചെയ്ത വഴി ഇപ്പോഴും പ്രവർത്തിക്കും.", autoplay: "മുഴുവൻ വഴിയും പ്ലേ ചെയ്യുന്നു", micBlocked: "മൈക്ക് ബ്ലോക്ക് ആണ്. താഴെയുള്ള ബട്ടണുകൾ ഉപയോഗിക്കൂ.", examples: "ഉദാ: “അമ്പലത്തിന് അടുത്താണ്, ഇനി എങ്ങോട്ട്?”", replayAll: "മുഴുവൻ വഴിയും വീണ്ടും കേൾക്കൂ", oRoute: "അടുത്തുള്ള മെയിൻ റോഡിൽ നിന്ന് നിങ്ങളുടെ വീട്ടിലേക്ക് എങ്ങനെ എത്താം എന്ന് പറയൂ.", oReadback: "ഞാൻ {n} ഘട്ടങ്ങൾ മനസ്സിലാക്കി.", oConfirm: "ശരിയാണെങ്കിൽ \"ശരി\" എന്ന് പറയൂ, അല്ലെങ്കിൽ എന്ത് മാറ്റണമെന്ന് പറയൂ.", oRules: "സന്ദർശകർ അറിയേണ്ടത് എന്തെങ്കിലും ഉണ്ടോ?", oChanged: "ഘട്ടം {n} മാറ്റി.", oPin: "മാപ്പിൽ പിൻ പരിശോധിക്കൂ. അത് നിങ്ങളുടെ ഗേറ്റിലേക്ക് വലിച്ചിടൂ.", oSaved: "സേവ് ചെയ്തു. നിങ്ങളുടെ ലിങ്ക് സന്ദർശകരുമായി പങ്കിടൂ.", typeMessage: "അല്ലെങ്കിൽ സന്ദേശം ടൈപ്പ് ചെയ്യൂ", send: "അയയ്ക്കുക",
    start: "ആരംഭിക്കുക",
    next: "അടുത്തത്", back: "പിന്നോട്ട്", repeat: "വീണ്ടും", hearOwner: "ഉടമയുടെ ശബ്ദത്തിൽ കേൾക്കുക", step: "ഘട്ടം", of: "ൽ",
    holdToAsk: "ചോദിക്കാൻ അമർത്തിപ്പിടിക്കുക", arrived: "ഞാൻ എത്തി", showMap: "മാപ്പ് കാണിക്കുക", askOwner: "ഉടമയോട് ചോദിക്കുക",
    chooseLang: "നിങ്ങളുടെ ഭാഷ പറയൂ, അല്ലെങ്കിൽ എന്തെങ്കിലും പറയൂ.", confirmLang: "{lang}, ശരിയാണോ?",
    noise: "ഒരുപാട് ശബ്ദമുണ്ട്. ഫോൺ അടുത്ത് പിടിച്ച് വീണ്ടും പറയൂ.", tapMic: "തയ്യാറാകുമ്പോൾ മൈക്ക് അമർത്തൂ.",
    unsure: "എനിക്ക് ഉറപ്പില്ല. ഉടമയോട് ചോദിക്കട്ടെ?", yes: "അതെ", no: "വേണ്ട",
    error: "എന്തോ പിശക് സംഭവിച്ചു. വഴി സ്ക്രീനിലുണ്ട്.", whichLandmark: "നിങ്ങൾക്ക് ഏത് സ്ഥലമാണ് കാണുന്നത്?",
    listening: "കേൾക്കുന്നു", thinking: "ആലോചിക്കുന്നു", waitingOwner: "ഉടമയോട് ചോദിച്ചു. മറുപടിക്കായി കാത്തിരിക്കുന്നു.",
    ownerReplied: "ഉടമ മറുപടി നൽകി", houseRules: "വീട്ടിലെ നിയമങ്ങൾ", youArrived: "നിങ്ങൾ എത്തി",
    away: "അകലെ", emergency: "അടിയന്തര വഴി", important: "പ്രധാനം", thanks: "നന്ദി.",
    notConfirmed: "ദയവായി ഒരിക്കൽ കൂടി കേൾക്കൂ.", ownerSaid: "ഉടമയുടെ വാക്കുകൾ", gpsOff: "ലൊക്കേഷൻ ഓഫാണ്",
  },
  "gu-IN": {
    clarify: "તમે {a} પાસે છો કે {b} પાસે?", talkOwner: "માલિક સાથે વાત કરો", talkOwnerHint: "તમારો અવાજ માલિકની ભાષામાં અનુવાદ થશે. જવાબ તમારી ભાષામાં સંભળાશે.", holdToTalk: "બોલવા માટે દબાવી રાખો", sent: "મોકલ્યું", close: "બંધ કરો", stillLost: "હજી રસ્તો નથી મળ્યો?", arrivedRules: "અંદર જતા પહેલાં ઘરના નિયમો સાંભળો.", checkIntro: "એક નાનો પ્રશ્ન.", offline: "ઑફલાઇન. આ ફોનમાં સેવ કરેલો રસ્તો હજી ચાલશે.", autoplay: "આખો રસ્તો વાગી રહ્યો છે", micBlocked: "માઇક બંધ છે. નીચેનાં બટન વાપરો.", examples: "દા.ત.: “મંદિર પાસે છું, હવે ક્યાં?”", replayAll: "આખો રસ્તો ફરી સાંભળો", oRoute: "નજીકના મુખ્ય રસ્તાથી તમારા ઘરે કેવી રીતે આવવું તે કહો.", oReadback: "મને {n} પગલાં સમજાયાં.", oConfirm: "બરાબર હોય તો \"બરાબર\" કહો, અથવા શું બદલવું તે કહો.", oRules: "મહેમાનોને કંઈ જણાવવું છે?", oChanged: "પગલું {n} બદલ્યું.", oPin: "નકશા પર પિન તપાસો. તેને તમારા ગેટ સુધી ખેંચો.", oSaved: "સેવ થઈ ગયું. તમારી લિંક મહેમાનોને મોકલો.", typeMessage: "અથવા મેસેજ લખો", send: "મોકલો",
    start: "શરૂ કરો",
    next: "આગળ", back: "પાછળ", repeat: "ફરીથી", hearOwner: "માલિકના અવાજમાં સાંભળો", step: "પગલું", of: "માંથી",
    holdToAsk: "પૂછવા માટે દબાવી રાખો", arrived: "હું પહોંચી ગયો", showMap: "નકશો બતાવો", askOwner: "માલિકને પૂછો",
    chooseLang: "તમારી ભાષા બોલો, અથવા કંઈ પણ બોલો.", confirmLang: "{lang}, બરાબર?",
    noise: "બહુ અવાજ છે. ફોન નજીક રાખીને ફરી બોલો.", tapMic: "તૈયાર હો ત્યારે માઇક દબાવો.",
    unsure: "મને ખાતરી નથી. માલિકને પૂછું?", yes: "હા", no: "ના",
    error: "કંઈક ખોટું થયું. રસ્તો સ્ક્રીન પર છે.", whichLandmark: "તમને કઈ જગ્યા દેખાય છે?",
    listening: "સાંભળું છું", thinking: "વિચારું છું", waitingOwner: "માલિકને પૂછ્યું છે. જવાબની રાહ છે.",
    ownerReplied: "માલિકે જવાબ આપ્યો", houseRules: "ઘરના નિયમો", youArrived: "તમે પહોંચી ગયા",
    away: "દૂર", emergency: "ઇમરજન્સી રસ્તો", important: "મહત્વનું", thanks: "આભાર.",
    notConfirmed: "કૃપા કરીને ફરી એકવાર સાંભળો.", ownerSaid: "માલિકના શબ્દો", gpsOff: "લોકેશન બંધ છે",
  },
  "od-IN": {
    listening: "ଶୁଣୁଛି", thinking: "ଭାବୁଛି", waitingOwner: "ମାଲିକଙ୍କୁ ପଚାରିଛି। ଉତ୍ତର ପାଇଁ ଅପେକ୍ଷା କରୁଛି।", ownerReplied: "ମାଲିକ ଉତ୍ତର ଦେଲେ", away: "ଦୂରରେ", notConfirmed: "ଦୟାକରି ଆଉ ଥରେ ଶୁଣନ୍ତୁ।", ownerSaid: "ମାଲିକଙ୍କ କଥା", gpsOff: "ଲୋକେସନ୍ ବନ୍ଦ ଅଛି", clarify: "ଆପଣ {a} ପାଖରେ ଅଛନ୍ତି ନା {b} ପାଖରେ?", talkOwner: "ମାଲିକଙ୍କ ସହ କଥା ହୁଅନ୍ତୁ", talkOwnerHint: "ଆପଣଙ୍କ କଥା ମାଲିକଙ୍କ ଭାଷାରେ ଅନୁବାଦ ହେବ। ଉତ୍ତର ଆପଣଙ୍କ ଭାଷାରେ ଶୁଣିବେ।", holdToTalk: "କଥା ହେବାକୁ ଚାପି ଧରନ୍ତୁ", sent: "ପଠାଗଲା", close: "ବନ୍ଦ କରନ୍ତୁ", stillLost: "ଏବେ ବି ରାସ୍ତା ମିଳୁନି?", arrivedRules: "ଭିତରକୁ ଯିବା ପୂର୍ବରୁ ଘରର ନିୟମ ଶୁଣନ୍ତୁ।", checkIntro: "ଗୋଟିଏ ଛୋଟ ପ୍ରଶ୍ନ।", offline: "ଅଫଲାଇନ୍। ଏହି ଫୋନରେ ସେଭ୍ ହୋଇଥିବା ରାସ୍ତା ଏବେ ବି କାମ କରିବ।", autoplay: "ପୂରା ରାସ୍ତା ବାଜୁଛି", micBlocked: "ମାଇକ୍ ବନ୍ଦ ଅଛି। ତଳ ବଟନ୍ ବ୍ୟବହାର କରନ୍ତୁ।", examples: "ଯେପରି: “ମନ୍ଦିର ପାଖରେ ଅଛି, ଏବେ କେଉଁଆଡେ?”", replayAll: "ପୂରା ରାସ୍ତା ପୁଣି ଶୁଣନ୍ତୁ", oRoute: "ନିକଟତମ ମୁଖ୍ୟ ରାସ୍ତାରୁ ଆପଣଙ୍କ ଘରକୁ କିପରି ଆସିବେ କୁହନ୍ତୁ।", oReadback: "ମୁଁ {n}ଟି ପଦକ୍ଷେପ ବୁଝିଲି।", oConfirm: "ଠିକ୍ ଥିଲେ \"ଠିକ୍\" କୁହନ୍ତୁ, କିମ୍ବା କ'ଣ ବଦଳାଇବେ କୁହନ୍ତୁ।", oRules: "ଅତିଥିମାନଙ୍କୁ କିଛି ଜଣାଇବାର ଅଛି କି?", oChanged: "ପଦକ୍ଷେପ {n} ବଦଳାଗଲା।", oPin: "ମାନଚିତ୍ରରେ ପିନ୍ ଦେଖନ୍ତୁ। ଏହାକୁ ଆପଣଙ୍କ ଗେଟ୍ ପର୍ଯ୍ୟନ୍ତ ଟାଣନ୍ତୁ।", oSaved: "ସେଭ୍ ହୋଇଗଲା। ଆପଣଙ୍କ ଲିଙ୍କ ଅତିଥିମାନଙ୍କୁ ପଠାନ୍ତୁ।", typeMessage: "କିମ୍ବା ମେସେଜ୍ ଲେଖନ୍ତୁ", send: "ପଠାନ୍ତୁ",
    start: "ଆରମ୍ଭ କରନ୍ତୁ",
    next: "ପରବର୍ତ୍ତୀ", back: "ପଛକୁ", repeat: "ପୁଣି ଥରେ", hearOwner: "ମାଲିକଙ୍କ ସ୍ୱରରେ ଶୁଣନ୍ତୁ", step: "ପଦକ୍ଷେପ", of: "ମଧ୍ୟରୁ",
    holdToAsk: "ପଚାରିବାକୁ ଚାପି ଧରନ୍ତୁ", arrived: "ମୁଁ ପହଞ୍ଚିଗଲି", showMap: "ମାନଚିତ୍ର ଦେଖାନ୍ତୁ", askOwner: "ମାଲିକଙ୍କୁ ପଚାରନ୍ତୁ",
    chooseLang: "ଆପଣଙ୍କ ଭାଷା କୁହନ୍ତୁ, କିମ୍ବା କିଛି ବି କୁହନ୍ତୁ।", confirmLang: "{lang}, ଠିକ୍ ଅଛି?",
    noise: "ବହୁତ ଶବ୍ଦ। ଫୋନ୍ ପାଖରେ ଧରି ପୁଣି କୁହନ୍ତୁ।", tapMic: "ପ୍ରସ୍ତୁତ ହେଲେ ମାଇକ୍ ଦବାନ୍ତୁ।",
    unsure: "ମୁଁ ନିଶ୍ଚିତ ନୁହେଁ। ମାଲିକଙ୍କୁ ପଚାରିବି କି?", yes: "ହଁ", no: "ନା",
    error: "କିଛି ଭୁଲ ହେଲା। ରାସ୍ତା ସ୍କ୍ରିନରେ ଅଛି।", whichLandmark: "ଆପଣ କେଉଁ ଜାଗା ଦେଖୁଛନ୍ତି?",
    houseRules: "ଘରର ନିୟମ", youArrived: "ଆପଣ ପହଞ୍ଚିଗଲେ", emergency: "ଜରୁରୀ ରାସ୍ତା", important: "ଜରୁରୀ", thanks: "ଧନ୍ୟବାଦ।",
  },
  "pa-IN": {
    listening: "ਸੁਣ ਰਿਹਾ ਹਾਂ", thinking: "ਸੋਚ ਰਿਹਾ ਹਾਂ", waitingOwner: "ਮਾਲਕ ਨੂੰ ਪੁੱਛਿਆ ਹੈ। ਜਵਾਬ ਦੀ ਉਡੀਕ ਹੈ।", ownerReplied: "ਮਾਲਕ ਨੇ ਜਵਾਬ ਦਿੱਤਾ", away: "ਦੂਰ", notConfirmed: "ਕਿਰਪਾ ਕਰਕੇ ਇੱਕ ਵਾਰ ਫਿਰ ਸੁਣੋ।", ownerSaid: "ਮਾਲਕ ਦੇ ਸ਼ਬਦ", gpsOff: "ਲੋਕੇਸ਼ਨ ਬੰਦ ਹੈ", clarify: "ਕੀ ਤੁਸੀਂ {a} ਕੋਲ ਹੋ ਜਾਂ {b} ਕੋਲ?", talkOwner: "ਮਾਲਕ ਨਾਲ ਗੱਲ ਕਰੋ", talkOwnerHint: "ਤੁਹਾਡੀ ਆਵਾਜ਼ ਮਾਲਕ ਦੀ ਭਾਸ਼ਾ ਵਿੱਚ ਅਨੁਵਾਦ ਹੋਵੇਗੀ। ਜਵਾਬ ਤੁਹਾਡੀ ਭਾਸ਼ਾ ਵਿੱਚ ਸੁਣਾਈ ਦੇਵੇਗਾ।", holdToTalk: "ਬੋਲਣ ਲਈ ਦਬਾ ਕੇ ਰੱਖੋ", sent: "ਭੇਜ ਦਿੱਤਾ", close: "ਬੰਦ ਕਰੋ", stillLost: "ਅਜੇ ਵੀ ਰਸਤਾ ਨਹੀਂ ਮਿਲਿਆ?", arrivedRules: "ਅੰਦਰ ਜਾਣ ਤੋਂ ਪਹਿਲਾਂ ਘਰ ਦੇ ਨਿਯਮ ਸੁਣੋ।", checkIntro: "ਇੱਕ ਛੋਟਾ ਸਵਾਲ।", offline: "ਆਫ਼ਲਾਈਨ। ਇਸ ਫ਼ੋਨ ਵਿੱਚ ਸੇਵ ਕੀਤਾ ਰਸਤਾ ਅਜੇ ਵੀ ਚੱਲੇਗਾ।", autoplay: "ਪੂਰਾ ਰਸਤਾ ਚੱਲ ਰਿਹਾ ਹੈ", micBlocked: "ਮਾਈਕ ਬੰਦ ਹੈ। ਹੇਠਾਂ ਦਿੱਤੇ ਬਟਨ ਵਰਤੋ।", examples: "ਜਿਵੇਂ: “ਮੰਦਰ ਕੋਲ ਹਾਂ, ਹੁਣ ਕਿੱਧਰ?”", replayAll: "ਪੂਰਾ ਰਸਤਾ ਫਿਰ ਸੁਣੋ", oRoute: "ਨੇੜੇ ਦੀ ਮੁੱਖ ਸੜਕ ਤੋਂ ਆਪਣੇ ਘਰ ਤੱਕ ਕਿਵੇਂ ਪਹੁੰਚਣਾ ਹੈ, ਦੱਸੋ।", oReadback: "ਮੈਂ {n} ਕਦਮ ਸਮਝੇ।", oConfirm: "ਸਹੀ ਹੈ ਤਾਂ \"ਠੀਕ\" ਬੋਲੋ, ਜਾਂ ਦੱਸੋ ਕੀ ਬਦਲਣਾ ਹੈ।", oRules: "ਮਹਿਮਾਨਾਂ ਨੂੰ ਕੁਝ ਦੱਸਣਾ ਹੈ?", oChanged: "ਕਦਮ {n} ਬਦਲ ਦਿੱਤਾ।", oPin: "ਨਕਸ਼ੇ ਤੇ ਪਿੰਨ ਦੇਖੋ। ਇਸਨੂੰ ਆਪਣੇ ਗੇਟ ਤੱਕ ਖਿੱਚੋ।", oSaved: "ਸੇਵ ਹੋ ਗਿਆ। ਆਪਣਾ ਲਿੰਕ ਮਹਿਮਾਨਾਂ ਨੂੰ ਭੇਜੋ।", typeMessage: "ਜਾਂ ਮੈਸੇਜ ਲਿਖੋ", send: "ਭੇਜੋ",
    start: "ਸ਼ੁਰੂ ਕਰੋ",
    next: "ਅੱਗੇ", back: "ਪਿੱਛੇ", repeat: "ਫਿਰ ਤੋਂ", hearOwner: "ਮਾਲਕ ਦੀ ਆਵਾਜ਼ ਸੁਣੋ", step: "ਕਦਮ", of: "ਵਿੱਚੋਂ",
    holdToAsk: "ਪੁੱਛਣ ਲਈ ਦਬਾ ਕੇ ਰੱਖੋ", arrived: "ਮੈਂ ਪਹੁੰਚ ਗਿਆ", showMap: "ਨਕਸ਼ਾ ਦਿਖਾਓ", askOwner: "ਮਾਲਕ ਨੂੰ ਪੁੱਛੋ",
    chooseLang: "ਆਪਣੀ ਭਾਸ਼ਾ ਬੋਲੋ, ਜਾਂ ਕੁਝ ਵੀ ਬੋਲੋ।", confirmLang: "{lang}, ਠੀਕ ਹੈ?",
    noise: "ਬਹੁਤ ਰੌਲਾ ਹੈ। ਫ਼ੋਨ ਨੇੜੇ ਰੱਖ ਕੇ ਫਿਰ ਬੋਲੋ।", tapMic: "ਤਿਆਰ ਹੋਵੋ ਤਾਂ ਮਾਈਕ ਦਬਾਓ।",
    unsure: "ਮੈਨੂੰ ਪੱਕਾ ਨਹੀਂ ਪਤਾ। ਕੀ ਮੈਂ ਮਾਲਕ ਨੂੰ ਪੁੱਛਾਂ?", yes: "ਹਾਂ", no: "ਨਹੀਂ",
    error: "ਕੁਝ ਗੜਬੜ ਹੋ ਗਈ। ਰਸਤਾ ਸਕ੍ਰੀਨ ਤੇ ਹੈ।", whichLandmark: "ਤੁਹਾਨੂੰ ਕਿਹੜੀ ਥਾਂ ਦਿਖ ਰਹੀ ਹੈ?",
    houseRules: "ਘਰ ਦੇ ਨਿਯਮ", youArrived: "ਤੁਸੀਂ ਪਹੁੰਚ ਗਏ", emergency: "ਐਮਰਜੈਂਸੀ ਰਸਤਾ", important: "ਜ਼ਰੂਰੀ", thanks: "ਧੰਨਵਾਦ।",
  },
};

export function t(lang: LangCode, key: PhraseKey, vars?: Record<string, string>): string {
  let s = T[lang]?.[key] ?? en[key];
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, v);
  return s;
}

/** Voice commands accepted on the step player, in many languages and code-mixed forms. */
export const COMMANDS = {
  next: ["next", "aage", "aagey", "age", "आगे", "agla", "अगला", "porer", "porerta", "পরের", "পরেরটা", "munde", "ಮುಂದೆ", "adutha", "அடுத்து", "tarvata", "తర్వాత", "pudhe", "पुढे", "aagal", "આગળ", "ਅੱਗੇ", "ok", "okay", "theek", "ಸರಿ", "അടുത്തത്", "ପରବର୍ତ୍ତୀ", "आगे चलो"],
  repeat: ["repeat", "again", "phir se", "phirse", "फिर से", "dobara", "दोबारा", "aar ekbar", "আরেকবার", "আবার", "matte", "ಮತ್ತೆ", "meendum", "மீண்டும்", "malli", "మళ్ళీ", "punha", "पुन्हा", "ફરીથી", "ਫਿਰ", "വീണ്ടും", "ପୁଣି", "ಮತ್ತೊಮ್ಮೆ", "ఇంకోసారి", "மறுபடி", "ਦੁਬਾਰਾ", "ફરી", "abar", "once more"],
  back: ["back", "previous", "peeche", "पीछे", "pichla", "আগের", "hinde", "ಹಿಂದೆ", "আগেরটা", "முந்தைய", "பின்னால்", "వెనుక", "मागे", "പിന്നോട്ട്", "പിന്നിലേക്ക്", "પાછળ", "ପଛକୁ", "ਪਿੱਛੇ", "go back"],
  arrived: ["arrived", "i'm here", "i am here", "reached", "pahunch", "पहुँच", "पहुंच", "pouche", "পৌঁছে", "pohoch", "तलुप", "ತಲುಪ", "vandhu", "வந்து", "cherukunn", "చేరుకున్న", "પહોંચ", "ਪਹੁੰਚ", "पोहोच", "എത്തി", "ପହଞ୍ଚ"],
  yes: ["yes", "haan", "ha", "हाँ", "हां", "ji", "hya", "হ্যাঁ", "haudu", "ಹೌದು", "aam", "ஆம்", "avunu", "అవును", "ho", "हो", "હા", "ਹਾਂ", "correct", "sahi", "सही", "ಸರಿ", "thik ache", "ঠিক আছে", "ঠিক", "சரி", "సరే", "బాగుంది", "बरोबर", "ശരി", "બરાબર", "ਠੀਕ", "ଠିକ୍", "theek hai", "ठीक है", "perfect", "done", "അതെ", "ഉവ്വ്", "ହଁ", "ಹೂಂ", "ok", "okay", "ਸਹੀ"],
  no: ["no", "nahi", "नहीं", "ना", "na", "না", "beda", "ಬೇಡ", "illa", "ಇಲ್ಲ", "vendam", "வேண்டாம்", "vaddu", "వద్దు", "नाही", "ના", "ਨਹੀਂ", "വേണ്ട", "ഇല്ല", "ନା", "ନାହିଁ", "இல்லை", "లేదు", "ਨਾ", "नको"],
};

/**
 * Kannada and Telugu sound alike on one short word, so speech-to-text often writes a Kannada
 * "ಮುಂದೆ" in Telugu script ("ముందే"), and vice versa. The two Unicode blocks are parallel
 * (Telugu + 0x80 = Kannada), so for matching both are folded into Kannada, with long and
 * short e/o treated alike.
 */
function foldScripts(s: string): string {
  let out = "";
  for (const ch of s) {
    let c = ch.codePointAt(0)!;
    if (c >= 0x0c00 && c <= 0x0c7f) c += 0x80;
    if (c === 0x0cc7) c = 0x0cc6; // ೇ -> ೆ
    else if (c === 0x0ccb) c = 0x0cca; // ೋ -> ೊ
    else if (c === 0x0c8f) c = 0x0c8e; // ಏ -> ಎ
    else if (c === 0x0c93) c = 0x0c92; // ಓ -> ಒ
    out += String.fromCodePoint(c);
  }
  return out;
}

export function matchCommand(
  utterance: string,
  only: (keyof typeof COMMANDS)[] = Object.keys(COMMANDS) as (keyof typeof COMMANDS)[],
): keyof typeof COMMANDS | null {
  const u = ` ${foldScripts(utterance.toLowerCase()).replace(/[.,!?।॥"“”]/g, " ").replace(/\s+/g, " ")} `;
  const tokens = u.trim().split(" ");
  // "Arrived" is a verb that inflects ("ತಲುಪ" -> "ತಲುಪಿದೆ", "வந்து" -> "வந்துவிட்டேன்"), so for it a
  // non-Latin stem of 4+ code units also matches as a word prefix. Every other command word must
  // match exactly: as a prefix, "ಇಲ್ಲ" (no) would also catch "ಇಲ್ಲಿ" (here).
  const hit = (w: string, prefix: boolean) => {
    const word = foldScripts(w.toLowerCase());
    if (word.includes(" ")) return u.includes(` ${word} `);
    return tokens.some((tok) => tok === word || (prefix && word.length >= 4 && !/^[a-z']+$/.test(word) && tok.startsWith(word)));
  };
  for (const key of only) {
    if (COMMANDS[key].some((w) => hit(w, key === "arrived"))) return key;
  }
  return null;
}

/**
 * The visitor's reply to "Shall I ask the owner?". A short reply is read as yes / no; a longer one
 * ("Yes, please ask the owner") only if it starts with yes / no and isn't itself a new question,
 * so "ok, where is the lift?" is answered as a question instead of relaying the old one.
 */
export function askOwnerReply(utterance: string): "yes" | "no" | null {
  const words = utterance.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return null;
  if (words.length <= 4) return matchCommand(utterance, ["yes", "no"]) as "yes" | "no" | null;
  if (words.length > 8 || /[?？]/.test(utterance)) return null;
  return matchCommand(words.slice(0, 2).join(" "), ["yes", "no"]) as "yes" | "no" | null;
}
