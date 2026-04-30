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
  onDragEnd?: (finalPos: NodePos, wasSwitchingPackage: boolean) => void;
  allNodes: DiagramNodeBase[];
  getNodeBounds: (n: DiagramNodeBase) => Rect;
}

export function useDragWithCollision({
  nodeId,
  nodePos,
  onMove,
  onCollisionChange,
  onDragEnd,
  allNodes,
  getNodeBounds,
}: UseDragWithCollisionOptions): UseDragWithCollisionReturn {
  const dragRef = useRef<DragState | null>(null);
  const [collisionState, setCollisionState] = useState<{ isInCollision: boolean; containingPackageId: string | null }>({
    isInCollision: false,
    containingPackageId: null,
  });
  const lastCollisionStateRef = useRef<{ isInCollision: boolean; containingPackageId: string | null }>({
    isInCollision: false,
    containingPackageId: null,
  });

  const onPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);

    // Captura offset: diferencia entre posición del mouse y posición del nodo
    dragRef.current = {
      ox: e.clientX - nodePos.x,
      oy: e.clientY - nodePos.y,
      initialPos: { ...nodePos },
      lastContainingPackageId: lastCollisionStateRef.current.containingPackageId,
    };
  };

  const onPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragRef.current) return;

    // Calcula nueva posición basada en movimiento del mouse
    const newPos: NodePos = {
      x: e.clientX - dragRef.current.ox,
      y: e.clientY - dragRef.current.oy,
    };

    // Llama callback con nueva posición
    onMove(newPos);

    // Busca si hay colisión con algún package
    const currentNode: DiagramNodeBase = {
      id: nodeId,
      pos: newPos,
      name: 'temp',
    };

    const containingPackage = findContainingPackage(
      currentNode,
      allNodes,
      getNodeBounds
    );

    const packageId = containingPackage?.id ?? null;
    const inCollision = packageId !== null;

    // Notifica si cambió el estado de colisión
    if (
      inCollision !== lastCollisionStateRef.current.isInCollision ||
      packageId !== lastCollisionStateRef.current.containingPackageId
    ) {
      lastCollisionStateRef.current = {
        isInCollision: inCollision,
        containingPackageId: packageId,
      };

      setCollisionState({
        isInCollision: inCollision,
        containingPackageId: packageId,
      });

      if (onCollisionChange) {
        onCollisionChange(inCollision, packageId);
      }
    }
  };

  const onPointerUp = () => {
    if (!dragRef.current) return;

    const finalPos = nodePos;
    const wasSwitchingPackage =
      dragRef.current.lastContainingPackageId !==
      collisionState.containingPackageId;

    if (onDragEnd) {
      onDragEnd(finalPos, wasSwitchingPackage);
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
