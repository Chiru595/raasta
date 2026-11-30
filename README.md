# Raasta (रास्ता)

**Speak the way to your door once. Every visitor hears it in their own language, and can ask by voice instead of calling.**

Built for *India Runs on Voice* (Scaler x Wispr Flow): everyday access for all.

Maps get a delivery rider to the street. The last 200 metres ("left at the Ganesha temple, second cross, blue gate, lift on the left") lives in the owner's head and in their language. Riders, ambulance drivers, technicians and house help are often migrants who speak something else, so they end up calling. Raasta lets the owner say the route once, and turns it into a link that speaks it to anyone in their language.

## Features

**Owner (voice-first setup)**
- Pick your language and tap the big mic. Speak the route for up to 2 minutes. Language is auto-detected.
- An LLM turns the speech into structured steps plus door details (gate, floor, flat, lift). Proper nouns and English words such as "gate" and "2nd floor" are kept exactly as spoken.
- **Read-back.** "I understood 5 steps. Step 1…". Numbers are read digit by digit ("flat 2 0 4"). Say "correct", or say a change such as "change step 3 to 3rd cross". Correct, Edit and Remove buttons are always available too.
- Your original voice clip is kept for each step ("Hear owner say it").
- Draggable map pin, starting from your current location.
- House rules by voice. Saying "this is important" in any language flags a rule. Each rule is tagged for delivery, house help or everyone.
- Share via link, QR code, WhatsApp, or a "Delivery note" you can paste into food and parcel apps.
- **Dashboard.** A visitor message inbox (translated into your language, with optional read-aloud and voice replies), a visitor log with house-rule results, and a red **Emergency** button. You can also just say "Emergency".

**Visitor (no login, no install)**
- "Say your language, or say anything." The language is detected and confirmed ("বাংলা, ঠিক আছে?"). Tap chips are a fallback, and saying a language name switches it at any time.
- One step at a time: big text in the visitor's language, the owner's original words below, and auto-play audio. Voice commands work: "next / aage / porer ta", "repeat / phir se / aar ekbar".
- Live map with the owner's pin, your blue dot and the distance.
- **Ask by voice.** "Mandir pe hoon, ab kidhar?" The LLM sees *only* the owner's steps, the door details, the question and the visitor's GPS distance and bearing. It answers in at most 2 sentences or says it isn't sure. It never invents directions.
- **Ask the owner** when the assistant isn't sure. The question is relayed in the owner's language, and the owner's voice reply comes back translated and spoken.
- **Talk to the owner.** A push-to-talk conversation, translated both ways. It sits behind a quiet link at the bottom of the page as the last resort, for when the AI gets it wrong.
- **Arrival** (within 50 m, "pahunch gaya", or a tap): house rules are played. For each important rule there's a spoken check question ("Where will you keep the parcel?"), the answer is judged, and the rule is repeated in simpler words if needed. The result is logged for the owner.

**Emergency mode** (`/r/<id>?mode=emergency`)
- Red theme. Floor and lift are announced first, then the whole route plays without waiting, and house rules are skipped.
- Within 200 m, the driver's distance is sent to the owner, whose dashboard shows "Driver is 150 m away".

**When things go wrong**
| Situation | What Raasta does |
|---|---|
| Noise, empty, under 2 words or low confidence | "Too much noise, hold the phone closer" in the user's language. After 2 failures, 4 big buttons appear: Next, Repeat, Ask owner, Show map |
| Silence for 8 s | "Tap the mic when ready" and stops listening |
| Vague question | One either-or question built from two real landmarks: "Are you at the Bus stop or at the 2nd Cross?" |
| GPS denied | "Which landmark can you see?", matched to a step, and the route continues from there |
| Weak network | Step text is cached in localStorage and audio in the Cache API, so steps replay offline |
| Any Sarvam or API error | A friendly message in the user's language, on-screen text, and the browser's speechSynthesis. Never a stack trace |
| Unsupported language (e.g. Assamese) | Falls back to Bengali, then Hindi, and says so |
| The AI is wrong | Talk to the owner directly (push-to-talk, translated) |

Supported languages: Hindi, Kannada, Bengali, Tamil, Telugu, Marathi, Malayalam, Gujarati, Odia, Punjabi and English.

## How to run

```bash
docker compose up --build
```

Then open **http://localhost:3000**.

No API key or `.env` is needed. Without `SARVAM_API_KEY` the app runs in **demo mode** (a small banner says so). Everything works end to end with preset voice transcripts, canned translations and the browser's own voice, using a seeded Bengaluru home recorded in Kannada with a Bengali-speaking test visitor.

To use live Sarvam voice:

```bash
cp .env.example .env    # put your key in SARVAM_API_KEY
docker compose up --build
```

**Demo walkthrough**
1. Click **Try the visitor demo** and tap the mic. In demo mode any speech is read as "Bangla". Confirm, then listen to step 1.
2. Tap the mic and ask anything. The demo cycles through "I'm at the temple" (answered), "I'm at the bus stop" (answered) and a parking question (not sure, so it offers to ask the owner).
3. Open **/owner/demo-blr** in another tab to see the question, reply by voice, and watch it reach the visitor.
4. Tap **I've arrived** for the house-rule check. Tap **Emergency** on the dashboard and open the link.
5. **Reset demo** at the bottom of the dashboard clears messages and visits.

**Phones:** mic and GPS need HTTPS. Run a tunnel (for example `ngrok http 3000`) and set `PUBLIC_BASE_URL` to the tunnel URL so share links and QR codes point to it.

**Local development without Docker:** `npm install && npm run dev`.

**Deploying on Vercel:** import the repo, connect an Upstash Redis store (Storage → Upstash, which sets `KV_REST_API_URL` and `KV_REST_API_TOKEN`), and add `SARVAM_API_KEY` plus a `SARVAM_DAILY_LIMIT`. Without Redis, Vercel's ephemeral filesystem can't keep owner–visitor messages between requests.

## Environment variables

| Variable | Required | Default | Description |
|---|---|---|---|
| `SARVAM_API_KEY` | No | none | Sarvam AI key. One key powers speech-to-text, translation, text-to-speech and the LLM. If missing, the app runs in demo mode. |
| `PUBLIC_BASE_URL` | No | the request's host | Base URL used in share links and QR codes. |
| `DATA_DIR` | No | `/app/data` | JSON store, audio clips and the translation and voice cache. This is a Docker volume. |
| `RAASTA_FORCE_DEMO` | No | `0` | Set to `1` to force demo mode even when a key is set (useful for saving credits). |
| `SARVAM_DAILY_LIMIT` | No | `0` (no cap) | Daily cap on live Sarvam calls for public deployments. Over the cap the app falls back to on-screen text and the browser's voice. |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | No | none | Upstash Redis REST credentials. When set (Vercel), storage uses Redis instead of files. `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` also work. |
| `SARVAM_STT_MODEL`, `SARVAM_MT_MODEL`, `SARVAM_TTS_MODEL`, `SARVAM_TTS_SPEAKER`, `SARVAM_LLM_MODEL` | No | see below | Optional model overrides. |

## Tech

- **Next.js 14** (App Router, TypeScript). One app for the UI and the API routes, in one container on `node:20-slim` with standalone output.
- **Tailwind CSS**. Mobile-first, minimal, high contrast. Noto Sans for all Indian scripts.
- **Sarvam AI**, all server-side in [`lib/sarvam.ts`](lib/sarvam.ts), so the key never reaches the browser:
  - Speech-to-text: `saaras:v4` at `/speech-to-text` with `language_code=unknown` for auto-detection. Recordings longer than 30 s are split into chunks on the server.
  - Translation: `mayura:v1` at `/translate`.
  - Text-to-speech: `bulbul:v3` at `/text-to-speech`.
  - LLM: `sarvam-105b` at `/v1/chat/completions` in JSON mode, with schema validation and one retry.
  - Every translation and voice clip is cached on disk by content hash, so each sentence is paid for once.
- **AI with fallbacks** ([`lib/ai.ts`](lib/ai.ts)). Route parsing, voice edits, rule parsing, grounded Q&A, check questions and answer judging each have a deterministic fallback, used in demo mode or if the API fails.
- **Browser audio.** The Web Audio API records 16 kHz mono WAV in the browser, with voice-activity detection. No ffmpeg on the server.
- **Leaflet and react-leaflet** with OpenStreetMap tiles (no key needed). **qrcode** for QR codes.
- **Storage** ([`lib/kv.ts`](lib/kv.ts)): JSON files in `/app/data` under Docker (atomic writes, per-key locks), or Upstash Redis over REST on Vercel, where the filesystem is ephemeral. Messages and logs are append-only lists, so concurrent writers never overwrite each other. No database server and no native modules.

## Project layout

```
app/                    pages (landing, owner setup and dashboard, visitor) and API routes
  api/stt|tts|translate   speech and translation endpoints
  api/route|rules         owner transcript -> structured steps and rules
  api/homes/[id]/...      localize, ask, landmark, relay, location, log, check, judge, emergency
components/             MicButton, MapView, owner wizard and dashboard, visitor app and talk sheet
lib/sarvam.ts           the only place that talks to Sarvam
lib/ai.ts               LLM tasks plus fallbacks
lib/i18n.ts             pre-translated UI and voice prompts for 11 languages, voice commands
lib/client/             WAV recorder, voice playback with cache, fetch helpers
```
