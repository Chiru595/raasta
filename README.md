# Raasta (रास्ता)

**Speak the way to your home once; every visitor hears it in their own language and can ask questions by voice instead of calling.**

Built for *India Runs on Voice* (Scaler x Wispr Flow): everyday access for all.

Delivery riders, ambulance drivers, technicians and house help often speak a different language from the people they are visiting. Raasta lets the owner record directions once, in their language, and gives every visitor a link that speaks the route in theirs.

## Features

- **Voice-first owner setup.** Speak the route from the main road. Raasta transcribes it (with language auto-detect), turns it into structured steps plus door details, and reads it back so you can say "correct" or "change step 3 to second cross".
- **Visitor page with no login and no install.** Say your language (or anything) and Raasta detects it. Steps are pre-translated, spoken one at a time, and cached so they replay offline.
- **Ask by voice.** "Mandir pe hoon, ab kidhar?" The answer comes only from the owner's steps plus the visitor's GPS distance and bearing. It never invents directions.
- **Relay to owner.** When the assistant is unsure, the visitor's question goes to the owner's inbox, translated. The owner replies by voice and the visitor hears the reply in their language.
- **House rules with understanding checks.** On arrival, rules are played and important ones are confirmed with a short spoken check question. Results go to the owner's visitor log.
- **Emergency mode.** A red one-tap link for an ambulance. It plays the whole route automatically, gives the floor and lift first, and the owner sees "Driver is 200 m away".
- **Live map.** Leaflet and OpenStreetMap: the owner's pin, the visitor's live dot and the distance.
- **Share** by link, QR code, WhatsApp, or "Copy for delivery instructions".
- **Built for failure:** noisy audio, denied GPS, weak network, silence and API errors all have a spoken fallback.
- **Demo mode.** With no API key, everything works end to end with mocks and a seeded Bengaluru home.

Languages: Hindi, Kannada, Bengali, Tamil, Telugu, Marathi, Malayalam, Gujarati, Odia, Punjabi and English. Unsupported ones (for example Assamese) fall back to Bengali, then Hindi, and the app says so.

## How to run

```bash
docker compose up --build
```

Then open **http://localhost:3000**.

No `.env` is required. Without a key the app starts in **demo mode** and shows a small banner. To use live Sarvam voice:

```bash
cp .env.example .env    # then put your key in SARVAM_API_KEY
docker compose up --build
```

To try it from a phone, the microphone and GPS need HTTPS. Run a tunnel (for example `ngrok http 3000`) and set `PUBLIC_BASE_URL` to the tunnel URL so share links and QR codes point there.

Local development without Docker: `npm install && npm run dev`.

## Environment variables

| Variable | Required | Description |
|---|---|---|
| `SARVAM_API_KEY` | No | Sarvam AI key. It powers speech-to-text, translation, text-to-speech and the LLM. If missing, the app runs in demo mode. |
| `PUBLIC_BASE_URL` | No | Base URL used in share links and QR codes. Defaults to the request's own host. |
| `DATA_DIR` | No | Where the JSON store and audio clips live. Defaults to `/app/data`, a Docker volume. |

## Tech

- **Next.js 14** (App Router, TypeScript): one app for the UI and the API routes, in one container on `node:20-slim`.
- **Tailwind CSS**, mobile-first. Noto Sans fonts for Indian scripts.
- **Sarvam AI** (server-side only, in `lib/sarvam.ts`):
  - Speech-to-text: `saaras:v4` with auto language detection. Recordings longer than 30 s are split into chunks.
  - Translation: `mayura:v1`.
  - Text-to-speech: `bulbul:v3`.
  - LLM: `sarvam-105b` chat completions in JSON mode.
- **Browser audio:** recorded with the Web Audio API and encoded to 16 kHz mono WAV on the client, so the server needs no ffmpeg.
- **Leaflet and react-leaflet** with OpenStreetMap tiles. **qrcode** for QR codes.
- **Storage:** a JSON file store in `/app/data`. No database server and no native modules.
