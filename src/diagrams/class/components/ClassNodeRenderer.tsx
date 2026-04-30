import type { ClassDiagramNode } from '../types';
import { useDiagramStore } from '../../../useDiagramStore';
import { useDragWithCollision } from '../../../shared/hooks/useDragWithCollision';
import { calcWidth, calcHeight, getClassNodeBounds } from '../layout/classLayout';
import { HEADER_H, ROW_H, PAD_H, PAD_V, VIS_COLORS } from '../constants';

interface ClassNodeProps {
  node: ClassDiagramNode;
  /** If rendered inside a package, the parent package's absolute canvas position */
  parentOffset?: { x: number; y: number };
  /** If rendered inside a package, the package's visual dimensions (for detach check) */
  parentBounds?: { w: number; h: number };
  /** Depth in the hierarchy for z-index calculation */
  depth?: number;
}

export function ClassNodeRenderer({ node, parentOffset, parentBounds, depth = 10 }: ClassNodeProps) {
  const selectNode = useDiagramStore((s) => s.selectNode);
  const moveNode   = useDiagramStore((s) => s.moveNode);
  const addChild   = useDiagramStore((s) => s.addChild);
  const removeChild = useDiagramStore((s) => s.removeChild);
  const getParent  = useDiagramStore((s) => s.getParent);
  const selectedId = useDiagramStore((s) => s.selectedNodeId);
  const isSelected = selectedId === node.id;
  const allNodes   = useDiagramStore((s) => s.nodes);

  const isDrawing = useDiagramStore((s) => s.isDrawingRelation);
  const drawingFromId = useDiagramStore((s) => s.drawingFromId);
  const completeDrawing = useDiagramStore((s) => s.completeDrawingRelation);

  const W = calcWidth(node);
  const H = calcHeight(node, W);

  const { 
    onPointerDown: onDragStart, 
    onPointerMove: onDragMove, 
    onPointerUp: onDragEnd,
    isInCollision,
  } = useDragWithCollision({
    nodeId: node.id,
    nodePos: node.pos,
    onMove: (pos) => moveNode(node.id, pos),
    // collision info comes directly from the ref — always fresh, never stale
    onDragEnd: (_finalPos, collision) => {
      const currentParent = getParent(node.id);

      if (currentParent && parentOffset && parentBounds) {
        // ── Node is INSIDE a package — check if dragged outside ──
        // Use the parent's FIXED visual bounds (not dynamic), so the
        // package doesn't grow while dragging and you can actually exit
        const absX = node.pos.x + parentOffset.x;
        const absY = node.pos.y + parentOffset.y;
        const margin = 5;

        const isInside =
          absX >= parentOffset.x + margin &&
          absX + W <= parentOffset.x + parentBounds.w - margin &&
          absY >= parentOffset.y + margin &&
          absY + H <= parentOffset.y + parentBounds.h - margin;

        if (!isInside) {
          removeChild(currentParent, node.id);
        }
      } else if (!currentParent) {
        // ── Root node — check if dropped inside a package ──
        if (collision.isInCollision && collision.containingPackageId) {
          addChild(collision.containingPackageId, node.id);
        }
      }
    },
    allNodes,
    getNodeBounds: (n) => getClassNodeBounds(n, allNodes),
    parentOffset,
  });

  const onPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (isDrawing) {
      completeDrawing(node.id);
      return;
    }
    selectNode(node.id);
    onDragStart(e);
  };

  const isEnum = node.type === 'enum';
  const isIface = node.type === 'interface';

  const attrSectionY = HEADER_H + 1;
  const attrH = (!isIface && node.attributes.length > 0)
    ? PAD_V + node.attributes.length * ROW_H + PAD_V
    : (isIface ? 0 : PAD_V * 2);
  const methSectionY = attrSectionY + attrH + (isIface ? 0 : 1);
  const litSectionY  = HEADER_H + 1;

  return (
    <svg
      style={{ position: 'absolute', left: node.pos.x, top: node.pos.y, overflow: 'visible', cursor: isDrawing ? 'crosshair' : 'move', zIndex: depth }}
      width={W}
      height={H}
      onPointerDown={onPointerDown}
      onPointerMove={onDragMove}
      onPointerUp={onDragEnd}
    >
      <rect
        x={0} y={0} width={W} height={H} rx={2}
        fill="#ffffff"
        stroke={isInCollision ? '#10b981' : (isDrawing && drawingFromId === node.id ? '#3b82f6' : isSelected ? '#000000' : '#333333')}
        strokeWidth={isInCollision ? 2.5 : (isSelected || (isDrawing && drawingFromId === node.id) ? 2 : 1)}
      />

      <rect x={1} y={1} width={W - 2} height={HEADER_H - 1} rx={2} fill="#f7f7f7" stroke="none" />
      <line x1={0} y1={HEADER_H} x2={W} y2={HEADER_H} stroke="#d0d0d0" strokeWidth={1} />

      {node.stereotype && (
        <text x={W / 2} y={15} textAnchor="middle" fontFamily="'Courier New', monospace" fontSize={9} fontStyle="italic" fill="#444">
          {`«${node.stereotype}»`}
        </text>
      )}

      <text
        x={W / 2}
        y={node.stereotype ? 35 : HEADER_H / 2 + 5}
        textAnchor="middle"
        fontFamily="'Courier New', monospace"
        fontSize={13} fontWeight="bold"
        fontStyle={isIface || node.type === 'abstract' ? 'italic' : 'normal'}
        fill="#000"
      >
        {node.name}
      </text>

      {/* ── ENUM ── */}
      {isEnum && node.literals.map((lit, i) => (
        <text key={`lit-${i}`} x={PAD_H} y={litSectionY + PAD_V + 11 + i * ROW_H} fontFamily="'Courier New', monospace" fontSize={11} fill="#111">
          {lit.name}
        </text>
      ))}

      {/* ── ATTRIBUTES (no iface, no enum) ── */}
      {!isEnum && !isIface && node.attributes.map((attr, i) => (
        <text key={`attr-${i}`} x={PAD_H} y={attrSectionY + PAD_V + 11 + i * ROW_H} fontFamily="'Courier New', monospace" fontSize={11} fill="#111">
          <tspan fill={VIS_COLORS[attr.vis]} fontWeight="bold">{attr.vis} </tspan>
          <tspan fill="#111">{attr.name}</tspan>
          <tspan fill="#555"> : </tspan>
          <tspan fill="#333">{attr.type}</tspan>
        </text>
      ))}

      {!isEnum && !isIface && (
        <line x1={0} y1={methSectionY - 1} x2={W} y2={methSectionY - 1} stroke="#bbb" strokeWidth={1} />
      )}

      {/* ── METHODS (no enum) ── */}
      {!isEnum && node.methods.map((method, i) => {
        const params = method.params.join(', ');
        return (
          <text key={`meth-${i}`} x={PAD_H} y={methSectionY + PAD_V + 11 + i * ROW_H} fontFamily="'Courier New', monospace" fontSize={11} fill="#111">
            <tspan fill={VIS_COLORS[method.vis]} fontWeight="bold">{method.vis} </tspan>
            <tspan fill="#111">{method.name}</tspan>
            <tspan fill="#555">({params}) : </tspan>
            <tspan fill="#333">{method.return}</tspan>
          </text>
        );
      })}
    </svg>
  );
}
