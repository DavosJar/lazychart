# Arquitectura de Lazychart

**Última actualización:** Abril 2026

---

## 1. Visión General

### ¿Qué es Lazychart?

Lazychart es un **editor visual de diagramas UML basado en DSL** (Domain Specific Language). Te permite crear diagramas escribiendo código de alto nivel, sin tener que hacer drag-and-drop tedioso. Es un puente entre la rapidez de escribir código y la claridad de ver diagramas renderizados en tiempo real.

**Diferencia con Drawio/Miro:** No ofrecemos cien opciones de layout o propiedades. Cada tipo de diagrama tiene **reglas claras sobre qué elementos son válidos**, y el renderizado es automático y consistente.

### Por qué Multi-Diagrama

Un solo editor que solo soportara Class Diagrams sería limitado. Desde el día uno, la arquitectura está diseñada para soportar múltiples tipos de diagramas (Sequence, Use Case, State, etc.) sin que sus reglas específicas se contaminen unas a otras.

Cada tipo de diagrama:
- Soporta tipos de nodos distintos
- Soporta tipos de relaciones distintos
- Tiene su propio layout y renderizado
- Valida sus propias reglas

### Principios de Diseño

1. **Segregación estricta**: El código de Class Diagram no sabe nada de Sequence Diagram. Las reglas de uno no aplican al otro.

2. **Validación temprana**: Si intentas agregar un nodo inválido, lo sabes al parsear el DSL, no cuando intentas renderizar.

3. **Sin opciones sobrecargadas**: No hay 15 formas de layoutear un class diagram. Hay UNA forma clara que siempre funciona.

4. **Extensibilidad consciente**: Agregar un nuevo tipo de diagrama requiere estar consciente de qué necesitas implementar. No hay sorpresas ocultas.

---

## 2. Arquitectura de Capas

```
┌─────────────────────────────────────────────────────────────┐
│ Layer 2: Global (orquestación)                              │
│ App.tsx, Canvas.tsx, DslPanel.tsx, useDiagramStore          │
│ (DSL → Parser → Store → Renderer)                           │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│ Layer 1: Diagram-Specific (aislado)                         │
│ src/diagrams/class/                                         │
│ src/diagrams/sequence/ (futuro)                             │
│ src/diagrams/usecase/ (futuro)                              │
│ src/diagrams/state/ (futuro)                                │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│ Layer 0: Shared (agnóstico)                                 │
│ src/shared/                                                 │
│ - types.ts (interfaces genéricas)                           │
│ - parser.ts (DSL parsing)                                   │
│ - geometry.ts (cálculos de layout)                          │
│ - validation.ts (reglas transversales)                      │
└─────────────────────────────────────────────────────────────┘
```

### Layer 0: Shared

Código que **no sabe de tipos de diagrama específicos**. Solo tipos base, utilidades comunes.

- `types.ts`: Interfaces genéricas (`DiagramNode`, `RelationEdge`)
- `parser.ts`: Parse de DSL agnóstico (extraer sintaxis, sin validación de diagrama-específica)
- `geometry.ts`: Cálculos geométricos (distancia, midpoint, etc.)
- `validation.ts`: Reglas compartidas (ej: IDs únicos, referencias válidas)

### Layer 1: Diagram-Specific

Cada tipo de diagrama vive en su carpeta. Contiene:
- **Tipos específicos**: Qué campos tiene un nodo de este tipo
- **Parser específico**: Cómo interpretar la sintaxis DSL de este diagrama
- **Validador específico**: Qué nodos y relaciones son válidas aquí
- **Renderer específico**: Cómo dibuja este diagrama

**Ejemplo (Class Diagram):**
```
src/diagrams/class/
├── types.ts              # ClassNode, ClassRelation
├── parser.ts             # Cómo parsear "class User { ... }"
├── validator.ts          # Validar que solo existan estos tipos de nodos
├── renderer/
│   ├── ClassNodeRender.tsx   # Dibuja un class node
│   └── ClassRelationRender.tsx
└── layout/
    └── classLayout.ts    # Cálculo de width/height de class boxes
```

### Layer 2: Global

Orquestación. No conoce detalles de diagrama-específico, pero entiende el flujo general:

1. **DSL Panel**: Usuario escribe código
2. **Parser Global**: Detecta tipo de diagrama
3. **Delegate a Parser Específico**: Llama al parser de ese tipo
4. **Validación**: Aplica reglas del tipo
5. **Store**: Almacena nodos y relaciones (tipadas)
6. **Renderer**: Renderiza usando componentes específicos

---

## 3. Segregación por Tipo de Diagrama

Cada diagrama soporta elementos específicos. **La tabla siguiente es normativa**: si no aparece aquí, no es válido en ese diagrama.

### 3.1 Class Diagram

**Propósito:** Modelar estructura estática de clases, interfaces, enums y sus relaciones.

**Nodos soportados:**

| Tipo | Sintaxis | Propiedades | Descripción |
|------|----------|-------------|-------------|
| `class` | `class Nombre { ... }` | name, attributes, methods, stereotype | Clase concreta |
| `interface` | `interface Nombre { ... }` | name, methods, stereotype | No tiene atributos |
| `abstract` | `abstract Nombre { ... }` | name, attributes, methods, stereotype | Clase abstracta |
| `enum` | `enum Nombre { A, B, C }` | name, literals | Solo valores enum |

**Relaciones soportadas:**

| Tipo | Símbolo | Significado | Válido entre |
|------|---------|-------------|---------------|
| `association` | `->` | Asociación simple | Cualquier nodo |
| `dependency` | `-->` | Uno depende del otro | Cualquier nodo |
| `inheritance` | `--|>` | Herencia | class → class, abstract → abstract |
| `implementation` | `..\|>` | Interface implementation | Cualquier nodo → interface |
| `composition` | `--*` | Contiene fuertemente | Cualquier nodo |
| `aggregation` | `--o` | Contiene débilmente | Cualquier nodo |

**Propiedades de nodo relevantes:**

| Propiedad | Relevante en | Descripción |
|-----------|--------------|-------------|
| `name` | Todos | Identificador único en diagrama |
| `type` | Todos | class, interface, abstract, enum |
| `stereotype` | Todos | Anotación UML (ej: `<<Entity>>`) |
| `attributes` | class, abstract, interface | Campos: visibilidad, nombre, tipo |
| `methods` | class, abstract, interface | Métodos: visibilidad, nombre, parámetros, retorno |
| `literals` | enum | Valores enum |
| `pos` | Todos | Posición X,Y en canvas (no editable por DSL) |

**Ejemplo DSL válido:**

```
class User {
  - id : Int
  - email : String
  + login(password: String) : Boolean
  + logout() : Void
}

interface Repository {
  + save() : Void
  + findById(id: Int) : User
}

abstract Entity {
  - createdAt : DateTime
  + validate() : Boolean
}

enum Status {
  ACTIVE
  INACTIVE
  SUSPENDED
}

User --|> Entity : inherits
User --> Repository : uses
Repository --* User : stores
```

---

### 3.2 Sequence Diagram

**Estado:** Planeado. Aquí va la especificación futura.

**Propósito:** Modelar interacciones entre actores a lo largo del tiempo.

**Nodos soportados:**

| Tipo | Sintaxis | Propiedades | Descripción |
|------|----------|-------------|-------------|
| `actor` | `actor User` | name | Participante externo |
| `object` | `object System` | name | Participante interno |

**Relaciones (Mensajes):**

| Tipo | Símbolo | Significado |
|------|---------|-------------|
| `message` | `->` | Mensaje sincrónico |
| `async_message` | `-->` | Mensaje asincrónico |
| `return` | `<--` | Valor retornado |

**Validaciones:**
- No se permite herencia (`--|>`) en Sequence Diagrams
- No se permite agregación (`--o`) en Sequence Diagrams
- Solo `actor` y `object` como nodos

---

### 3.3 Use Case Diagram

**Estado:** Planeado.

**Propósito:** Modelar funcionalidades del sistema desde la perspectiva del usuario.

**Nodos soportados:**

| Tipo | Sintaxis | Propiedades | Descripción |
|------|----------|-------------|-------------|
| `actor` | `actor User` | name | Usuario/agente externo |
| `usecase` | `usecase Login` | name | Funcionalidad |
| `system` | `system "Bank System"` | name | Límite del sistema |

**Relaciones:**

| Tipo | Símbolo | Significado |
|------|---------|-------------|
| `association` | `->` | Actor usa un Use Case |
| `include` | `..include..>` | UC A incluye UC B |
| `extend` | `..extend..>` | UC A extiende UC B |

**Validaciones:**
- No se permite `class`, `interface`, `abstract`, `enum`
- `actor` no puede heredar de `usecase`
- Solo `actor` y `usecase` pueden asociarse

---

### 3.4 State Diagram

**Estado:** Planeado.

**Propósito:** Modelar máquinas de estados.

**Nodos soportados:**

| Tipo | Sintaxis | Propiedades | Descripción |
|------|----------|-------------|-------------|
| `state` | `state Active` | name | Un estado |
| `initial` | `initial` | (ninguna) | Estado inicial |
| `final` | `final` | (ninguna) | Estado final |

**Relaciones (Transiciones):**

| Tipo | Símbolo | Significado |
|------|---------|-------------|
| `transition` | `->` | Transición entre estados |

**Validaciones:**
- Solo un nodo `initial`
- Un nodo `initial` nunca tiene relaciones entrantes
- Un nodo `final` nunca tiene relaciones salientes

---

### 3.5 Future Diagrams

Reservado para: Activity, Component, Deployment, Package, etc.

---

## 4. Sistema de Validación

### 4.1 ¿Cómo se valida?

La validación ocurre en **dos momentos**:

1. **Parse time**: Cuando el usuario pega código DSL y hace "run"
2. **Store time**: Cuando el store recibe nodos/relaciones para almacenar

### 4.2 Flujo de validación

```
User escribe DSL
        ↓
DslPanel.tsx llama a dslToNodes()
        ↓
dslToNodes() llamaría a parser global (futuro)
        ↓
Parser global detecta tipo de diagrama
        ↓
Llama parser específico (ej: classParser.parse())
        ↓
classParser retorna { nodes[], relations[] } o throw
        ↓
Se valida contra reglas de class diagram
        ↓
Si OK: addNode() → useDiagramStore
Si ERROR: muestra mensaje de error en UI
```

### 4.3 Ejemplos de validación rechazada

#### ❌ Intento 1: Actor en Class Diagram

```dsl
class User { }
actor Manager { }  // ERROR: actor no es válido en class diagram
```

**Qué pasa:**
- El parser de class diagram ve la palabra `actor`
- No encaja con la sintaxis `class | interface | abstract | enum`
- Lanza error: "Actor is not a valid node type in Class Diagram"

#### ❌ Intento 2: Method en Use Case Diagram

```dsl
actor User
usecase Login {
  + authenticate() : Boolean  // ERROR: methods no existen en usecase
}
```

**Qué pasa:**
- El parser de use case ve `Login { ... }`
- Intenta parsear el contenido como un use case
- Ve `+` seguido de `()`, que es sintaxis de method
- Lanza error: "Methods are not supported in Use Cases"

#### ❌ Intento 3: Herencia inválida

```dsl
class User { }
enum Status { ACTIVE, INACTIVE }
User --|> Status  // ERROR: enum no puede ser superclase
```

**Qué pasa:**
- El parser de class diagram crea ambos nodos OK
- Ve la relación `User --|> Status`
- Valida: ¿es `inheritance` válida entre class y enum?
- No está en la tabla de relaciones válidas
- Lanza error: "Inheritance from enum is not allowed"

#### ✅ Intento 4: Herencia válida

```dsl
abstract Entity { }
class User { }
User --|> Entity  // OK: class hereda de abstract
```

**Qué pasa:**
- Ambos nodos son válidos
- Relación `inheritance` está permitida entre class y abstract
- Se acepta

---

## 5. Layout por Tipo

Cada diagrama tiene **un layout específico, no configurable**.

### 5.1 Class Diagram Layout

**Cálculo automático de tamaño:**

```
┌─ Header (48px) ──────────────────┐
│  <<stereotype>> (si existe)       │  9px, italic
│  ClassName (bold)                 │  13px, bold
├───────────────────────────────────┤  separator line
│  - attr1 : Type                   │  11px, monospace
│  + attr2 : String                 │  19px height per row
│                                   │
├───────────────────────────────────┤  separator line
│  + method1() : Boolean            │  11px, monospace
│  - method2(x: Int) : Void         │  19px height per row
└───────────────────────────────────┘

Min width: 160px
Height: Header + attrRows + methodRows + separators + padding
```

**Secciones:**
- Interface: sin attributes section (omitir separator)
- Enum: solo literals, sin attributes/methods
- Abstract: igual a class pero nombre en italic

### 5.2 Sequence Diagram Layout

**Eje vertical de tiempo:**

```
     Actor1          Object2          Actor3
      │               │                │
      │               │                │
      ├──────────────→ │                │  Message 1
      │               │                │
      │ ←──────────── │                │  Return
      │               │                │
      │               ├───────────────→ │  Message 2
      │               │                │
      └──────────────────────────────→ │  Message 3
      │               │                │
```

- **Lifelines** (líneas verticales): Un participante
- **Messages** (flechas): Interacciones
- Altura ajustada dinámicamente según cantidad de mensajes

### 5.3 Use Case Diagram Layout

```
      ┌──────────────────────────────┐
      │     << System >>             │
      │       Banking System         │
      │                              │
      │    ┌─────────────────┐       │
      │    │  Transfer Money │       │
      │    └─────────────────┘       │
      │    ┌─────────────────┐       │
      │    │  View Balance   │       │
      │    └─────────────────┘       │
      │                              │
      └──────────────────────────────┘
           ↓              ↑
       (o User o)    (o Admin o)
     Actor stickman
```

- **Actor**: Dibujo estilizado (stickman / círculo)
- **Use Case**: Óvalo
- **System**: Rectángulo límite
- Layout: Spring-based o grid (TBD)

### 5.4 Sin Sobrecarga

**NO hacemos:**
- ❌ "Quiero que el class diagram sea horizontal en lugar de vertical"
- ❌ "Quiero fuentes más grandes"
- ❌ "Quiero colores personalizados"

**Hacemos:**
- ✅ Un layout limpio que siempre funciona
- ✅ Consistencia visual
- ✅ DSL simple sin opciones

---

## 6. Estructura de Carpetas

```
lazychart/
├── src/
│   ├── shared/                 # Layer 0: agnóstico
│   │   ├── types.ts           # Interfaces genéricas
│   │   ├── parser.ts          # Parser base/dispatcher
│   │   ├── geometry.ts        # Cálculos geométricos
│   │   └── validation.ts      # Reglas genéricas
│   │
│   ├── diagrams/               # Layer 1: diagram-specific
│   │   └── class/
│   │       ├── types.ts        # ClassNode, ClassRelation (extends base)
│   │       ├── parser.ts       # classParser.parse(dsl) → ClassDiagram
│   │       ├── validator.ts    # validateClassDiagram()
│   │       ├── layout/
│   │       │   └── classLayout.ts # calcWidth, calcHeight
│   │       └── components/     # React components
│   │           ├── ClassNodeRenderer.tsx
│   │           └── ClassRelationRenderer.tsx
│   │   ├── sequence/ (futuro)
│   │   ├── usecase/  (futuro)
│   │   └── state/    (futuro)
│   │
│   ├── App.tsx                 # Layer 2: orquestación
│   ├── Canvas.tsx              # Renderizado genérico
│   ├── DslPanel.tsx            # Editor DSL + dispatcher
│   ├── useDiagramStore.ts      # Zustand store
│   ├── types.ts                # Types genéricos (viejo, migrar a shared/)
│   ├── utils/
│   │   └── geometry.ts         # (viejo, migrar a shared/)
│   └── components/
│       ├── Sidebar.tsx         # Propiedades del nodo/relación seleccionada
│       ├── Palette.tsx         # Selector de tipo de diagrama (futuro)
│       ├── ChatBox.tsx         # AI assistant (futuro)
│       └── RelationLine.tsx    # Renderiza relaciones (genérico)
│
├── ARCHITECTURE.md            # Este archivo
├── README.md                  # Setup y quick start
└── package.json
```

### Responsabilidades por carpeta

| Carpeta | Responsabilidad | Cambia cuando |
|---------|-----------------|--------------|
| `shared/` | Tipos base, parsers agnósticos, geometría | Necesitas una nueva utilidad genérica |
| `diagrams/[type]/` | Todo lo específico de un diagrama | Agregás o modificás un tipo de diagrama |
| `App.tsx`, `Canvas.tsx` | Orquestación y UI global | Cambias el flujo general o layout de la app |
| `DslPanel.tsx` | Editor DSL + dispatcher | Modificás cómo se parsea o se elige tipo de diagrama |

---

## 7. Flujo de Datos: DSL → Parser → Store → Renderer

### 7.1 Viaje completo de un diagrama

```
┌────────────────────────────────────────────────────────────────┐
│ 1. Usuario escribe en DSL Panel                                │
│                                                                 │
│    class User {                                                │
│      - id : Int                                                │
│    }                                                            │
│    User -> Order : creates                                     │
└────────────────────────────────────────────────────────────────┘
                            ↓
┌────────────────────────────────────────────────────────────────┐
│ 2. Usuario hace clic en "▶ run" (Ctrl+Enter)                   │
│    DslPanel.apply() se ejecuta                                 │
└────────────────────────────────────────────────────────────────┘
                            ↓
┌────────────────────────────────────────────────────────────────┐
│ 3. Parser detecta tipo de diagrama                             │
│                                                                 │
│    (Futuro: detectDiagramType(dsl) → "class")                 │
│    (Ahora: asumimos "class")                                   │
└────────────────────────────────────────────────────────────────┘
                            ↓
┌────────────────────────────────────────────────────────────────┐
│ 4. Llama parser específico                                     │
│                                                                 │
│    classParser.parse(dsl)                                      │
│    ↳ Parsea "class User { ... }" → ClassNode                  │
│    ↳ Parsea "User -> Order" → ClassRelation                   │
│    ↳ Valida reglas de class diagram                           │
│    ↳ Retorna { nodes[], relations[] } o throw                 │
└────────────────────────────────────────────────────────────────┘
                            ↓
┌────────────────────────────────────────────────────────────────┐
│ 5. Store (useDiagramStore)                                     │
│                                                                 │
│    for each node:                                              │
│      - Calcula width/height (classLayout.calcWidth)           │
│      - Asigna posición en grid                                 │
│      - addNode() → Zustand                                     │
│                                                                 │
│    for each relation:                                          │
│      - addRelation() → Zustand                                 │
└────────────────────────────────────────────────────────────────┘
                            ↓
┌────────────────────────────────────────────────────────────────┐
│ 6. Renderer (Canvas.tsx)                                       │
│                                                                 │
│    Canvas lee nodes/relations del store                        │
│    ↳ Para cada node: <ClassNodeRenderer node={n} />          │
│    ↳ Para cada relation: <RelationLineRenderer rel={r} />    │
│                                                                 │
│    SVG se dibuja automáticamente en el canvas                 │
└────────────────────────────────────────────────────────────────┘
                            ↓
┌────────────────────────────────────────────────────────────────┐
│ 7. Usuario ve diagrama renderizado                             │
│                                                                 │
│    ┌─────────────┐     ┌────────────┐                         │
│    │ User        │────→│ Order      │                         │
│    │ - id : Int  │     │            │                         │
│    └─────────────┘     └────────────┘                         │
└────────────────────────────────────────────────────────────────┘
```

### 7.2 En código (pseudocódigo)

```typescript
// DslPanel.tsx
function apply() {
  // 3 & 4: Detect + Parse
  const diagramType = detectDiagramType(dsl);  // → "class"
  const parser = getParser(diagramType);       // → classParser
  
  const { nodes, relations } = parser.parse(dsl);
  // Puede throw si la validación falla
  
  // 5: Store
  clearStore();
  for (const node of nodes) {
    const layout = getLayout(diagramType);
    const { w, h } = layout.calc(node);
    node.pos = assignGridPosition(node);
    addNode(node);
  }
  
  for (const rel of relations) {
    addRelation(rel);
  }
}

// Canvas.tsx
function Canvas() {
  const nodes = useDiagramStore(s => s.nodes);
  const relations = useDiagramStore(s => s.relations);
  
  // 6 & 7: Renderer
  return (
    <svg>
      {relations.map(r => <RelationLineRenderer key={r.id} rel={r} />)}
      {nodes.map(n => <ClassNodeRenderer key={n.id} node={n} />)}
    </svg>
  );
}
```

### 7.3 Bidireccionalidad

El flujo **también es reversible**:

- **Canvas → DSL**: Usuario modifica nodos en el canvas (drag, editar propiedades)
- **Sync**: Botón "↓ sync" sincroniza canvas al DSL

```
Canvas (user edits node)
  ↓
useDiagramStore.updateNode(id, changes)
  ↓
DslPanel: "↓ sync" disponible
  ↓
nodeToDSL(node) + relationToDSL(rel)
  ↓
DSL Panel actualiza su textarea
```

---

## 8. Extensibilidad

### 8.1 Checklist: Agregar un nuevo tipo de diagrama

Si alguien quiere agregar **State Diagram**, debe:

**1. Crear carpeta y tipos:**
```
src/diagrams/state/
├── types.ts
├── parser.ts
├── validator.ts
├── layout/
│   └── stateLayout.ts
└── components/
    ├── StateNodeRenderer.tsx
    └── StateRelationRenderer.tsx
```

**2. En `types.ts`, definir:**
```typescript
export interface StateNode extends BaseNode {
  type: 'state' | 'initial' | 'final';
  // (sin attributes, methods, literals — no aplican)
}

export interface StateRelation extends BaseRelation {
  type: 'transition';
  // (solo transition, sin inheritance, composition, etc.)
  triggerEvent?: string;
  guard?: string;
  action?: string;
}
```

**3. En `parser.ts`, implementar:**
```typescript
export function parseStateDiagram(dsl: string): {
  nodes: StateNode[];
  relations: StateRelation[];
} {
  // Parsea sintaxis state-específica
  // state Active -> Inactive : on_logout
}
```

**4. En `validator.ts`, validar:**
```typescript
export function validateStateDiagram(nodes: StateNode[], relations: StateRelation[]) {
  // ✓ Máximo un nodo "initial"
  // ✓ "initial" nunca tiene relaciones entrantes
  // ✓ "final" nunca tiene relaciones salientes
  // ✓ No hay métodos, atributos, etc.
}
```

**5. En `components/`, renderizar:**
```typescript
export function StateNodeRenderer({ node }: { node: StateNode }) {
  if (node.type === 'initial') return <circle r="8" />;
  if (node.type === 'final') return <circle r="12" stroke-width="3" />;
  if (node.type === 'state') return <rect rx="5" />;
}
```

**6. En `DslPanel.tsx`, registrar parser:**
```typescript
const parsers = {
  class: classParser,
  sequence: sequenceParser,
  usecase: usecaseParser,
  state: stateParser,  // ← Nuevo
};
```

**7. En `Canvas.tsx`, renderizar según tipo:**
```typescript
function getRendererForNode(node: DiagramNode, diagramType: string) {
  if (diagramType === 'class') return ClassNodeRenderer;
  if (diagramType === 'state') return StateNodeRenderer;
  // ...
}
```

### 8.2 Checklist: Agregar un nuevo elemento al Class Diagram

Si alguien quiere agregar **Record** (Java-style record), debe:

**1. Actualizar `diagrams/class/types.ts`:**
```typescript
export interface ClassNode extends BaseNode {
  type: 'class' | 'interface' | 'abstract' | 'enum' | 'record';  // ← Nuevo
}
```

**2. Actualizar `diagrams/class/parser.ts`:**
```typescript
const blockRe = /^(class|interface|abstract|enum|record)(?:\[([^\]]+)\])?\s+(\S+)\s*\{([^}]*)\}/gms;
// ↳ Agregar 'record' a la regex
```

**3. Actualizar `diagrams/class/validator.ts`:**
```typescript
function isValidNodeType(type: string): boolean {
  return ['class', 'interface', 'abstract', 'enum', 'record'].includes(type);
}
```

**4. Actualizar `diagrams/class/components/ClassNodeRenderer.tsx`:**
```typescript
const isRecord = node.type === 'record';
// ← Renderizar igual a class pero con estilo diferente
```

**5. Actualizar `diagrams/class/layout/classLayout.ts`:**
```typescript
// Record tiene mismo layout que class (attributes + methods)
// ✓ Sin cambios necesarios (si tiene mismo layout)
```

**6. Actualizar `DslPanel.tsx` (Opcional):**
```typescript
const placeholder = `class User { ... }\nrecord Point { ... }`;
// ↳ Actualizar ejemplo
```

**NO HACER:**
- ❌ Agregar campos nuevos a `record` que no soporta `class`
- ❌ Permitir relaciones nuevas solo para `record`
- ❌ Compartir validación entre `record` y `enum`

---

## 9. No-Go: Qué NO Hacemos

Estas decisiones están por diseño, no por limitación actual.

### ❌ NO múltiples opciones de layout

```typescript
// ❌ NO queremos esto
{
  layout: 'vertical' | 'horizontal',
  fontSize: number,
  fontFamily: string,
  colors: { nodeBackgroundColor, nodeTextColor, ... },
  spacing: { horizontalGap, verticalGap },
  ...300 más opciones
}

// ✅ Hacemos esto
// Layout: automático, consistente, una sola forma
```

**Por qué:** Es la trampa de Drawio. Terminas con infinitas configuraciones, inconsistencia visual, y nadie sabe qué opción usar.

### ❌ NO elementos de un tipo en otro tipo

```dsl
// ❌ NO válido: actor en class diagram
class User { }
actor Manager { }

// ❌ NO válido: method en use case
usecase Login {
  + authenticate() : Boolean
}

// ❌ NO válido: enum en sequence diagram
enum Status { ACTIVE, INACTIVE }
```

**Por qué:** Cada diagrama tiene semántica clara. Mezclar confunde.

### ❌ NO relaciones inválidas

```dsl
// ❌ NO válido: inheritance de enum
class User { }
enum Status { }
User --|> Status  // Error

// ❌ NO válido: composition en sequence diagram
actor A
object B
A --* B  // Error en sequence (solo messages)
```

**Por qué:** Validación temprana. El usuario sabe qué está mal, no misterios.

### ❌ NO compartir componentes de render con propiedades tipo-específicas

```typescript
// ❌ MALO
function NodeRenderer({ node }: { node: DiagramNode }) {
  if (node.type === 'class') {
    return <ClassNodeLayout attributes={node.attributes} />;
  }
  if (node.type === 'actor') {
    return <StickmanLayout />;
  }
  // ↑ Un componente sabe de todos los tipos
}

// ✅ BIEN
// ClassNodeRenderer ← solo class diagram
// ActorRenderer ← solo use case diagram
// Canvas.tsx elige qué renderer usar según diagramType
```

**Por qué:** Si un componente sabe de todos los tipos, es difícil agregar uno nuevo sin romper otros.

---

## 10. Decisiones de Diseño Normativas

Estas reglas deben estar en el código como comentarios o en tests, no son opcionales:

### Regla 1: Un tipo de diagrama por archivo DSL

```dsl
// ✅ Válido: todos son class diagram
class User { }
interface Repository { }
enum Status { }
User --> Repository

// ❌ Inválido: mezclar tipos
class User { }
actor Manager { }  // ERROR: no puedes mezclar en un mismo DSL
```

### Regla 2: Nombres de nodos únicos por diagrama

```dsl
// ❌ Inválido: User aparece dos veces
class User { }
interface User { }

// ✅ Válido
class User { }
class UserRepository { }
```

### Regla 3: Las relaciones conectan nodos existentes

```dsl
// ❌ Inválido: Order no existe
class User { }
User -> Order  // ERROR: Order undefined

// ✅ Válido
class User { }
class Order { }
User -> Order
```

### Regla 4: No hay auto-loops para relaciones de herencia/implementación

```dsl
// ❌ Inválido
class User { }
User --|> User  // Herencia circular sin sentido

// ✓ Permitido (pero raro)
class User { }
User -> User  // Asociación reflexiva OK
```

---

## 11. Próximos Pasos para Implementación

### Fase 1: Refactor a capas (ahora)
- [ ] Mover `types.ts` → `shared/types.ts`
- [ ] Mover `geometry.ts` → `shared/geometry.ts`
- [ ] Crear `diagrams/class/` con tipos específicos
- [ ] Crear parser agnóstico en `shared/parser.ts`

### Fase 2: Multi-diagrama (próximo)
- [ ] Implementar detector de tipo en DslPanel
- [ ] Crear `diagrams/sequence/`
- [ ] Crear `diagrams/usecase/`
- [ ] Tests de validación por tipo

### Fase 3: UI mejorada (futuro)
- [ ] Selector de tipo de diagrama en Palette
- [ ] Validación visual de errores en tiempo real
- [ ] Snippets de DSL

---

## 12. Referencias y Lecturas

- **Estructura actual:** `src/types.ts`, `src/useDiagramStore.ts`, `src/DslPanel.tsx`
- **Componentes clave:** `Canvas.tsx`, `ClassNode.tsx`, `RelationLine.tsx`
- **DSL actual:** Comentarios en `DslPanel.tsx` líneas 5-14
- **Test**: (futuro) Agregar `tests/validation.spec.ts`, `tests/parser.spec.ts`

---

**Última actualización:** Abril 2026  
**Autor:** Arquitectura del equipo  
**Estado:** Versión 1.0 — Base para multi-diagrama
