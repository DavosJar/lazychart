import { useRef } from 'react';
import type { DiagramNode } from './types';
import { useDiagramStore } from './useDiagramStore';

// ── Text measurement (offscreen canvas) ─────────────────────
const _ctx = document.createElement('canvas').getContext('2d')!;

function measureText(text: string, size: number, bold = false): number {
  _ctx.font = `${bold ? 'bold ' : ''}${size}px 'Courier New', monospace`;
  return _ctx.measureText(text).width;
}

// ── Layout constants ─────────────────────────────────────────
const HEADER_H = 48;
const ROW_H    = 19;
const PAD_H    = 12;
const PAD_V    = 8;
const MIN_W    = 160;

function calcWidth(node: DiagramNode): number {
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

function calcHeight(node: DiagramNode, W: number): number {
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

interface ClassNodeProps {
  node: DiagramNode;
}

export function ClassNode({ node }: ClassNodeProps) {
  const selectNode = useDiagramStore((s) => s.selectNode);
  const moveNode   = useDiagramStore((s) => s.moveNode);
  const selectedId = useDiagramStore((s) => s.selectedNodeId);
  const isSelected = selectedId === node.id;

  const isDrawing = useDiagramStore((s) => s.isDrawingRelation);
  const drawingFromId = useDiagramStore((s) => s.drawingFromId);
  const completeDrawing = useDiagramStore((s) => s.completeDrawingRelation);

  const dragRef = useRef<{ ox: number; oy: number } | null>(null);

  const W = calcWidth(node);
  const H = calcHeight(node, W);

  const onPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);

    // Si estamos en modo dibujo, este click completa la relación
    if (isDrawing) {
      completeDrawing(node.id);
      return;
    }

    // Click normal: seleccionar y preparar drag
    selectNode(node.id);
    dragRef.current = { ox: e.clientX - node.pos.x, oy: e.clientY - node.pos.y };
  };
  const onPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragRef.current) return;
    moveNode(node.id, { x: e.clientX - dragRef.current.ox, y: e.clientY - dragRef.current.oy });
  };
  const onPointerUp = () => { dragRef.current = null; };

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
      style={{ position: 'absolute', left: node.pos.x, top: node.pos.y, overflow: 'visible', cursor: isDrawing ? 'crosshair' : 'move' }}
      width={W}
      height={H}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
    >
      <rect
        x={0} y={0} width={W} height={H} rx={2}
        fill="#ffffff"
        stroke={isDrawing && drawingFromId === node.id ? '#3b82f6' : isSelected ? '#000000' : '#333333'}
        strokeWidth={isSelected || (isDrawing && drawingFromId === node.id) ? 2 : 1}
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
          <tspan fill="#555" fontWeight="bold">{attr.vis} </tspan>
          <tspan fill="#111">{attr.name}</tspan>
          <tspan fill="#555"> : </tspan>
          <tspan fill="#333">{attr.type}</tspan>
        </text>
      ))}

      {/* Separator before methods (only if not interface, because interface doesn't have attributes section) */}
      {!isEnum && !isIface && (
        <line x1={0} y1={methSectionY - 1} x2={W} y2={methSectionY - 1} stroke="#bbb" strokeWidth={1} />
      )}

      {/* ── METHODS (no enum) ── */}
      {!isEnum && node.methods.map((method, i) => {
        const params = method.params.join(', ');
        return (
          <text key={`meth-${i}`} x={PAD_H} y={methSectionY + PAD_V + 11 + i * ROW_H} fontFamily="'Courier New', monospace" fontSize={11} fill="#111">
            <tspan fill="#555" fontWeight="bold">{method.vis} </tspan>
            <tspan fill="#111">{method.name}</tspan>
            <tspan fill="#555">({params}) : </tspan>
            <tspan fill="#333">{method.return}</tspan>
          </text>
        );
      })}
    </svg>
  );
}
