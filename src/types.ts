export type Visibility = '+' | '-' | '#' | '~';

export interface UMLAttribute {
  vis: Visibility;
  name: string;
  type: string;
}

export interface UMLMethod {
  vis: Visibility;
  name: string;
  params: string[];
  return: string;
}

/** Valor de un enum UML: sólo nombre, sin visibilidad ni tipo */
export interface UMLEnumLiteral {
  name: string;
}

export interface NodePos {
  x: number;
  y: number;
}

export interface DiagramNode {
  id: string;
  type: 'class' | 'interface' | 'abstract' | 'enum';
  name: string;
  stereotype: string | null;
  pos: NodePos;
  /** Sólo para class / interface / abstract */
  attributes: UMLAttribute[];
  /** Sólo para class / abstract */
  methods: UMLMethod[];
  /** Sólo para enum */
  literals: UMLEnumLiteral[];
}

// ── Relaciones ───────────────────────────────────────────────

export type RelationType =
  | 'association'
  | 'dependency'
  | 'inheritance'
  | 'implementation'
  | 'composition'
  | 'aggregation';

export interface RelationEdge {
  id: string;
  type: RelationType;
  from: string;      // node id
  to: string;        // node id
  label?: string;
  fromCardinality?: string;
  toCardinality?: string;
  offset?: number;    // perpendicular offset from midpoint
}

export interface DiagramState {
  nodes: DiagramNode[];
  relations: RelationEdge[];
  selectedNodeId: string | null;
  selectedRelationId: string | null;
  
  // Interaction state
  isDrawingRelation: boolean;
  drawingFromId: string | null;

  // Actions — nodes
  addNode: (node: DiagramNode) => void;
  updateNode: (id: string, changes: Partial<DiagramNode>) => void;
  moveNode: (id: string, pos: NodePos) => void;
  selectNode: (id: string | null) => void;
  deleteNode: (id: string) => void;

  // Actions — relations
  addRelation: (rel: RelationEdge) => void;
  updateRelation: (id: string, changes: Partial<RelationEdge>) => void;
  deleteRelation: (id: string) => void;
  selectRelation: (id: string | null) => void;

  // Drawing state actions
  startDrawingRelation: (fromId: string) => void;
  cancelDrawingRelation: () => void;
  completeDrawingRelation: (toId: string) => void;
}
