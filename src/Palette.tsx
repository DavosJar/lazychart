import type { DiagramNode, NoteNode, PackageNode } from './diagrams/class/types';
import { useDiagramStore } from './useDiagramStore';

// ── Palette item definitions ─────────────────────────────────

function NodeMini() {
  return (
    <svg width={72} height={52} viewBox="0 0 72 52">
      <rect x={1} y={1} width={70} height={50} rx={2} fill="#fff" stroke="#333" strokeWidth={1} />
      <rect x={1} y={1} width={70} height={18} rx={2} fill="#f7f7f7" stroke="none" />
      <line x1={1} y1={19} x2={71} y2={19} stroke="#d0d0d0" strokeWidth={1} />
      <rect x={15} y={6} width={42} height={6} rx={1} fill="#e5e7eb" stroke="none" />
      <line x1={8} y1={28} x2={64} y2={28} stroke="#e5e7eb" strokeWidth={1.5} />
      <line x1={8} y1={36} x2={50} y2={36} stroke="#e5e7eb" strokeWidth={1.5} />
      <line x1={1} y1={42} x2={71} y2={42} stroke="#eee" strokeWidth={1} />
      <line x1={8} y1={47} x2={30} y2={47} stroke="#e5e7eb" strokeWidth={1.5} />
    </svg>
  );
}

function PackageMini() {
  return (
    <svg width={72} height={52} viewBox="0 0 72 52">
      {/* Package tab */}
      <rect x={1} y={1} width={28} height={12} rx={2} fill="#f0f9ff" stroke="#333" strokeWidth={1} />
      {/* Package body */}
      <rect x={1} y={12} width={70} height={39} rx={2} fill="#fff" stroke="#333" strokeWidth={1} />
      <rect x={1} y={12} width={70} height={18} rx={2} fill="#f0f9ff" stroke="none" />
      <line x1={1} y1={30} x2={71} y2={30} stroke="#d0d0d0" strokeWidth={1} />
      {/* Decorative lines inside package */}
      <line x1={8} y1={37} x2={50} y2={37} stroke="#e5e7eb" strokeWidth={1.5} />
      <line x1={8} y1={43} x2={35} y2={43} stroke="#e5e7eb" strokeWidth={1.5} />
    </svg>
  );
}

function NoteMini() {
  return (
    <svg width={72} height={52} viewBox="0 0 72 52">
      {/* Main rectangle - yellow note */}
      <rect x={1} y={1} width={70} height={50} rx={2} fill="#fffacd" stroke="#333" strokeWidth={1} />
      {/* Folded corner */}
      <polygon points="62,1 71,1 71,10" fill="#f5f5dc" stroke="#333" strokeWidth={1} />
      <line x1={62} y1={1} x2={71} y2={10} stroke="#333" strokeWidth={1} />
      {/* Text lines */}
      <line x1={8} y1={18} x2={45} y2={18} stroke="#d0d0d0" strokeWidth={1.5} />
      <line x1={8} y1={26} x2={55} y2={26} stroke="#d0d0d0" strokeWidth={1.5} />
      <line x1={8} y1={34} x2={40} y2={34} stroke="#d0d0d0" strokeWidth={1.5} />
    </svg>
  );
}

// ── Counter for unique node names ────────────────────────────
let _counter = 2;
function makeId() { return 'n_' + Math.random().toString(36).slice(2, 7); }
// ── Palette component ────────────────────────────────────────

export function Palette() {
  const addNode          = useDiagramStore((s) => s.addNode);
  const selectedNodeId   = useDiagramStore((s) => s.selectedNodeId);
  const nodes            = useDiagramStore((s) => s.nodes);
  const isDrawing        = useDiagramStore((s) => s.isDrawingRelation);
  const startDrawing     = useDiagramStore((s) => s.startDrawingRelation);
  const cancelDrawing    = useDiagramStore((s) => s.cancelDrawingRelation);

  const selectedNode = nodes.find((n) => n.id === selectedNodeId) ?? null;

  const handleAddNode = () => {
    const node: DiagramNode = {
      id:         makeId(),
      type:       'class',
      name:       `Class${_counter++}`,
      stereotype: null,
      pos:        { x: 100 + Math.random() * 260, y: 60 + Math.random() * 200 },
      attributes: [{ vis: '-', name: 'field', type: 'String' }],
      methods:    [{ vis: '+', name: 'method', params: [], return: 'void' }],
      literals:   [],
    };
    addNode(node);
  };

  const handleAddPackage = () => {
    const pkg: PackageNode = {
      id:       makeId(),
      type:     'package',
      name:     `Package${_counter++}`,
      pos:      { x: 100 + Math.random() * 260, y: 60 + Math.random() * 200 },
      children: [],
    };
    addNode(pkg);
  };

  const handleAddNote = () => {
    const note: NoteNode = {
      id:            makeId(),
      type:          'note',
      name:          `Note${_counter++}`,
      stereotype:    null,
      pos:           { x: 100 + Math.random() * 260, y: 60 + Math.random() * 200 },
      content:       ['Note text here'],
      attachedToName: undefined,
    };
    addNode(note);
  };

  const handleStartRelation = () => {
    if (!selectedNodeId || !selectedNode) return;
    
    // Notes cannot participate in UML relations
    if (selectedNode.type === 'note') {
      alert('Notes cannot have UML relations. Use the "Attached to" field in the sidebar to attach a note to a node.');
      return;
    }
    
    startDrawing(selectedNodeId);
  };

  return (
    <aside className="w-[100px] shrink-0 border-r border-gray-200 flex flex-col bg-white overflow-y-auto">

      {/* ── Nodes section ─────────────────────────────── */}
      <div className="px-2 pt-3 pb-1">
        <span className="text-[8px] font-mono text-gray-400 uppercase tracking-widest text-center block">elements</span>
      </div>

      <button
        onClick={handleAddNode}
        title="Add Node"
        className="mx-2 mb-3 flex flex-col items-center gap-1 border border-gray-200 rounded p-1.5 hover:border-gray-400 hover:bg-gray-50 transition-colors cursor-pointer group"
      >
        <NodeMini />
        <span className="text-[10px] font-mono text-gray-500 group-hover:text-gray-700 leading-none">node</span>
      </button>

      <button
        onClick={handleAddPackage}
        title="Add Package"
        className="mx-2 mb-3 flex flex-col items-center gap-1 border border-gray-200 rounded p-1.5 hover:border-blue-400 hover:bg-blue-50 transition-colors cursor-pointer group"
      >
        <PackageMini />
        <span className="text-[10px] font-mono text-gray-500 group-hover:text-blue-700 leading-none">package</span>
      </button>

      <button
        onClick={handleAddNote}
        title="Add Note"
        className="mx-2 mb-3 flex flex-col items-center gap-1 border border-gray-200 rounded p-1.5 hover:border-yellow-400 hover:bg-yellow-50 transition-colors cursor-pointer group"
      >
        <NoteMini />
        <span className="text-[10px] font-mono text-gray-500 group-hover:text-yellow-700 leading-none">note</span>
      </button>

      {/* ── Relations section ─────────────────────────── */}
      <div className="px-2 pt-1 pb-1 border-t border-gray-100">
        <span className="text-[8px] font-mono text-gray-400 uppercase tracking-widest text-center block">relations</span>
      </div>

      {/* Botón conectar: solo activo si hay un nodo seleccionado */}
      {!isDrawing ? (
        <button
          onClick={handleStartRelation}
          disabled={!selectedNodeId}
          title={selectedNode ? `Connect from ${selectedNode.name}` : 'Select a node first'}
          className={`mx-2 mb-2 flex flex-col items-center gap-1.5 border rounded p-2 transition-all ${
            selectedNodeId
              ? 'border-blue-300 bg-blue-50 hover:border-blue-500 hover:bg-blue-100 cursor-pointer text-blue-600'
              : 'border-gray-100 bg-gray-50 cursor-not-allowed text-gray-300'
          }`}
        >
          <svg width={48} height={24} viewBox="0 0 48 24">
            <rect x={1} y={4} width={14} height={16} rx={2} fill={selectedNodeId ? '#dbeafe' : '#f3f4f6'} stroke={selectedNodeId ? '#3b82f6' : '#d1d5db'} strokeWidth={1} />
            <line x1={15} y1={12} x2={32} y2={12} stroke={selectedNodeId ? '#3b82f6' : '#d1d5db'} strokeWidth={1.5} />
            <polygon points="32,8 40,12 32,16" fill={selectedNodeId ? '#3b82f6' : '#d1d5db'} />
            <rect x={33} y={4} width={14} height={16} rx={2} fill={selectedNodeId ? '#dbeafe' : '#f3f4f6'} stroke={selectedNodeId ? '#3b82f6' : '#d1d5db'} strokeWidth={1} strokeDasharray="2,2" />
          </svg>
          <span className="text-[9px] font-mono leading-none">
            {selectedNode ? `🔗 connect` : 'connect'}
          </span>
          {selectedNode && (
            <span className="text-[7px] font-mono text-blue-400 leading-none truncate w-full text-center">
              from {selectedNode.name}
            </span>
          )}
        </button>
      ) : (
        <div className="mx-2 mb-2 flex flex-col items-center gap-1.5 border border-amber-400 bg-amber-50 rounded p-2 animate-pulse">
          <svg width={48} height={24} viewBox="0 0 48 24">
            <rect x={1} y={4} width={14} height={16} rx={2} fill="#fef3c7" stroke="#f59e0b" strokeWidth={1.5} />
            <line x1={15} y1={12} x2={32} y2={12} stroke="#f59e0b" strokeWidth={1.5} strokeDasharray="3,2" />
            <polygon points="32,8 40,12 32,16" fill="#f59e0b" />
            <rect x={33} y={4} width={14} height={16} rx={2} fill="none" stroke="#f59e0b" strokeWidth={1.5} strokeDasharray="2,2" />
          </svg>
          <span className="text-[9px] font-mono text-amber-700 leading-none">click destination...</span>
          <button
            onClick={(e) => { e.stopPropagation(); cancelDrawing(); }}
            className="text-[8px] font-mono bg-red-100 text-red-500 px-2 py-0.5 rounded hover:bg-red-200 transition-colors"
          >
            ✕ cancel
          </button>
        </div>
      )}

      <p className="text-[7px] text-gray-300 text-center px-2 italic leading-relaxed mt-1">
        {isDrawing
          ? 'Click on the destination node'
          : selectedNodeId
            ? 'Click connect, then click destination'
            : 'Select a node to connect'}
      </p>

      <div className="flex-1" />
    </aside>
  );
}

