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

export type ClassType = 'class' | 'interface' | 'abstract' | 'enum' | 'package';

export interface ClassDiagramNode extends DiagramNodeBase {
  type: ClassType;
  stereotype: string | null;
  /** Sólo para class / interface / abstract (package no tiene) */
  attributes: UMLAttribute[];
  /** Sólo para class / abstract (package no tiene) */
  methods: UMLMethod[];
  /** Sólo para enum (package no tiene) */
  literals: UMLEnumLiteral[];
  /** Sólo para package: IDs de nodos anclados dentro del package */
  children?: string[];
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
// These are used internally to avoid breaking imports during migration

export type DiagramNode = ClassDiagramNode;
export type RelationType = ClassRelationType;
export type RelationEdge = ClassRelationEdge;

// ── Store State Interface ─────────────────────────────────────

import type { NodePos } from '../../shared/types/base';

export interface DiagramState {
  nodes: ClassDiagramNode[];
  relations: ClassRelationEdge[];
  selectedNodeId: string | null;
  selectedRelationId: string | null;
  
  // Interaction state
  isDrawingRelation: boolean;
  drawingFromId: string | null;

  // Parent-child hierarchy (nodeId → parentPackageId)
  nodeParent: Map<string, string>;

  // Actions — nodes
  addNode: (node: ClassDiagramNode) => void;
  updateNode: (id: string, changes: Partial<ClassDiagramNode>) => void;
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
}
