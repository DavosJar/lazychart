import { describe, it, expect } from 'vitest';
import { getAABB, pointInRect, rectOverlap, findContainingPackage, findOverlappingNodes } from '../shared/utils/collision';
import type { DiagramNodeBase, Rect, Point } from '../shared/types/base';

// Test getAABB()
describe('getAABB', () => {
  it('should return rect with x, y, w, h for basic node', () => {
    const node: DiagramNodeBase = {
      id: 'test1',
      name: 'TestNode',
      pos: { x: 10, y: 20 },
    };

    const rect = getAABB(node);

    expect(rect).toEqual({
      x: 10,
      y: 20,
      w: 100,
      h: 60,
    });
  });

  it('should use custom getNodeBounds function if provided', () => {
    const node: DiagramNodeBase = {
      id: 'test2',
      name: 'TestNode',
      pos: { x: 0, y: 0 },
    };

    const customBounds: Rect = { x: 5, y: 5, w: 200, h: 150 };
    const getNodeBounds = () => customBounds;

    const rect = getAABB(node, getNodeBounds);

    expect(rect).toEqual(customBounds);
  });

  it('should handle node at origin', () => {
    const node: DiagramNodeBase = {
      id: 'test3',
      name: 'TestNode',
      pos: { x: 0, y: 0 },
    };

    const rect = getAABB(node);

    expect(rect.x).toBe(0);
    expect(rect.y).toBe(0);
    expect(rect.w).toBe(100);
    expect(rect.h).toBe(60);
  });
});

// Test pointInRect()
describe('pointInRect', () => {
  const rect: Rect = { x: 10, y: 20, w: 100, h: 80 };

  it('should return true for point inside rect', () => {
    const point: Point = { x: 50, y: 50 };
    expect(pointInRect(point, rect)).toBe(true);
  });

  it('should return true for point on left edge', () => {
    const point: Point = { x: 10, y: 50 };
    expect(pointInRect(point, rect)).toBe(true);
  });

  it('should return true for point on right edge', () => {
    const point: Point = { x: 110, y: 50 };
    expect(pointInRect(point, rect)).toBe(true);
  });

  it('should return true for point on top edge', () => {
    const point: Point = { x: 50, y: 20 };
    expect(pointInRect(point, rect)).toBe(true);
  });

  it('should return true for point on bottom edge', () => {
    const point: Point = { x: 50, y: 100 };
    expect(pointInRect(point, rect)).toBe(true);
  });

  it('should return true for point on top-left corner', () => {
    const point: Point = { x: 10, y: 20 };
    expect(pointInRect(point, rect)).toBe(true);
  });

  it('should return true for point on bottom-right corner', () => {
    const point: Point = { x: 110, y: 100 };
    expect(pointInRect(point, rect)).toBe(true);
  });

  it('should return false for point outside rect (left)', () => {
    const point: Point = { x: 5, y: 50 };
    expect(pointInRect(point, rect)).toBe(false);
  });

  it('should return false for point outside rect (right)', () => {
    const point: Point = { x: 115, y: 50 };
    expect(pointInRect(point, rect)).toBe(false);
  });

  it('should return false for point outside rect (top)', () => {
    const point: Point = { x: 50, y: 15 };
    expect(pointInRect(point, rect)).toBe(false);
  });

  it('should return false for point outside rect (bottom)', () => {
    const point: Point = { x: 50, y: 105 };
    expect(pointInRect(point, rect)).toBe(false);
  });
});

// Test rectOverlap()
describe('rectOverlap', () => {
  it('should return true for overlapping rectangles', () => {
    const rect1: Rect = { x: 0, y: 0, w: 100, h: 100 };
    const rect2: Rect = { x: 50, y: 50, w: 100, h: 100 };

    expect(rectOverlap(rect1, rect2)).toBe(true);
  });

  it('should return true for nested rectangles', () => {
    const rect1: Rect = { x: 0, y: 0, w: 200, h: 200 };
    const rect2: Rect = { x: 50, y: 50, w: 50, h: 50 };

    expect(rectOverlap(rect1, rect2)).toBe(true);
  });

  it('should return true for touching rectangles (edge contact)', () => {
    const rect1: Rect = { x: 0, y: 0, w: 100, h: 100 };
    const rect2: Rect = { x: 100, y: 0, w: 100, h: 100 };

    expect(rectOverlap(rect1, rect2)).toBe(true);
  });

  it('should return false for non-overlapping rectangles (left)', () => {
    const rect1: Rect = { x: 0, y: 0, w: 100, h: 100 };
    const rect2: Rect = { x: 150, y: 0, w: 100, h: 100 };

    expect(rectOverlap(rect1, rect2)).toBe(false);
  });

  it('should return false for non-overlapping rectangles (top)', () => {
    const rect1: Rect = { x: 0, y: 0, w: 100, h: 100 };
    const rect2: Rect = { x: 0, y: 150, w: 100, h: 100 };

    expect(rectOverlap(rect1, rect2)).toBe(false);
  });

  it('should return true for identical rectangles', () => {
    const rect: Rect = { x: 10, y: 20, w: 50, h: 60 };
    expect(rectOverlap(rect, rect)).toBe(true);
  });
});

// Test findContainingPackage()
describe('findContainingPackage', () => {
  it('should find package containing node', () => {
    const packageNode: DiagramNodeBase & { type: string } = {
      id: 'pkg1',
      name: 'Package1',
      pos: { x: 0, y: 0 },
      type: 'package',
    };

    const classNode: DiagramNodeBase = {
      id: 'class1',
      name: 'Class1',
      pos: { x: 50, y: 50 },
    };

    const allNodes = [packageNode, classNode];

    const getNodeBounds = (node: DiagramNodeBase): Rect => {
      if ((node as any).type === 'package') {
        return { x: 0, y: 0, w: 300, h: 300 };
      }
      return { x: node.pos.x, y: node.pos.y, w: 100, h: 60 };
    };

    const result = findContainingPackage(classNode, allNodes, getNodeBounds);

    expect(result).toBe(packageNode);
  });

  it('should return null when node is outside all packages', () => {
    const packageNode: DiagramNodeBase & { type: string } = {
      id: 'pkg1',
      name: 'Package1',
      pos: { x: 0, y: 0 },
      type: 'package',
    };

    const classNode: DiagramNodeBase = {
      id: 'class1',
      name: 'Class1',
      pos: { x: 500, y: 500 },
    };

    const allNodes = [packageNode, classNode];

    const getNodeBounds = (node: DiagramNodeBase): Rect => {
      if ((node as any).type === 'package') {
        return { x: 0, y: 0, w: 300, h: 300 };
      }
      return { x: node.pos.x, y: node.pos.y, w: 100, h: 60 };
    };

    const result = findContainingPackage(classNode, allNodes, getNodeBounds);

    expect(result).toBeNull();
  });

  it('should return correct package when multiple packages exist', () => {
    const pkg1: DiagramNodeBase & { type: string } = {
      id: 'pkg1',
      name: 'Package1',
      pos: { x: 0, y: 0 },
      type: 'package',
    };

    const pkg2: DiagramNodeBase & { type: string } = {
      id: 'pkg2',
      name: 'Package2',
      pos: { x: 400, y: 400 },
      type: 'package',
    };

    const classNode: DiagramNodeBase = {
      id: 'class1',
      name: 'Class1',
      pos: { x: 450, y: 450 },
    };

    const allNodes = [pkg1, pkg2, classNode];

    const getNodeBounds = (node: DiagramNodeBase): Rect => {
      if ((node as any).type === 'package') {
        return {
          x: node.pos.x,
          y: node.pos.y,
          w: 300,
          h: 300,
        };
      }
      return { x: node.pos.x, y: node.pos.y, w: 100, h: 60 };
    };

    const result = findContainingPackage(classNode, allNodes, getNodeBounds);

    expect(result).toBe(pkg2);
  });

  it('should find package containing node using center-point detection', () => {
    const packageNode: DiagramNodeBase & { type: string } = {
      id: 'pkg1',
      name: 'Package1',
      pos: { x: 0, y: 0 },
      type: 'package',
    };

    // Node near the edge but center (55, 35) is inside package (0,0,300,300)
    const classNode: DiagramNodeBase = {
      id: 'class1',
      name: 'Class1',
      pos: { x: 5, y: 5 },
    };

    const allNodes = [packageNode, classNode];

    const getNodeBounds = (node: DiagramNodeBase): Rect => {
      if ((node as any).type === 'package') {
        return { x: 0, y: 0, w: 300, h: 300 };
      }
      return { x: node.pos.x, y: node.pos.y, w: 100, h: 60 };
    };

    const result = findContainingPackage(classNode, allNodes, getNodeBounds);

    // Center-point detection: node center (55, 35) is inside package
    expect(result).toBe(packageNode);
  });

  it('should not return self as containing package', () => {
    const packageNode: DiagramNodeBase & { type: string } = {
      id: 'pkg1',
      name: 'Package1',
      pos: { x: 0, y: 0 },
      type: 'package',
    };

    const allNodes = [packageNode];

    const getNodeBounds = (node: DiagramNodeBase): Rect => {
      if ((node as any).type === 'package') {
        return { x: 0, y: 0, w: 300, h: 300 };
      }
      return { x: node.pos.x, y: node.pos.y, w: 100, h: 60 };
    };

    const result = findContainingPackage(packageNode, allNodes, getNodeBounds);

    expect(result).toBeNull();
  });
});

// Test findOverlappingNodes()
describe('findOverlappingNodes', () => {
  const getNodeBounds = (node: DiagramNodeBase): Rect => {
    return { x: node.pos.x, y: node.pos.y, w: 100, h: 60 };
  };

  it('should return empty array when no nodes overlap', () => {
    const node1: DiagramNodeBase = { id: '1', name: 'Node1', pos: { x: 0, y: 0 } };
    const node2: DiagramNodeBase = { id: '2', name: 'Node2', pos: { x: 200, y: 200 } };
    const node3: DiagramNodeBase = { id: '3', name: 'Node3', pos: { x: 400, y: 400 } };

    const allNodes = [node1, node2, node3];

    const overlapping = findOverlappingNodes(node1, allNodes, getNodeBounds);

    expect(overlapping).toEqual([]);
  });

  it('should find overlapping nodes', () => {
    const node1: DiagramNodeBase = { id: '1', name: 'Node1', pos: { x: 0, y: 0 } };
    const node2: DiagramNodeBase = { id: '2', name: 'Node2', pos: { x: 50, y: 30 } }; // overlaps with node1
    const node3: DiagramNodeBase = { id: '3', name: 'Node3', pos: { x: 400, y: 400 } };

    const allNodes = [node1, node2, node3];

    const overlapping = findOverlappingNodes(node1, allNodes, getNodeBounds);

    expect(overlapping).toHaveLength(1);
    expect(overlapping[0].id).toBe('2');
  });

  it('should exclude self by default', () => {
    const node1: DiagramNodeBase = { id: '1', name: 'Node1', pos: { x: 0, y: 0 } };
    const node2: DiagramNodeBase = { id: '2', name: 'Node2', pos: { x: 50, y: 30 } };

    const allNodes = [node1, node2];

    const overlapping = findOverlappingNodes(node1, allNodes, getNodeBounds);

    // node1 overlaps with node2, but not with itself
    expect(overlapping).toHaveLength(1);
    expect(overlapping[0].id).toBe('2');
  });

  it('should include self when excludeSelf is false', () => {
    const node1: DiagramNodeBase = { id: '1', name: 'Node1', pos: { x: 0, y: 0 } };

    const allNodes = [node1];

    const overlapping = findOverlappingNodes(node1, allNodes, getNodeBounds, false);

    // With excludeSelf=false, node1 overlaps with itself
    expect(overlapping).toHaveLength(1);
    expect(overlapping[0].id).toBe('1');
  });

  it('should find multiple overlapping nodes', () => {
    const node1: DiagramNodeBase = { id: '1', name: 'Node1', pos: { x: 0, y: 0 } };
    const node2: DiagramNodeBase = { id: '2', name: 'Node2', pos: { x: 50, y: 30 } }; // overlaps
    const node3: DiagramNodeBase = { id: '3', name: 'Node3', pos: { x: 30, y: 40 } }; // overlaps
    const node4: DiagramNodeBase = { id: '4', name: 'Node4', pos: { x: 500, y: 500 } }; // doesn't overlap

    const allNodes = [node1, node2, node3, node4];

    const overlapping = findOverlappingNodes(node1, allNodes, getNodeBounds);

    expect(overlapping).toHaveLength(2);
    expect(overlapping.map(n => n.id).sort()).toEqual(['2', '3']);
  });
});
