import { describe, it, expect } from 'vitest';
import { parseClassDiagram, classNodeToDSL, noteToDSL, validateDSL } from '../diagrams/class/parser';
import type { ClassDiagramNode, PackageNode, NoteNode } from '../diagrams/class/types';

describe('Class diagram parser', () => {
  // Test parsing empty DSL
  it('should parse empty DSL', () => {
    const { nodes, relations } = parseClassDiagram('');
    expect(nodes).toHaveLength(0);
    expect(relations).toHaveLength(0);
  });

  // Test parsing a simple package
  it('should parse a simple package', () => {
    const src = 'package Domain {}';
    const { nodes, relations } = parseClassDiagram(src);

    expect(nodes).toHaveLength(1);
    const pkgNode = nodes[0] as PackageNode;
    expect(pkgNode.type).toBe('package');
    expect(pkgNode.name).toBe('Domain');
    expect(pkgNode.children).toEqual([]);
    expect(pkgNode.pos).toBeDefined();
    expect(relations).toHaveLength(0);
  });

  // Test parsing a package with stereotype
  it('should parse a package with stereotype', () => {
    const src = 'package[layer] Domain {}';
    const { nodes, relations } = parseClassDiagram(src);

    expect(nodes).toHaveLength(1);
    const pkgNode = nodes[0] as PackageNode;
    expect(pkgNode.type).toBe('package');
    expect(pkgNode.name).toBe('Domain');
    expect(pkgNode.children).toEqual([]);
    expect(pkgNode.pos).toBeDefined();
    expect(relations).toHaveLength(0);
  });

  // Test parsing a simple class
  it('should parse a simple class', () => {
    const src = 'class User {}';
    const { nodes, relations } = parseClassDiagram(src);

    expect(nodes).toHaveLength(1);
    const classNode = nodes[0] as ClassDiagramNode;
    expect(classNode.type).toBe('class');
    expect(classNode.name).toBe('User');
    expect(classNode.attributes).toEqual([]);
    expect(classNode.methods).toEqual([]);
    expect(classNode.literals).toEqual([]);
    expect(classNode.stereotype).toBeNull();
    expect(classNode.pos).toBeDefined();
    expect(relations).toHaveLength(0);
  });

  // Test parsing a class with attributes and methods
  it('should parse a class with attributes and methods', () => {
    const src = `class User {
  - id : Int
  + login() : Boolean
}`;
    const { nodes, relations } = parseClassDiagram(src);

    expect(nodes).toHaveLength(1);
    const classNode = nodes[0] as ClassDiagramNode;
    expect(classNode.type).toBe('class');
    expect(classNode.name).toBe('User');
    expect(classNode.attributes).toHaveLength(1);
    expect(classNode.attributes[0]).toMatchObject({ vis: '-', name: 'id', type: 'Int' });
    expect(classNode.methods).toHaveLength(1);
    expect(classNode.methods[0]).toMatchObject({ vis: '+', name: 'login', params: [], return: 'Boolean' });
    expect(classNode.literals).toEqual([]);
    expect(relations).toHaveLength(0);
  });

  // Test parsing an enum
  it('should parse an enum', () => {
    const src = `enum Status {
  ACTIVE
  INACTIVE
}`;
    const { nodes, relations } = parseClassDiagram(src);

    expect(nodes).toHaveLength(1);
    const enumNode = nodes[0] as ClassDiagramNode;
    expect(enumNode.type).toBe('enum');
    expect(enumNode.name).toBe('Status');
    expect(enumNode.literals).toHaveLength(2);
    expect(enumNode.literals[0]).toMatchObject({ name: 'ACTIVE' });
    expect(enumNode.literals[1]).toMatchObject({ name: 'INACTIVE' });
    expect(enumNode.pos).toBeDefined();
    expect(relations).toHaveLength(0);
  });

  // Test parsing an interface
  it('should parse an interface', () => {
    const src = 'interface IService {}';
    const { nodes, relations } = parseClassDiagram(src);

    expect(nodes).toHaveLength(1);
    const interfaceNode = nodes[0] as ClassDiagramNode;
    expect(interfaceNode.type).toBe('interface');
    expect(interfaceNode.name).toBe('IService');
    expect(interfaceNode.attributes).toEqual([]);
    expect(interfaceNode.methods).toEqual([]);
    expect(interfaceNode.literals).toEqual([]);
    expect(interfaceNode.pos).toBeDefined();
    expect(relations).toHaveLength(0);
  });

  // Test parsing an abstract class
  it('should parse an abstract class', () => {
    const src = 'abstract BaseController {}';
    const { nodes, relations } = parseClassDiagram(src);

    expect(nodes).toHaveLength(1);
    const abstractNode = nodes[0] as ClassDiagramNode;
    expect(abstractNode.type).toBe('abstract');
    expect(abstractNode.name).toBe('BaseController');
    expect(abstractNode.attributes).toEqual([]);
    expect(abstractNode.methods).toEqual([]);
    expect(abstractNode.literals).toEqual([]);
    expect(abstractNode.pos).toBeDefined();
    expect(relations).toHaveLength(0);
  });

  // Test parsing multiple nodes
  it('should parse multiple nodes', () => {
    const src = `package Domain {

}

class User {
  - id : Int
}

enum Status {
  ACTIVE
}`;
    const { nodes, relations } = parseClassDiagram(src);

    expect(nodes).toHaveLength(3);

    // Find package
    const pkg = nodes.find(n => n.type === 'package' && n.name === 'Domain') as PackageNode;
    expect(pkg).toBeDefined();
    expect(pkg.type).toBe('package');
    expect(pkg.children).toEqual([]);

    // Find class
    const cls = nodes.find(n => n.type === 'class' && n.name === 'User') as ClassDiagramNode;
    expect(cls).toBeDefined();
    expect(cls.attributes).toHaveLength(1);

    // Find enum
    const enumNode = nodes.find(n => n.type === 'enum' && n.name === 'Status') as ClassDiagramNode;
    expect(enumNode).toBeDefined();
    expect(enumNode.literals).toHaveLength(1);

    expect(relations).toHaveLength(0);
  });

  // Test parsing relations
  it('should parse relations', () => {
    const src = `class User {}
class Order {}

 User --> Order : places
User --|> Person`;
    const { nodes, relations } = parseClassDiagram(src);

    expect(nodes).toHaveLength(2); // User and Order
    expect(relations).toHaveLength(2);

    // Check first relation (association - --> is association in UML)
    expect(relations[0]).toMatchObject({
      type: 'association',
      from: 'User',
      to: 'Order',
      label: 'places'
    });

    // Check second relation (inheritance)
    expect(relations[1]).toMatchObject({
      type: 'inheritance',
      from: 'User',
      to: 'Person'
    });
  });

  // Test parsing composition and aggregation
  it('should parse composition and aggregation relations', () => {
    const src = `class Library {}
class Book {}

Library --* Book : contains
Library --o Book : references`;
    const { relations } = parseClassDiagram(src);

    expect(relations).toHaveLength(2);

    // Check composition
    expect(relations[0]).toMatchObject({
      type: 'composition',
      from: 'Library',
      to: 'Book',
      label: 'contains'
    });

    // Check aggregation
    expect(relations[1]).toMatchObject({
      type: 'aggregation',
      from: 'Library',
      to: 'Book',
      label: 'references'
    });
  });

  // Test parsing with cardinality
  it('should parse relations with cardinality', () => {
    const src = `class Department {}
class Employee {}

Department --* Employee : has [1..*]`;
    const { relations } = parseClassDiagram(src);

    expect(relations).toHaveLength(1);
    expect(relations[0]).toMatchObject({
      type: 'composition',
      from: 'Department',
      to: 'Employee',
      label: 'has',
      fromCardinality: '1',
      toCardinality: '*'
    });
  });

  // Test parsing with stereotypes
  it('should parse nodes with stereotypes', () => {
    const src = `class[entity] User {}
interface[service] IUserService {}
enum[flags] Permission {}`;
    const { nodes } = parseClassDiagram(src);

    expect(nodes).toHaveLength(3);

    const user = nodes.find(n => n.name === 'User') as ClassDiagramNode;
    expect(user?.stereotype).toBe('entity');

    const service = nodes.find(n => n.name === 'IUserService') as ClassDiagramNode;
    expect(service?.stereotype).toBe('service');

    const permission = nodes.find(n => n.name === 'Permission') as ClassDiagramNode;
    expect(permission?.stereotype).toBe('flags');
  });

  // Test parsing package with nested content
  it('should parse package with nested class content', () => {
    const src = `package Domain {
  class User {
    - id : Int
  }
}`;
    const { nodes, relations } = parseClassDiagram(src);

    // Should parse both the package and the class inside
    expect(nodes).toHaveLength(2);

    const pkgNode = nodes.find(n => n.type === 'package') as PackageNode;
    expect(pkgNode).toBeDefined();
    expect(pkgNode.type).toBe('package');
    expect(pkgNode.name).toBe('Domain');
    expect(pkgNode.children).toHaveLength(1);

    const classNode = nodes.find(n => n.type === 'class') as ClassDiagramNode;
    expect(classNode).toBeDefined();
    expect(classNode.type).toBe('class');
    expect(classNode.name).toBe('User');
    expect(classNode.attributes).toHaveLength(1);
    expect(classNode.attributes[0]).toMatchObject({ vis: '-', name: 'id', type: 'Int' });

    // Verify the class is registered as a child of the package
    expect(pkgNode.children).toContain(classNode.id);

    expect(relations).toHaveLength(0);
  });

  // Test parsing with classchart header
  it('should parse DSL with classchart header', () => {
    const src = `classchart {
  class User {
    - id : Int
  }
  package Domain {}
}`;
    const { nodes, relations } = parseClassDiagram(src);

    expect(nodes).toHaveLength(2);
    const userNode = nodes.find(n => n.name === 'User') as ClassDiagramNode;
    expect(userNode).toBeDefined();
    expect(userNode.type).toBe('class');
    expect(userNode.attributes).toHaveLength(1);

    const pkgNode = nodes.find(n => n.name === 'Domain') as PackageNode;
    expect(pkgNode).toBeDefined();
    expect(pkgNode.type).toBe('package');
    expect(relations).toHaveLength(0);
  });

  // Test parsing with @classchart header
  it('should parse DSL with @classchart header', () => {
    const src = `@classchart {
  class User {
    - id : Int
  }
  enum Status {
    ACTIVE
  }
}`;
    const { nodes, relations } = parseClassDiagram(src);

    expect(nodes).toHaveLength(2);
    const userNode = nodes.find(n => n.name === 'User') as ClassDiagramNode;
    expect(userNode).toBeDefined();
    expect(userNode.type).toBe('class');

    const statusNode = nodes.find(n => n.name === 'Status') as ClassDiagramNode;
    expect(statusNode).toBeDefined();
    expect(statusNode.type).toBe('enum');
    expect(statusNode.literals).toHaveLength(1);
    expect(relations).toHaveLength(0);
  });

  // Test backwards compatibility - old syntax without header
  it('should parse old syntax without header (backwards compatibility)', () => {
    const src = `class User {
  - id : Int
  + login() : Boolean
}

enum Status {
  ACTIVE
  INACTIVE
}`;
    const { nodes, relations } = parseClassDiagram(src);

    expect(nodes).toHaveLength(2);
    const userNode = nodes.find(n => n.name === 'User') as ClassDiagramNode;
    expect(userNode).toBeDefined();
    expect(userNode.type).toBe('class');
    expect(userNode.attributes).toHaveLength(1);
    expect(userNode.methods).toHaveLength(1);

    const statusNode = nodes.find(n => n.name === 'Status') as ClassDiagramNode;
    expect(statusNode).toBeDefined();
    expect(statusNode.type).toBe('enum');
    expect(statusNode.literals).toHaveLength(2);
    expect(relations).toHaveLength(0);
  });

  // Test classchart header with relations
  it('should parse classchart header with relations', () => {
    const src = `classchart {
  class User {}
  class Order {}
  
  User --> Order : places
}`;
    const { nodes, relations } = parseClassDiagram(src);

    expect(nodes).toHaveLength(2);
    expect(relations).toHaveLength(1);
    expect(relations[0]).toMatchObject({
      type: 'association',
      from: 'User',
      to: 'Order',
      label: 'places'
    });
  });

  // Test parsing with @ (x,y) coordinates
  it('should parse node with @ (x,y) coordinates', () => {
    const src = `class User @ (100,50) {
  - id : Int
}`;
    const { nodes } = parseClassDiagram(src);

    expect(nodes).toHaveLength(1);
    const userNode = nodes[0] as ClassDiagramNode;
    expect(userNode.type).toBe('class');
    expect(userNode.name).toBe('User');
    expect(userNode.pos).toEqual({ x: 100, y: 50 });
  });

  // Test parsing package with coordinates
  it('should parse package with @ (x,y) coordinates', () => {
    const src = `package Domain @ (200,100) {
  class User {}
}`;
    const { nodes } = parseClassDiagram(src);

    expect(nodes).toHaveLength(2);
    const pkgNode = nodes.find(n => n.type === 'package') as PackageNode;
    expect(pkgNode).toBeDefined();
    expect(pkgNode.pos).toEqual({ x: 200, y: 100 });
  });

  // Test parsing multiple nodes with coordinates
  it('should parse multiple nodes with @ (x,y) coordinates', () => {
    const src = `class User @ (100,50) {}
class Order @ (300,50) {}
enum Status @ (100,200) {
  ACTIVE
  INACTIVE
}`;
    const { nodes } = parseClassDiagram(src);

    expect(nodes).toHaveLength(3);

    const userNode = nodes.find(n => n.name === 'User') as ClassDiagramNode;
    expect(userNode.pos).toEqual({ x: 100, y: 50 });

    const orderNode = nodes.find(n => n.name === 'Order') as ClassDiagramNode;
    expect(orderNode.pos).toEqual({ x: 300, y: 50 });

    const statusNode = nodes.find(n => n.name === 'Status') as ClassDiagramNode;
    expect(statusNode.pos).toEqual({ x: 100, y: 200 });
  });

  // Test DSL export includes @ (x,y) when position is not origin
  it('should export DSL with @ (x,y) for nodes with non-zero position', () => {
    const src = `class User @ (100,50) {
  - id : Int
}`;
    const { nodes } = parseClassDiagram(src);
    const userNode = nodes[0] as ClassDiagramNode;

    const dsl = classNodeToDSL(userNode);
    expect(dsl).toContain('@ (100,50)');
  });

  // Test DSL export omits @ (x,y) when position is origin
  it('should not export @ (x,y) for nodes at origin', () => {
    const src = `class User {
  - id : Int
}`;
    const { nodes } = parseClassDiagram(src);
    const userNode = nodes[0] as ClassDiagramNode;

    const dsl = classNodeToDSL(userNode);
    expect(dsl).not.toContain('@ (');
  });
});

describe('DSL Validation', () => {
  it('should return no errors for valid DSL', () => {
    const src = `class User {
  - id : Int
}

class Order {
  - total : Float
}

User --> Order : places`;
    const errors = validateDSL(src);
    expect(errors).toHaveLength(0);
  });

  it('should detect unmatched braces', () => {
    const src = `class User {
  - id : Int
`;
    const errors = validateDSL(src);
    expect(errors.length).toBeGreaterThan(0);
    expect(errors.some(e => e.message.includes('Unmatched'))).toBe(true);
  });

  it('should detect nodes without names', () => {
    const src = `class {
  - id : Int
}`;
    const errors = validateDSL(src);
    expect(errors.length).toBeGreaterThan(0);
    expect(errors.some(e => e.message.includes('missing a name'))).toBe(true);
  });

  it('should validate relation syntax', () => {
    const src = `class User {}
class Order {}

User --> Order : places [1..*]`;
    const errors = validateDSL(src);
    expect(errors).toHaveLength(0);
  });

  it('should handle all relation types', () => {
     const src = `class A {}
class B {}
interface I {}
enum E {}

A --> B : assoc
A ..> B : depend
A --|> B : inherit
A ..|> I : implement
A --* B : compose
A --o B : aggregate`;
    const errors = validateDSL(src);
    expect(errors).toHaveLength(0);
  });
});

describe('Note node parsing', () => {
  // Test parsing a simple note
  it('should parse a simple note', () => {
    const src = `note MyNote {
  This is a note
  with multiple lines
}`;
    const { nodes, relations } = parseClassDiagram(src);

    expect(nodes).toHaveLength(1);
    const noteNode = nodes[0] as NoteNode;
    expect(noteNode.type).toBe('note');
    expect(noteNode.name).toBe('MyNote');
    expect(noteNode.content).toHaveLength(2);
    expect(noteNode.content[0]).toBe('This is a note');
    expect(noteNode.content[1]).toBe('with multiple lines');
    expect(noteNode.attachedToName).toBeUndefined();
    expect(relations).toHaveLength(0);
  });

  // Test parsing a note with attachment
  it('should parse a note attached to another element', () => {
    const src = `class User {}

note UserNote : attaches to User {
  This is a note about User
}`;
    const { nodes, relations } = parseClassDiagram(src);

    expect(nodes).toHaveLength(2);
    const noteNode = nodes.find(n => n.type === 'note') as NoteNode;
    expect(noteNode).toBeDefined();
    expect(noteNode.type).toBe('note');
    expect(noteNode.name).toBe('UserNote');
    expect(noteNode.attachedToName).toBe('User');
    expect(noteNode.content).toHaveLength(1);
    expect(noteNode.content[0]).toBe('This is a note about User');
    expect(relations).toHaveLength(0);
  });

  // Test parsing a note with position
  it('should parse a note with @ (x,y) coordinates', () => {
    const src = `note MyNote @ (150,100) {
  Note text here
}`;
    const { nodes } = parseClassDiagram(src);

    expect(nodes).toHaveLength(1);
    const noteNode = nodes[0] as NoteNode;
    expect(noteNode.type).toBe('note');
    expect(noteNode.name).toBe('MyNote');
    expect(noteNode.pos).toEqual({ x: 150, y: 100 });
  });

  // Test parsing a note with position and attachment
  it('should parse a note with position and attachment', () => {
    const src = `class User {}

note UserNote @ (200,50) : attaches to User {
  Important note
}`;
    const { nodes } = parseClassDiagram(src);

    expect(nodes).toHaveLength(2);
    const noteNode = nodes.find(n => n.type === 'note') as NoteNode;
    expect(noteNode).toBeDefined();
    expect(noteNode.pos).toEqual({ x: 200, y: 50 });
    expect(noteNode.attachedToName).toBe('User');
  });

  // Test empty note
  it('should parse an empty note', () => {
    const src = `note EmptyNote {}`;
    const { nodes } = parseClassDiagram(src);

    expect(nodes).toHaveLength(1);
    const noteNode = nodes[0] as NoteNode;
    expect(noteNode.type).toBe('note');
    expect(noteNode.name).toBe('EmptyNote');
    expect(noteNode.content).toHaveLength(0);
  });

  // Test note DSL export
  it('should export note to DSL format', () => {
    const note: NoteNode = {
      id: 'n_12345',
      type: 'note',
      name: 'MyNote',
      pos: { x: 100, y: 50 },
      stereotype: null,
      content: ['Line 1', 'Line 2'],
      attachedToName: undefined,
    };

    const dsl = noteToDSL(note);
    expect(dsl).toContain('note MyNote @ (100,50)');
    expect(dsl).toContain('Line 1');
    expect(dsl).toContain('Line 2');
  });

  // Test note DSL export with attachment
  it('should export note with attachment to DSL format', () => {
    const note: NoteNode = {
      id: 'n_12345',
      type: 'note',
      name: 'MyNote',
      pos: { x: 100, y: 50 },
      stereotype: null,
      content: ['Attached note'],
      attachedToName: 'User',
    };

    const dsl = noteToDSL(note);
    expect(dsl).toContain('note MyNote @ (100,50) : attaches to User');
    expect(dsl).toContain('Attached note');
  });

  // Test note DSL export omits position when at origin
  it('should not export @ (x,y) for note at origin', () => {
    const note: NoteNode = {
      id: 'n_12345',
      type: 'note',
      name: 'MyNote',
      pos: { x: 0, y: 0 },
      stereotype: null,
      content: ['Note text'],
      attachedToName: undefined,
    };

    const dsl = noteToDSL(note);
    expect(dsl).not.toContain('@ (');
    expect(dsl).toContain('note MyNote');
  });
});
