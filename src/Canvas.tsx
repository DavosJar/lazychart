import { useEffect } from 'react';
import { useDiagramStore } from './useDiagramStore';
import { ClassNodeRenderer } from './diagrams/class/components/ClassNodeRenderer';
import { PackageNodeRenderer } from './diagrams/class/components/PackageNodeRenderer';
import { NoteNodeRenderer } from './diagrams/class/components/NoteNodeRenderer';
import { ClassRelationRenderer } from './diagrams/class/components/ClassRelationRenderer';
import type { ClassDiagramNode, PackageNode, NoteNode } from './diagrams/class/types';
import { getNodeDepth } from './diagrams/class/utils/depth';

export function Canvas() {
  const nodes       = useDiagramStore((s) => s.nodes);
  const relations   = useDiagramStore((s) => s.relations);
  const selectNode  = useDiagramStore((s) => s.selectNode);
  const selectRelation   = useDiagramStore((s) => s.selectRelation);
  const isDrawing        = useDiagramStore((s) => s.isDrawingRelation);
  const drawingFromId    = useDiagramStore((s) => s.drawingFromId);
  const cancelDrawing    = useDiagramStore((s) => s.cancelDrawingRelation);
  const nodeParent       = useDiagramStore((s) => s.nodeParent);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Delete' || e.key === 'Backspace') {
        const selectedNodeId = useDiagramStore.getState().selectedNodeId;
        const selectedRelationId = useDiagramStore.getState().selectedRelationId;
        
        if (selectedNodeId) {
          useDiagramStore.getState().deleteNode(selectedNodeId);
        } else if (selectedRelationId) {
          useDiagramStore.getState().deleteRelation(selectedRelationId);
        }
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const fromNode = nodes.find((n) => n.id === drawingFromId);

  // Only render root-level nodes (nodes without a parent package)
  // Child nodes are rendered inside their PackageNodeRenderer
  const rootNodes = nodes.filter((n) => !nodeParent.has(n.id));

  return (
    <div
      className="relative flex-1 overflow-hidden bg-white"
      style={{
        backgroundImage: 'radial-gradient(circle, #d0d0d0 1px, transparent 1px)',
        backgroundSize: '20px 20px',
      }}
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) {
          if (isDrawing) {
            // Click en fondo durante dibujo → cancelar
            cancelDrawing();
          } else {
            selectNode(null);
            selectRelation(null);
          }
        }
      }}
    >
      {/* ── Floating hint bar when drawing ── */}
      {isDrawing && fromNode && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 bg-amber-50 border border-amber-300 rounded-lg px-4 py-2 shadow-md">
          <span className="text-xs font-mono text-amber-800">
            Connecting from <strong>{fromNode.name}</strong> → click on the destination node
          </span>
          <button
            onClick={cancelDrawing}
            className="text-[10px] font-mono bg-red-100 text-red-500 px-2 py-0.5 rounded hover:bg-red-200 transition-colors"
          >
            ✕ cancel
          </button>
        </div>
      )}

      {/* ── SVG Relations: Always on top with highest z-index ── */}
      <div style={{ position: 'absolute', inset: 0, zIndex: 9999, pointerEvents: 'none' }}>
        <svg className="w-full h-full overflow-visible" style={{ pointerEvents: 'none' }}>
          <g style={{ pointerEvents: 'auto' }}>
            {relations.map((rel) => (
              <ClassRelationRenderer key={rel.id} relation={rel} />
            ))}
          </g>
        </svg>
      </div>

      {rootNodes.map((node) => {
        // Calculate depth for z-index layering
        const depth = getNodeDepth(node.id, nodeParent);
        if (node.type === 'package') {
          return <PackageNodeRenderer key={node.id} node={node as PackageNode} depth={depth} />;
        } else if (node.type === 'note') {
          return <NoteNodeRenderer key={node.id} node={node as NoteNode} depth={depth + 10} />;
        }
        return <ClassNodeRenderer key={node.id} node={node as ClassDiagramNode} depth={depth} />;
      })}
    </div>
  );
}
