/**
 * Configuration and accessibility helpers for the optional Christmas audio player.
 * Track attribution: "Jingle Bells Calm" by Kevin MacLeod (incompetech.com),
 * Licensed under Creative Commons: By Attribution 3.0.
 */

export const CHRISTMAS_AUDIO_SRC = "/audio/christmas-jingle-bells-calm.mp3";
export const CHRISTMAS_AUDIO_VOLUME = 0.28;
export const CHRISTMAS_AUDIO_CREDIT =
  "Jingle Bells Calm — Kevin MacLeod (incompetech.com), CC BY 3.0";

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
