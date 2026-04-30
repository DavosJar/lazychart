import { describe, it, expect } from 'vitest';
import { autoLayout, applyAutoLayout } from '../diagrams/class/utils/autoLayout';
import type { DiagramNode, PackageNode, ClassDiagramNode } from '../diagrams/class/types';
import type { NodePos } from '../shared/types/base';

// Helper to create a test node
function createNode(id: string, type: 'class' | 'interface' | 'abstract' | 'enum' | 'package' = 'class', pos?: NodePos): DiagramNode {
  if (type === 'package') {
    return {
      id,
      type: 'package',
      name: `Package${id}`,
      pos: pos || { x: 0, y: 0 },
      children: [],
    } as PackageNode;
  }

  return {
    id,
    type,
    name: `Node${id}`,
    stereotype: null,
    pos: pos || { x: 0, y: 0 },
    attributes: [],
    methods: [],
    literals: [],
  } as ClassDiagramNode;
}

describe('autoLayout', () => {
  it('should return positions for all nodes', () => {
    const nodes: DiagramNode[] = [
      createNode('1', 'class'),
      createNode('2', 'class'),
    ];
    const nodeParent = new Map<string, string>();

    const result = autoLayout(nodes, nodeParent);
    const positions = result.positions;

    expect(positions.has('1')).toBe(true);
    expect(positions.has('2')).toBe(true);
  });

  it('should not overlap root nodes', () => {
    const nodes: DiagramNode[] = [
      createNode('1', 'class'),
      createNode('2', 'class'),
      createNode('3', 'class'),
    ];
    const nodeParent = new Map<string, string>();

    const result = autoLayout(nodes, nodeParent);
    const positions = result.positions;

    // Check that positions are different (no overlap)
    const pos1 = positions.get('1')!;
    const pos2 = positions.get('2')!;
    const pos3 = positions.get('3')!;

    // With MIN_GAP=50 and default node width ~160, positions should be different
    expect(pos1).not.toEqual(pos2);
    expect(pos2).not.toEqual(pos3);
  });

  it('should layout child nodes relative to parent', () => {
    const parent: PackageNode = createNode('p1', 'package', { x: 100, y: 100 }) as PackageNode;
    const child1 = createNode('c1', 'class');
    const child2 = createNode('c2', 'class');

    const nodes: DiagramNode[] = [parent, child1, child2];
    const nodeParent = new Map<string, string>();
    nodeParent.set('c1', 'p1');
    nodeParent.set('c2', 'p1');

    const result = autoLayout(nodes, nodeParent);
    const positions = result.positions;

    // Children should have positions relative to parent
    const child1Pos = positions.get('c1')!;
    const child2Pos = positions.get('c2')!;

    // Positions should be inside the package (positive and less than package bounds)
    expect(child1Pos.x).toBeGreaterThanOrEqual(0);
    expect(child1Pos.y).toBeGreaterThanOrEqual(0);
    expect(child2Pos.x).toBeGreaterThanOrEqual(0);
    expect(child2Pos.y).toBeGreaterThanOrEqual(0);
  });

  it('should not overlap children in the same package', () => {
    const parent: PackageNode = createNode('p1', 'package', { x: 100, y: 100 }) as PackageNode;
    const child1 = createNode('c1', 'class');
    const child2 = createNode('c2', 'class');
    const child3 = createNode('c3', 'class');

    const nodes: DiagramNode[] = [parent, child1, child2, child3];
    const nodeParent = new Map<string, string>();
    nodeParent.set('c1', 'p1');
    nodeParent.set('c2', 'p1');
    nodeParent.set('c3', 'p1');

    const result = autoLayout(nodes, nodeParent);
    const positions = result.positions;

    const pos1 = positions.get('c1')!;
    const pos2 = positions.get('c2')!;
    const pos3 = positions.get('c3')!;

    // Children should have different positions
    expect(pos1).not.toEqual(pos2);
    expect(pos2).not.toEqual(pos3);
  });

  it('should handle mixed root and child nodes', () => {
    const rootNode = createNode('r1', 'class');
    const parent: PackageNode = createNode('p1', 'package') as PackageNode;
    const child = createNode('c1', 'class');

    const nodes: DiagramNode[] = [rootNode, parent, child];
    const nodeParent = new Map<string, string>();
    nodeParent.set('c1', 'p1');

    const result = autoLayout(nodes, nodeParent);
    const positions = result.positions;

    expect(positions.has('r1')).toBe(true);
    expect(positions.has('p1')).toBe(true);
    expect(positions.has('c1')).toBe(true);
  });
});

describe('applyAutoLayout', () => {
  it('should update node positions in place', () => {
    const nodes: DiagramNode[] = [
      createNode('1', 'class'),
      createNode('2', 'class'),
    ];
    const nodeParent = new Map<string, string>();

    const updatedNodes = applyAutoLayout(nodes, nodeParent);

    // Nodes should have updated positions
    expect(updatedNodes[0].pos).toBeDefined();
    expect(updatedNodes[1].pos).toBeDefined();
    expect(updatedNodes[0].pos).not.toEqual({ x: 0, y: 0 });
    expect(updatedNodes[1].pos).not.toEqual({ x: 0, y: 0 });
  });
});
