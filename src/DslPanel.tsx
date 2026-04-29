import { useState } from 'react';
import { useDiagramStore } from './useDiagramStore';
import type { DiagramNode, RelationEdge } from './types';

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

function dslToNodes(src: string): { nodes: DiagramNode[]; relations: RelationEdge[] } {
  const nodes: DiagramNode[] = [];
  const relations: RelationEdge[] = [];

  // Parse blocks (nodes)
  const blockRe = /^(class|interface|abstract|enum)(?:\[([^\]]+)\])?\s+(\S+)\s*\{([^}]*)\}/gms;
  let match: RegExpExecArray | null;

  while ((match = blockRe.exec(src)) !== null) {
    // ...existing code of dslToNodes for each node...
    const type = match[1] as DiagramNode['type'];
    const stereotype = match[2] ?? (type !== 'class' ? type : null);
    const name = match[3];
    const body = match[4] ?? '';

    const attributes: DiagramNode['attributes'] = [];
    const methods: DiagramNode['methods'] = [];
    const literals: DiagramNode['literals'] = [];

    for (const rawLine of body.split('\n')) {
      const line = rawLine.trim();
      if (!line) continue;
      if (type === 'enum') {
        literals.push({ name: line });
        continue;
      }
      const meth = line.match(/^([+\-#~])\s+(\w+)\(([^)]*)\)\s*:\s*(\w+)$/);
      if (meth) {
        methods.push({
          vis: meth[1] as any,
          name: meth[2],
          params: meth[3].split(',').map((p) => p.trim()).filter(Boolean),
          return: meth[4],
        });
        continue;
      }
      const attr = line.match(/^([+\-#~])\s+(\w+)\s*:\s*(\w+)$/);
      if (attr) {
        attributes.push({ vis: attr[1] as any, name: attr[2], type: attr[3] });
      }
    }

    nodes.push({
      id: 'n_' + Math.random().toString(36).slice(2, 7),
      type,
      name,
      stereotype,
      pos: { x: 0, y: 0 }, // Will be set by apply function or layout
      attributes,
      methods,
      literals,
    });
  }

  // Parse relations
  const relRe = /^(\w+)\s+(-->|--\|>|\.\.\|>|--\*|--o|->)\s+(\w+)(?:\s*:\s*([^\[]+))?(?:\s*\[([^\]]*)\])?/gm;
  while ((match = relRe.exec(src)) !== null) {
    const fromName = match[1];
    const op = match[2];
    const toName = match[3];
    const label = match[4]?.trim();
    const card = match[5]?.trim();

    let type: RelationEdge['type'] = 'association';
    if (op === '-->') type = 'dependency';
    else if (op === '--|>') type = 'inheritance';
    else if (op === '..|>') type = 'implementation';
    else if (op === '--*') type = 'composition';
    else if (op === '--o') type = 'aggregation';

    let fromC = '', toC = '';
    if (card && card.includes('..')) {
      [fromC, toC] = card.split('..').map(s => s.trim());
    }

    relations.push({
      id: `r_${Math.random().toString(36).substr(2, 5)}`,
      type,
      from: fromName, // Placeholder: name
      to: toName,     // Placeholder: name
      label,
      fromCardinality: fromC,
      toCardinality: toC,
      offset: 0
    });
  }

  return { nodes, relations };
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
      const { nodes: parsedNodes, relations: parsedRels } = dslToNodes(dsl);
      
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
// ...existing code...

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
        placeholder={`class User {\n  - id : Int\n  + login() : Boolean\n}\n\nenum Status {\n  ACTIVE\n  INACTIVE\n}`}
      />

      {error && (
        <div className="px-3 py-1.5 text-[9px] font-mono text-red-500 border-t border-red-100 bg-red-50 shrink-0">
          ⚠ {error}
        </div>
      )}
    </div>
  );
}
