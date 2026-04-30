import type { ClassDiagramNode, PackageNode, NoteNode, DiagramNode, ClassRelationEdge } from './types';

/**
 * Parses DSL source code into nodes and relations.
 * Supports nested syntax: package X { class Y {} }
 */

/**
 * Validation error for DSL parsing
 */
export interface DSLValidationError {
  line?: number;
  message: string;
  severity: 'error' | 'warning';
}

/**
 * Validates DSL source code before parsing.
 * Checks for common syntax errors without full parsing.
 */
export function validateDSL(src: string): DSLValidationError[] {
  const errors: DSLValidationError[] = [];

  // Check for unmatched braces
  let braceCount = 0;
  let inString = false;
  let lineNum = 1;
  const bracePositions: { char: number; line: number }[] = [];

  for (let i = 0; i < src.length; i++) {
    if (src[i] === '\n') {
      lineNum++;
      continue;
    }

    // Simple string detection (handles basic cases)
    if (src[i] === '"' || src[i] === "'") {
      inString = !inString;
      continue;
    }

    if (inString) continue;

    if (src[i] === '{') {
      braceCount++;
      bracePositions.push({ char: i, line: lineNum });
    }
    if (src[i] === '}') {
      braceCount--;
      if (braceCount < 0) {
        errors.push({
          line: lineNum,
          message: `Extra closing brace '}' at position ${i}`,
          severity: 'error',
        });
        braceCount = 0; // Reset to avoid cascading errors
      }
      if (bracePositions.length > 0) {
        bracePositions.pop();
      }
    }
  }

  if (braceCount > 0) {
    const unmatched = bracePositions.slice(-braceCount);
    for (const pos of unmatched) {
      errors.push({
        line: pos.line,
        message: `Unmatched opening brace '{' at line ${pos.line}`,
        severity: 'error',
      });
    }
  }

  // Check for nodes without names
  // Matches: class/interface/abstract/enum/package/note [stereotype?] name? {
  const nodeRe = /\b(class|interface|abstract|enum|package|note)(?:\s*\[([^\]]*)\])?\s+(\S*?)\s*\{/g;
  let match: RegExpExecArray | null;

  while ((match = nodeRe.exec(src)) !== null) {
    // Check if name exists (group 3)
    const name = match[3];
    const nodeType = match[1];
    
    // Notes don't require special validation for body content
    if (nodeType === 'note') continue;
    
    if (!name || name.trim() === '' || name === '{') {
      const line = src.substring(0, match.index).split('\n').length;
      errors.push({
        line,
        message: `${match[1]} declaration at line ${line} is missing a name`,
        severity: 'error',
      });
    }
  }

  // Check for invalid relation syntax
  const relRe = /^\s*(\w+)\s+(--\|>|\.\.\|>|-->|--\*|--o|\.\.>)\s+(\w+)/gm;
  while ((match = relRe.exec(src)) !== null) {
    const from = match[1];
    const to = match[3];

    // Basic validation: node names should be valid identifiers
    const identRe = /^\w+$/;
    if (!identRe.test(from)) {
      const line = src.substring(0, match.index).split('\n').length;
      errors.push({
        line,
        message: `Invalid source node name '${from}' in relation`,
        severity: 'error',
      });
    }
    if (!identRe.test(to)) {
      const line = src.substring(0, match.index).split('\n').length;
      errors.push({
        line,
        message: `Invalid target node name '${to}' in relation`,
        severity: 'error',
      });
    }
  }

  return errors;
}

/**
 * Serializes a PackageNode to DSL format (with children nested inside)
 * Includes @ (x,y) position if not at origin
 * Ensures child positions are non-negative (relative to package)
 */
export function packageToDSL(node: PackageNode, allNodes: DiagramNode[]): string {
  const posSuffix = (node.pos.x !== 0 || node.pos.y !== 0)
    ? ` @ (${node.pos.x},${node.pos.y})`
    : '';

  const children = allNodes.filter((n) => node.children.includes(n.id));
  if (children.length === 0) {
    return `package ${node.name}${posSuffix} {}`;
  }

  const childDSL = children.map((child) => {
    // Child positions are stored as relative to the package in the store.
    // Ensure non-negative positions for valid DSL export.
    // If a child has negative position, clamp to PACKAGE_PADDING.
    if (child.pos.x < 0 || child.pos.y < 0) {
      console.warn(`Child node "${child.name}" has negative position (${child.pos.x}, ${child.pos.y}). Clamping to non-negative.`);
    }
    const clampedX = Math.max(0, child.pos.x);
    const clampedY = Math.max(0, child.pos.y);
    const childWithClampedPos = { ...child, pos: { x: clampedX, y: clampedY } };

    if (childWithClampedPos.type === 'package') {
      return packageToDSL(childWithClampedPos as PackageNode, allNodes)
        .split('\n')
        .map((l) => '  ' + l)
        .join('\n');
    }
    return classNodeToDSL(childWithClampedPos as ClassDiagramNode)
      .split('\n')
      .map((l) => '  ' + l)
      .join('\n');
  });

  return `package ${node.name}${posSuffix} {\n${childDSL.join('\n')}\n}`;
}

/**
 * Serializes a NoteNode to DSL format
 * Includes @ (x,y) position if not at origin
 * Includes ": attaches to NodeName" if attachedToName is set
 */
export function noteToDSL(node: NoteNode): string {
  const posSuffix = (node.pos.x !== 0 || node.pos.y !== 0)
    ? ` @ (${node.pos.x},${node.pos.y})`
    : '';
  const attachSuffix = node.attachedToName ? ` : attaches to ${node.attachedToName}` : '';
  
  if (node.content.length === 0) {
    return `note ${node.name}${posSuffix}${attachSuffix} {}`;
  }

  const contentLines = node.content.map(line => `  ${line}`).join('\n');
  return `note ${node.name}${posSuffix}${attachSuffix} {\n${contentLines}\n}`;
}

export function classNodeToDSL(node: ClassDiagramNode): string {
  const lines: string[] = [];
  const posSuffix = (node.pos.x !== 0 || node.pos.y !== 0)
    ? ` @ (${node.pos.x},${node.pos.y})`
    : '';
  const header = node.stereotype && node.stereotype !== node.type
    ? `${node.type}[${node.stereotype}] ${node.name}${posSuffix}`
    : `${node.type} ${node.name}${posSuffix}`;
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

/**
 * Converts a relation type to its DSL operator string
 * 
 * UML Relation Types:
 * - association: solid line with arrow (--> or ->)
 * - dependency: dashed line with arrow (..>)
 * - inheritance: solid line with triangle (--|>)
 * - implementation: dashed line with triangle (..|>)
 * - composition: solid line with filled diamond (--*)
 * - aggregation: solid line with empty diamond (--o)
 */
function getRelSymbol(type: ClassRelationEdge['type']): string {
  switch (type) {
    case 'association': return '-->';
    case 'dependency': return '..>';
    case 'inheritance': return '--|>';
    case 'implementation': return '..|>';
    case 'composition': return '--*';
    case 'aggregation': return '--o';
    default: return '-->';
  }
}

/**
 * Serializes a relation edge to DSL format
 */
export function relationToDSL(rel: ClassRelationEdge, nodes: DiagramNode[]): string {
  const fromNode = nodes.find((n) => n.id === rel.from);
  const toNode = nodes.find((n) => n.id === rel.to);

  if (!fromNode || !toNode) {
    return '';
  }

  const from = fromNode.name;
  const to = toNode.name;

  const op = getRelSymbol(rel.type);
  const labelPart = rel.label ? ` : ${rel.label}` : '';
  const cardPart = (rel.fromCardinality || rel.toCardinality)
    ? ` [${rel.fromCardinality || ''}..${rel.toCardinality || ''}]`
    : '';

  return `${from} ${op} ${to}${labelPart}${cardPart}`;
}

/**
 * Generates complete DSL from current diagram state
 * Root nodes: ABSOLUTE coordinates (relative to canvas)
 * Child nodes: RELATIVE coordinates (relative to parent package)
 */
export function generateDSL(
  nodes: DiagramNode[],
  relations: ClassRelationEdge[],
  nodeParent: Map<string, string>
): string {
  const lines: string[] = [];

  // Get root nodes (no parent)
  const rootNodes = nodes.filter((n) => !nodeParent.has(n.id));

  for (const node of rootNodes) {
    if (node.type === 'package') {
      lines.push(packageToDSL(node as PackageNode, nodes));
    } else if (node.type === 'note') {
      lines.push(noteToDSL(node as NoteNode));
    } else {
      lines.push(classNodeToDSL(node as ClassDiagramNode));
    }
  }

  // Add relations
  if (relations.length > 0) {
    lines.push('');  // Empty line before relations
    for (const rel of relations) {
      const relDSL = relationToDSL(rel, nodes);
      if (relDSL) {
        lines.push(relDSL);
      }
    }
  }

  return lines.join('\n');
}

/**
 * Extracts a brace-balanced block starting at the '{' at position startIdx.
 * Returns the index right after the closing '}'.
 */
function findMatchingBrace(src: string, startIdx: number): number {
  let depth = 0;
  for (let i = startIdx; i < src.length; i++) {
    if (src[i] === '{') depth++;
    if (src[i] === '}') {
      depth--;
      if (depth === 0) return i + 1;
    }
  }
  return src.length; // unmatched
}

interface ParsedBlock {
  type: 'class' | 'interface' | 'abstract' | 'enum' | 'package' | 'note';
  stereotype: string | null;
  name: string;
  body: string;
  pos?: { x: number; y: number };  // Optional position from @ (x,y) syntax
  children?: ParsedBlock[];
  attachedToName?: string; // For notes: optional attachment to another element
}

/**
 * Recursively parse blocks from the source.
 * Handles nested packages like: package X { class Y { ... } }
 * Also captures optional @ (x,y) position syntax.
 * Supports note syntax with optional ": attaches to NodeName".
 */
function parseBlocks(src: string): ParsedBlock[] {
  const blocks: ParsedBlock[] = [];
  // Updated regex to capture optional @ (x,y) syntax
  // Groups: 1=type, 2=stereotype, 3=name, 4=x coord, 5=y coord
  const headerRe = /\b(class|interface|abstract|enum|package|note)(?:\[([^\]]+)\])?\s+(\S+)\s*(?:@\s*\((-?\d+),\s*(-?\d+)\))?\s*(?::\s*attaches\s+to\s+(\S+))?\s*\{/g;

  let match: RegExpExecArray | null;
  let lastEnd = 0;

  while ((match = headerRe.exec(src)) !== null) {
    // Skip if we're inside a previously consumed block
    if (match.index < lastEnd) continue;

    const nodeType = match[1] as ParsedBlock['type'];
    const stereotype = match[2] ?? (nodeType !== 'class' && nodeType !== 'package' && nodeType !== 'note' ? nodeType : null);
    const name = match[3];
    const posX = match[4] ? parseInt(match[4], 10) : undefined;
    const posY = match[5] ? parseInt(match[5], 10) : undefined;
    const attachedToName = match[6] || undefined; // Note attachment

    const openBraceIdx = match.index + match[0].length - 1;
    const closeIdx = findMatchingBrace(src, openBraceIdx);
    const body = src.substring(openBraceIdx + 1, closeIdx - 1).trim();

    lastEnd = closeIdx;

    // Build position object if coordinates were provided
    const pos = (posX !== undefined && posY !== undefined) ? { x: posX, y: posY } : undefined;

    if (nodeType === 'package') {
      // Recursively parse children inside the package body
      const children = parseBlocks(body);
      blocks.push({ type: 'package', stereotype: null, name, body, pos, children });
    } else if (nodeType === 'note') {
      // Notes have text content (not attributes/methods)
      // Content is stored in body, will be processed in blockToNode
      blocks.push({ type: 'note', stereotype: null, name, body, pos, attachedToName });
    } else {
      blocks.push({ type: nodeType, stereotype, name, body, pos });
    }

    // Reset regex position to after this block
    headerRe.lastIndex = closeIdx;
  }

  return blocks;
}

function makeId() {
  return 'n_' + Math.random().toString(36).slice(2, 7);
}

function blockToNode(block: ParsedBlock): DiagramNode {
  // Use parsed position if available, otherwise default to {0, 0}
  const pos = block.pos || { x: 0, y: 0 };

  if (block.type === 'package') {
    const pkgNode: PackageNode = {
      id: makeId(),
      type: 'package',
      name: block.name,
      pos,
      children: [],
    };
    return pkgNode;
  }

  if (block.type === 'note') {
    const noteNode: NoteNode = {
      id: makeId(),
      type: 'note',
      name: block.name,
      pos,
      stereotype: null,
      content: block.body ? block.body.split('\n').map(line => line.trim()).filter(line => line) : [],
      attachedToName: block.attachedToName,
    };
    return noteNode;
  }

  // Parse class/interface/abstract/enum body
  const attributes: ClassDiagramNode['attributes'] = [];
  const methods: ClassDiagramNode['methods'] = [];
  const literals: ClassDiagramNode['literals'] = [];

  for (const rawLine of block.body.split('\n')) {
    const line = rawLine.trim();
    if (!line) continue;

    if (block.type === 'enum') {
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
      attributes.push({
        vis: attr[1] as ClassDiagramNode['attributes'][number]['vis'],
        name: attr[2],
        type: attr[3],
      });
    }
  }

  const node: ClassDiagramNode = {
    id: makeId(),
    type: block.type as ClassDiagramNode['type'],
    name: block.name,
    stereotype: block.stereotype,
    pos,
    attributes,
    methods,
    literals,
  };

  return node;
}

export interface ParseResult {
  nodes: DiagramNode[];
  relations: ClassRelationEdge[];
  /** parentId → childId[] mapping for nested blocks */
  hierarchy: Map<string, string[]>;
}

export function parseClassDiagram(src: string): ParseResult {
  const nodes: DiagramNode[] = [];
  const relations: ClassRelationEdge[] = [];
  const hierarchy = new Map<string, string[]>();

  // Extract content from classchart header if present
  const diagramHeaderRe = /^(classchart|@classchart)\s*\{/;
  const headerMatch = src.match(diagramHeaderRe);

  let contentToParse = src;
  if (headerMatch) {
    const startIndex = src.indexOf('{') + 1;
    let braceCount = 1;
    let endIndex = startIndex;

    while (endIndex < src.length && braceCount > 0) {
      if (src[endIndex] === '{') braceCount++;
      if (src[endIndex] === '}') braceCount--;
      endIndex++;
    }

    if (braceCount === 0) {
      contentToParse = src.substring(startIndex, endIndex - 1).trim();
    }
  }

  // Parse blocks recursively
  const blocks = parseBlocks(contentToParse);

  function processBlocks(blockList: ParsedBlock[], parentId?: string) {
    for (const block of blockList) {
      const node = blockToNode(block);
      nodes.push(node);

      if (parentId) {
        // Register parent-child relationship
        if (!hierarchy.has(parentId)) {
          hierarchy.set(parentId, []);
        }
        hierarchy.get(parentId)!.push(node.id);

        // Also update the parent PackageNode's children array
        const parentNode = nodes.find((n) => n.id === parentId);
        if (parentNode && parentNode.type === 'package') {
          (parentNode as PackageNode).children.push(node.id);
        }
      }

      // If package, recursively process its children
      if (block.type === 'package' && block.children && block.children.length > 0) {
        processBlocks(block.children, node.id);
      }
    }
  }

  processBlocks(blocks);

  // Parse relations (from the flat content — relations are not nested)
  // Relation syntax: Source --> Target : label [fromCard..toCard]
  // Order matters: longer patterns first to avoid partial matches
  const relRe = /^\s*(\w+)\s+(--\|>|\.\.\|>|-->|--\*|--o|\.\.>)\s+(\w+)(?:\s*:\s*([^\n[]+))?(?:\s*\[([^\]]*)\])?/gm;
  let match: RegExpExecArray | null;
  while ((match = relRe.exec(contentToParse)) !== null) {
    const fromName = match[1];
    const op = match[2];
    const toName = match[3];
    const label = match[4]?.trim();
    const card = match[5]?.trim();

    // Map operator to relation type
    let type: ClassRelationEdge['type'] = 'association';
    if (op === '-->') type = 'association';
    else if (op === '..>') type = 'dependency';
    else if (op === '--|>') type = 'inheritance';
    else if (op === '..|>') type = 'implementation';
    else if (op === '--*') type = 'composition';
    else if (op === '--o') type = 'aggregation';

    // Parse cardinality: [from..to] or [from..*] or [1..*]
    let fromC = '', toC = '';
    if (card && card.includes('..')) {
      [fromC, toC] = card.split('..').map(s => s.trim());
    }

    relations.push({
      id: `r_${Math.random().toString(36).substr(2, 5)}`,
      type,
      from: fromName,
      to: toName,
      label,
      fromCardinality: fromC,
      toCardinality: toC,
      offset: 0
    });
  }

  return { nodes, relations, hierarchy };
}
