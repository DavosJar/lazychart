import { useState } from 'react';
import { useDiagramStore } from './useDiagramStore';
import { parseClassDiagram } from './diagrams/class/parser';
import type { DiagramNode, RelationEdge } from './diagrams/class/types';

// DSL simplificado — bidireccional canvas ↔ código
// Formato:
//   class NombreClase {
//     - id : Int
//     + login() : Boolean
//   }
//
//   A -> B : label [1..*] association
//   A --|> B : inheritance

function nodeToDSL(node: DiagramNode): string {
  // Package: simple format without body
  if (node.type === 'package') {
    return `package ${node.name}`;
  }

  const lines: string[] = [];
  const header = node.stereotype
    ? `${node.type}[${node.stereotype}] ${node.name}`
    : `${node.type} ${node.name}`;
  lines.push(`${header} {`);

  if (node.type === 'enum') {
    for (const lit of node.literals) {
      lines.push(`  ${lit.name}`);
    }
  } else {
    for (const a of node.attributes) {
      lines.push(`  ${a.vis} ${a.name} : ${a.type}`);
    }
    for (const m of node.methods) {
      const params = m.params.join(', ');
      lines.push(`  ${m.vis} ${m.name}(${params}) : ${m.return}`);
    }
  }

  lines.push('}');
  return lines.join('\n');
}

function relationToDSL(rel: RelationEdge, nodes: DiagramNode[]): string {
  const from = nodes.find((n) => n.id === rel.from)?.name || 'Unknown';
  const to = nodes.find((n) => n.id === rel.to)?.name || 'Unknown';

  let op = '->';
  switch (rel.type) {
    case 'dependency': op = '-->'; break;
    case 'inheritance': op = '--|>'; break;
    case 'implementation': op = '..|>'; break;
    case 'composition': op = '--*'; break;
    case 'aggregation': op = '--o'; break;
  }

  const labelPart = rel.label ? ` : ${rel.label}` : '';
  const cardPart = (rel.fromCardinality || rel.toCardinality)
    ? ` [${rel.fromCardinality || ''}..${rel.toCardinality || ''}]`
    : '';

  return `${from} ${op} ${to}${labelPart}${cardPart}`;
}

export function DslPanel() {
  const nodes = useDiagramStore((s) => s.nodes);
  const relations = useDiagramStore((s) => s.relations);
  const addNode = useDiagramStore((s) => s.addNode);
  const deleteNode = useDiagramStore((s) => s.deleteNode);
  const addRelation = useDiagramStore((s) => s.addRelation);
  const deleteRelation = useDiagramStore((s) => s.deleteRelation);

  const getFullDSL = () => {
    const nodesDSL = nodes.map(nodeToDSL).join('\n\n');
    const relsDSL = relations.map((r) => relationToDSL(r, nodes)).join('\n');
    return nodesDSL + '\n\n' + relsDSL;
  };

  const [dsl, setDsl] = useState(getFullDSL);
  const [error, setError] = useState('');

  const apply = () => {
    setError('');
    try {
      const { nodes: parsedNodes, relations: parsedRels } = parseClassDiagram(dsl);
      
      const existingNodes = [...nodes];
      const existingRels = [...relations];

      for (const n of existingNodes) deleteNode(n.id);
      for (const r of existingRels) deleteRelation(r.id);

      const nameToId = new Map<string, string>();

      let posX = 80, posY = 80;
      for (const n of parsedNodes) {
        const old = existingNodes.find(en => en.name === n.name);
        if (old) {
          n.id = old.id;
          n.pos = old.pos;
        } else {
          n.pos = { x: posX, y: posY };
          posX += 240; if (posX > 700) { posX = 80; posY += 200; }
        }
        nameToId.set(n.name, n.id);
        addNode(n);
      }

      for (const r of parsedRels) {
        const fId = nameToId.get(r.from);
        const tId = nameToId.get(r.to);
        if (fId && tId) {
          r.from = fId;
          r.to = tId;
          addRelation(r);
        }
      }
    } catch (e) {
      setError(String(e));
    }
  };

  const syncFromCanvas = () => {
    setDsl(getFullDSL());
    setError('');
  };

  return (
    <div className="flex flex-col h-full">
      <div className="px-3 py-1.5 border-b border-gray-200 flex items-center gap-2 shrink-0">
        <span className="text-[9px] font-mono text-gray-400 uppercase tracking-widest flex-1">dsl</span>
        <button
          onClick={syncFromCanvas}
          className="text-[9px] font-mono text-gray-400 border border-gray-200 rounded px-1.5 py-0.5 hover:border-gray-400 hover:text-gray-600 transition-colors"
          title="Sync from canvas"
        >
          ↓ sync
        </button>
        <button
          onClick={apply}
          className="text-[9px] font-mono bg-gray-900 text-white rounded px-2 py-0.5 hover:bg-gray-700 transition-colors"
          title="Ctrl+Enter"
        >
          ▶ run
        </button>
      </div>

      <textarea
        value={dsl}
        onChange={(e) => setDsl(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
            e.preventDefault();
            apply();
          }
          if (e.key === 'Tab') {
            e.preventDefault();
            const t = e.currentTarget;
            const s = t.selectionStart;
            setDsl(dsl.slice(0, s) + '  ' + dsl.slice(t.selectionEnd));
            requestAnimationFrame(() => { t.selectionStart = t.selectionEnd = s + 2; });
          }
        }}
        spellCheck={false}
        className="flex-1 resize-none font-mono text-[11px] text-gray-800 bg-gray-50 p-3 focus:outline-none leading-relaxed min-h-0"
        placeholder={`package Domain\n\nclass User {\n  - id : Int\n  + login() : Boolean\n}\n\nenum Status {\n  ACTIVE\n  INACTIVE\n}`}
      />

      {error && (
        <div className="px-3 py-1.5 text-[9px] font-mono text-red-500 border-t border-red-100 bg-red-50 shrink-0">
          ⚠ {error}
        </div>
      )}
    </div>
  );
}
