import type { PackageNode, ClassDiagramNode } from '../types';
import { useDiagramStore } from '../../../useDiagramStore';
import { ClassNodeRenderer } from './ClassNodeRenderer';
import { calcPackageSize } from '../layout/classLayout';
import { PACKAGE_TAB_W, PACKAGE_TAB_H, PACKAGE_HEADER_H } from '../constants';
import { useRef, useEffect, useState } from 'react';

interface PackageNodeProps {
  node: PackageNode;
  parentOffset?: { x: number; y: number };
  parentBounds?: { w: number; h: number };
  /** Depth in the hierarchy for z-index calculation (0 = root) */
  depth?: number;
}

/**
 * Renders a PackageNode as an HTML div container.
 * Children are rendered with position:absolute inside the div.
 * Their pos is RELATIVE TO THE PACKAGE ORIGIN.
 * Size is cached — only recalculated when children are added/removed, NOT during drag.
 */
export function PackageNodeRenderer({ node, parentOffset, parentBounds, depth = 0 }: PackageNodeProps) {
  const selectNode = useDiagramStore((s) => s.selectNode);
  const moveNodeWithChildren = useDiagramStore((s) => s.moveNodeWithChildren);
  const selectedId = useDiagramStore((s) => s.selectedNodeId);
  const isSelected = selectedId === node.id;
  const allNodes = useDiagramStore((s) => s.nodes);

  const isDrawing = useDiagramStore((s) => s.isDrawingRelation);
  const drawingFromId = useDiagramStore((s) => s.drawingFromId);
  const completeDrawing = useDiagramStore((s) => s.completeDrawingRelation);

  // Drag state
  const dragRef = useRef<{ ox: number; oy: number } | null>(null);

  // Collect child nodes
  const childNodes = allNodes.filter((n) => node.children.includes(n.id));

  // Package's absolute position on the canvas
  const absolutePos = parentOffset
    ? { x: node.pos.x + parentOffset.x, y: node.pos.y + parentOffset.y }
    : { x: node.pos.x, y: node.pos.y };

  // ── CACHED size — only recalculate when children are added/removed ──
  // This prevents the package from growing while a child is being dragged
  const childrenKey = node.children.join(',');
  const [cachedSize, setCachedSize] = useState(() => calcPackageSize(node, allNodes));

  useEffect(() => {
    setCachedSize(calcPackageSize(node, allNodes));
  }, [childrenKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const W = cachedSize.w;
  const H = cachedSize.h;

  // ── Drag handlers ─────────────────────────────────────────
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();

    if (isDrawing) {
      completeDrawing(node.id);
      return;
    }

    selectNode(node.id);
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);

    dragRef.current = {
      ox: e.clientX - node.pos.x,
      oy: e.clientY - node.pos.y,
    };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    moveNodeWithChildren(node.id, {
      x: e.clientX - dragRef.current.ox,
      y: e.clientY - dragRef.current.oy,
    });
  };

  const onPointerUp = () => {
    dragRef.current = null;

    // Detach check for nested packages
    const currentParent = useDiagramStore.getState().getParent(node.id);
    if (currentParent && parentOffset && parentBounds) {
      const absX = node.pos.x + parentOffset.x;
      const absY = node.pos.y + parentOffset.y;
      const margin = 5;

      const isInside =
        absX >= parentOffset.x + margin &&
        absX + W <= parentOffset.x + parentBounds.w - margin &&
        absY >= parentOffset.y + margin &&
        absY + H <= parentOffset.y + parentBounds.h - margin;

      if (!isInside) {
        useDiagramStore.getState().removeChild(currentParent, node.id);
      }
    }
  };

  // ── Visual state ──────────────────────────────────────────
  const borderColor = isDrawing && drawingFromId === node.id
    ? '#3b82f6'
    : isSelected
      ? '#1a1a1a'
      : '#888888';

  const borderWidth = isSelected || (isDrawing && drawingFromId === node.id) ? 2 : 1.5;

  return (
    <div
      data-package-id={node.id}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      style={{
        position: 'absolute',
        left: node.pos.x,
        top: node.pos.y,
        width: W,
        height: H,
        cursor: isDrawing ? 'crosshair' : 'move',
        zIndex: depth + 1, // Root packages: 1, children: 2, etc.
      }}
    >
      {/* ── SVG visual overlay (pointerEvents: none — clicks go through to the div) ── */}
      <svg
        style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none', overflow: 'visible' }}
        width={W}
        height={H}
      >
        {/* Tab */}
        <rect
          x={0} y={0}
          width={PACKAGE_TAB_W} height={PACKAGE_TAB_H}
          rx={2}
          fill="#ffffff"
          stroke={borderColor}
          strokeWidth={borderWidth}
        />
        {/* Hide bottom border of tab where it meets body */}
        <rect
          x={borderWidth} y={PACKAGE_TAB_H - 1}
          width={PACKAGE_TAB_W - borderWidth * 2} height={2}
          fill="#ffffff" stroke="none"
        />
        <text
          x={PACKAGE_TAB_W / 2} y={PACKAGE_TAB_H / 2 + 3}
          textAnchor="middle"
          fontFamily="'Courier New', monospace"
          fontSize={8} fill="#666"
        >
          package
        </text>

        {/* Body */}
        <rect
          x={0} y={PACKAGE_TAB_H}
          width={W} height={H - PACKAGE_TAB_H}
          rx={2}
          fill="#ffffff"
          stroke={borderColor}
          strokeWidth={borderWidth}
        />

        {/* Package name */}
        <text
          x={8} y={PACKAGE_TAB_H + 18}
          textAnchor="start"
          fontFamily="'Courier New', monospace"
          fontSize={13} fontWeight="bold"
          fill="#000"
        >
          {node.name}
        </text>

        {/* Separator line below name */}
        {childNodes.length > 0 && (
          <line
            x1={0} y1={PACKAGE_HEADER_H}
            x2={W} y2={PACKAGE_HEADER_H}
            stroke="#ddd" strokeWidth={1}
          />
        )}
      </svg>

      {/* ── Children: positioned absolutely relative to the package div ── */}
      {childNodes.map((child) => {
        if (child.type === 'package') {
          return (
            <PackageNodeRenderer
              key={child.id}
              node={child as PackageNode}
              parentOffset={absolutePos}
              parentBounds={cachedSize}
              depth={depth + 1}
            />
          );
        }
        return (
          <ClassNodeRenderer
            key={child.id}
            node={child as ClassDiagramNode}
            parentOffset={absolutePos}
            parentBounds={cachedSize}
            depth={depth + 1}
          />
        );
      })}
    </div>
  );
}
