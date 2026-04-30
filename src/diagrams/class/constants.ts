// ── Class Diagram Layout Constants ───────────────────────

export const HEADER_H = 48;
export const ROW_H = 19;
export const PAD_H = 12;
export const PAD_V = 8;
export const MIN_W = 160;

// ── Note Constants ──────────────────────────────────────

export const NOTE_MIN_W = 120;
export const NOTE_MIN_H = 80;
export const NOTE_FOLD_SIZE = 12; // Size of folded corner in pixels
export const NOTE_PADDING = 8; // Padding inside the note
export const NOTE_LINE_HEIGHT = 16; // Line height for text content

// ── Package Constants ─────────────────────────────────────

export const PACKAGE_MIN_W = 200;
export const PACKAGE_MIN_H = 120;
export const PACKAGE_TAB_W = 50;
export const PACKAGE_TAB_H = 18;
export const PACKAGE_PADDING = 20;
export const PACKAGE_HEADER_H = 40;   // Height reserved for tab + name
export const PACKAGE_INNER_PAD = 16;  // Padding around children inside the package

// ── Visibility Colors ─────────────────────────────────────

export const VIS_COLORS = {
  '+': '#10b981',  // Public - Green
  '-': '#ef4444',  // Private - Red
  '#': '#f59e0b',  // Protected - Amber
  '~': '#8b5cf6'   // Package - Purple
} as const;
