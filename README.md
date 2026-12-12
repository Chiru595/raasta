<p align="center">
  <img src="docs/banner.jpg" alt="Raasta: directions to your door, in every visitor's language" width="100%" />
</p>

<p align="center">
  <a href="https://raasta-atozz.vercel.app"><img alt="Live demo" src="https://img.shields.io/badge/Live_demo-raasta--atozz.vercel.app-0B7A5E?style=for-the-badge" /></a>
  <a href="docs/Raasta-pitch-deck.pdf"><img alt="Pitch deck" src="https://img.shields.io/badge/Pitch_deck-PDF-111111?style=for-the-badge" /></a>
  <img alt="Sarvam AI" src="https://img.shields.io/badge/Voice_by-Sarvam_AI-F59E0B?style=for-the-badge" />
</p>

<p align="center">
  <img alt="Next.js" src="https://img.shields.io/badge/Next.js-14-black?logo=nextdotjs" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white" />
  <img alt="Docker" src="https://img.shields.io/badge/docker_compose-up-2496ED?logo=docker&logoColor=white" />
  <img alt="Vercel" src="https://img.shields.io/badge/deployed_on-Vercel-000?logo=vercel" />
  <img alt="Languages" src="https://img.shields.io/badge/languages-11_Indian-0B7A5E" />
  <img alt="No keys needed" src="https://img.shields.io/badge/runs_without_keys-demo_mode-6B6B6B" />
</p>

<h3 align="center">Speak the way to your door once.<br/>Every visitor hears it in their own language, and asks by voice instead of calling.</h3>

<p align="center"><i>Built for <b>India Runs on Voice</b> (Scaler × Wispr Flow): Everyday access for all.</i></p>

---

## 🧭 The problem

Maps get a delivery rider to the **street**. The last 200 metres ("left at the Ganesha temple, second cross after the bus stop, blue gate, lift on the left") live in the owner's head, and in the owner's language.

Riders, ambulance drivers, technicians and house help are often migrants who speak something else. So they **call**, again and again. In an emergency, those calls cost minutes.

**Raasta** lets the owner say the route once, and turns it into a link that speaks it to anyone, in their language.

## ✨ How it works

```mermaid
flowchart LR
    A["🏠 Owner speaks the route once<br/><i>any of 11 languages</i>"] --> B["🧠 Raasta structures it<br/>steps + gate, floor, flat"]
    B --> C["🔁 Read back<br/>fix it by voice"]
    C --> D["🔗 One link · QR code"]
    D --> E["🛵 Visitor opens it<br/>no app, no login"]
    E --> F["🗣️ Hears every step<br/>in their own language"]
    F --> G["❓ Asks by voice"]
    G --> H["📍 Arrives<br/>house-rule check"]
```

<p align="center"><img src="docs/screens-owner.jpg" alt="Owner flow: speak in Kannada, read back with a voice correction, share link and QR code" width="100%" /></p>
<p align="center"><img src="docs/screens-visitor.jpg" alt="Visitor flow: language detection, Bengali steps with live map, talk to owner, Hindi emergency mode, owner sees driver distance" width="100%" /></p>

<p align="center"><sub>Real screens, recorded live on the deployed app: an owner in Kannada, a Bengali-speaking rider and a Hindi-speaking ambulance driver.</sub></p>

## 🚀 Features

<table>
<tr>
<td width="33%" valign="top">

### 🏠 Owner
- **Voice-first setup.** Tap the big mic and talk for up to 2 minutes; the language is auto-detected
- An LLM turns free-flowing speech into **clean steps** plus door details (gate, floor, flat, lift)
- **Read-back:** "I understood 5 steps…", with numbers read digit by digit ("flat 2 0 4")
- **Fix by voice:** "third cross, not second". Correct, Edit and Remove buttons are always there too
- Your **original voice clip** is kept for each step
- Draggable **map pin**
- **House rules by voice**; "this is important" flags one
- Share via **link, QR, WhatsApp**, or a delivery-app note

</td>
<td width="33%" valign="top">

### 🛵 Visitor
- **No login, no install.** Just a link
- "Say your language, **or say anything**": detected, then confirmed **by voice** ("Bangla, okay?" … "haan")
- One step at a time: big text in their language, the owner's words below, **auto-play audio**
- Voice commands in all 11 languages: *next / aage / porer ta / mundhe*, *repeat / phir se*, *back*, *I've arrived*
- **Live map** with the owner's pin and the visitor's dot
- **Ask by voice:** "Mandir pe hoon, ab kidhar?" or "Parcel kahan rakhun?" Answers come only from the owner's route, house rules and GPS
- **Talk to the owner:** push-to-talk (or type), translated both ways
- **Arrival check:** a spoken question for important rules, logged as *Understood*

</td>
<td width="33%" valign="top">

### 🚑 Emergency
- A big red button, or just **say "Emergency"** on the dashboard
- Shares a priority link (Web Share, WhatsApp, copy)
- **Floor and lift first**, then the whole route **auto-plays**, with no taps
- House rules skipped
- Within 200 m, the owner sees **"Driver is 150 m away"**

### 📋 Dashboard
- **Private:** only the owner's secret link opens it; this phone remembers it
- Visitor messages in **your** language, read aloud
- **Reply by voice** (or type); the visitor hears it in theirs
- **Visitor log** with rule-check results
- **Clear history** in one tap

</td>
</tr>
</table>

## 🗣️ What happens when a visitor asks a question

```mermaid
sequenceDiagram
    autonumber
    participant V as 📱 Visitor's phone
    participant R as ⚙️ Raasta API
    participant S as 🧠 Sarvam AI
    V->>V: Record 16 kHz WAV in the browser (voice-activity detection)
    V->>R: Audio + distance and bearing to the pin
    R->>S: Saaras v4: speech-to-text, auto language
    R->>S: Mayura: translate the question to English
    R->>S: Sarvam-105B: answer ONLY from the owner's steps + GPS
    alt Answer is in the owner's route
        R->>S: Mayura: translate into the visitor's language
        R->>S: Bulbul v3: speak it (cached per sentence)
        R-->>V: Spoken answer + large text
    else Too vague
        R-->>V: "Are you at the bus stop or at 2nd Cross?"
    else Not in the data
        R-->>V: "I'm not sure. Shall I ask the owner?"
        V->>R: Yes: relay to the owner, translated
    end
```

## 🛡️ Built for the real street

Every failure mode has a spoken fallback:

```mermaid
flowchart TD
    S(["Visitor speaks"]) --> Q{"Heard clearly?"}
    Q -->|yes| OK["Command, question or language switch"]
    Q -->|"noise / under 2 words"| N["'Too much noise, hold the phone closer'<br/>in their language"]
    N -->|2 failures| B["4 big buttons<br/>Next · Repeat · Ask owner · Show map"]
    Q -->|8 s of silence| T["'Tap the mic when ready'"]
    G{"GPS?"} -->|denied| L["'Which landmark can you see?'<br/>matched to a step"]
    NET{"Network?"} -->|weak or offline| C["Steps + audio replay<br/>from the phone's cache"]
    AI{"Sarvam or API error?"} -->|yes| F["Friendly message + on-screen text<br/>+ the browser's own voice"]
```

| Situation | What Raasta does |
|---|---|
| Noise, empty, under 2 words or low confidence | "Too much noise, hold the phone closer" in the user's language. After 2 failures, 4 big buttons appear: Next, Repeat, Ask owner, Show map |
| Silence for 8 s | "Tap the mic when ready" and stops listening |
| Vague question | One either-or question built from two real landmarks |
| GPS denied | "Which landmark can you see?", matched to a step, and the route continues from there |
| Weak network | Step text in localStorage and audio in the Cache API, so steps replay offline |
| Code-mixed speech | Kanglish and Hinglish accepted; "gate" and "second floor" stay as they are |
| Unsupported language (e.g. Assamese) | Falls back to Bengali, then Hindi, and says so |
| Any Sarvam or API error | A friendly message in the user's language, on-screen text and the browser's voice. Never a stack trace |
| Mic blocked or a noisy street | Every voice action has a button, and both chats accept typed text |
| Visitor opens the link already at the gate | Arrival is only auto-detected after they were once far away, so the route is never skipped |
| "I'm at the temple" on the last stretch | Treated as a landmark question, not as "I've arrived" |
| The AI is wrong | **Talk to the owner** directly: push-to-talk, translated |

## 🏗️ Architecture

```mermaid
flowchart LR
    subgraph Phone["📱 Phone browser · no install"]
        UI["Owner · Visitor · Emergency pages"]
        REC["Web Audio recorder<br/>16 kHz mono WAV + VAD"]
        OFF["Cache API + localStorage<br/>offline steps & audio"]
    end
    subgraph Server["⚙️ Next.js API routes"]
        API["/api/stt · /api/tts · /api/homes/…"]
        AI["lib/ai.ts<br/>LLM tasks + fallbacks"]
        SV["lib/sarvam.ts<br/>key stays server-side"]
        KV["lib/kv.ts"]
    end
    subgraph Sarvam["🧠 Sarvam AI · one key"]
        S1["Saaras v4<br/>speech-to-text"]
        S2["Mayura<br/>translation"]
        S3["Bulbul v3<br/>voice"]
        S4["Sarvam-105B<br/>LLM"]
    end
    UI <--> API
    REC --> API
    API --> AI --> SV
    SV --> S1 & S2 & S3 & S4
    API --> KV
    KV --> RD[("Upstash Redis<br/>on Vercel")]
    KV --> FS[("JSON files<br/>Docker volume")]
    UI --> OSM["🗺️ OpenStreetMap tiles"]
```

- **One AI provider, one key.** Every Sarvam call lives in [`lib/sarvam.ts`](lib/sarvam.ts), on the server.
- **AI with fallbacks.** [`lib/ai.ts`](lib/ai.ts) handles route parsing, voice edits, rule parsing, grounded Q&A, check questions and answer judging, and each has a deterministic fallback for demo mode or API failures.
- **Pay once per sentence.** Every translation and voice clip is cached by content hash, so the next visitor in the same language costs nothing.
- **Private by default.** Visitor links carry only the directions. The dashboard, visitor messages, emergency and clear actions need a per-home owner key (24 random characters, compared in constant time) that never reaches visitors. Visitor pages are `noindex`.
- **Validated input.** Saved homes are sanitised server-side (supported languages only, length caps, audio names checked), and missing English pivots are filled in before saving.
- **Storage that fits the host.** [`lib/kv.ts`](lib/kv.ts) uses Upstash Redis on Vercel, where the filesystem is ephemeral, and JSON files in Docker. Messages and logs are append-only lists, so concurrent writers never overwrite each other.

## ⚡ Quick start

```bash
docker compose up --build
```

Then open **http://localhost:3000**.

> **No API key or `.env` needed.** Without `SARVAM_API_KEY` the app runs in **demo mode** (a small banner says so). Everything works end to end with preset voice transcripts, canned translations and the browser's own voice, using a seeded Bengaluru home recorded in Kannada with a Bengali-speaking test visitor.

To use live Sarvam voice:

```bash
cp .env.example .env    # put your key in SARVAM_API_KEY
docker compose up --build
```

<details>
<summary><b>🎬 Demo walkthrough (2 minutes)</b></summary>

1. Click **Try the visitor demo** and tap the mic. In demo mode any speech is read as "Bangla". Confirm, then listen to step 1.
2. Tap the mic and ask anything. The demo cycles through "I'm at the temple" (answered), "I'm at the bus stop" (answered) and a parking question (not sure, so it offers to ask the owner).
3. Open **/owner/demo-blr** in another tab to see the question, reply by voice, and watch it reach the visitor. (The seeded demo dashboard is open to everyone; a home you create gets a private owner link.)
4. Tap **I've arrived** for the house-rule check. Tap **Emergency** on the dashboard and open the link.
5. **Reset demo** at the bottom of the dashboard clears messages and visits.

</details>

<details>
<summary><b>📱 Testing on a phone</b></summary>

The mic and GPS need HTTPS. Run a tunnel (for example `ngrok http 3000`) and set `PUBLIC_BASE_URL` to the tunnel URL so share links and QR codes point to it. Or use the live deployment: **https://raasta-atozz.vercel.app**.

</details>

<details>
<summary><b>▲ Deploying on Vercel</b></summary>

Import the repo, connect an Upstash Redis store (Storage → Upstash, which sets `KV_REST_API_URL` and `KV_REST_API_TOKEN`), then add `SARVAM_API_KEY` and a `SARVAM_DAILY_LIMIT`. Set the function region to Mumbai (`bom1`) so the app sits close to Sarvam. Without Redis, Vercel's ephemeral filesystem can't keep owner–visitor messages between requests.

</details>

Local development without Docker: `npm install && npm run dev`.

## 🔧 Environment variables

| Variable | Required | Default | Description |
|---|---|---|---|
| `SARVAM_API_KEY` | No | none | Sarvam AI key. It powers speech-to-text, translation, text-to-speech and the LLM. If missing, the app runs in demo mode |
| `PUBLIC_BASE_URL` | No | the request's host | Base URL used in share links and QR codes |
| `DATA_DIR` | No | `/app/data` | JSON store, audio clips and the translation and voice cache (a Docker volume) |
| `RAASTA_FORCE_DEMO` | No | `0` | Set to `1` to force demo mode even when a key is set (saves credits while testing) |
| `SARVAM_DAILY_LIMIT` | No | `0` (no cap) | Daily cap on live Sarvam calls for public deployments. Over the cap, the app falls back to on-screen text and the browser's voice |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | No | none | Upstash Redis REST credentials. When set (Vercel), storage uses Redis instead of files. `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` also work |
| `SARVAM_STT_MODEL`, `SARVAM_MT_MODEL`, `SARVAM_TTS_MODEL`, `SARVAM_TTS_SPEAKER`, `SARVAM_LLM_MODEL` | No | see below | Optional model overrides |

## 🧰 Tech

| Layer | Choice |
|---|---|
| App | **Next.js 14** (App Router, TypeScript): UI and API routes in one container on `node:20-slim` (standalone output) |
| UI | **Tailwind CSS**, mobile-first, high contrast; Noto Sans for all Indian scripts |
| Speech-to-text | Sarvam **Saaras v4** with `language_code=unknown` for auto-detection; recordings longer than 30 s are split into chunks on the server |
| Translation | Sarvam **Mayura**, pivoting through the clean English the LLM writes for each step |
| Voice | Sarvam **Bulbul v3** |
| LLM | **Sarvam-105B** in JSON mode, with schema validation and one retry |
| Audio capture | Web Audio API: 16 kHz mono WAV recorded in the browser, with voice-activity detection. No ffmpeg on the server |
| Maps | **Leaflet** + react-leaflet with **OpenStreetMap** tiles (no key) |
| Storage | Upstash Redis (Vercel) or JSON files (Docker). No database server, no native modules |
| Sharing | `qrcode` for QR codes, the Web Share API, WhatsApp links |

**Languages:** Hindi, Kannada, Bengali, Tamil, Telugu, Marathi, Malayalam, Gujarati, Odia, Punjabi and English. Unsupported ones (for example Assamese) fall back to Bengali, then Hindi, and the app says so.

## 📁 Project layout

```
app/                       pages (landing, owner setup + dashboard, visitor) and API routes
  api/stt | tts | audio      speech endpoints and stored voice clips
  api/route | rules          owner transcript -> structured steps and rules
  api/homes/[id]/…           localize, ask, landmark, relay, location, log, check, judge, emergency, clear
components/                MicButton, MapView, owner wizard + dashboard, visitor app + talk sheet
lib/sarvam.ts              the only place that talks to Sarvam (with a cache and a daily cap)
lib/ai.ts                  LLM tasks + deterministic fallbacks
lib/kv.ts                  Redis REST or JSON-file storage
lib/i18n.ts                pre-translated UI and voice prompts for 11 languages, voice commands
lib/owner.ts               owner-key check for the private dashboard
lib/client/                WAV recorder, voice playback with offline cache, fetch helpers, saved owner links
docs/                      README images and the pitch deck
```

---

<p align="center">
  <b>Raasta</b>: everyday access, in every language.<br/>
  <sub>Built for India Runs on Voice · Voice by <a href="https://www.sarvam.ai">Sarvam AI</a> · Maps © OpenStreetMap contributors</sub>
</p>
