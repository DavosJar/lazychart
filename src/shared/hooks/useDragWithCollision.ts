import { useRef, useState } from 'react';
import type { NodePos } from '../types/base';
import type { DiagramNodeBase, Rect } from '../types/base';
import { findContainingPackage } from '../utils/collision';

interface DragState {
  ox: number;
  oy: number;
  initialPos: NodePos;
  lastContainingPackageId: string | null;
}

interface CollisionInfo {
  isInCollision: boolean;
  containingPackageId: string | null;
}

interface UseDragWithCollisionReturn {
  dragRef: React.MutableRefObject<DragState | null>;
  onPointerDown: (e: React.PointerEvent<SVGSVGElement>) => void;
  onPointerMove: (e: React.PointerEvent<SVGSVGElement>) => void;
  onPointerUp: () => void;
  isInCollision: boolean;
  containingPackageId: string | null;
}

interface UseDragWithCollisionOptions {
  nodeId: string;
  nodePos: NodePos;
  onMove: (pos: NodePos) => void;
  onCollisionChange?: (inCollision: boolean, packageId: string | null) => void;
  /** Called on drag end. Receives latest collision info directly (not stale closure). */
  onDragEnd?: (finalPos: NodePos, collision: CollisionInfo) => void;
  allNodes: DiagramNodeBase[];
  getNodeBounds: (n: DiagramNodeBase) => Rect;
  /** Parent package's absolute position — used to convert relative→absolute for collision */
  parentOffset?: { x: number; y: number };
}

export function useDragWithCollision({
  nodeId,
  nodePos,
  onMove,
  onCollisionChange,
  onDragEnd,
  allNodes,
  getNodeBounds,
  parentOffset,
}: UseDragWithCollisionOptions): UseDragWithCollisionReturn {
  const dragRef = useRef<DragState | null>(null);
  const [collisionState, setCollisionState] = useState<CollisionInfo>({
    isInCollision: false,
    containingPackageId: null,
  });
  // Ref always holds the LATEST collision state (no stale closure issues)
  const latestCollisionRef = useRef<CollisionInfo>({
    isInCollision: false,
    containingPackageId: null,
  });

  const onPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);

    dragRef.current = {
      ox: e.clientX - nodePos.x,
      oy: e.clientY - nodePos.y,
      initialPos: { ...nodePos },
      lastContainingPackageId: latestCollisionRef.current.containingPackageId,
    };
  };

  const onPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragRef.current) return;

    const newPos: NodePos = {
      x: e.clientX - dragRef.current.ox,
      y: e.clientY - dragRef.current.oy,
    };

    onMove(newPos);

    // For collision detection, use absolute coordinates
    const absPos = parentOffset
      ? { x: newPos.x + parentOffset.x, y: newPos.y + parentOffset.y }
      : newPos;

    // Find the full node object and create a copy with updated position
    // This ensures getNodeBounds has access to all properties (type, children, etc.)
    const fullNode = allNodes.find((n) => n.id === nodeId);
    if (!fullNode) return;

    const currentNode: DiagramNodeBase = {
      ...fullNode,
      pos: absPos,
    };

    const containingPackage = findContainingPackage(
      currentNode,
      allNodes,
      getNodeBounds
    );

    const packageId = containingPackage?.id ?? null;
    const inCollision = packageId !== null;

    if (
      inCollision !== latestCollisionRef.current.isInCollision ||
      packageId !== latestCollisionRef.current.containingPackageId
    ) {
      const newState = { isInCollision: inCollision, containingPackageId: packageId };
      latestCollisionRef.current = newState;
      setCollisionState(newState);

      if (onCollisionChange) {
        onCollisionChange(inCollision, packageId);
      }
    }
  };

  const onPointerUp = () => {
    if (!dragRef.current) return;

    // Pass the LATEST collision info from ref (not stale state)
    if (onDragEnd) {
      onDragEnd(nodePos, latestCollisionRef.current);
    }

    dragRef.current = null;
  };

  return {
    dragRef,
    onPointerDown,
    onPointerMove,
    onPointerUp,
    isInCollision: collisionState.isInCollision,
    containingPackageId: collisionState.containingPackageId,
  };
}
