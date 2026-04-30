import type { ClassDiagramNode, ClassRelationEdge } from './types';

/**
 * Parses DSL source code into nodes and relations
 * Returns the parsed structure
 */
export function parseClassDiagram(src: string): {
  nodes: ClassDiagramNode[];
  relations: ClassRelationEdge[];
} {
  const nodes: ClassDiagramNode[] = [];
  const relations: ClassRelationEdge[] = [];

  // Parse blocks (nodes)
  const blockRe = /^(class|interface|abstract|enum|package)(?:\[([^\]]+)\])?\s+(\S+)\s*\{([^}]*)\}/gms;
  let match: RegExpExecArray | null;

  while ((match = blockRe.exec(src)) !== null) {
    // ...existing code of dslToNodes for each node...
    const type = match[1] as ClassDiagramNode['type'];
    const stereotype = match[2] ?? (type !== 'class' && type !== 'package' ? type : null);
    const name = match[3];
    const body = match[4] ?? '';

    const attributes: ClassDiagramNode['attributes'] = [];
    const methods: ClassDiagramNode['methods'] = [];
    const literals: ClassDiagramNode['literals'] = [];

    // Package doesn't have internal content
    if (type !== 'package') {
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
            vis: meth[1] as ClassDiagramNode['attributes'][number]['vis'],
            name: meth[2],
            params: meth[3].split(',').map((p) => p.trim()).filter(Boolean),
            return: meth[4],
          });
          continue;
        }
        const attr = line.match(/^([+\-#~])\s+(\w+)\s*:\s*(\w+)$/);
        if (attr) {
          attributes.push({ vis: attr[1] as ClassDiagramNode['attributes'][number]['vis'], name: attr[2], type: attr[3] });
        }
      }
    }

    const node: ClassDiagramNode = {
      id: 'n_' + Math.random().toString(36).slice(2, 7),
      type,
      name,
      stereotype,
      pos: { x: 0, y: 0 }, // Will be set by apply function or layout
      attributes,
      methods,
      literals,
    };

    // Add children array for packages
    if (type === 'package') {
      node.children = [];
    }

    nodes.push(node);
  }

  // Parse relations
  const relRe = /^(\w+)\s+(-->|--\|>|\.\.\|>|--\*|--o|->)\s+(\w+)(?:\s*:\s*([^[]+))?(?:\s*\[([^\]]*)\])?/gm;
  while ((match = relRe.exec(src)) !== null) {
    const fromName = match[1];
    const op = match[2];
    const toName = match[3];
    const label = match[4]?.trim();
    const card = match[5]?.trim();

    let type: ClassRelationEdge['type'] = 'association';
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
