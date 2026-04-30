import type { ClassDiagramNode } from '../types';
import type { Rect, DiagramNodeBase } from '../../../shared/types/base';
import { HEADER_H, ROW_H, PAD_H, PAD_V, MIN_W, PACKAGE_MIN_W, PACKAGE_MIN_H, PACKAGE_PADDING } from '../constants';

// ── Text measurement (offscreen canvas) ─────────────────────
const _ctx = document.createElement('canvas').getContext('2d')!;

export function measureText(text: string, size: number, bold = false): number {
  _ctx.font = `${bold ? 'bold ' : ''}${size}px 'Courier New', monospace`;
  return _ctx.measureText(text).width;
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
 * Calculates the size of a package node based on its children
 * If no children: returns minimum dimensions (200x150)
 * If has children: calculates size to contain them with padding
 */
export function calcPackageSize(children: ClassDiagramNode[]): { w: number; h: number } {
  if (children.length === 0) {
    return { w: PACKAGE_MIN_W, h: PACKAGE_MIN_H };
  }

  // Calculate bounding box of all children
  let maxX = 0;
  let maxY = 0;

  for (const child of children) {
    if (child.type === 'package') {
      const { w, h } = calcPackageSize([]);
      maxX = Math.max(maxX, child.pos.x + w);
      maxY = Math.max(maxY, child.pos.y + h);
    } else {
      const w = calcWidth(child);
      const h = calcHeight(child, w);
      maxX = Math.max(maxX, child.pos.x + w);
      maxY = Math.max(maxY, child.pos.y + h);
    }
  }

  // Add padding around children
  const w = Math.max(PACKAGE_MIN_W, maxX + PACKAGE_PADDING);
  const h = Math.max(PACKAGE_MIN_H, maxY + PACKAGE_PADDING);

  return { w, h };
}

/**
 * Gets the bounding box of a class diagram node (for collision detection)
 * @param node - The node to get bounds for
 * @returns Rect { x, y, w, h }
 */
export function getClassNodeBounds(node: DiagramNodeBase): Rect {
  const classNode = node as ClassDiagramNode;
  
  if (classNode.type === 'package') {
    return {
      x: classNode.pos.x,
      y: classNode.pos.y,
      w: PACKAGE_MIN_W,
      h: PACKAGE_MIN_H,
    };
  }

  const w = calcWidth(classNode);
  const h = calcHeight(classNode, w);

  return {
    x: classNode.pos.x,
    y: classNode.pos.y,
    w,
    h,
  };
}

