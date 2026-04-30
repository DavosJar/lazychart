// ── Base types for all diagrams ──────────────────────────────

export interface NodePos {
  x: number;
  y: number;
}

export interface Point {
  x: number;
  y: number;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface DiagramNodeBase {
  id: string;
  pos: NodePos;
  name: string;
  selected?: boolean;
}

export interface RelationEdgeBase {
  id: string;
  from: string;      // node id
  to: string;        // node id
  label?: string;
}
