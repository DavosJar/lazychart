import React from 'react';
import type { ClassRelationEdge, ClassDiagramNode, DiagramNode } from '../types';
import { useDiagramStore } from '../../../useDiagramStore';
import { getRectIntersection } from '../../../shared/utils/geometry';
import { getClassMarkerPath } from '../utils/markers';
import { calcWidth, calcHeight } from '../layout/classLayout';
import type { Rect } from '../../../shared/types/base';

interface ClassRelationRendererProps {
  relation: ClassRelationEdge;
}

/**
 * Calculates the absolute position of a node on the canvas.
 * If the node is inside a package, adds the package's position to the node's relative position.
 */
function getAbsolutePos(node: DiagramNode, allNodes: DiagramNode[], nodeParent: Map<string, string>): { x: number; y: number } {
  const parentId = nodeParent.get(node.id);
  if (parentId) {
    const parent = allNodes.find((n) => n.id === parentId);
    if (parent) {
      // Recursively get absolute position (supports nested packages)
      const parentAbsPos = getAbsolutePos(parent, allNodes, nodeParent);
      return {
        x: parentAbsPos.x + node.pos.x,
        y: parentAbsPos.y + node.pos.y,
      };
    }
  }
  return { x: node.pos.x, y: node.pos.y };
}

function getNodeRect(node: DiagramNode, allNodes: DiagramNode[], nodeParent: Map<string, string>): Rect {
  const absPos = getAbsolutePos(node, allNodes, nodeParent);

  if (node.type === 'package') {
    // For package, use minimum dimensions (packages in relations are rare)
    return { x: absPos.x, y: absPos.y, w: 200, h: 120 };
  }
  
  const classNode = node as ClassDiagramNode;
  const W = calcWidth(classNode);
  const H = calcHeight(classNode, W);
  return { x: absPos.x, y: absPos.y, w: W, h: H };
}

export const ClassRelationRenderer: React.FC<ClassRelationRendererProps> = ({ relation }) => {
  const nodes = useDiagramStore((s) => s.nodes);
  const selectedRelationId = useDiagramStore((s) => s.selectedRelationId);
  const selectRelation = useDiagramStore((s) => s.selectRelation);
  const nodeParent = useDiagramStore((s) => s.nodeParent);

  const fromNode = nodes.find((n) => n.id === relation.from);
  const toNode = nodes.find((n) => n.id === relation.to);

  if (!fromNode || !toNode) return null;

  const rectFrom = getNodeRect(fromNode, nodes, nodeParent);
  const rectTo = getNodeRect(toNode, nodes, nodeParent);

  const centerFrom = { x: rectFrom.x + rectFrom.w / 2, y: rectFrom.y + rectFrom.h / 2 };
  const centerTo = { x: rectTo.x + rectTo.w / 2, y: rectTo.y + rectTo.h / 2 };

  // Calculate intersections at boundaries
  const p1 = getRectIntersection(centerFrom, centerTo, rectFrom);
  const p2 = getRectIntersection(centerTo, centerFrom, rectTo);

  const isSelected = selectedRelationId === relation.id;

  // Arrowhead and markers definitions
  const isDashed = relation.type === 'dependency' || relation.type === 'implementation';

  // Calculate angle for markers
  const angle = Math.atan2(p2.y - p1.y, p2.x - p1.x);
  const angleDeg = (angle * 180) / Math.PI;

  const markerPath = getClassMarkerPath(relation.type);

  const midX = (p1.x + p2.x) / 2;
  const midY = (p1.y + p2.y) / 2;

  return (
    <g onClick={(e) => { e.stopPropagation(); selectRelation(relation.id); }} style={{ cursor: 'pointer' }}>
      {/* Invisible thick line for easier clicking */}
      <line
        x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y}
        stroke="transparent" strokeWidth="15"
      />
      
      {/* Visual line */}
      <line
        x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y}
        stroke={isSelected ? '#3b82f6' : 'black'}
        strokeWidth={isSelected ? 2 : 1.5}
        strokeDasharray={isDashed ? '5,5' : 'none'}
      />

      {/* Marker at Destination */}
      {markerPath && (
        <g transform={`translate(${p2.x}, ${p2.y}) rotate(${angleDeg})`}>
          <path d={markerPath.d} fill={markerPath.fill} stroke={markerPath.stroke} strokeWidth="1.5" />
        </g>
      )}

      {/* Label */}
      {relation.label && (
        <text
          x={midX} y={midY - 10}
          textAnchor="middle"
          fontSize="10"
          fontFamily="monospace"
          fill="#374151"
          className="select-none"
        >
          {relation.label}
        </text>
      )}

      {/* Cardinalities */}
      {relation.fromCardinality && (
        <text
           x={p1.x + Math.cos(angle) * 25}
           y={p1.y + Math.sin(angle) * 25 + (Math.abs(angleDeg) > 90 ? 10 : -5)}
           fontSize="10" fontFamily="monospace" fill="#6b7280" textAnchor="middle"
        >
          {relation.fromCardinality}
        </text>
      )}
      {relation.toCardinality && (
        <text
           x={p2.x - Math.cos(angle) * 35}
           y={p2.y - Math.sin(angle) * 35 + (Math.abs(angleDeg) > 90 ? 10 : -5)}
           fontSize="10" fontFamily="monospace" fill="#6b7280" textAnchor="middle"
        >
          {relation.toCardinality}
        </text>
      )}
    </g>
  );
};
