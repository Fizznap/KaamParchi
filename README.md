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

1. Choose a worker and customer language under **Languages**. The initial pair is Hindi and Marathi. Tap **Start speaking** on Android Chrome and allow the microphone. Wait until **Listening…** appears before answering. The hands-free flow alternates between readback and listening. Tapping the microphone again stops the session.
2. Say “किचन का नल ठीक करना है विजिट डेढ़ सौ मजदूरी 400 और पार्ट्स 300 तक”. The expected estimate is ₹150 visit, ₹400 labour, and parts up to ₹300. Confirm the worker readback or correct a labelled field. **Enter details** and **Load sample estimate** also lead into the real review flow.
3. Pass the phone to the customer. Say “मान्य आहे” or tap **Approve estimate**. Requesting a revision reopens worker review before a new customer agreement.
4. Say “वाल्व बदलना पड़ेगा। पार्ट्स का कुल खर्च अब चार सौ बीस होगा।” The proposed maximum is ₹970. A refusal, silence or pending change leaves the approved ₹850 maximum in effect. **Talk** lets either participant discuss the proposal before deciding.
5. For the approved example, say “काम पूरा। पार्ट्स तीन सौ अस्सी के लगे।” The final bill is ₹930. Actual parts over the cap trigger a fresh approval. Say “आठ सौ रुपये नकद मिले” and confirm to produce a dated receipt with ₹800 paid and ₹130 due. Use **Share receipt** for the native share sheet or a text download.
6. Open **Activity** for timestamps. The active work slip survives refreshes on the same browser and origin. Starting a new order replaces the previous slip after confirmation.

## Bilingual captions

In **Talk**, choose who is speaking. Interim transcripts update the original words. Recognised repair phrases can be translated locally between Marathi and Hindi. The listener can hear the completed translation. Try “क्या पुराना वाल्व ठीक हो सकता है?” or “जुना व्हॉल्व्ह दुरुस्त करता येईल का?” in the appropriate source language.

For arbitrary speech, enable **Use online translation** in Talk or **Translate open-ended speech online** in Languages. This sends debounced transcript segments to MyMemory, including interim words during live speech. The app preserves the original text and reports unavailable translations if the network, quota, or 500-byte request limit prevents translation. The provider can make mistakes. Monetary readbacks use the order's numeric fields. Discussion and draft captions cannot approve a proposal.

## Android testing

The address on a computer is local to that computer. Use an HTTPS deployment or a USB-forwarded localhost origin for phone microphone testing. With Android platform tools and USB debugging enabled, connect and unlock the handset, accept its debugging prompt, and run:

```sh
adb reverse tcp:4174 tcp:8080
```

Then open http://localhost:4174 in Chrome on the phone. For a server already running on PC port 4173, use `adb reverse tcp:4174 tcp:4173`. Reconnect the mapping after unplugging if needed.

## Dependencies and limits

- Browser speech recognition and synthesis supply microphone transcripts and read-aloud. Recognition may send audio to the browser's speech service. Available locales, voices, connectivity and microphone permissions depend on the device. Keyboard entry and on-screen approval remain available.
- Parsing supports labelled repair costs, common Hindi and Marathi rupee number words and English code-mixing. Ambiguous recognised alternatives trigger amount choices; after unclear attempts the worker can enter the amount manually. The recognizer cannot identify a person by their voice. Hand the phone to the customer during approval.
- The app uses browser local storage for the current job. Clearing site data removes it. No audio recording, server-side customer accounts or payment collection are part of this prototype.
- Online translation uses the documented [MyMemory GET API](https://mymemory.translated.net/doc/spec.php) and its [usage limits](https://mymemory.translated.net/doc/usagelimits.php). Fixed price prompts and the bundled phrasebook need no translation service.

## Tests

Run `node --test` from this directory. The suite covers number parsing, localized readbacks, conflicting amounts, consent commands, caption failures, revisions, refusal, persistence of a pending proposal, over-cap billing and partial payment.

