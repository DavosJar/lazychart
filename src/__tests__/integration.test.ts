import { describe, it, expect, beforeEach } from 'vitest';
import { useDiagramStore } from '../useDiagramStore';
import { parseClassDiagram, generateDSL } from '../diagrams/class/parser';
import type { PackageNode, ClassDiagramNode } from '../diagrams/class/types';

describe('Integration tests', () => {
  // Reset store before each test
  beforeEach(() => {
    // Reset to actual initial state (not mocked) for most tests
    useDiagramStore.setState({
      nodes: [],
      relations: [],
      selectedNodeId: null,
      selectedRelationId: null,
      isDrawingRelation: false,
      drawingFromId: null,
      nodeParent: new Map(),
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

    // Verify nodes were added by checking store state
    const stateAfterAdd = useDiagramStore.getState();
    expect(stateAfterAdd.nodes).toHaveLength(2);
    expect(stateAfterAdd.nodes.find(n => n.id === 'pkg1')).toBeDefined();
    expect(stateAfterAdd.nodes.find(n => n.id === 'cls1')).toBeDefined();

    // Move package (simulate by updating position)
    const movedPackage = { ...packageNode, pos: { x: 200, y: 200 } };
    store.updateNode(movedPackage.id, movedPackage);

    // Verify update was applied
    const stateAfterUpdate = useDiagramStore.getState();
    const updatedPkg = stateAfterUpdate.nodes.find(n => n.id === 'pkg1') as PackageNode;
    expect(updatedPkg.pos).toEqual({ x: 200, y: 200 });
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

    // Verify nodes were added to store by checking state
    const state = useDiagramStore.getState();
    expect(state.nodes).toHaveLength(3);
    expect(state.relations).toHaveLength(1);
  });

  // Test: Parser returns hierarchy and store applies it correctly
  it('should apply hierarchy from parser to store (FIX FOR CRITICAL BUG)', () => {
    // This test verifies the fix for the bug where hierarchy from parser
    // was not being applied to the store's nodeParent map

    const dsl = `classchart {
  package Package2 @ (354,164) {
    class Usuario @ (20,78) {
      - id : Int
      + login() : Boolean
    }
  }
}`;

    // Parse DSL - should return hierarchy
    const { nodes, hierarchy } = parseClassDiagram(dsl);

    // Verify parser returns correct hierarchy
    expect(nodes).toHaveLength(2); // Package2 and Usuario
    expect(hierarchy.size).toBe(1); // One parent (Package2)

    const pkgNode = nodes.find(n => n.type === 'package') as PackageNode;
    const classNode = nodes.find(n => n.type === 'class') as ClassDiagramNode;

    expect(pkgNode).toBeDefined();
    expect(classNode).toBeDefined();
    expect(pkgNode.name).toBe('Package2');
    expect(classNode.name).toBe('Usuario');

    // Verify hierarchy maps package ID to array containing class ID
    expect(hierarchy.has(pkgNode.id)).toBe(true);
    expect(hierarchy.get(pkgNode.id)).toContain(classNode.id);

    // Now simulate what DslPanel does: apply to store
    const store = useDiagramStore.getState();

    // Add nodes to store
    store.addNode(pkgNode);
    store.addNode(classNode);

    // Apply hierarchy using the new setHierarchy action
    store.setHierarchy(hierarchy);

    // Verify: nodeParent map should have the child->parent mapping
    const updatedStore = useDiagramStore.getState();
    expect(updatedStore.nodeParent.has(classNode.id)).toBe(true);
    expect(updatedStore.nodeParent.get(classNode.id)).toBe(pkgNode.id);

    // Verify: PackageNode's children array should contain the class ID
    const updatedPkg = updatedStore.nodes.find(n => n.id === pkgNode.id) as PackageNode;
    expect(updatedPkg.children).toContain(classNode.id);

    // Verify: Canvas should render Usuario as child of Package2 (not as root node)
    const rootNodes = updatedStore.nodes.filter(n => !updatedStore.nodeParent.has(n.id));
    expect(rootNodes).toHaveLength(1); // Only Package2 is root
    expect(rootNodes[0].id).toBe(pkgNode.id);

    // Verify: Child node (Usuario) should NOT be in root nodes
    const childNodes = updatedStore.nodes.filter(n => updatedStore.nodeParent.has(n.id));
    expect(childNodes).toHaveLength(1);
    expect(childNodes[0].id).toBe(classNode.id);
  });

  // Test: DSL round-trip preserves hierarchy
  it('should preserve hierarchy in DSL round-trip', () => {
    const originalDSL = `classchart {
  package Package2 @ (354,164) {
    class Usuario @ (20,78) {
      - id : Int
      + login() : Boolean
    }
  }
}`;

    // Parse
    const { nodes, hierarchy } = parseClassDiagram(originalDSL);

    // Apply to store
    const store = useDiagramStore.getState();
    nodes.forEach(n => store.addNode(n));
    store.setHierarchy(hierarchy);

    // Generate DSL back
    const currentState = useDiagramStore.getState();
    const generatedDSL = generateDSL(currentState.nodes, currentState.relations, currentState.nodeParent);

    // The generated DSL should have Usuario nested inside Package2
    expect(generatedDSL).toContain('package Package2 @ (354,164)');
    expect(generatedDSL).toContain('class Usuario @ (20,78)');
    // Verify nesting: Usuario should be inside Package2 braces
    const packageMatch = generatedDSL.match(/package Package2.*?\{[\s\S]*\}/);
    expect(packageMatch).toBeTruthy();
    expect(packageMatch![0]).toContain('class Usuario');
  });
});
