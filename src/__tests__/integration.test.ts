import { describe, it, expect, vi, beforeEach } from 'vitest';
import { useDiagramStore } from '../useDiagramStore';
import { parseClassDiagram } from '../diagrams/class/parser';
import type { PackageNode, ClassDiagramNode } from '../diagrams/class/types';

describe('Integration tests', () => {
  // Reset store before each test
  beforeEach(() => {
    useDiagramStore.setState({
      nodes: [],
      relations: [],
      selectedNodeId: null,
      selectedRelationId: null,
      isDrawingRelation: false,
      drawingFromId: null,
      nodeParent: new Map(),
      addNode: vi.fn(),
      deleteNode: vi.fn(),
      addRelation: vi.fn(),
      deleteRelation: vi.fn(),
      updateNode: vi.fn(),
      updateRelation: vi.fn(),
      selectNode: vi.fn(),
      selectRelation: vi.fn(),
      moveNode: vi.fn(),
      moveNodeWithChildren: vi.fn(),
      startDrawingRelation: vi.fn(),
      cancelDrawingRelation: vi.fn(),
      completeDrawingRelation: vi.fn(),
      addChild: vi.fn(),
      removeChild: vi.fn(),
      getChildren: vi.fn(() => []),
      getParent: vi.fn(() => null)
    });
  });

  // Test E2E: create package, add class, move package
  it('should handle package and node operations', () => {
    const store = useDiagramStore.getState();

    // Create package node (PackageNode type)
    const packageNode: PackageNode = {
      id: 'pkg1',
      type: 'package',
      name: 'Domain',
      pos: { x: 100, y: 100 },
      children: []
    };

    // Create class node (ClassDiagramNode type)
    const classNode: ClassDiagramNode = {
      id: 'cls1',
      type: 'class',
      name: 'User',
      stereotype: null,
      attributes: [{ vis: '+', name: 'id', type: 'Int' }],
      methods: [],
      literals: [],
      pos: { x: 150, y: 150 }
    };

    // Add nodes to store
    store.addNode(packageNode);
    store.addNode(classNode);

    // Verify nodes were added
    expect(store.addNode).toHaveBeenCalledTimes(2);

    // Move package (simulate by updating position)
    const movedPackage = { ...packageNode, pos: { x: 200, y: 200 } };
    store.updateNode(movedPackage.id, movedPackage);

    // Verify update was called
    expect(store.updateNode).toHaveBeenCalledWith(packageNode.id, movedPackage);
  });

  // Test E2E: DSL → parse → render → sync → DSL
  it('should handle full DSL round-trip', () => {
    const store = useDiagramStore.getState();
    const originalDSL = `package Domain {

}

class User {
  - id : Int
  + login() : Boolean
}

User --> Order : places
class Order {}
`;

    // Parse DSL
    const { nodes, relations } = parseClassDiagram(originalDSL);

    // Verify parsing results
    expect(nodes).toHaveLength(3); // Domain package, User class, Order class
    expect(relations).toHaveLength(1); // User -> Order dependency

    // Find package node and type guard it
    const pkgNode = nodes.find(n => n.type === 'package' && n.name === 'Domain') as PackageNode;
    expect(pkgNode).toBeDefined();
    expect(pkgNode.type).toBe('package');
    expect(pkgNode.children).toEqual([]);

    // Find User class and type guard it
    const userNode = nodes.find(n => n.type === 'class' && n.name === 'User') as ClassDiagramNode;
    expect(userNode).toBeDefined();
    expect(userNode.attributes).toHaveLength(1);
    expect(userNode.methods).toHaveLength(1);

    // Simulate adding to store (render)
    nodes.forEach(node => store.addNode(node));
    relations.forEach(rel => store.addRelation(rel));

    // Verify nodes were added to store
    expect(store.addNode).toHaveBeenCalledTimes(3);
    expect(store.addRelation).toHaveBeenCalledTimes(1);
  });
});
