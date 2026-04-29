import { Canvas } from './Canvas';
import { Sidebar } from './Sidebar';
import { DslPanel } from './DslPanel';
import { ChatBox } from './ChatBox';
import { Palette } from './Palette';

function App() {
  return (
    <div className="flex flex-col h-screen overflow-hidden bg-white">

      {/* ── Topbar ───────────────────────────────────────── */}
      <header className="flex items-center gap-2 px-4 h-9 border-b border-gray-200 shrink-0">
        <span className="font-mono font-bold text-sm tracking-tight text-gray-900">lazy-chart</span>
        <div className="w-px h-4 bg-gray-200" />
        <span className="text-[9px] font-mono text-gray-400 uppercase tracking-widest">diagram as code</span>
      </header>

      {/* ── Main row ─────────────────────────────────────── */}
      <div className="flex flex-1 overflow-hidden">

        {/* ── Left sidebar: visual palette ─────────────── */}
        <Palette />

        {/* ── Center: canvas ───────────────────────────── */}
        <div className="flex flex-1 flex-col overflow-hidden">
          <Canvas />
        </div>

        {/* ── Right column: props + dsl + chat ─────────── */}
        <div className="w-64 shrink-0 border-l border-gray-200 flex flex-col overflow-hidden">

          {/* Props sidebar (arriba, scroll propio) */}
          <div className="shrink-0 border-b border-gray-200" style={{ maxHeight: '45%', overflowY: 'auto' }}>
            <Sidebar />
          </div>

          {/* DSL editor (medio, flexible) */}
          <div className="flex-1 border-b border-gray-200 flex flex-col min-h-0 overflow-hidden">
            <DslPanel />
          </div>

          {/* Chat box (abajo, altura fija) */}
          <div className="shrink-0 flex flex-col" style={{ height: '220px' }}>
            <ChatBox />
          </div>

        </div>
      </div>
    </div>
  );
}

export default App;

