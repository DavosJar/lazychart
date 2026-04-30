import type { NoteNode } from '../types';
import { useDiagramStore } from '../../../useDiagramStore';
import { NOTE_MIN_W, NOTE_MIN_H, NOTE_FOLD_SIZE, NOTE_PADDING, NOTE_LINE_HEIGHT } from '../constants';
import { getClassNodeBounds } from '../layout/classLayout';
import { useDragWithCollision } from '../../../shared/hooks/useDragWithCollision';

// Cancel drawing relation function
const cancelDrawing = () => useDiagramStore.getState().cancelDrawingRelation();

// Get absolute position of a node (handles nodes inside packages)
function getAbsolutePos(
  node: { pos: { x: number; y: number }; id?: string; type?: string },
  allNodes: { id: string; pos: { x: number; y: number }; type?: string }[],
  nodeParent: Map<string, string>
): { x: number; y: number } {
  const nodeWithId = node as { id?: string };
  if (nodeWithId.id) {
    const parentId = nodeParent.get(nodeWithId.id);
    if (parentId) {
      const parent = allNodes.find((n) => n.id === parentId);
      if (parent) {
        const parentAbsPos = getAbsolutePos(parent, allNodes, nodeParent);
        return {
          x: parentAbsPos.x + node.pos.x,
          y: parentAbsPos.y + node.pos.y,
        };
      }
    }
  }
  return { x: node.pos.x, y: node.pos.y };
}

// Estimate node dimensions for attachment line calculation
function estimateNodeBounds(node: { type?: string; attributes?: unknown[]; methods?: unknown[]; literals?: unknown[] }) {
  if (node.type === 'package') {
    return { w: 200, h: 120 };
  }
  const attrCount = node.attributes?.length || 0;
  const methCount = node.methods?.length || 0;
  const litCount = node.literals?.length || 0;
  const estH = 40 + Math.max(attrCount, 1) * 20 + Math.max(methCount, 1) * 20 + litCount * 20;
  return { w: 160, h: Math.max(estH, 80) };
}

interface NoteNodeProps {
  node: NoteNode;
  /** If rendered inside a package, the parent package's absolute canvas position */
  parentOffset?: { x: number; y: number };
  /** Depth in the hierarchy for z-index calculation */
  depth?: number;
}

/**
 * Renders a UML Note node with a folded corner.
 * Notes have a distinctive yellow/beige color and can be attached to other elements.
 * Note attachments are rendered as dashed lines WITHOUT arrows (not UML relations).
 */
export function NoteNodeRenderer({ node, depth = 20, parentOffset }: NoteNodeProps) {
  const moveNode = useDiagramStore((s) => s.moveNode);
  const selectedId = useDiagramStore((s) => s.selectedNodeId);
  const isSelected = selectedId === node.id;
  const allNodes = useDiagramStore((s) => s.nodes);
  const nodeParent = useDiagramStore((s) => s.nodeParent);
  const addChild = useDiagramStore((s) => s.addChild);
  const removeChild = useDiagramStore((s) => s.removeChild);
  const getParent = useDiagramStore((s) => s.getParent);
  const selectNode = useDiagramStore((s) => s.selectNode);
  const isDrawing = useDiagramStore((s) => s.isDrawingRelation);

  // Calculate dimensions based on content
  const lineCount = node.content.length;
  const W = Math.max(NOTE_MIN_W, NOTE_PADDING * 2 + 100);
  const textHeight = lineCount * NOTE_LINE_HEIGHT;
  const H = Math.max(NOTE_MIN_H, NOTE_PADDING + textHeight + NOTE_PADDING);

  // Handle collision with packages during drag
  const handleCollisionChange = () => {
    // Visual feedback could be added here
  };

  const handleDragEnd = (_finalPos: { x: number; y: number }, collision: { isInCollision: boolean; containingPackageId: string | null }) => {
    // If dropped inside a package, add as child
    if (collision.isInCollision && collision.containingPackageId) {
      // Remove from old parent if exists
      const oldParentId = getParent(node.id);
      if (oldParentId) {
        removeChild(oldParentId, node.id);
      }
      // Add to new parent
      addChild(collision.containingPackageId, node.id);
    }
  };

  const { onPointerDown: dragPointerDown, onPointerMove, onPointerUp } = useDragWithCollision({
    nodeId: node.id,
    nodePos: node.pos,
    onMove: (pos) => moveNode(node.id, pos),
    onCollisionChange: handleCollisionChange,
    onDragEnd: handleDragEnd,
    allNodes,
    getNodeBounds: (n) => getClassNodeBounds(n, allNodes),
    parentOffset,
  });

  // Wrap onPointerDown to also handle relation drawing
  const onPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (isDrawing) {
      // Notes cannot participate in UML relations
      // Cancel the drawing and show a message
      cancelDrawing();
      alert('Notes cannot have UML relations. Use the "Attached to" field in the sidebar to attach a note to a node.');
      return;
    }
    selectNode(node.id);
    dragPointerDown(e);
  };

  // Find attached node for drawing dashed line
  const attachedNode = node.attachedToName
    ? allNodes.find((n) => n.name === node.attachedToName)
    : null;

  // Calculate attachment line endpoints (in absolute canvas coordinates)
  const noteAbsPos = getAbsolutePos(node, allNodes, nodeParent);
  
  // Line ends at middle-left of attached node (absolute coordinates)
  let lineEndAbsX = 0;
  let lineEndAbsY = 0;  
  
  if (attachedNode) {
    const attachedAbsPos = getAbsolutePos(attachedNode, allNodes, nodeParent);
    const attachedBounds = estimateNodeBounds(attachedNode);
    lineEndAbsX = attachedAbsPos.x;
    lineEndAbsY = attachedAbsPos.y + attachedBounds.h / 2;
  }

  const borderColor = isSelected ? '#000000' : '#333333';
  const borderWidth = isSelected ? 2 : 1;

  // Convert line endpoints to be relative to the note's SVG position
  // (since the line is drawn inside the note's SVG element)
  const lineX1 = W; // Start at right edge of note
  const lineY1 = H / 2; // Middle of note
  const lineX2 = attachedNode ? lineEndAbsX - noteAbsPos.x : 0;
  const lineY2 = attachedNode ? lineEndAbsY - noteAbsPos.y : 0;

  return (
    <svg
      style={{
        position: 'absolute',
        left: node.pos.x,
        top: node.pos.y,
        overflow: 'visible',
        cursor: isDrawing ? 'crosshair' : 'move',
        zIndex: depth, // Notes have higher z-index (they're annotations on top)
      }}
      width={W}
      height={H}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
    >
      {/* Main rectangle - light yellow background */}
      <rect
        x={0}
        y={0}
        width={W}
        height={H}
        fill="#fffacd"
        stroke={borderColor}
        strokeWidth={borderWidth}
      />

      {/* Folded corner - top right */}
      <polygon
        points={`${W - NOTE_FOLD_SIZE},0 ${W},0 ${W},${NOTE_FOLD_SIZE}`}
        fill="#f5f5dc"
        stroke={borderColor}
        strokeWidth={borderWidth}
      />
      {/* Diagonal line for folded corner effect */}
      <line
        x1={W - NOTE_FOLD_SIZE}
        y1={0}
        x2={W}
        y2={NOTE_FOLD_SIZE}
        stroke={borderColor}
        strokeWidth={borderWidth}
      />

      {/* Text content - rendered line by line */}
      {node.content.map((line, i) => (
        <text
          key={`note-text-${i}`}
          x={NOTE_PADDING}
          y={NOTE_PADDING + 12 + i * NOTE_LINE_HEIGHT}
          fontFamily="'Courier New', monospace"
          fontSize={11}
          fill="#333"
        >
          {line}
        </text>
      ))}

      {/* Dashed line to attached node (if any) - UML style: dashed, no arrows */}
      {attachedNode && (
        <line
          x1={lineX1}
          y1={lineY1}
          x2={lineX2}
          y2={lineY2}
          stroke="#666"
          strokeWidth={1}
          strokeDasharray="6,4"
          opacity={0.7}
        />
      )}
    </svg>
  );
}
