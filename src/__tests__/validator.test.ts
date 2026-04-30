import { describe, it, expect } from 'vitest';
import { validateClassDiagram } from '../diagrams/class/validator';
import type { DiagramNode, ClassRelationEdge } from '../diagrams/class/types';

describe('Class diagram validator', () => {
  // Test for valid class diagram
  it('should validate a simple class diagram without errors', () => {
    const nodes: DiagramNode[] = [
      {
        id: 'n1',
        type: 'class',
        name: 'User',
        stereotype: null,
        attributes: [{ vis: '+', name: 'id', type: 'Int' }],
        methods: [{ vis: '+', name: 'login', params: [], return: 'Boolean' }],
        literals: [],
        pos: { x: 0, y: 0 }
      }
    ];

    const relations: ClassRelationEdge[] = [];

    // Should not throw
    expect(() => validateClassDiagram(nodes, relations)).not.toThrow();
  });

  // Test for invalid node missing id
  it('should throw error for node missing id', () => {
    const nodes: DiagramNode[] = [
      {
        id: '',
        type: 'class',
        name: 'User',
        stereotype: null,
        attributes: [],
        methods: [],
        literals: [],
        pos: { x: 0, y: 0 }
      }
    ];

    const relations: ClassRelationEdge[] = [];

    expect(() => validateClassDiagram(nodes, relations)).toThrow('Node must have an id');
  });

  // Test for invalid node missing name
  it('should throw error for node missing name', () => {
    const nodes: DiagramNode[] = [
      {
        id: 'n1',
        type: 'class',
        name: '',
        stereotype: null,
        attributes: [],
        methods: [],
        literals: [],
        pos: { x: 0, y: 0 }
      }
    ];

    const relations: ClassRelationEdge[] = [];

    expect(() => validateClassDiagram(nodes, relations)).toThrow('Node must have a name');
  });

  // Test for invalid node type
  it('should throw error for invalid node type', () => {
    const nodes: DiagramNode[] = [
      {
        id: 'n1',
        type: 'invalid' as any,
        name: 'User',
        stereotype: null,
        attributes: [],
        methods: [],
        literals: [],
        pos: { x: 0, y: 0 }
      }
    ];

    const relations: ClassRelationEdge[] = [];

    expect(() => validateClassDiagram(nodes, relations)).toThrow('Invalid node type: invalid');
  });

  // Test for package with attributes (should fail)
  it('should throw error for package with attributes', () => {
    const nodes: DiagramNode[] = [
      {
        id: 'n1',
        type: 'package',
        name: 'Domain',
        pos: { x: 0, y: 0 },
        children: []
      }
    ];

    const relations: ClassRelationEdge[] = [];

    // Cast to any to simulate invalid package with attributes
    const invalidNode = { ...nodes[0], attributes: [{ vis: '+', name: 'id', type: 'Int' }] } as any;
    expect(() => validateClassDiagram([invalidNode], relations)).toThrow('Package Domain cannot have attributes');
  });

  // Test for package with methods (should fail)
  it('should throw error for package with methods', () => {
    const nodes: DiagramNode[] = [
      {
        id: 'n1',
        type: 'package',
        name: 'Domain',
        pos: { x: 0, y: 0 },
        children: []
      }
    ];

    const relations: ClassRelationEdge[] = [];

    // Cast to any to simulate invalid package with methods
    const invalidNode = { ...nodes[0], methods: [{ vis: '+', name: 'login', params: [], return: 'Boolean' }] } as any;
    expect(() => validateClassDiagram([invalidNode], relations)).toThrow('Package Domain cannot have methods');
  });

  // Test for package with literals (should fail)
  it('should throw error for package with literals', () => {
    const nodes: DiagramNode[] = [
      {
        id: 'n1',
        type: 'package',
        name: 'Domain',
        pos: { x: 0, y: 0 },
        children: []
      }
    ];

    const relations: ClassRelationEdge[] = [];

    // Cast to any to simulate invalid package with literals
    const invalidNode = { ...nodes[0], literals: [{ name: 'VALUE' }] } as any;
    expect(() => validateClassDiagram([invalidNode], relations)).toThrow('Package Domain cannot have literals');
  });

  // Test for valid package (should pass)
  it('should validate a package without errors', () => {
    const nodes: DiagramNode[] = [
      {
        id: 'n1',
        type: 'package',
        name: 'Domain',
        pos: { x: 0, y: 0 },
        children: []
      }
    ];

    const relations: ClassRelationEdge[] = [];

    expect(() => validateClassDiagram(nodes, relations)).not.toThrow();
  });

  // Test for interface with attributes (should fail)
  it('should throw error for interface with attributes', () => {
    const nodes: DiagramNode[] = [
      {
        id: 'n1',
        type: 'interface',
        name: 'IService',
        stereotype: null,
        attributes: [{ vis: '+', name: 'id', type: 'Int' }],
        methods: [],
        literals: [],
        pos: { x: 0, y: 0 }
      }
    ];

    const relations: ClassRelationEdge[] = [];

    expect(() => validateClassDiagram(nodes, relations)).toThrow('Interface IService cannot have attributes, only methods');
  });

  // Test for valid interface (should pass)
  it('should validate an interface without errors', () => {
    const nodes: DiagramNode[] = [
      {
        id: 'n1',
        type: 'interface',
        name: 'IService',
        stereotype: null,
        attributes: [],
        methods: [{ vis: '+', name: 'serve', params: [], return: 'Void' }],
        literals: [],
        pos: { x: 0, y: 0 }
      }
    ];

    const relations: ClassRelationEdge[] = [];

    expect(() => validateClassDiagram(nodes, relations)).not.toThrow();
  });

  // Test for relation referencing non-existent node
  it('should throw error for relation referencing non-existent node', () => {
    const nodes: DiagramNode[] = [
      {
        id: 'n1',
        type: 'class',
        name: 'User',
        stereotype: null,
        attributes: [],
        methods: [],
        literals: [],
        pos: { x: 0, y: 0 }
      }
    ];

    const relations: ClassRelationEdge[] = [
      {
        id: 'r1',
        type: 'association',
        from: 'n1',
        to: 'n2', // Non-existent node
        label: '',
        fromCardinality: '',
        toCardinality: '',
        offset: 0
      }
    ];

    expect(() => validateClassDiagram(nodes, relations)).toThrow('Relation references non-existent node: n2');
  });

  // Test for invalid relation type
  it('should throw error for invalid relation type', () => {
    const nodes: DiagramNode[] = [
      {
        id: 'n1',
        type: 'class',
        name: 'User',
        stereotype: null,
        attributes: [],
        methods: [],
        literals: [],
        pos: { x: 0, y: 0 }
      },
      {
        id: 'n2',
        type: 'class',
        name: 'Order',
        stereotype: null,
        attributes: [],
        methods: [],
        literals: [],
        pos: { x: 0, y: 0 }
      }
    ];

    const relations: ClassRelationEdge[] = [
      {
        id: 'r1',
        type: 'invalid' as any,
        from: 'n1',
        to: 'n2',
        label: '',
        fromCardinality: '',
        toCardinality: '',
        offset: 0
      }
    ];

    expect(() => validateClassDiagram(nodes, relations)).toThrow('Invalid relation type: invalid');
  });

  // Test for package in inheritance (should fail)
  it('should throw error for package in inheritance relationship', () => {
    const nodes: DiagramNode[] = [
      {
        id: 'n1',
        type: 'package',
        name: 'Domain',
        pos: { x: 0, y: 0 },
        children: []
      },
      {
        id: 'n2',
        type: 'class',
        name: 'User',
        stereotype: null,
        attributes: [],
        methods: [],
        literals: [],
        pos: { x: 0, y: 0 }
      }
    ];

    const relations: ClassRelationEdge[] = [
      {
        id: 'r1',
        type: 'inheritance',
        from: 'n1', // Package as parent
        to: 'n2',
        label: '',
        fromCardinality: '',
        toCardinality: '',
        offset: 0
      }
    ];

    expect(() => validateClassDiagram(nodes, relations)).toThrow('Package Domain cannot have inheritance or implementation');
  });

  // Test for package as target of inheritance (should fail)
  it('should throw error for package as target of inheritance', () => {
    const nodes: DiagramNode[] = [
      {
        id: 'n1',
        type: 'class',
        name: 'User',
        stereotype: null,
        attributes: [],
        methods: [],
        literals: [],
        pos: { x: 0, y: 0 }
      },
      {
        id: 'n2',
        type: 'package',
        name: 'Domain',
        pos: { x: 0, y: 0 },
        children: []
      }
    ];

    const relations: ClassRelationEdge[] = [
      {
        id: 'r1',
        type: 'inheritance',
        from: 'n1',
        to: 'n2', // Package as child
        label: '',
        fromCardinality: '',
        toCardinality: '',
        offset: 0
      }
    ];

    expect(() => validateClassDiagram(nodes, relations)).toThrow('Package cannot be a superclass/interface');
  });

  // Test for package as origin of dependency (should fail)
  it('should throw error for package as origin of dependency', () => {
    const nodes: DiagramNode[] = [
      {
        id: 'n1',
        type: 'package',
        name: 'Domain',
        pos: { x: 0, y: 0 },
        children: []
      },
      {
        id: 'n2',
        type: 'class',
        name: 'User',
        stereotype: null,
        attributes: [],
        methods: [],
        literals: [],
        pos: { x: 0, y: 0 }
      }
    ];

    const relations: ClassRelationEdge[] = [
      {
        id: 'r1',
        type: 'dependency',
        from: 'n1', // Package as origin
        to: 'n2',
        label: '',
        fromCardinality: '',
        toCardinality: '',
        offset: 0
      }
    ];

    expect(() => validateClassDiagram(nodes, relations)).toThrow('Package Domain cannot be the origin of a dependency');
  });

  // Test for package as target of dependency (should pass)
  it('should allow package as target of dependency', () => {
    const nodes: DiagramNode[] = [
      {
        id: 'n1',
        type: 'class',
        name: 'User',
        stereotype: null,
        attributes: [],
        methods: [],
        literals: [],
        pos: { x: 0, y: 0 }
      },
      {
        id: 'n2',
        type: 'package',
        name: 'Domain',
        pos: { x: 0, y: 0 },
        children: []
      }
    ];

    const relations: ClassRelationEdge[] = [
      {
        id: 'r1',
        type: 'dependency',
        from: 'n1',
        to: 'n2', // Package as target
        label: '',
        fromCardinality: '',
        toCardinality: '',
        offset: 0
      }
    ];

    expect(() => validateClassDiagram(nodes, relations)).not.toThrow();
  });
});
