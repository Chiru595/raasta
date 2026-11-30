import type { Home } from "./types";
import { DEMO_HOME_ID } from "./constants";

/**
 * Seeded demo home: a Bengaluru flat, directions recorded in Kannada,
 * with English, Bengali and Hindi versions pre-cached so demo mode works offline.
 */
export function buildDemoHome(): Home {
  return {
    id: DEMO_HOME_ID,
    isDemo: true,
    createdAt: new Date().toISOString(),
    ownerName: "Lakshmi",
    ownerLang: "kn-IN",
    label: "Lakshmi's home, Jayanagar 4th Block, Bengaluru",
    pin: { lat: 12.92594, lng: 77.58361 },
    steps: [
      {
        step_no: 1,
        landmark: "Ganesha temple",
        action: "Turn left",
        distance_hint: "at the main road",
        text: {
          "kn-IN": "ಮುಖ್ಯ ರಸ್ತೆಯಲ್ಲಿ ಗಣೇಶ ದೇವಸ್ಥಾನದ ಹತ್ತಿರ ಎಡಕ್ಕೆ ತಿರುಗಿ.",
          "en-IN": "On the main road, turn left at the Ganesha temple.",
          "bn-IN": "প্রধান রাস্তায় গণেশ মন্দিরের কাছে বাঁদিকে ঘুরুন।",
          "hi-IN": "मुख्य सड़क पर गणेश मंदिर के पास बाएँ मुड़ें।",
        },
      },
      {
        step_no: 2,
        landmark: "Bus stop",
        action: "Go straight",
        distance_hint: "about 200 metres",
        text: {
          "kn-IN": "ಸುಮಾರು 200 ಮೀಟರ್ ನೇರವಾಗಿ ಹೋಗಿ, ಬಸ್ ಸ್ಟಾಪ್ ಸಿಗುತ್ತದೆ.",
          "en-IN": "Go straight for about 200 metres until you reach the bus stop.",
          "bn-IN": "প্রায় 200 মিটার সোজা যান, বাস স্টপ পাবেন।",
          "hi-IN": "लगभग 200 मीटर सीधे जाएँ, बस स्टॉप आएगा।",
        },
      },
      {
        step_no: 3,
        landmark: "2nd Cross",
        action: "Turn right",
        distance_hint: "just after the bus stop",
        text: {
          "kn-IN": "ಬಸ್ ಸ್ಟಾಪ್ ನಂತರ 2nd Cross ಗೆ ಬಲಕ್ಕೆ ತಿರುಗಿ.",
          "en-IN": "Just after the bus stop, turn right into 2nd Cross.",
          "bn-IN": "বাস স্টপের ঠিক পরে 2nd Cross-এ ডানদিকে ঘুরুন।",
          "hi-IN": "बस स्टॉप के ठीक बाद 2nd Cross में दाएँ मुड़ें।",
        },
      },
      {
        step_no: 4,
        landmark: "Nandini milk booth",
        action: "Go past",
        distance_hint: "about 100 metres",
        text: {
          "kn-IN": "ನಂದಿನಿ ಮಿಲ್ಕ್ ಬೂತ್ ದಾಟಿ ಸುಮಾರು 100 ಮೀಟರ್ ಮುಂದೆ ಹೋಗಿ.",
          "en-IN": "Go past the Nandini milk booth and continue about 100 metres.",
          "bn-IN": "নন্দিনী মিল্ক বুথ পেরিয়ে আরও প্রায় 100 মিটার এগিয়ে যান।",
          "hi-IN": "नंदिनी मिल्क बूथ पार करके लगभग 100 मीटर आगे जाएँ।",
        },
      },
      {
        step_no: 5,
        landmark: "Blue gate, No. 42",
        action: "Stop",
        distance_hint: "on your right",
        text: {
          "kn-IN": "ಬಲಗಡೆ ನೀಲಿ ಗೇಟ್ ಇರುವ ಮನೆ, ನಂಬರ್ 42. 2nd floor, ಫ್ಲಾಟ್ 204.",
          "en-IN": "The house with the blue gate on your right, number 42. 2nd floor, flat 204.",
          "bn-IN": "ডানদিকে নীল গেটের বাড়ি, নম্বর 42। 2nd floor, ফ্ল্যাট 204।",
          "hi-IN": "दाईं ओर नीले गेट वाला घर, नंबर 42। 2nd floor, फ्लैट 204।",
        },
      },
    ],
    door: {
      gate: "Blue gate, No. 42",
      floor: "2nd floor",
      flat: "204",
      notes: "Lift is on the left after the gate.",
    },
    doorText: {
      "kn-IN": "2nd floor, ಫ್ಲಾಟ್ 204. ಗೇಟ್ ಒಳಗೆ ಎಡಗಡೆ ಲಿಫ್ಟ್ ಇದೆ.",
      "en-IN": "2nd floor, flat 204. The lift is on the left after the gate.",
      "bn-IN": "2nd floor, ফ্ল্যাট 204। গেট দিয়ে ঢুকে বাঁদিকে লিফট।",
      "hi-IN": "2nd floor, फ्लैट 204। गेट के अंदर बाईं ओर लिफ्ट है।",
    },
    rules: [
      {
        id: "rule-parcel",
        important: true,
        tags: ["delivery"],
        text: {
          "kn-IN": "ಪಾರ್ಸೆಲ್ ಅನ್ನು ಸೆಕ್ಯುರಿಟಿ ಗಾರ್ಡ್ ಹತ್ತಿರ ಕೊಡಿ, ಬಾಗಿಲ ಬಳಿ ಇಡಬೇಡಿ.",
          "en-IN": "Give the parcel to the security guard. Do not leave it at the door.",
          "bn-IN": "পার্সেল সিকিউরিটি গার্ডের হাতে দিন, দরজার সামনে রাখবেন না।",
          "hi-IN": "पार्सल सिक्योरिटी गार्ड को दें, दरवाज़े पर न छोड़ें।",
        },
      },
      {
        id: "rule-bell",
        important: false,
        tags: ["all"],
        text: {
          "kn-IN": "ರಾತ್ರಿ 9 ಗಂಟೆಯ ನಂತರ ಬೆಲ್ ಒತ್ತಬೇಡಿ, ಕಾಲ್ ಮಾಡಿ.",
          "en-IN": "Please don't ring the bell after 9 pm. Call instead.",
          "bn-IN": "রাত 9টার পরে বেল বাজাবেন না, ফোন করুন।",
          "hi-IN": "रात 9 बजे के बाद घंटी न बजाएँ, कॉल करें।",
        },
      },
    ],
    relay: [],
    visitorLog: [],
    emergency: { active: false },
  };
}
