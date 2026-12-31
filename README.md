# AirStrings

AirStrings is a browser instrument you play with your hands. Create virtual strings in front of your webcam, strum them with your fingertips, and hear a small pentatonic scale through Tone.js.

## Features

- Tracks up to two hands with MediaPipe and smooths landmark movement.
- Creates, moves, resizes, and rotates strings with pinches.
- Plays strings when an open fingertip crosses them.
- Uses guitar-like plucks, a light shared reverb, and animated string vibration.
- Deletes strings with a held fist, the trash area, or Clear all.
- Includes first-visit gesture help and a debug panel toggled with **D**.

## Run locally

Requirements: Node.js 22.12 or newer, a webcam, and a current browser. Camera and audio access require HTTPS or `localhost`.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite, usually `http://localhost:5173`. Click **Start playing** and allow camera and audio access. The model file is included at the project root; the setup script copies it and the installed MediaPipe WASM files into `public/` before the dev server and production build start.

## Gestures

- **Create a string:** pinch with both hands, stretch to set its length, and release both pinches.
- **Move a string:** pinch near its middle and move your hand.
- **Resize or rotate:** pinch an endpoint and move it.
- **Play:** sweep an open fingertip across a string.
- **Delete:** hold a fist over a string, or move the whole string into the bottom-center trash area and release.
- **Clear all:** use the button in the top bar and confirm.

Strings map by length to ten notes in a two-octave pentatonic scale, from short A4 to long C3. The app supports up to 24 strings.

## Development checks

```bash
npm run test
npm run lint
npm run build
npm run preview
```

Press **D** while the app is running to show FPS, active hand IDs, average detection time, and average render time.

## Deploy

Run `npm run build` and publish the contents of `dist/` on a static HTTPS host. The build includes the MediaPipe model under `models/` and its WASM runtime under `wasm/`. Confirm those files load from the deployed host and test camera permission there; browsers block camera access on insecure non-localhost pages.

## Known limitations

- Hand tracking works best with hands clearly visible and steady lighting.
- The CPU fallback can run more slowly than the GPU delegate.
- The current scale and gesture thresholds are starting values and may need adjustment for a particular camera and setup.
- Webcam behavior still needs a manual check in the target browsers and lighting conditions.
