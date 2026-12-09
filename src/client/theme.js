"use strict";

export const siteName = "Kings Row";
export const siteKind = "Card Room";

// Every neutral is one indigo graphite; elevation is a lighter step of it,
// never a border or a gloss. The primary action is light blue. Game art
// carries the rest of the color.
export const colors = {
  shell: "#0e0f15",
  bg: "#13141c",
  surface: "#1a1c26",
  raised: "#232633",
  hover: "#2c3040",
  well: "#0f1017",
  line: "#272a37",
  border: "rgba(255, 255, 255, 0.05)",
  borderStrong: "rgba(255, 255, 255, 0.1)",
  text: "#f0f1f6",
  muted: "#9a9eb3",
  faint: "#60647a",
  accent: "#56b1ff",
  accentHi: "#78c2ff",
  accentDeep: "#2f8ee6",
  accentText: "#06172a",
  accentSoft: "rgba(86, 177, 255, 0.14)",
  accentGlow: "rgba(86, 177, 255, 0.4)",
  live: "#2fd68a",
  danger: "#ff5c72",
  cardFace: "#fbfaf6",
  cardRed: "#cf2a40",
  cardBlack: "#141922",
};

// Card back colors, keyed by the deck color chosen when starting a game
export const backColors = {
  red: "#a3243a",
  green: "#13705a",
  blue: "#2a5bd0",
  magical: "#6438c4",
};

// Each table has its own color, used for its art everywhere it appears
export const gameHues = {
  klondike: ["#3f7bff", "#1b33a8"],
  pyramid: ["#ffb347", "#c2561c"],
  canfield: ["#ff5577", "#a3163f"],
  golf: ["#2ed69a", "#0a7a5b"],
  yukon: ["#2fd0f0", "#1263b0"],
  hearts: ["#b07bff", "#5a2bc4"],
};

export const radius = {
  control: "8px",
  tile: "10px",
  panel: "12px",
  pill: "999px",
  // Legacy names
  sm: "8px",
  md: "10px",
  lg: "12px",
};

export const fonts = {
  body: '"Geist", system-ui, -apple-system, "Segoe UI", sans-serif',
  mono: '"Geist Mono", ui-monospace, "Cascadia Code", monospace',
};

export const ease = "cubic-bezier(0.2, 0.7, 0.2, 1)";

// Things that can be pressed sit on a darker bottom edge; panels just cast shadow
export const lift = {
  panel: `0 1px 2px rgba(0, 0, 0, 0.3), 0 16px 40px -20px rgba(0, 0, 0, 0.6)`,
  control: `inset 0 -2px 0 rgba(0, 0, 0, 0.22), 0 2px 6px -2px rgba(0, 0, 0, 0.4)`,
  accent: `inset 0 -2px 0 rgba(0, 0, 0, 0.18), 0 6px 18px -8px ${colors.accentGlow}`,
  well: `inset 0 0 0 2px ${colors.line}`,
};

export const litText = `color: ${colors.text};`;

export const dimText = `color: ${colors.faint};`;
