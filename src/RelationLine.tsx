
import React from 'react';
import type { RelationEdge } from './types';
import { useDiagramStore } from './useDiagramStore';
import { getRectIntersection, getNodeRect } from './utils/geometry';

interface RelationLineProps {
  relation: RelationEdge;
}

export const RelationLine: React.FC<RelationLineProps> = ({ relation }) => {
  const nodes = useDiagramStore((s) => s.nodes);
  const selectedRelationId = useDiagramStore((s) => s.selectedRelationId);
  const selectRelation = useDiagramStore((s) => s.selectRelation);

  const fromNode = nodes.find((n) => n.id === relation.from);
  const toNode = nodes.find((n) => n.id === relation.to);

  if (!fromNode || !toNode) return null;

  const rectFrom = getNodeRect(fromNode);
  const rectTo = getNodeRect(toNode);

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

  const renderMarker = () => {
    const { type } = relation;
    switch (type) {
      case 'association':
      case 'dependency':
        return (
          <path d="M -10 -5 L 0 0 L -10 5" fill="none" stroke="black" strokeWidth="1.5" />
        );
      case 'inheritance':
      case 'implementation':
        return (
          <path d="M -12 -7 L 0 0 L -12 7 Z" fill="white" stroke="black" strokeWidth="1.5" />
        );
      case 'composition':
        return (
          <path d="M -16 0 L -8 -5 L 0 0 L -8 5 Z" fill="black" stroke="black" strokeWidth="1.5" />
        );
      case 'aggregation':
        return (
          <path d="M -16 0 L -8 -5 L 0 0 L -8 5 Z" fill="white" stroke="black" strokeWidth="1.5" />
        );
      default:
        return null;
    }
  };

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
      <g transform={`translate(${p2.x}, ${p2.y}) rotate(${angleDeg})`}>
        {renderMarker()}
      </g>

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
