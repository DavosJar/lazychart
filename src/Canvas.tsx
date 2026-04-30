import { useDiagramStore } from './useDiagramStore';
import { ClassNodeRenderer } from './diagrams/class/components/ClassNodeRenderer';
import { PackageNodeRenderer } from './diagrams/class/components/PackageNodeRenderer';
import { ClassRelationRenderer } from './diagrams/class/components/ClassRelationRenderer';

export function Canvas() {
  const nodes       = useDiagramStore((s) => s.nodes);
  const relations   = useDiagramStore((s) => s.relations);
  const selectNode  = useDiagramStore((s) => s.selectNode);
  const selectRelation   = useDiagramStore((s) => s.selectRelation);
  const isDrawing        = useDiagramStore((s) => s.isDrawingRelation);
  const drawingFromId    = useDiagramStore((s) => s.drawingFromId);
  const cancelDrawing    = useDiagramStore((s) => s.cancelDrawingRelation);

  const fromNode = nodes.find((n) => n.id === drawingFromId);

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

      <svg className="absolute inset-0 pointer-events-none w-full h-full overflow-visible">
        <g className="pointer-events-auto">
          {relations.map((rel) => (
            <ClassRelationRenderer key={rel.id} relation={rel} />
          ))}
        </g>
      </svg>

      {nodes.map((node) => (
        node.type === 'package' 
          ? <PackageNodeRenderer key={node.id} node={node} />
          : <ClassNodeRenderer key={node.id} node={node} />
      ))}
    </div>
  );
}
