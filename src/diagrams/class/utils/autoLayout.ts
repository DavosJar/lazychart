import type { DiagramNode, PackageNode, ClassDiagramNode, NoteNode } from '../types';
import { calcWidth, calcHeight, calcPackageSize, calcNoteSize } from '../layout/classLayout';
import { PACKAGE_PADDING, PACKAGE_HEADER_H, PACKAGE_TAB_H } from '../constants';
import type { NodePos } from '../../../shared/types/base';
import type { Rect } from '../../../shared/types/base';
import { nodesOverlap } from '../../../shared/utils/collision';

const MIN_GAP = 50; // Minimum space between nodes
const START_X = 50;
const START_Y = 50;
const MAX_COLUMN_HEIGHT = 600; // Reset column after this height
const CLASS_COLUMN_WIDTH = 250; // Approximate width for class columns
const PACKAGE_COLUMN_WIDTH = 350; // Approximate width for package columns

export interface AutoLayoutResult {
  positions: Map<string, NodePos>;
  packageSizes: Map<string, { w: number; h: number }>;
}

/**
 * Auto-layout algorithm that positions nodes without overlaps.
 * - Root nodes: positioned absolutely on the canvas
 * - Child nodes: positioned relative to parent package
 * - Packages are sized dynamically based on their children
 * - Nodes are arranged left-to-right, top-to-bottom with gaps
 * - Overlap detection prevents visual overlaps
 */
export function autoLayout(
  nodes: DiagramNode[],
  nodeParent: Map<string, string>
): AutoLayoutResult {
  const positions = new Map<string, NodePos>();
  const packageSizes = new Map<string, { w: number; h: number }>();

  // Separate root nodes and children
  const rootNodes = nodes.filter((n) => !nodeParent.has(n.id));

  // Group root nodes: packages first, then classes, then notes
  const rootPackages = rootNodes.filter((n) => n.type === 'package') as PackageNode[];
  const rootClasses = rootNodes.filter((n) => n.type !== 'package' && n.type !== 'note') as ClassDiagramNode[];
  const rootNotes = rootNodes.filter((n) => n.type === 'note') as NoteNode[];

  let currentX = START_X;
  let currentY = START_Y;

  // Position root packages first
  for (const pkg of rootPackages) {
    const size = calcPackageSize(pkg, nodes);
    packageSizes.set(pkg.id, size);

    // Adjust position to avoid overlaps with already-placed nodes
    const adjustedPos = adjustPositionToAvoidOverlap(
      pkg,
      { x: currentX, y: currentY },
      positions,
      nodes,
      MIN_GAP
    );

    positions.set(pkg.id, adjustedPos);

    // Position children inside this package
    positionChildren(pkg, nodes, nodeParent, positions, packageSizes);

    // Update currentY based on adjusted position
    currentY = adjustedPos.y + size.h + MIN_GAP;
    if (currentY > MAX_COLUMN_HEIGHT) {
      currentY = START_Y;
      currentX += PACKAGE_COLUMN_WIDTH;
    }
  }

  // Reset for class column if we have packages
  if (rootPackages.length > 0) {
    currentX += CLASS_COLUMN_WIDTH;
    currentY = START_Y;
  }

  // Position root classes
  for (const classNode of rootClasses) {
    const w = calcWidth(classNode);
    const h = calcHeight(classNode, w);

    // Adjust position to avoid overlaps with already-placed nodes
    const adjustedPos = adjustPositionToAvoidOverlap(
      classNode,
      { x: currentX, y: currentY },
      positions,
      nodes,
      MIN_GAP
    );

    positions.set(classNode.id, adjustedPos);

    currentY = adjustedPos.y + h + MIN_GAP;
    if (currentY > MAX_COLUMN_HEIGHT) {
      currentY = START_Y;
      currentX += CLASS_COLUMN_WIDTH;
    }
  }

  // Position root notes
  for (const noteNode of rootNotes) {
    const { h } = calcNoteSize(noteNode);

    // Adjust position to avoid overlaps with already-placed nodes
    const adjustedPos = adjustPositionToAvoidOverlap(
      noteNode,
      { x: currentX, y: currentY },
      positions,
      nodes,
      MIN_GAP
    );

    positions.set(noteNode.id, adjustedPos);

    currentY = adjustedPos.y + h + MIN_GAP;
    if (currentY > MAX_COLUMN_HEIGHT) {
      currentY = START_Y;
      currentX += CLASS_COLUMN_WIDTH;
    }
  }

  return { positions, packageSizes };
}

/**
 * Position children inside a package relative to the package top-left.
 * Recursively positions nested packages.
 * Uses overlap detection to prevent children from overlapping.
 * IMPORTANT: Stores RELATIVE positions for children (relative to parent package).
 */
function positionChildren(
  pkg: PackageNode,
  allNodes: DiagramNode[],
  nodeParent: Map<string, string>,
  positions: Map<string, NodePos>,
  packageSizes: Map<string, { w: number; h: number }>
): void {
  // Find children from both pkg.children and nodeParent map
  const childIdsFromPkg = pkg.children || [];
  const childIdsFromMap = Array.from(nodeParent.entries())
    .filter(([_, parentId]) => parentId === pkg.id)
    .map(([childId, _]) => childId);

  // Combine and deduplicate
  const allChildIds = [...new Set([...childIdsFromPkg, ...childIdsFromMap])];
  const children = allNodes.filter((n) => allChildIds.includes(n.id));

  if (children.length === 0) return;

  // Get package position (absolute) - needed for overlap detection
  const pkgPos = positions.get(pkg.id);
  if (!pkgPos) {
    console.warn(`Package ${pkg.id} position not found`);
    return;
  }

  // Start below the package header (tab + header area) - relative to package
  let relX = PACKAGE_PADDING;
  let relY = PACKAGE_TAB_H + PACKAGE_HEADER_H + PACKAGE_PADDING;

  // Separate children: packages first, then classes, then notes
  const childPackages = children.filter((n) => n.type === 'package') as PackageNode[];
  const childClasses = children.filter((n) => n.type !== 'package' && n.type !== 'note') as ClassDiagramNode[];
  const childNotes = children.filter((n) => n.type === 'note') as NoteNode[];

  // Position child packages first
  for (const childPkg of childPackages) {
    const size = calcPackageSize(childPkg, allNodes);
    packageSizes.set(childPkg.id, size);

    // Calculate absolute position for overlap detection
    const absoluteProposedPos = { x: pkgPos.x + relX, y: pkgPos.y + relY };

    // Adjust position to avoid overlaps with already-placed nodes (using absolute positions)
    const adjustedAbsolutePos = adjustPositionToAvoidOverlap(
      childPkg,
      absoluteProposedPos,
      positions,
      allNodes,
      MIN_GAP
    );

    // Store RELATIVE position (relative to parent package)
    const relativePos = {
      x: adjustedAbsolutePos.x - pkgPos.x,
      y: adjustedAbsolutePos.y - pkgPos.y,
    };
    positions.set(childPkg.id, relativePos);

    // Recursively position this package's children
    positionChildren(childPkg, allNodes, nodeParent, positions, packageSizes);

    // Update relY based on adjusted position (convert back to relative for next child)
    relY = (adjustedAbsolutePos.y - pkgPos.y) + size.h + MIN_GAP;
  }

  // Position child classes
  for (const childClass of childClasses) {
    const w = calcWidth(childClass);
    const h = calcHeight(childClass, w);

    // Calculate absolute position for overlap detection
    const absoluteProposedPos = { x: pkgPos.x + relX, y: pkgPos.y + relY };

    // Adjust position to avoid overlaps with already-placed nodes (using absolute positions)
    const adjustedAbsolutePos = adjustPositionToAvoidOverlap(
      childClass,
      absoluteProposedPos,
      positions,
      allNodes,
      MIN_GAP
    );

    // Store RELATIVE position (relative to parent package)
    const relativePos = {
      x: adjustedAbsolutePos.x - pkgPos.x,
      y: adjustedAbsolutePos.y - pkgPos.y,
    };
    positions.set(childClass.id, relativePos);

    // Update relY based on adjusted position (convert back to relative for next child)
    relY = (adjustedAbsolutePos.y - pkgPos.y) + h + MIN_GAP;
  }

  // Position child notes
  for (const childNote of childNotes) {
    const { h } = calcNoteSize(childNote);

    // Calculate absolute position for overlap detection
    const absoluteProposedPos = { x: pkgPos.x + relX, y: pkgPos.y + relY };

    // Adjust position to avoid overlaps with already-placed nodes (using absolute positions)
    const adjustedAbsolutePos = adjustPositionToAvoidOverlap(
      childNote,
      absoluteProposedPos,
      positions,
      allNodes,
      MIN_GAP
    );

    // Store RELATIVE position (relative to parent package)
    const relativePos = {
      x: adjustedAbsolutePos.x - pkgPos.x,
      y: adjustedAbsolutePos.y - pkgPos.y,
    };
    positions.set(childNote.id, relativePos);

    // Update relY based on adjusted position (convert back to relative for next child)
    relY = (adjustedAbsolutePos.y - pkgPos.y) + h + MIN_GAP;
  }
}

/**
 * Applies auto-layout positions to nodes.
 * Updates nodes in place with new positions from auto-layout.
 */
export function applyAutoLayout(
  nodes: DiagramNode[],
  nodeParent: Map<string, string>
): DiagramNode[] {
  const { positions } = autoLayout(nodes, nodeParent);

  return nodes.map((node) => {
    const newPos = positions.get(node.id);
    if (newPos) {
      return { ...node, pos: newPos };
    }
    return node;
  });
}

/**
 * Get the bounding box for a node.
 * For packages, uses dynamic size calculation.
 * For notes, uses content-based size calculation.
 */
function getNodeBounds(node: DiagramNode, allNodes: DiagramNode[]): Rect {
  if (node.type === 'package') {
    const pkg = node as PackageNode;
    const { w, h } = calcPackageSize(pkg, allNodes);
    return { x: node.pos.x, y: node.pos.y, w, h };
  }

  if (node.type === 'note') {
    const noteNode = node as NoteNode;
    const { w, h } = calcNoteSize(noteNode);
    return { x: noteNode.pos.x, y: noteNode.pos.y, w, h };
  }

  const classNode = node as ClassDiagramNode;
  const w = calcWidth(classNode);
  const h = calcHeight(classNode, w);
  return { x: classNode.pos.x, y: classNode.pos.y, w, h };
}

/**
 * Check if a proposed position for a node would cause overlap with already-placed nodes.
 * @param node - The node to position
 * @param proposedPos - The proposed position { x, y }
 * @param placedNodes - Map of already-placed node IDs to their positions
 * @param allNodes - All nodes in the diagram
 * @returns true if the proposed position would cause overlap
 */
function wouldOverlap(
  node: DiagramNode,
  proposedPos: { x: number; y: number },
  placedNodes: Map<string, { x: number; y: number }>,
  allNodes: DiagramNode[]
): boolean {
  // Create a temporary node at the proposed position
  const tempNode = { ...node, pos: { x: proposedPos.x, y: proposedPos.y } };

  for (const [placedId, placedPos] of placedNodes) {
    const placedNode = allNodes.find(n => n.id === placedId);
    if (!placedNode) continue;

    const placedWithPos = { ...placedNode, pos: placedPos };
    if (nodesOverlap(tempNode, placedWithPos, (n) => getNodeBounds(n as DiagramNode, allNodes))) {
      return true;
    }
  }

  return false;
}

/**
 * Adjust a proposed position to avoid overlaps with already-placed nodes.
 * Uses a spiral search pattern to find a non-overlapping position.
 * @param node - The node to position
 * @param proposedPos - The initial proposed position
 * @param placedNodes - Map of already-placed node IDs to their positions
 * @param allNodes - All nodes in the diagram
 * @param step - Minimum gap between nodes (default: MIN_GAP)
 * @returns A new position that doesn't overlap with placed nodes
 */
function adjustPositionToAvoidOverlap(
  node: DiagramNode,
  proposedPos: { x: number; y: number },
  placedNodes: Map<string, { x: number; y: number }>,
  allNodes: DiagramNode[],
  step: number = MIN_GAP
): { x: number; y: number } {
  let x = proposedPos.x;
  let y = proposedPos.y;
  const MAX_ATTEMPTS = 100;

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    if (!wouldOverlap(node, { x, y }, placedNodes, allNodes)) {
      return { x, y };
    }

    // Spiral outward: move in a pattern to find free space
    // Pattern: right, down, left, left, up, up, right, right, right, ...
    const direction = Math.floor(Math.sqrt(attempt + 1));
    const segment = direction % 4;

    switch (segment) {
      case 0: // right
        x += step;
        break;
      case 1: // down
        y += step;
        break;
      case 2: // left
        x -= step;
        break;
      case 3: // up
        y -= step;
        break;
    }
  }

  // Give up after MAX_ATTEMPTS and return the original position
  console.warn(`Could not find non-overlapping position for node ${node.id} after ${MAX_ATTEMPTS} attempts`);
  return proposedPos;
}
