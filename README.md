# KaamParchi

A voice-first work order for an independent repair worker and customer sharing one phone. Each person chooses a language. The worker records an estimate, the customer approves the maximum, and any higher parts limit needs another customer decision. The receipt uses actual parts costs and records the confirmed payment and balance.

## Start

From this directory, run:

```sh
docker compose up --build
```

Open http://localhost:8080. No keys, database, package installation or configuration are required. The first Docker build needs network access to pull the Node base image. To stop, run `docker compose down`.

For local development with Node.js 20 or newer, run `node server.mjs` and open the same address. The Node server binds to loopback by default. Docker sets the internal bind address to 0.0.0.0. All assets are bundled locally.

## One-phone walkthrough

1. Choose a worker and customer language under **Languages**. The initial pair is Hindi and Marathi. Tap **Start speaking** on Android Chrome and review the browser speech-service notice before allowing the microphone. Wait until **Listening…** appears before answering. The hands-free flow alternates between readback and listening. Tapping the microphone again stops the session.
2. Say “किचन का नल ठीक करना है विजिट डेढ़ सौ मजदूरी 400 और पार्ट्स 300 तक”. The expected estimate is ₹150 visit, ₹400 labour, and parts up to ₹300. Confirm the worker readback or correct a labelled field. **Enter details** and **Load sample estimate** also lead into the real review flow.
3. Pass the phone to the customer. Say “मान्य आहे” or tap the approval showing the maximum in the customer’s language. The adjacent decline button returns the estimate for editing. Requesting a revision reopens worker review before a new customer agreement.
4. Say “वाल्व बदलना पड़ेगा। पार्ट्स का कुल खर्च अब चार सौ बीस होगा।” The proposed maximum is ₹970. A refusal, silence or pending change leaves the approved ₹850 maximum in effect. **Talk** lets either participant discuss the proposal before deciding.
5. For the approved example, say “काम पूरा। पार्ट्स तीन सौ अस्सी के लगे।” The final bill is ₹930. Actual parts over the cap trigger a fresh approval. Say “आठ सौ रुपये नकद मिले” and confirm to produce a dated receipt with ₹800 paid and ₹130 due. Use **Share or download receipt** to share the work slip as a PDF attachment, download the same PDF, or print the slip. The phone generates the file locally. File sharing depends on the browser.
6. Open **Activity** for timestamps. The active work slip survives refreshes on the same browser and origin. Starting a new order replaces the previous slip after confirmation.

## Bilingual captions

In **Talk**, choose who is speaking. Interim transcripts update the original words. Recognised repair phrases can be translated locally between Marathi and Hindi. The listener can hear the completed translation. Try “क्या पुराना वाल्व ठीक हो सकता है?” or “जुना व्हॉल्व्ह दुरुस्त करता येईल का?” in the appropriate source language.

For arbitrary speech, enable **Use online translation** in Talk or **Translate open-ended speech online** in Languages. This sends debounced transcript segments to MyMemory, including interim words during live speech. The app preserves the original text and reports unavailable translations if the network, quota, or 500-byte request limit prevents translation. The provider can make mistakes. Monetary readbacks use the order's numeric fields. Discussion and draft captions cannot approve a proposal.

## Consent on a shared phone

The worker and the customer each decide which services may receive their data. The app asks in that participant’s language and remembers each answer for the current job and page session. Changing language settings, reopening the page, or starting another job requires fresh permission. Only the two language choices are saved in preferences. The work slip is saved separately in this browser.

- **Browser recognition** may send microphone audio to the browser’s speech service. Declining leaves the forms and decision buttons available.
- **Read-aloud** prefers a matching local voice. If the device lacks a Marathi voice and the server has an OpenAI key, the app asks permission before sending the Marathi readback text through the server to OpenAI text-to-speech. A failed readback leaves the customer agreement buttons on screen.
- **MyMemory** receives text and the language pair for opted-in, open-ended translations. Same-language text and bundled phrasebook matches are handled on the phone before checking online permission. The online switch starts off for each job and after a reload.
- **Optional OpenAI dictation** asks separately about sending an estimate recording and sending the resulting transcript. Both go through the KaamParchi server. Words shared with these services may contain personal details spoken by the user. The proxy keeps its inputs in memory during the request and does not log bodies or keys.

With the page already loaded, on-screen entry, order calculations, the phrasebook and explicit approvals work without an internet connection. Browser dictation and remote voices depend on the device and network. Opening the app from a fresh browser still requires access to the Node server.

## Optional OpenAI estimate dictation

On Windows, run the following in the project directory to open a masked key-entry dialog:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\Set-OpenAIKey.ps1
```

Paste your project key from the [OpenAI API keys page](https://platform.openai.com/api-keys) into the dialog and select **Save key**. It writes the key to the Git-ignored project `.env`. Restart the server and refresh the app. With Node 20.12 or newer, `node server.mjs` reads this file at startup. An existing server environment variable takes precedence. On earlier Node 20 releases, supply `OPENAI_API_KEY` in the server process environment. Docker Compose also accepts it from the shell or a local `.env` file next to `docker-compose.yml`. Leave the variable unset to run the keyless workflow. The image build excludes `.env` and `.env.*`.

In a Hindi or Marathi worker draft, the optional OpenAI button appears when the server reports a configured key. Allow audio, speak the estimate, and tap Finish. Recording stops after 20 seconds at most. Cancel discards the turn. After transcription, the worker can decline online extraction and use the local field parser. If transcription itself is unavailable, the worker can use the main mic or enter details. An already-recorded clip is never forwarded to another provider automatically.

The worker reviews the transcript and suggested fields before saving to the draft. Competing readings and low-confidence suggestions require choosing or typing a value. The confidence threshold is a review heuristic. An extraction response for an older order revision is discarded. Customer agreement, change decisions and payment confirmations continue through the explicit order actions.

| Endpoint | Accepted input | Server behaviour |
| --- | --- | --- |
| `POST /api/transcribe?lang=hi` or `mr` | Raw WebM, MP4 or WAV audio, up to 2 MiB | Uses `gpt-4o-transcribe` with repair vocabulary. [OpenAI speech-to-text guide](https://developers.openai.com/api/docs/guides/speech-to-text) |
| `POST /api/extract?lang=hi` or `mr` | JSON containing a `text` string, up to 8 KiB for the whole body | Uses `gpt-4.1-mini` with a strict schema. The server checks quoted evidence and validates rupee values with `amountOK`. [OpenAI Structured Outputs guide](https://developers.openai.com/api/docs/guides/structured-outputs) |

Each server process allows ten requests per minute per client IP and two simultaneous requests overall. Behind a reverse proxy, clients sharing its socket address share the limit. Upstream calls time out after 20 seconds. A missing key returns HTTP 503 with `cloud_unavailable`. Rate or concurrency limits return 429. A timed-out upstream request returns 504.

## Android testing

The address on a computer is local to that computer. Use an HTTPS deployment or a USB-forwarded localhost origin for phone microphone testing. With Android platform tools and USB debugging enabled, connect and unlock the handset, accept its debugging prompt, and run:

```sh
adb reverse tcp:4174 tcp:8080
```

Then open http://localhost:4174 in Chrome on the phone. For a server already running on PC port 4173, use `adb reverse tcp:4174 tcp:4173`. Reconnect the mapping after unplugging if needed.

## Dependencies and limits

- Browser speech recognition and synthesis supply microphone transcripts and read-aloud. Recognition may send audio to the browser's speech service. Available locales, voices, connectivity and microphone permissions depend on the device. Keyboard entry and on-screen approval remain available.
- Parsing supports labelled repair costs, common Hindi and Marathi rupee number words and English code-mixing. Ambiguous recognised alternatives trigger amount choices; after unclear attempts the worker can enter the amount manually. The recognizer cannot identify a person by their voice. Hand the phone to the customer during approval.
- The app uses browser local storage for the current job. Clearing site data removes it. The work slip contains price decisions and charges. The optional recording exists only for estimate transcription. Payment entries record money reported by the worker.
- Online translation uses the documented [MyMemory GET API](https://mymemory.translated.net/doc/spec.php) and its [usage limits](https://mymemory.translated.net/doc/usagelimits.php). Fixed price prompts and the bundled phrasebook need no translation service.

## Tests

Run the suite from the project directory:

```sh
node --test
```

The suite has **40 automated tests**. It covers labelled and ambiguous amounts, consent scope, failed handoff and proposal readbacks, changes above the approved cap, duplicate approvals, partial payments, and resuming at handover or payment review. Proxy tests use a local HTTP server and simulated upstream responses for limits, timeouts, cancellation, invalid evidence, fallback and stale results. No API key or live microphone is required.

## Handset validation plan

With consent from both participants, run the same repair estimate on Android Chrome in quiet, next to a running tap, and with recorded drill noise at a comfortable volume. Alternate Hindi and Marathi worker/customer roles. Include speakers from different regions, code-mixed labels, ₹150 versus ₹1,500, a silent turn and an explicit refusal. Record the intended amount, recognized alternatives, confirmed draft, approved cap, retries and whether each person could decline before work proceeded. Evaluate browser and optional cloud dictation separately. These are planned field checks. Automated tests do not measure accent or noise performance.
