import type { DiagramNodeBase, RelationEdgeBase } from '../../shared/types/base';

// ── Visibility modifiers ──────────────────────────────────────

export type Visibility = '+' | '-' | '#' | '~';

// ── UML Components ────────────────────────────────────────────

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

// ── Class Diagram Specific Types ──────────────────────────────

/** ClassType: ONLY for class, interface, abstract, enum (NOT package) */
export type ClassType = 'class' | 'interface' | 'abstract' | 'enum';

export interface ClassDiagramNode extends DiagramNodeBase {
  type: ClassType;
  stereotype: string | null;
  attributes: UMLAttribute[];
  methods: UMLMethod[];
  literals: UMLEnumLiteral[];
}

/** PackageNode: A completely independent node type for packages.
 *  Acts as a visual container — size auto-calculated from children. */
export interface PackageNode extends DiagramNodeBase {
  type: 'package';
  /** IDs of nodes anchored inside this package */
  children: string[];
}

/** NoteNode: UML Note annotation with folded corner.
 *  Can be standalone or attached to another element. */
export interface NoteNode extends DiagramNodeBase {
  type: 'note';
  stereotype: null; // Notes don't have stereotypes
  content: string[]; // Multiple lines of text content
  attachedToName?: string; // Optional: name of node this note is attached to
}

// ── Relations ─────────────────────────────────────────────────

export type ClassRelationType =
  | 'association'
  | 'dependency'
  | 'inheritance'
  | 'implementation'
  | 'composition'
  | 'aggregation';

export interface ClassRelationEdge extends RelationEdgeBase {
  type: ClassRelationType;
  fromCardinality?: string;
  toCardinality?: string;
  offset?: number;    // perpendicular offset from midpoint
}

// ── Backward compatibility aliases ────────────────────────────
// DiagramNode is now a union of ClassDiagramNode, PackageNode, and NoteNode

export type DiagramNode = ClassDiagramNode | PackageNode | NoteNode;
export type RelationType = ClassRelationType;
export type RelationEdge = ClassRelationEdge;

// ── Store State Interface ─────────────────────────────────────

import type { NodePos } from '../../shared/types/base';

export interface DiagramState {
  nodes: DiagramNode[];
  relations: ClassRelationEdge[];
  selectedNodeId: string | null;
  selectedRelationId: string | null;
  
  // Interaction state
  isDrawingRelation: boolean;
  drawingFromId: string | null;

  // Parent-child hierarchy (nodeId → parentPackageId)
  nodeParent: Map<string, string>;

  // Actions — nodes
  addNode: (node: DiagramNode) => void;
  updateNode: (id: string, changes: Partial<DiagramNode>) => void;
  moveNode: (id: string, pos: NodePos) => void;
  moveNodeWithChildren: (id: string, pos: NodePos) => void;
  selectNode: (id: string | null) => void;
  deleteNode: (id: string) => void;

  // Actions — relations
  addRelation: (rel: ClassRelationEdge) => void;
  updateRelation: (id: string, changes: Partial<ClassRelationEdge>) => void;
  deleteRelation: (id: string) => void;
  selectRelation: (id: string | null) => void;

  // Drawing state actions
  startDrawingRelation: (fromId: string) => void;
  cancelDrawingRelation: () => void;
  completeDrawingRelation: (toId: string) => void;

  // Parent-child hierarchy actions
  addChild: (parentId: string, childId: string) => void;
  removeChild: (parentId: string, childId: string) => void;
  getChildren: (parentId: string) => string[];
  getParent: (childId: string) => string | null;
  setHierarchy: (hierarchy: Map<string, string[]>) => void;
}
