import type { DiagramNodeBase, Rect, Point } from '../types/base';

/**
 * Calcula el bounding box (AABB - Axis-Aligned Bounding Box) de un nodo
 * @param node - Nodo del diagrama
 * @param getNodeBounds - Función opcional para obtener dimensiones custom
 * @returns Rect { x, y, w, h }
 */
export function getAABB(
  node: DiagramNodeBase,
  getNodeBounds?: (n: DiagramNodeBase) => Rect
): Rect {
  if (getNodeBounds) {
    return getNodeBounds(node);
  }

  // Dimensiones por defecto
  return {
    x: node.pos.x,
    y: node.pos.y,
    w: 100,
    h: 60,
  };
}

/**
 * Verifica si un punto está dentro de un rectángulo
 * @param point - Punto { x, y }
 * @param rect - Rectángulo { x, y, w, h }
 * @returns true si el punto está dentro del rectángulo
 */
export function pointInRect(point: Point, rect: Rect): boolean {
  return (
    point.x >= rect.x &&
    point.x <= rect.x + rect.w &&
    point.y >= rect.y &&
    point.y <= rect.y + rect.h
  );
}

/**
 * Verifica si dos rectángulos se solapan (AABB collision)
 * @param rect1 - Primer rectángulo
 * @param rect2 - Segundo rectángulo
 * @returns true si los rectángulos se solapan
 */
export function rectOverlap(rect1: Rect, rect2: Rect): boolean {
  return (
    rect1.x < rect2.x + rect2.w &&
    rect1.x + rect1.w > rect2.x &&
    rect1.y < rect2.y + rect2.h &&
    rect1.y + rect1.h > rect2.y
  );
}

interface NodeWithType extends DiagramNodeBase {
  type?: string;
}

/**
 * Busca el package que contiene a un nodo
 * @param node - Nodo a buscar
 * @param allNodes - Todos los nodos del diagrama
 * @param getNodeBounds - Función para obtener dimensiones
 * @returns PackageNode que lo contiene, o null si no hay
 */
export function findContainingPackage(
  node: DiagramNodeBase,
  allNodes: DiagramNodeBase[],
  getNodeBounds: (n: DiagramNodeBase) => Rect
): DiagramNodeBase | null {
  const nodeBounds = getAABB(node, getNodeBounds);

  // Busca packages que contengan este nodo
  // Itera en orden inverso para encontrar el más específico (el último agregado)
  for (let i = allNodes.length - 1; i >= 0; i--) {
    const candidate = allNodes[i];

    // No puede ser hijo de sí mismo
    if (candidate.id === node.id) continue;

    // Por ahora solo packages pueden ser padres
    const candidateType = (candidate as NodeWithType).type;
    if (candidateType !== 'package') continue;

    const candidateBounds = getAABB(candidate, getNodeBounds);

    // Verifica si el nodo está completamente dentro del package
    // (con margen para UX)
    const margin = 10;
    if (
      nodeBounds.x >= candidateBounds.x + margin &&
      nodeBounds.x + nodeBounds.w <= candidateBounds.x + candidateBounds.w - margin &&
      nodeBounds.y >= candidateBounds.y + margin &&
      nodeBounds.y + nodeBounds.h <= candidateBounds.y + candidateBounds.h - margin
    ) {
      return candidate;
    }
  }

  return null;
}
