# LazyChart Class Diagram DSL Specification

## Overview

The LazyChart DSL (Domain Specific Language) is a text-based syntax for defining UML class diagrams. It supports classes, interfaces, enums, abstract classes, packages, and relationships between them.

## Table of Contents

1. [Node Syntax](#node-syntax)
2. [Node Body](#node-body)
3. [Relations Syntax](#relations-syntax)
4. [Positioning](#positioning)
5. [Complete Examples](#complete-examples)
6. [Validation Rules](#validation-rules)

---

## Node Syntax

### Basic Node Declaration

Nodes are declared with a keyword, optional stereotype, mandatory name, optional position, and a body in braces.

```
<type> [stereotype] <name> @ (x,y) {
  ... body ...
}
```

### Note Syntax

Notes are UML annotations with a distinctive folded corner appearance. They can be standalone or attached to other elements.

Basic syntax:
```
note NoteName @ (x,y) {
  Note text line 1
  Note text line 2
}
```

With attachment to another element:
```
note NoteName @ (x,y) : attaches to ClassName {
  This note is attached to ClassName
}
```

Notes:
- Have a yellow/beige background with a folded corner
- Contain text lines (not attributes or methods)
- Can be attached to other elements using `: attaches to NodeName`
- Display a dashed line connecting to the attached element
- Have higher z-index (render on top of other elements)

### Supported Node Types

| Type | Keyword | Description |
|------|---------|-------------|
| Class | `class` | Standard UML class |
| Interface | `interface` | UML interface (default stereotype: `interface`) |
| Abstract Class | `abstract` | Abstract class (default stereotype: `abstract`) |
| Enum | `enum` | Enumeration with literal values |
| Package | `package` | Container for other nodes |
| Note | `note` | Annotation with folded corner, can attach to other elements |

### Name Requirement

**Node names are mandatory** and must contain at least one non-whitespace character. Names should be valid identifiers (letters, digits, underscores).

Valid:
```
class User { }
interface IRepository { }
```

Invalid (will cause validation error):
```
class { }
interface { }
```

### Stereotype Syntax

Stereotypes are optional and specified in square brackets after the type keyword:

```
class[Service] UserService { }
interface[Repository] UserRepository { }
abstract[Base] BaseEntity { }
```

If no stereotype is provided:
- `interface` nodes get stereotype `"interface"` by default
- `abstract` nodes get stereotype `"abstract"` by default
- `class` and `enum` nodes have `null` stereotype
- `package` nodes don't use stereotypes

### Position Syntax

Positions are optional and specified with `@ (x,y)` after the node name:

```
class User @ (100,50) { }
interface Repo @ (300,100) { }
```

- `x` and `y` are integer coordinates
- If omitted, position defaults to `(0, 0)`
- Positions are absolute for root nodes, relative for packaged nodes

---

## Node Body

### Class, Interface, and Abstract Body

These nodes support attributes and methods:

```
class Example {
  - privateField : FieldType
  # protectedField : FieldType
  ~ packageField : FieldType
  + publicField : FieldType

  - privateMethod(params) : ReturnType
  + publicMethod(param1, param2) : ReturnType
}
```

#### Visibility Modifiers

| Symbol | Meaning |
|--------|---------|
| `+` | Public |
| `-` | Private |
| `#` | Protected |
| `~` | Package/Internal |

#### Attributes

Format: `<visibility> <name> : <type>`

```
+ name : String
- age : Int
# salary : Float
```

#### Methods

Format: `<visibility> <name>(<params>) : <returnType>`

```
+ getName() : String
- calculateTotal(item1, item2) : Float
+ setName(name) : void
```

Parameters are comma-separated and can be space-separated.

### Enum Body

Enums contain only literal values (one per line):

```
enum Status {
  ACTIVE
  INACTIVE
  PENDING
  ARCHIVED
}
```

---

## Relations Syntax

### Basic Syntax

```
SourceNode relationType TargetNode : label [fromCardinality..toCardinality]
```

- `SourceNode` and `TargetNode` are node names (must exist as declared nodes)
- `relationType` is one of the UML relation operators
- `: label` is optional
- `[fromCardinality..toCardinality]` is optional

### Relation Types

| Operator | Name | UML Notation | Description |
|----------|------|--------------|-------------|
| `-->` | Association | Solid line with arrow | Structural relationship between objects |
| `..>` | Dependency | Dashed line with arrow | Uses relationship (temporary) |
| `--\|>` | Inheritance | Solid line with triangle | Extends (generalization) |
| `..\|>` | Implementation | Dashed line with triangle | Implements interface |
| `--*` | Composition | Solid line with filled diamond | "Part of" (strong ownership) |
| `--o` | Aggregation | Solid line with empty diamond | "Has" (weak ownership) |

### Cardinality

Cardinality specifies the multiplicity between objects:

```
User --> Order : places [1..*]
```

Common patterns:
- `0..1` - Zero or one
- `1` - Exactly one
- `0..*` or `*` - Zero or more
- `1..*` - One or more
- `n..m` - Range from n to m

### Examples

```
// Association with label
User --> Order : places

// Inheritance
Student --|> Person

// Implementation
RepositoryImpl ..|> Repository

// Composition with cardinality
Library --* Book : contains [1..*]

// Dependency
Controller ..> Service : uses

// Aggregation
Department --o Company : belongs to [1..1]
```

---

## Positioning

### Absolute vs Relative Coordinates

- **Root nodes**: Use absolute coordinates (position on the canvas)
- **Packaged nodes**: Use relative coordinates (position inside the package)

```
package Domain @ (100,100) {
  class User @ (20,30) { }  // Relative: 20px right, 30px down from package
}
```

In this example, `User` will render at canvas position `(120, 130)`.

### Auto-Layout

If no explicit positions are provided in the DSL, the system applies automatic layout using a tree-based algorithm.

---

## Complete Examples

### Example 1: Basic Class Diagram

```
class User @ (100,50) {
  - id : Int
  - name : String
  + login() : Boolean
  + logout() : void
}

class Order @ (300,50) {
  - total : Float
  - items : List
  + calculateTotal() : Float
}

User --> Order : places [1..*]
```

### Example 2: Inheritance and Interfaces

```
interface IRepository {
  + findById(id) : Entity
  + save(entity) : void
}

class UserRepository {
  + findById(id) : User
  + save(user) : void
}

UserRepository ..|> IRepository

abstract BaseEntity {
  - id : Int
  + getId() : Int
}

class User --|> BaseEntity {
  - name : String
}
```

### Example 3: Package with Nested Nodes

```
package Domain @ (50,50) {
  interface Repository {
    + findAll() : List
  }

  class User {
    - username : String
  }
}

package Infrastructure @ (300,50) {
  class UserRepositoryImpl {
    + findAll() : List
  }
}

Domain.Repository ..|> Infrastructure.UserRepositoryImpl : implements
```

### Example 4: Enum and Composition

```
enum Status {
  ACTIVE
  INACTIVE
  PENDING
}

class User @ (100,50) {
  - status : Status
}

class Order @ (300,50) {
  - status : Status
  --* OrderItem : items [1..*]
}

User --> Order : places
```

### Example 5: Notes

```
class User @ (100,50) {
  - id : Int
  + login() : Boolean
}

note UserNote @ (250,30) : attaches to User {
  This is an important user
  with special privileges
}

note Reminder @ (100,150) {
  Don't forget to implement
  the logout method
}
```

---

## Validation Rules

The DSL validator checks for the following:

### Syntax Errors

1. **Unmatched braces**: Every `{` must have a matching `}`
2. **Missing node names**: Every node declaration must have a name
3. **Invalid relation syntax**: Relations must use valid operators and node names

### Semantic Validation (Post-Parsing)

1. **Node name uniqueness**: Node names should be unique within the diagram
2. **Relation references**: Source and target nodes in relations must exist
3. **Type compatibility**:
   - Packages cannot participate in inheritance/implementation
   - Enums cannot extend or implement
   - Interfaces should only have methods (no attributes)

### Error Severity

- **Error**: Prevents parsing (unmatched braces, missing names)
- **Warning**: Suggests improvements but allows parsing

---

## Backward Compatibility

The DSL maintains backward compatibility with earlier versions:

- Old DSL without explicit positions still works (auto-layout is applied)
- The `classchart { }` wrapper is optional
- Old relation syntax using `-->` for dependency is now `..>` (update recommended)

### Migration Note

If you have existing DSL using `-->` for dependency, consider updating to `..>` for clarity:

```
// Old (still works, but may be ambiguous)
UserService --> UserRepository : uses

// New (recommended)
UserService ..> UserRepository : uses
```

---

## Tips

1. Use meaningful node names that reflect your domain
2. Add positions for precise control over layout
3. Use stereotypes to add UML metadata
4. Always label relations for clarity
5. Group related nodes in packages
6. Validate your DSL before applying to catch errors early
