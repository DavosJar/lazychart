import { create } from 'zustand';
import type { DiagramNode, RelationEdge, DiagramState } from './diagrams/class/types';
import type { NodePos } from './shared/types/base';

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
    set((state) => ({ nodes: [...state.nodes, node] })),

  updateNode: (id: string, changes: Partial<DiagramNode>) =>
    set((state) => ({
      nodes: state.nodes.map((n) =>
        n.id === id ? { ...n, ...changes } : n
      ),
    })),

  moveNode: (id: string, pos: NodePos) =>
    set((state) => ({
      nodes: state.nodes.map((n) =>
        n.id === id ? { ...n, pos } : n
      ),
    })),

  moveNodeWithChildren: (id: string, pos: NodePos) =>
    set((state) => {
      const node = state.nodes.find((n) => n.id === id);
      if (!node) return {};

      const oldPos = node.pos;
      const offset = {
        x: pos.x - oldPos.x,
        y: pos.y - oldPos.y,
      };

      // Si el nodo es un package, mueve también sus hijos
      const children = get().getChildren(id);
      
      const updatedNodes = state.nodes.map((n) => {
        if (n.id === id) {
          return { ...n, pos };
        }

        // Si el nodo es hijo del que se mueve, muévelo también
        if (children.includes(n.id)) {
          return {
            ...n,
            pos: {
              x: n.pos.x + offset.x,
              y: n.pos.y + offset.y,
            },
          };
        }

        return n;
      });

      return { nodes: updatedNodes };
    }),

  selectNode: (id: string | null) =>
    set({ selectedNodeId: id, selectedRelationId: null }),

  deleteNode: (id: string) =>
    set((state) => {
      const newNodeParent = new Map(state.nodeParent);
      const childrenOfDeletedNode = get().getChildren(id);

      // Remove the deleted node from parent's children
      const parentId = state.nodeParent.get(id);
      if (parentId) {
        newNodeParent.delete(id);
      }

      // Remove children's parent references
      childrenOfDeletedNode.forEach((childId) => {
        newNodeParent.delete(childId);
      });

      return {
        nodes: state.nodes.filter((n) => n.id !== id),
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
      if (parentId === childId) return {}; // No puede ser padre de sí mismo
      
      const parent = state.nodes.find((n) => n.id === parentId);
      const parentType = (parent as Partial<DiagramNode>)?.type;
      if (!parent || parentType !== 'package') return {}; // Solo packages

      const newNodeParent = new Map(state.nodeParent);
      newNodeParent.set(childId, parentId);

      return { nodeParent: newNodeParent };
    }),

  removeChild: (parentId: string, childId: string) =>
    set((state) => {
      const newNodeParent = new Map(state.nodeParent);
      if (newNodeParent.get(childId) === parentId) {
        newNodeParent.delete(childId);
      }
      return { nodeParent: newNodeParent };
    }),

  getChildren: (parentId: string): string[] => {
    const state = get();
    const children: string[] = [];
    state.nodeParent.forEach((parent, childId) => {
      if (parent === parentId) {
        children.push(childId);
      }
    });
    return children;
  },

  getParent: (childId: string): string | null => {
    const state = get();
    return state.nodeParent.get(childId) ?? null;
  },
}));
