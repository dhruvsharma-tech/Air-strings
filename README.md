# AirStrings

AirStrings is a browser instrument you play with your hands. Create virtual strings in front of your webcam, strum them with your fingertips, and hear a small pentatonic scale through Tone.js.

## Features

- Tracks up to two hands with MediaPipe and smooths landmark movement.
- Creates, moves, resizes, and rotates strings with pinches.
- Plays strings when an open fingertip crosses them.
- Uses guitar-like plucks, a light shared reverb, and animated string vibration.
- Deletes strings with a held rock-horns gesture, the trash area, or Clear all.
- Includes first-visit gesture help and a debug panel toggled with **D**.

## Run locally

Requirements: Node.js 22.12 or newer, a webcam, and a current browser. Camera and audio access require HTTPS or `localhost`.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite, usually `http://localhost:5173`, and click **Start playing**. The click starts audio and the browser asks for camera access. If audio is still silent, use **Enable sound** in the top bar.

The hand model is included at the project root. The setup script copies it and the installed MediaPipe WASM files into `public/` before the dev server and production build start.

## Gestures

- **Create a string:** pinch with both hands, stretch to set its length, and release both pinches.
- **Move a string:** pinch near its middle and move your hand.
- **Resize or rotate:** pinch an endpoint and move it.
- **Play:** sweep an open fingertip across a string.
- **Delete with a gesture:** make rock horns (extend the index and pinky fingers, curl the middle and ring fingers) and hold your palm over a string for about 0.9 seconds. Open your hand before using the gesture again.
- **Delete with Trash:** pinch near the middle of a string, drag the whole string into the bottom-center Trash area, then release.
- **Clear all:** use the button in the top bar and confirm.

String length selects one of ten notes from the C pentatonic set, from C3 up to A4. Short strings play higher notes; long strings play lower notes. The app supports up to 24 strings. Strings are kept for the current session and reset when you reload the page.

## Development checks

```bash
npm run test
npm run test:watch
npm run lint
npm run build
npm run preview
```

`npm run preview` serves the most recent production build, so run `npm run build` first. Press **D** while the app is running to show FPS, active hand IDs, average detection time, and average render time.

## Deploy

Run `npm run build` and publish the contents of `dist/` at the root of a static HTTPS site. The build includes the MediaPipe model under `models/` and its WASM runtime under `wasm/`. The app currently loads these assets from root paths (`/models` and `/wasm`), so hosting under a URL subpath requires updating those paths. Confirm the assets load from the deployed host and test camera access there; browsers block camera access on insecure non-localhost pages.

## Known limitations

- Hand tracking works best with hands clearly visible and steady lighting.
- The CPU fallback can run more slowly than the GPU delegate.
- The current scale and gesture thresholds are starting values and may need adjustment for a particular camera and setup.
- Webcam behavior still needs a manual check in the target browsers and lighting conditions.
