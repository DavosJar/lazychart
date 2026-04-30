// ── Class Diagram Layout Constants ───────────────────────

export const HEADER_H = 48;
export const ROW_H = 19;
export const PAD_H = 12;
export const PAD_V = 8;
export const MIN_W = 160;

// ── Package Constants ─────────────────────────────────────

export const PACKAGE_MIN_W = 200;
export const PACKAGE_MIN_H = 150;
export const PACKAGE_TAB_W = 40;
export const PACKAGE_TAB_H = 20;
export const PACKAGE_PADDING = 20;

// ── Visibility Colors ─────────────────────────────────────

export const VIS_COLORS = {
  '+': '#10b981',  // Public - Green
  '-': '#ef4444',  // Private - Red
  '#': '#f59e0b',  // Protected - Amber
  '~': '#8b5cf6'   // Package - Purple
} as const;
