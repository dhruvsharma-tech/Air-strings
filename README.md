# AirStrings

Create music in the air with your hands. A web-based interactive musical app where you build your own virtual strings in space and play them through your webcam.

## Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Download MediaPipe model:**
   Create `public/models` directory and download the hand landmark model:
   ```bash
   mkdir -p public/models
   curl -o public/models/hand_landmarker.task https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task
   ```

3. **Run development server:**
   ```bash
   npm run dev
   ```

4. **Open in browser:**
   Navigate to the URL shown in the terminal (usually `http://localhost:5173`)

## Requirements

- Node.js 22.12 or newer
- A webcam
- Modern browser with WebRTC support (Chrome, Firefox, Edge)
- HTTPS or localhost (required for camera access)

## Tech Stack

- React + Vite
- Tailwind CSS v4
- MediaPipe Hand Landmarker
- Tone.js
- Vitest for testing

## Development

- Run tests: `npm run test`
- Watch mode: `npm run test:watch`
- Build: `npm run build`
- Preview build: `npm run preview`

## Current Status

✅ Step 1: Project setup and camera feed