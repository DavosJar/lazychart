import { useRef } from 'react';
import type { NodePos } from '../types/base';

interface DragState {
  ox: number;
  oy: number;
}

interface UseDragNodeReturn {
  dragRef: React.MutableRefObject<DragState | null>;
  onPointerDown: (e: React.PointerEvent<SVGSVGElement>) => void;
  onPointerMove: (e: React.PointerEvent<SVGSVGElement>) => void;
  onPointerUp: () => void;
}

export function useDragNode(
  nodePos: NodePos,
  onMove: (pos: NodePos) => void
): UseDragNodeReturn {
  const dragRef = useRef<DragState | null>(null);

  const onPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);

    // Captura offset: diferencia entre posición del mouse y posición del nodo
    dragRef.current = {
      ox: e.clientX - nodePos.x,
      oy: e.clientY - nodePos.y,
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
  };

  const onPointerUp = () => {
    dragRef.current = null;
  };

  return {
    dragRef,
    onPointerDown,
    onPointerMove,
    onPointerUp,
  };
}
