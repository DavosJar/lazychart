import type { DiagramNode } from '../types';

interface Point {
  x: number;
  y: number;
}

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Calculates the intersection point of a line segment from (x1, y1) to (x2, y2)
 * with a rectangle. Assumes (x1, y1) is inside the rectangle or at least
 * we want the intersection relative to that side.
 * Usually used with centers of nodes.
 */
export function getRectIntersection(from: Point, to: Point, rect: Rect): Point {
  const dx = to.x - from.x;
  const dy = to.y - from.y;

  if (dx === 0 && dy === 0) return from;

  const halfW = rect.w / 2;
  const halfH = rect.h / 2;
  const centerX = rect.x + halfW;
  const centerY = rect.y + halfH;

  // Slope
  const m = dy / dx;

  // Check intersection with left/right
  // x = centerX +/- halfW
  // y = centerY + m * (x - centerX)
  
  // Potential intersection points
  let hitX, hitY;

  // Try vertical sides
  if (dx !== 0) {
    // Right side
    hitX = centerX + halfW;
    hitY = centerY + m * (hitX - centerX);
    if (hitY >= rect.y && hitY <= rect.y + rect.h) {
        // Check if this is the correct direction
        if ((dx > 0 && hitX >= centerX) || (dx < 0 && hitX <= centerX)) {
             // If we are looking for intersection from 'from' to 'to', 
             // and 'from' is center, then dx direction matters.
        }
    }
  }

  // Simplified version: 
  // We check which side the 'to' point is relative to 'from' center
  // based on the angle.
  
  const absM = Math.abs(m);
  const rectM = rect.h / rect.w;

  if (absM <= rectM) {
    // Hits Left or Right
    const x = dx > 0 ? (centerX + halfW) : (centerX - halfW);
    const y = centerY + m * (x - centerX);
    return { x, y };
  } else {
    // Hits Top or Bottom
    const y = dy > 0 ? (centerY + halfH) : (centerY - halfH);
    const x = centerX + (1 / m) * (y - centerY);
    return { x, y };
  }
}

/**
 * Gets the bounding box of a node.
 * This is duplicated or should be imported from ClassNode.
 * Let's create a shared layout utility if possible.
 */
function getNodeRect(node: DiagramNode): Rect {
    // Logic from ClassNode.tsx
    const HEADER_H = 48;
    const ROW_H = 19;
    const PAD_H = 12;
    const PAD_V = 8;
    const MIN_W = 160;

    const _ctx = document.createElement('canvas').getContext('2d')!;
    function measureText(text: string, size: number, bold = false): number {
        _ctx.font = `${bold ? 'bold ' : ''}${size}px 'Courier New', monospace`;
        return _ctx.measureText(text).width;
    }

    const isEnum = node.type === 'enum';
    const isIface = node.type === 'interface';

    const candidates = [
        measureText(node.name, 13, true) + PAD_H * 2,
        node.stereotype ? measureText(`«${node.stereotype}»`, 9) + PAD_H * 2 : 0,
    ];

    if (isEnum) {
        candidates.push(...node.literals.map((l) => measureText(l.name, 11) + PAD_H * 2));
    } else {
        if (!isIface) {
            candidates.push(...node.attributes.map((a) => measureText(`${a.vis} ${a.name} : ${a.type}`, 11) + PAD_H * 2));
        }
        candidates.push(...node.methods.map((m) => measureText(`${m.vis} ${m.name}(${m.params.join(', ')}) : ${m.return}`, 11) + PAD_H * 2));
    }

    const w = Math.max(MIN_W, Math.ceil(Math.max(...candidates)));

    let h;
    if (node.type === 'enum') {
        const litH = node.literals.length > 0 ? PAD_V + node.literals.length * ROW_H + PAD_V : PAD_V * 2;
        h = HEADER_H + 1 + litH;
    } else {
        const attrH = !isIface && node.attributes.length > 0 ? PAD_V + node.attributes.length * ROW_H + PAD_V : isIface ? 0 : PAD_V * 2;
        const methH = node.methods.length > 0 ? PAD_V + node.methods.length * ROW_H + PAD_V : PAD_V * 2;
        h = HEADER_H + 1 + attrH + (isIface ? 0 : 1) + methH;
    }

    return { x: node.pos.x, y: node.pos.y, w, h };
}

export { getNodeRect };
