import { create } from 'zustand';
import type { DiagramNode, PackageNode, RelationEdge, DiagramState } from './diagrams/class/types';
import type { NodePos } from './shared/types/base';
import { roundPos } from './shared/utils/geometry';

const initialNodes: DiagramNode[] = [
  {
    id: 'n_usuario',
    type: 'class',
    name: 'Usuario',
    stereotype: null,
    pos: { x: 90, y: 123 },
    attributes: [
      { vis: '-', name: 'id', type: 'Int' },
    ],
    methods: [
      { vis: '+', name: 'login', params: [], return: 'Boolean' },
    ],
    literals: [],
  },
];

export const useDiagramStore = create<DiagramState>((set, get) => ({
  nodes: initialNodes,
  relations: [],
  selectedNodeId: null,
  selectedRelationId: null,
  isDrawingRelation: false,
  drawingFromId: null,
  nodeParent: new Map<string, string>(),

  addNode: (node: DiagramNode) =>
    set((state) => ({ nodes: [...state.nodes, { ...node, pos: roundPos(node.pos) }] })),

  updateNode: (id: string, changes: Partial<DiagramNode>) =>
    set((state) => ({
      nodes: state.nodes.map((n) =>
        n.id === id ? { ...n, ...changes } as DiagramNode : n
      ),
    })),

  moveNode: (id: string, pos: NodePos) =>
    set((state) => ({
      nodes: state.nodes.map((n) =>
        n.id === id ? { ...n, pos: roundPos(pos) } : n
      ),
    })),

  moveNodeWithChildren: (id: string, pos: NodePos) =>
    set((state) => {
      const node = state.nodes.find((n) => n.id === id);
      if (!node) return {};

      // For packages: children are rendered relative to the package div,
      // so we only need to move the package itself. Children move automatically
      // because they are positioned inside the package container.
      return {
        nodes: state.nodes.map((n) =>
          n.id === id ? { ...n, pos: roundPos(pos) } : n
        ),
      };
    }),

  selectNode: (id: string | null) =>
    set({ selectedNodeId: id, selectedRelationId: null }),

  deleteNode: (id: string) =>
    set((state) => {
      const deletedNode = state.nodes.find((n) => n.id === id);
      const newNodeParent = new Map(state.nodeParent);

      // If deleting a package, convert children positions to absolute
      // and remove their parent references
      let updatedNodes = state.nodes;
      if (deletedNode && deletedNode.type === 'package') {
        const pkg = deletedNode as PackageNode;
        updatedNodes = state.nodes.map((n) => {
          if (pkg.children.includes(n.id)) {
            // Convert relative → absolute pos and round
            newNodeParent.delete(n.id);
            return {
              ...n,
              pos: roundPos({
                x: n.pos.x + pkg.pos.x,
                y: n.pos.y + pkg.pos.y,
              }),
            };
          }
          return n;
        });
      }

      // Remove the deleted node from its parent's children array
      const parentId = state.nodeParent.get(id);
      if (parentId) {
        newNodeParent.delete(id);
        updatedNodes = updatedNodes.map((n) => {
          if (n.id === parentId && n.type === 'package') {
            const pkg = n as PackageNode;
            return { ...pkg, children: pkg.children.filter((c) => c !== id) };
          }
          return n;
        });
      }

      return {
        nodes: updatedNodes.filter((n) => n.id !== id),
        relations: state.relations.filter((r) => r.from !== id && r.to !== id),
        selectedNodeId: state.selectedNodeId === id ? null : state.selectedNodeId,
        nodeParent: newNodeParent,
      };
    }),

  addRelation: (rel: RelationEdge) =>
    set((state) => ({ relations: [...state.relations, rel] })),

  updateRelation: (id: string, changes: Partial<RelationEdge>) =>
    set((state) => ({
      relations: state.relations.map((r) =>
        r.id === id ? { ...r, ...changes } : r
      ),
    })),

  deleteRelation: (id: string) =>
    set((state) => ({
      relations: state.relations.filter((r) => r.id !== id),
      selectedRelationId: state.selectedRelationId === id ? null : state.selectedRelationId,
    })),

  selectRelation: (id: string | null) =>
    set({ selectedRelationId: id, selectedNodeId: null }),

  // Drawing state
  startDrawingRelation: (fromId: string) =>
    set({ isDrawingRelation: true, drawingFromId: fromId, selectedNodeId: null, selectedRelationId: null }),

  cancelDrawingRelation: () =>
    set({ isDrawingRelation: false, drawingFromId: null }),

  completeDrawingRelation: (toId: string) =>
    set((state) => {
      if (!state.drawingFromId || state.drawingFromId === toId) {
        return { isDrawingRelation: false, drawingFromId: null };
      }
      
      // Prevent relations with notes
      const fromNode = state.nodes.find(n => n.id === state.drawingFromId);
      const toNode = state.nodes.find(n => n.id === toId);
      
      if (fromNode?.type === 'note' || toNode?.type === 'note') {
        return { isDrawingRelation: false, drawingFromId: null };
      }
      
      const newRelation: RelationEdge = {
        id: `r_${Math.random().toString(36).substr(2, 9)}`,
        type: 'association',
        from: state.drawingFromId,
        to: toId,
        label: '',
        fromCardinality: '',
        toCardinality: '',
        offset: 0,
      };
      return {
        relations: [...state.relations, newRelation],
        isDrawingRelation: false,
        drawingFromId: null,
        selectedRelationId: newRelation.id,
      };
    }),

  // Parent-child hierarchy
  addChild: (parentId: string, childId: string) =>
    set((state) => {
      // Validations
      if (parentId === childId) return {};

      const parent = state.nodes.find((n) => n.id === parentId);
      if (!parent || parent.type !== 'package') return {};

      const child = state.nodes.find((n) => n.id === childId);
      if (!child) return {};

      const pkg = parent as PackageNode;

      // Already a child? Skip
      if (pkg.children.includes(childId)) return {};

      // Calculate a nice position for the child inside the package
      // Position below the package header with padding, and below any existing children
      const PACKAGE_HEADER_TOTAL = 58; // PACKAGE_TAB_H (18) + PACKAGE_HEADER_H (40)
      const CHILD_PADDING = 20;
      const ESTIMATED_CHILD_HEIGHT = 100; // Approximate height for spacing

      // Find the bottom-most child to position below it
      let maxBottom = PACKAGE_HEADER_TOTAL + CHILD_PADDING;
      for (const existingChildId of pkg.children) {
        const existingChild = state.nodes.find(n => n.id === existingChildId);
        if (existingChild) {
          // Estimate child bottom position (y + estimated height)
          const childBottom = existingChild.pos.y + ESTIMATED_CHILD_HEIGHT;
          maxBottom = Math.max(maxBottom, childBottom + CHILD_PADDING);
        }
      }

      // Position the new child with left padding
      const relativePos: NodePos = roundPos({
        x: CHILD_PADDING,
        y: maxBottom,
      });

      const newNodeParent = new Map(state.nodeParent);
      newNodeParent.set(childId, parentId);

      return {
        nodes: state.nodes.map((n) => {
          // Add child to package's children array
          if (n.id === parentId && n.type === 'package') {
            return { ...n, children: [...(n as PackageNode).children, childId] } as PackageNode;
          }
          // Convert child position to relative
          if (n.id === childId) {
            return { ...n, pos: relativePos } as DiagramNode;
          }
          return n;
        }),
        nodeParent: newNodeParent,
      };
    }),

  removeChild: (parentId: string, childId: string) =>
    set((state) => {
      const parent = state.nodes.find((n) => n.id === parentId);
      if (!parent || parent.type !== 'package') return {};

      const child = state.nodes.find((n) => n.id === childId);
      if (!child) return {};

      const pkg = parent as PackageNode;

      // Convert child position from relative (package) to absolute (canvas)
      const absolutePos: NodePos = roundPos({
        x: child.pos.x + pkg.pos.x,
        y: child.pos.y + pkg.pos.y,
      });

      const newNodeParent = new Map(state.nodeParent);
      if (newNodeParent.get(childId) === parentId) {
        newNodeParent.delete(childId);
      }

      return {
        nodes: state.nodes.map((n) => {
          // Remove child from package's children array
          if (n.id === parentId && n.type === 'package') {
            return { ...n, children: pkg.children.filter((c) => c !== childId) } as PackageNode;
          }
          // Convert child position to absolute
          if (n.id === childId) {
            return { ...n, pos: absolutePos } as DiagramNode;
          }
          return n;
        }),
        nodeParent: newNodeParent,
      };
    }),

  getChildren: (parentId: string): string[] => {
    const state = get();
    const parent = state.nodes.find((n) => n.id === parentId);
    if (parent && parent.type === 'package') {
      return (parent as PackageNode).children;
    }
    return [];
  },

  getParent: (childId: string): string | null => {
    const state = get();
    return state.nodeParent.get(childId) ?? null;
  },

  // Bulk set hierarchy from parser - preserves positions from DSL
  setHierarchy: (hierarchy: Map<string, string[]>) =>
    set((state) => {
      // Build new nodeParent map
      const newNodeParent = new Map<string, string>();
      for (const [parentId, childIds] of hierarchy.entries()) {
        for (const childId of childIds) {
          newNodeParent.set(childId, parentId);
        }
      }

      // Update package nodes' children arrays
      const updatedNodes = state.nodes.map((n) => {
        if (n.type === 'package') {
          const pkg = n as PackageNode;
          // Get children from hierarchy for this package
          const childrenFromHierarchy = hierarchy.get(pkg.id) || [];
          return { ...pkg, children: childrenFromHierarchy } as PackageNode;
        }
        return n;
      });

      return {
        nodes: updatedNodes,
        nodeParent: newNodeParent,
      };
    }),
}));
