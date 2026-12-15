/**
 * Pure melody data and helpers for the optional Christmas music-box player.
 * Combines "Jingle Bells" and "We Wish You a Merry Christmas" in C major.
 */

export interface MusicNote {
  /** Frequency in Hz, or 0 for a rest. */
  freq: number;
  /** Duration in quarter-note beats. */
  beats: number;
}

export const CHRISTMAS_MELODY_BPM = 112;

const NOTE = {
  REST: 0,
  G4: 392.0,
  A4: 440.0,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  F5: 698.46,
  G5: 783.99,
  A5: 880.0,
} as const;

export const CHRISTMAS_MELODY: readonly MusicNote[] = [
  // --- Jingle Bells (Chorus) ---
  { freq: NOTE.E5, beats: 1 },
  { freq: NOTE.E5, beats: 1 },
  { freq: NOTE.E5, beats: 2 },
  { freq: NOTE.E5, beats: 1 },
  { freq: NOTE.E5, beats: 1 },
  { freq: NOTE.E5, beats: 2 },
  { freq: NOTE.E5, beats: 1 },
  { freq: NOTE.G5, beats: 1 },
  { freq: NOTE.C5, beats: 1.5 },
  { freq: NOTE.D5, beats: 0.5 },
  { freq: NOTE.E5, beats: 3 },
  { freq: NOTE.REST, beats: 1 },

  { freq: NOTE.F5, beats: 1 },
  { freq: NOTE.F5, beats: 1 },
  { freq: NOTE.F5, beats: 1.5 },
  { freq: NOTE.F5, beats: 0.5 },
  { freq: NOTE.F5, beats: 1 },
  { freq: NOTE.E5, beats: 1 },
  { freq: NOTE.E5, beats: 1 },
  { freq: NOTE.E5, beats: 0.5 },
  { freq: NOTE.E5, beats: 0.5 },
  { freq: NOTE.G5, beats: 1 },
  { freq: NOTE.G5, beats: 1 },
  { freq: NOTE.F5, beats: 1 },
  { freq: NOTE.D5, beats: 1 },
  { freq: NOTE.C5, beats: 3 },
  { freq: NOTE.REST, beats: 2 },

  // --- We Wish You a Merry Christmas ---
  { freq: NOTE.G4, beats: 1 },
  { freq: NOTE.C5, beats: 1 },
  { freq: NOTE.C5, beats: 0.5 },
  { freq: NOTE.D5, beats: 0.5 },
  { freq: NOTE.C5, beats: 0.5 },
  { freq: NOTE.B4, beats: 0.5 },
  { freq: NOTE.A4, beats: 1 },
  { freq: NOTE.A4, beats: 1 },

  { freq: NOTE.A4, beats: 1 },
  { freq: NOTE.D5, beats: 1 },
  { freq: NOTE.D5, beats: 0.5 },
  { freq: NOTE.E5, beats: 0.5 },
  { freq: NOTE.D5, beats: 0.5 },
  { freq: NOTE.C5, beats: 0.5 },
  { freq: NOTE.B4, beats: 1 },
  { freq: NOTE.G4, beats: 1 },

  { freq: NOTE.G4, beats: 1 },
  { freq: NOTE.E5, beats: 1 },
  { freq: NOTE.E5, beats: 0.5 },
  { freq: NOTE.F5, beats: 0.5 },
  { freq: NOTE.E5, beats: 0.5 },
  { freq: NOTE.D5, beats: 0.5 },
  { freq: NOTE.C5, beats: 1 },
  { freq: NOTE.A4, beats: 1 },

  { freq: NOTE.G4, beats: 0.5 },
  { freq: NOTE.G4, beats: 0.5 },
  { freq: NOTE.A4, beats: 1 },
  { freq: NOTE.D5, beats: 1 },
  { freq: NOTE.B4, beats: 1 },
  { freq: NOTE.C5, beats: 2.5 },
  { freq: NOTE.REST, beats: 2.5 },
];

/**
 * Converts a beat count into seconds for a given BPM.
 */
export function beatsToSeconds(
  beats: number,
  bpm: number = CHRISTMAS_MELODY_BPM,
): number {
  return (beats * 60) / bpm;
}

/**
 * Returns localized Persian ARIA metadata for the Christmas music toggle button.
 */
export function getChristmasMusicA11y(isPlaying: boolean): {
  label: string;
  ariaPressed: boolean;
} {
  return {
    label: isPlaying ? "قطع کردن موزیک کریسمسی" : "پخش موزیک کریسمسی",
    ariaPressed: isPlaying,
  };
}
