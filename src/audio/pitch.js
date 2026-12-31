import { config } from '../config.js';

const NOTE_BANDS = [
  { note: 'A4', syllable: "Dha'", color: '#f97316' },
  { note: 'G4', syllable: "Pa'", color: '#22c55e' },
  { note: 'E4', syllable: "Ga'", color: '#38bdf8' },
  { note: 'D4', syllable: "Re'", color: '#a78bfa' },
  { note: 'C4', syllable: "Sa'", color: '#f43f5e' },
  { note: 'A3', syllable: 'Dha', color: '#f97316' },
  { note: 'G3', syllable: 'Pa', color: '#22c55e' },
  { note: 'E3', syllable: 'Ga', color: '#38bdf8' },
  { note: 'D3', syllable: 'Re', color: '#a78bfa' },
  { note: 'C3', syllable: 'Sa', color: '#f43f5e' },
];

export function noteForLength(length, stageWidth, options = config.strings) {
  const range = options.maximumLengthRatio - options.minimumLengthRatio;
  const normalized = Math.max(0, Math.min(0.9999, (length / stageWidth - options.minimumLengthRatio) / range));
  const index = Math.floor(normalized * options.noteBands);
  return NOTE_BANDS[Math.min(index, NOTE_BANDS.length - 1)];
}

export function noteBands() {
  return NOTE_BANDS.map(band => ({ ...band }));
}
