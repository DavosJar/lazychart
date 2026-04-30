import type { ClassDiagramNode, DiagramNode, PackageNode, NoteNode } from '../types';
import type { Rect, DiagramNodeBase } from '../../../shared/types/base';
import { HEADER_H, ROW_H, PAD_H, PAD_V, MIN_W, PACKAGE_MIN_W, PACKAGE_MIN_H, PACKAGE_PADDING, NOTE_MIN_W, NOTE_MIN_H, NOTE_PADDING, NOTE_LINE_HEIGHT } from '../constants';

// ── Text measurement (offscreen canvas) ─────────────────────
let _ctx: CanvasRenderingContext2D | null = null;

function getTextContext(): CanvasRenderingContext2D {
  if (!_ctx) {
    _ctx = document.createElement('canvas').getContext('2d')!;
  }
  return _ctx;
}

export function measureText(text: string, size: number, bold = false): number {
  const ctx = getTextContext();
  ctx.font = `${bold ? 'bold ' : ''}${size}px 'Courier New', monospace`;
  return ctx.measureText(text).width;
}

export function calcWidth(node: ClassDiagramNode): number {
  const isEnum = node.type === 'enum';
  const isIface = node.type === 'interface';
  
  const candidates = [
    measureText(node.name, 13, true) + PAD_H * 2,
    node.stereotype ? measureText(`«${node.stereotype}»`, 9) + PAD_H * 2 : 0,
  ];

  if (isEnum) {
    candidates.push(...node.literals.map(l => measureText(l.name, 11) + PAD_H * 2));
  } else {
    if (!isIface) {
      candidates.push(...node.attributes.map(a => measureText(`${a.vis} ${a.name} : ${a.type}`, 11) + PAD_H * 2));
    }
    candidates.push(...node.methods.map(m => {
      const pStr = m.params.join(', ');
      return measureText(`${m.vis} ${m.name}(${pStr}) : ${m.return}`, 11) + PAD_H * 2;
    }));
  }
  
  return Math.max(MIN_W, Math.ceil(Math.max(...candidates)));
}

export function calcHeight(node: ClassDiagramNode, W: number): number {
  void W;
  if (node.type === 'enum') {
    const litH = node.literals.length > 0 ? PAD_V + node.literals.length * ROW_H + PAD_V : PAD_V * 2;
    return HEADER_H + 1 + litH;
  }
  
  const isIface = node.type === 'interface';
  const attrH = (!isIface && node.attributes.length > 0)
    ? PAD_V + node.attributes.length * ROW_H + PAD_V
    : (isIface ? 0 : PAD_V * 2);
    
  const methH = node.methods.length > 0
    ? PAD_V + node.methods.length * ROW_H + PAD_V
    : PAD_V * 2;
    
  return HEADER_H + 1 + attrH + (isIface ? 0 : 1) + methH;
}

/**
 * Calculates the size of a NoteNode based on its content.
 * @param node - The NoteNode to measure
 * @returns { w: number; h: number }
 */
export function calcNoteSize(node: NoteNode): { w: number; h: number } {
  const lineCount = node.content.length;
  const W = Math.max(NOTE_MIN_W, NOTE_PADDING * 2 + 100); // Minimum width with some content space
  const textHeight = lineCount * NOTE_LINE_HEIGHT;
  const H = Math.max(NOTE_MIN_H, NOTE_PADDING + textHeight + NOTE_PADDING);
  
  return { w: W, h: H };
}

/**
 * Calculates the auto-size of a package node based on its children.
 * Children positions are RELATIVE TO THE PACKAGE ORIGIN (top-left corner).
 * Accounts for BOTH positive and negative child positions.
 * Returns total outer dimensions including tab and body.
 */
export function calcPackageSize(
  pkg: PackageNode,
  allNodes: DiagramNode[],
): { w: number; h: number } {
  const children = allNodes.filter((n) => pkg.children.includes(n.id));

  if (children.length === 0) {
    return { w: PACKAGE_MIN_W, h: PACKAGE_MIN_H };
  }

  // Track the bounding box of all children (relative to package origin)
  // Children can have negative positions (e.g., @ (-29,9) means 29px left of package)
  let minLeft = Infinity;
  let minTop = Infinity;
  let maxRight = -Infinity;
  let maxBottom = -Infinity;

  for (const child of children) {
    let childW: number;
    let childH: number;

    if (child.type === 'package') {
      const nested = calcPackageSize(child as PackageNode, allNodes);
      childW = nested.w;
      childH = nested.h;
    } else if (child.type === 'note') {
      const noteChild = child as NoteNode;
      const noteSize = calcNoteSize(noteChild);
      childW = noteSize.w;
      childH = noteSize.h;
    } else {
      const classChild = child as ClassDiagramNode;
      childW = calcWidth(classChild);
      childH = calcHeight(classChild, childW);
    }

    // child.pos is relative to the package div origin
    // Update bounding box (accounting for negative positions)
    minLeft = Math.min(minLeft, child.pos.x);
    minTop = Math.min(minTop, child.pos.y);
    maxRight = Math.max(maxRight, child.pos.x + childW);
    maxBottom = Math.max(maxBottom, child.pos.y + childH);
  }

  // Calculate width and height needed to contain all children
  // Since the package div starts at (0,0), we need:
  // - If children extend to the left (minLeft < 0), the package needs to cover that
  // - Width must cover from leftmost child to rightmost child, plus padding
  // - Same for height with top/bottom
  const boundingWidth = Math.max(maxRight, 0) - Math.min(minLeft, 0);
  const boundingHeight = Math.max(maxBottom, 0) - Math.min(minTop, 0);

  const w = Math.max(PACKAGE_MIN_W, Math.ceil(boundingWidth + PACKAGE_PADDING));
  const h = Math.max(PACKAGE_MIN_H, Math.ceil(boundingHeight + PACKAGE_PADDING));

  return { w, h };
}

/**
 * Gets the bounding box of a class diagram node (for collision detection).
 * For packages, calculates dynamic size from children.
 * For notes, calculates size based on content.
 * @param node - The node to get bounds for
 * @param allNodes - All diagram nodes (needed for package size calculation)
 * @returns Rect { x, y, w, h }
 */
export function getClassNodeBounds(node: DiagramNodeBase, allNodes?: DiagramNode[]): Rect {
  const diagramNode = node as DiagramNode;
  
  if (diagramNode.type === 'package') {
    const pkg = diagramNode as PackageNode;
    const { w, h } = calcPackageSize(pkg, allNodes ?? []);
    return {
      x: pkg.pos.x,
      y: pkg.pos.y,
      w,
      h,
    };
  }

  if (diagramNode.type === 'note') {
    const noteNode = diagramNode as NoteNode;
    const { w, h } = calcNoteSize(noteNode);
    return {
      x: noteNode.pos.x,
      y: noteNode.pos.y,
      w,
      h,
    };
  }

  const classNode = diagramNode as ClassDiagramNode;
  const w = calcWidth(classNode);
  const h = calcHeight(classNode, w);

  return {
    x: classNode.pos.x,
    y: classNode.pos.y,
    w,
    h,
  };
}
