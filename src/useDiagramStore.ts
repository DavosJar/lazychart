import { create } from 'zustand';
import type { DiagramState, DiagramNode, RelationEdge, NodePos } from './types';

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

export const useDiagramStore = create<DiagramState>((set) => ({
  nodes: initialNodes,
  relations: [],
  selectedNodeId: null,
  selectedRelationId: null,
  isDrawingRelation: false,
  drawingFromId: null,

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

  selectNode: (id: string | null) =>
    set({ selectedNodeId: id, selectedRelationId: null }),

  deleteNode: (id: string) =>
    set((state) => ({
      nodes: state.nodes.filter((n) => n.id !== id),
      relations: state.relations.filter((r) => r.from !== id && r.to !== id),
      selectedNodeId: state.selectedNodeId === id ? null : state.selectedNodeId,
    })),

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
}));
