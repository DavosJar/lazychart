import type { Point, Rect, NodePos } from '../types/base';

/**
 * Rounds a position to integer coordinates.
 * Use this whenever a position is saved to the store to avoid float precision issues.
 */
export function roundPos(pos: { x: number; y: number }): NodePos {
  return {
    x: Math.round(pos.x),
    y: Math.round(pos.y),
  };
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
