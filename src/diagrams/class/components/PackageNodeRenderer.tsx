import type { ClassDiagramNode } from '../types';
import { useDiagramStore } from '../../../useDiagramStore';
import { useDragWithCollision } from '../../../shared/hooks/useDragWithCollision';
import { getClassNodeBounds } from '../layout/classLayout';
import { PACKAGE_MIN_W, PACKAGE_MIN_H, PACKAGE_TAB_W, PACKAGE_TAB_H } from '../constants';

interface PackageNodeProps {
  node: ClassDiagramNode;
}

export function PackageNodeRenderer({ node }: PackageNodeProps) {
  const selectNode = useDiagramStore((s) => s.selectNode);
  const moveNodeWithChildren = useDiagramStore((s) => s.moveNodeWithChildren);
  const selectedId = useDiagramStore((s) => s.selectedNodeId);
  const isSelected = selectedId === node.id;
  const allNodes = useDiagramStore((s) => s.nodes);

  const isDrawing = useDiagramStore((s) => s.isDrawingRelation);
  const drawingFromId = useDiagramStore((s) => s.drawingFromId);
  const completeDrawing = useDiagramStore((s) => s.completeDrawingRelation);

  // Usa el hook para separar la lógica de drag de la presentación
  const { 
    onPointerDown: onDragStart, 
    onPointerMove: onDragMove, 
    onPointerUp: onDragEnd,
    isInCollision,
    containingPackageId,
  } = useDragWithCollision({
    nodeId: node.id,
    nodePos: node.pos,
    onMove: (pos) => moveNodeWithChildren(node.id, pos),
    allNodes,
    getNodeBounds: getClassNodeBounds,
  });

  // Manejo especial del pointer down para incluir lógica de relaciones
  const onPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    // Si estamos en modo dibujo, este click completa la relación
    if (isDrawing) {
      completeDrawing(node.id);
      return;
    }

    // Click normal: seleccionar y preparar drag
    selectNode(node.id);
    onDragStart(e);
  };

  const W = PACKAGE_MIN_W;
  const H = PACKAGE_MIN_H;

  const isReceivingDrop = isInCollision && containingPackageId === node.id;
  
  const borderColor = isReceivingDrop
    ? '#10b981'
    : (isDrawing && drawingFromId === node.id 
      ? '#3b82f6' 
      : isSelected 
      ? '#000000' 
      : '#333333');
  
  const borderWidth = isReceivingDrop
    ? 2.5
    : (isSelected || (isDrawing && drawingFromId === node.id) ? 2 : 1.5);

  return (
    <svg
      style={{ 
        position: 'absolute', 
        left: node.pos.x, 
        top: node.pos.y, 
        overflow: 'visible', 
        cursor: isDrawing ? 'crosshair' : 'move' 
      }}
      width={W}
      height={H}
      onPointerDown={onPointerDown}
      onPointerMove={onDragMove}
      onPointerUp={onDragEnd}
    >
      {/* Main rectangle body */}
      <rect
        x={0} 
        y={PACKAGE_TAB_H} 
        width={W} 
        height={H - PACKAGE_TAB_H} 
        rx={2}
        fill="#ffffff"
        stroke={borderColor}
        strokeWidth={borderWidth}
      />

      {/* Tab in top-left corner */}
      <rect
        x={0} 
        y={0} 
        width={PACKAGE_TAB_W} 
        height={PACKAGE_TAB_H} 
        rx={2}
        fill="#ffffff"
        stroke={borderColor}
        strokeWidth={borderWidth}
      />

      {/* "package" label on tab (small text) */}
      <text
        x={PACKAGE_TAB_W / 2}
        y={PACKAGE_TAB_H / 2 + 3}
        textAnchor="middle"
        fontFamily="'Courier New', monospace"
        fontSize={8}
        fontWeight="normal"
        fill="#666"
      >
        package
      </text>

      {/* Package name in center (bold, 13px) */}
      <text
        x={W / 2}
        y={PACKAGE_TAB_H + (H - PACKAGE_TAB_H) / 2 + 5}
        textAnchor="middle"
        fontFamily="'Courier New', monospace"
        fontSize={13}
        fontWeight="bold"
        fill="#000"
      >
        {node.name}
      </text>
    </svg>
  );
}
