# REFACTORING_PLAN.md

Plan detallado y accionable para refactorizar lazychart hacia una arquitectura modular y escalable.

---

## 1. OVERVIEW

### Objetivo General

Transformar el proyecto de una arquitectura monolítica (`src/` plana) a una estructura modular en capas:

1. **Shared Layer**: Tipos base, utilidades y componentes reutilizables (agnósticos del diagrama)
2. **Diagram Layer**: Lógica específica del diagrama de clases UML (types, parser, validator, layout, components)
3. **App Layer**: Componentes de aplicación (Canvas, Sidebar, DslPanel) que consumen las capas inferiores

Beneficios:
- Agregar nuevos tipos de diagramas (ER, secuencia, actividad) sin tocar el código existente
- Tests más aislados y simples
- Componentes reutilizables (`VisibilityButton`, `collision detection`)
- Código más mantenible y legible

### Fases Principales

1. **Fase 1**: Refactor de tipos e imports (estructura de carpetas)
2. **Fase 2**: Aislamiento de lógica del diagrama de clases
3. **Fase 3**: Nuevo elemento UML: Package Node
4. **Fase 4**: Collision detection y anchoring visual
5. **Fase 5**: Parent-child hierarchy y cascading moves
6. **Fase 6**: Mejora UI de privacidad (VisibilityButton)
7. **Fase 7**: DSL parser/serializer para packages
8. **Fase 8**: Testing e integración completa

### Estimación de Tiempo

| Fase | Horas | Complejidad |
|------|-------|-----------|
| 1 | 2h | 🟢 Bajo |
| 2 | 3h | 🟢 Bajo |
| 3 | 2h | 🟡 Medio |
| 4 | 2h | 🟡 Medio |
| 5 | 2h | 🟡 Medio |
| 6 | 1h | 🟢 Bajo |
| 7 | 1.5h | 🟢 Bajo |
| 8 | 2h | 🟡 Medio |
| **Total** | **15.5h** | |

### Riesgos Principales

| Riesgo | Probabilidad | Impacto | Mitigación |
|--------|--------------|--------|-----------|
| Imports rotos durante refactor | Alta | Alto | Hacer 1 cambio a la vez, compilar/test tras cada cambio |
| Collision detection con bugs | Media | Medio | Test exhaustivo con edge cases (corners, tight spaces, múltiples paquetes) |
| Cascading moves rompen UI | Baja | Medio | Validar que hijos se mueven correctamente en Canvas |
| Performance si muchos paquetes | Baja | Bajo | Lazy-calculate AABB solo cuando nodo está siendo movido |
| DSL sync pierde anchoring | Baja | Bajo | Documentar: "Anchoring es visual (runtime), no persiste en DSL" |

---

## 2. FASE 1: Estructura de Capas (Shared + Class-Specific)

### Objetivo

Reorganizar imports y tipos en una estructura modular sin cambiar lógica.

### 2.1 Refactorizar types.ts

**Estado actual**: Todo en `src/types.ts`

**Cambios:**

1. **Crear `src/shared/types/base.ts`**
   - Tipos agnósticos (no específicos de clase)
   - Qué va aquí:
     ```
     type Point = { x: number, y: number }
     type Rect = { x: number, y: number, w: number, h: number }
     type NodePos = Point
     type Visibility = '+' | '-' | '#' | '~'
     ```

2. **Crear `src/diagrams/class/types.ts`**
   - Tipos específicos del diagrama de clases
   - Qué va aquí:
     ```
     interface UMLAttribute { vis: Visibility, name: string, type: string }
     interface UMLMethod { vis: Visibility, name: string, params: string[], return: string }
     interface UMLEnumLiteral { name: string }
     type RelationType = 'association' | 'dependency' | 'inheritance' | ...
     interface ClassDiagramNode {
       id: string
       type: 'class' | 'interface' | 'abstract' | 'enum' | 'package'
       name: string
       pos: NodePos
       attributes?: UMLAttribute[]
       methods?: UMLMethod[]
       literals?: UMLEnumLiteral[]
       children?: string[]  // para packages
     }
     interface ClassRelationEdge { ... }
     ```

3. **Crear `src/shared/types/index.ts`**
   - Re-export de `base.ts`
   - Permite: `import { Point, Visibility } from '@/shared/types'`

4. **Crear `src/diagrams/class/types/index.ts`**
   - Re-export de class-specific
   - Permite: `import { UMLAttribute, ClassDiagramNode } from '@/diagrams/class/types'`

### 2.2 Mover geometry.ts

**Estado actual**: `src/utils/geometry.ts`

**Cambios:**
- Mover a `src/shared/utils/geometry.ts`
- Sin cambios lógicos internos
- Solo actualizar imports

### 2.3 Actualizar imports en toda la app

**Archivos a actualizar:**

| Archivo | Cambio |
|---------|--------|
| `src/DslPanel.tsx` | `from './types'` → `from '@/diagrams/class/types'` |
| `src/Sidebar.tsx` | `from './types'` → `from '@/diagrams/class/types'` |
| `src/Canvas.tsx` | `from './types'` → `from '@/diagrams/class/types'` |
| `src/ClassNode.tsx` | `from './types'` → `from '@/diagrams/class/types'` |
| `src/RelationLine.tsx` | `from './types'` → `from '@/diagrams/class/types'` |
| `src/useDiagramStore.ts` | `from './types'` → `from '@/diagrams/class/types'` |
| `src/Palette.tsx` | `from './types'` → `from '@/diagrams/class/types'` |

### 2.4 Comprobación post-Fase 1

- ✅ Proyecto compila sin errores
- ✅ Todos los imports resuelven correctamente
- ✅ Comportamiento visual idéntico al antes

---

## 3. FASE 2: Refactor Class Diagram (Aislamiento)

### Objetivo

Extraer lógica monolítica de `ClassNode.tsx` y `RelationLine.tsx` en módulos reutilizables.

### 3.1 Reestructurar carpetas de class diagram

**Crear estructura:**

```
src/diagrams/class/
├── types.ts                  (de Fase 1)
├── constants.ts              (nuevo)
├── parser.ts                 (nuevo, extraer de DslPanel)
├── validator.ts              (nuevo)
├── layout/
│   └── classLayout.ts        (nuevo, extraer de ClassNode)
├── utils/
│   ├── markers.ts            (nuevo, extraer de RelationLine)
│   └── index.ts              (nuevo)
└── components/
    ├── ClassNodeRenderer.tsx (refactorizar ClassNode.tsx)
    ├── ClassRelationRenderer.tsx (refactorizar RelationLine.tsx)
    ├── PackageNodeRenderer.tsx (nuevo, Fase 3)
    └── index.ts              (nuevo)
```

### 3.2 Extraer layout.ts

**Crear `src/diagrams/class/layout/classLayout.ts`**

```
Mover de ClassNode.tsx:

HEADER_H = 48
ROW_H = 19
PAD_H = 12
PAD_V = 8
MIN_W = 160

function measureText(text: string, size: number, bold = false): number
  // Usa canvas offscreen para medir texto
  // Input: string, font size, bold flag
  // Output: width en pixels
  
  canvas = document.createElement('canvas').getContext('2d')
  canvas.font = `${bold ? 'bold ' : ''}${size}px 'Courier New', monospace`
  return canvas.measureText(text).width

function calcWidth(node: ClassDiagramNode): number
  // Input: ClassDiagramNode
  // Output: número (ancho mínimo necesario)
  
  candidatos = []
  
  // Nombre del nodo
  candidatos.push(measureText(node.name, fontSize=13, bold=true) + PAD_H * 2)
  
  // Stereotype si existe
  if node.stereotype:
    candidatos.push(measureText(`«${node.stereotype}»`, fontSize=9) + PAD_H * 2)
  
  // Según tipo de nodo
  if node.type === 'enum':
    for literal in node.literals:
      candidatos.push(measureText(literal.name, fontSize=11) + PAD_H * 2)
  
  else if node.type !== 'interface':
    // Atributos (no en interfaces)
    for attr in node.attributes:
      candidatos.push(measureText(`${attr.vis} ${attr.name} : ${attr.type}`, fontSize=11) + PAD_H * 2)
  
  // Métodos (en todos excepto enum)
  for method in node.methods:
    paramsStr = method.params.join(', ')
    candidatos.push(measureText(`${method.vis} ${method.name}(${paramsStr}) : ${method.return}`, fontSize=11) + PAD_H * 2)
  
  return max(MIN_W, max(...candidatos))

function calcHeight(node: ClassDiagramNode, W: number): number
  // Input: ClassDiagramNode, width (para futuro wordwrap)
  // Output: número (altura total en pixels)
  
  if node.type === 'enum':
    literalHeight = (node.literals.length > 0)
      ? PAD_V + node.literals.length * ROW_H + PAD_V
      : PAD_V * 2
    return HEADER_H + 1 + literalHeight
  
  else:
    isInterface = node.type === 'interface'
    
    attrHeight = (!isInterface && node.attributes.length > 0)
      ? PAD_V + node.attributes.length * ROW_H + PAD_V
      : (isInterface ? 0 : PAD_V * 2)
    
    methodHeight = (node.methods.length > 0)
      ? PAD_V + node.methods.length * ROW_H + PAD_V
      : PAD_V * 2
    
    separatorHeight = isInterface ? 0 : 1
    
    return HEADER_H + 1 + attrHeight + separatorHeight + methodHeight
```

**Nota**: Las funciones `measureText`, `calcWidth`, `calcHeight` son puras → fácil testear sin React.

### 3.3 Extraer markers.ts

**Crear `src/diagrams/class/utils/markers.ts`**

```
Mover de RelationLine.tsx la lógica de marcadores/arrowheads:

const MARKER_CONFIG = {
  association: {
    id: 'marker-assoc',
    // SVG path: línea simple con arrowhead
  },
  inheritance: {
    id: 'marker-inherit',
    // SVG path: triángulo vacío
  },
  composition: {
    id: 'marker-comp',
    // SVG path: diamante lleno en negro
  },
  aggregation: {
    id: 'marker-agg',
    // SVG path: diamante vacío (outline)
  },
  dependency: {
    id: 'marker-dep',
    // SVG path: línea punteada + arrowhead
  },
  implementation: {
    id: 'marker-impl',
    // SVG path: triángulo vacío + línea punteada
  }
}

function getMarkerUrl(relationType: RelationType): string
  // Retorna: url(#marker-assoc), url(#marker-inherit), etc.
  config = MARKER_CONFIG[relationType]
  return `url(#${config.id})`

function renderMarkerDefs(relationTypes: RelationType[]): SVGElement
  // Renderiza <defs> con todos los markers necesarios
  // Para usar en <svg> root en Canvas
  
  return <defs>
    for type in relationTypes:
      <marker
        id={MARKER_CONFIG[type].id}
        markerWidth="10"
        markerHeight="10"
        refX="9"
        refY="3"
        orient="auto"
      >
        { MARKER_CONFIG[type].svg }
      </marker>
```

**Beneficio**: `RelationLine.tsx` solo dibuja líneas, markers van en `Canvas.tsx` (una sola vez en `<svg>`).

### 3.4 Extraer constants.ts

**Crear `src/diagrams/class/constants.ts`**

```
export const HEADER_H = 48
export const ROW_H = 19
export const PAD_H = 12      // horizontal padding
export const PAD_V = 8       // vertical padding
export const MIN_W = 160     // minimum width

export const FONT_SIZES = {
  nodeName: 13,
  stereotype: 9,
  content: 11,  // atributos y métodos
}

export const NODE_COLORS = {
  class: {
    bg: '#ffffff',
    border: '#000000',
    header: '#f0f0f0',
  },
  interface: {
    bg: '#ffffff',
    border: '#0066cc',
    header: '#e6f2ff',
  },
  abstract: {
    bg: '#fffacd',
    border: '#ff9900',
    header: '#fff8dc',
  },
  enum: {
    bg: '#f0f8ff',
    border: '#4169e1',
    header: '#e0f0ff',
  },
  package: {
    bg: '#ffffcc',
    border: '#cccc00',
    header: '#ffffe0',
  },
}

export const VISIBILITY_CONFIG = {
  '+': { symbol: '+', label: 'Public', color: '#10b981' },
  '-': { symbol: '-', label: 'Private', color: '#ef4444' },
  '#': { symbol: '#', label: 'Protected', color: '#f59e0b' },
  '~': { symbol: '~', label: 'Package', color: '#8b5cf6' },
}

export const RELATION_STYLES = {
  association: { stroke: '#000000', strokeDasharray: 'none' },
  dependency: { stroke: '#000000', strokeDasharray: '4,4' },
  inheritance: { stroke: '#000000', strokeDasharray: 'none' },
  composition: { stroke: '#000000', strokeDasharray: 'none' },
  aggregation: { stroke: '#000000', strokeDasharray: 'none' },
  implementation: { stroke: '#0066cc', strokeDasharray: '4,4' },
}
```

### 3.5 Refactor ClassNodeRenderer.tsx

**Mover `ClassNode.tsx` → `src/diagrams/class/components/ClassNodeRenderer.tsx`**

Cambios:

1. **Remover**: Functions `measureText`, `calcWidth`, `calcHeight` (ahora importadas)
2. **Importar**:
   ```typescript
   import { measureText, calcWidth, calcHeight } from '../layout/classLayout'
   import { HEADER_H, ROW_H, PAD_H, PAD_V, NODE_COLORS, FONT_SIZES, VISIBILITY_CONFIG } from '../constants'
   ```
3. **Mantener**: Lógica de render, handlers de drag/click, estado local

### 3.6 Refactor ClassRelationRenderer.tsx

**Mover `RelationLine.tsx` → `src/diagrams/class/components/ClassRelationRenderer.tsx`**

Cambios:

1. **Importar**:
   ```typescript
   import { getMarkerUrl, MARKER_CONFIG } from '../utils/markers'
   import { RELATION_STYLES } from '../constants'
   ```
2. **Mantener**: Lógica de líneas, curvas, labels, handlers

### 3.7 Comprobación post-Fase 2

- ✅ Todos los imports resueltos correctamente
- ✅ Diagrama se renderiza idéntico al antes
- ✅ Drag, relaciones, selección funcionan igual
- ✅ Posible hacer unit test de `calcWidth`, `calcHeight` sin React

---

## 4. FASE 3: Package Node (Nuevo Elemento UML)

### Objetivo

Agregar soporte para "Package" como un nuevo tipo de nodo que puede contener otros nodos.

### 4.1 Actualizar ClassDiagramNode type

**En `src/diagrams/class/types.ts`:**

```
interface ClassDiagramNode {
  id: string
  type: 'class' | 'interface' | 'abstract' | 'enum' | 'package'  // <- agregar 'package'
  name: string
  stereotype: string | null
  pos: NodePos
  
  // Solo para class/interface/abstract
  attributes?: UMLAttribute[]
  
  // Solo para class/abstract
  methods?: UMLMethod[]
  
  // Solo para enum
  literals?: UMLEnumLiteral[]
  
  // --- Nuevas propiedades para package ---
  // Solo para package
  children?: string[]  // IDs de nodos anclados dentro
  width?: number       // ancho (default 200)
  height?: number      // alto (default 150)
}
```

### 4.2 Actualizar parser.ts

**En `src/diagrams/class/parser.ts`:**

```
function parseDSL(dslText: string): ClassDiagramNode[]
  // Lógica existente para class, interface, abstract, enum
  // Agregar:
  
  for each line in dslText.split('\n'):
    if line.trim() starts with "package":
      // Syntax: "package MyPackage"
      match = line.match(/^package\s+(\w+)/)
      
      if match:
        name = match[1]
        node = {
          id: `pkg_${generateId()}`,
          type: 'package',
          name: name,
          stereotype: null,
          pos: { x: 0, y: 0 },  // posicionado después visualmente
          children: [],          // inicia vacío
          width: 200,
          height: 150,
        }
        nodes.push(node)
```

**Nota**: El DSL NO contiene información de parent-child (contenido del package). El DSL define qué existe, no las relaciones visuales.

### 4.3 Actualizar validator.ts

**Crear `src/diagrams/class/validator.ts`:**

```
function validateClassDiagram(nodes: ClassDiagramNode[], relations: ClassRelationEdge[]): ValidationError[]
  
  errors = []
  
  for each node in nodes:
    // Validar que sea un tipo conocido
    if node.type not in ['class', 'interface', 'abstract', 'enum', 'package']:
      errors.push(`Unknown node type: ${node.type}`)
    
    // Package-specific validations
    if node.type === 'package':
      // Packages no pueden tener atributos, métodos, ni literales
      if node.attributes || node.methods || node.literals:
        errors.push(`Package "${node.name}" cannot have attributes or methods`)
      
      // Validar que children existen
      if node.children:
        for childId in node.children:
          if not exists(findNode(childId)):
            errors.push(`Package child ${childId} not found`)
  
  // Relaciones no pueden tocar packages
  for each relation in relations:
    fromNode = findNode(relation.from)
    toNode = findNode(relation.to)
    
    if fromNode?.type === 'package' || toNode?.type === 'package':
      errors.push(`Package cannot have relations`)
  
  return errors
```

### 4.4 Crear PackageNodeRenderer.tsx

**Crear `src/diagrams/class/components/PackageNodeRenderer.tsx`:**

```
Componente que renderiza un Package Node

interface PackageNodeProps {
  node: PackageNode
  isSelected: boolean
  onSelect: (id: string) => void
  onDragStart: (e: DragEvent) => void
}

function PackageNodeRenderer({ node, isSelected, onSelect, onDragStart })
  
  // Visual: rectángulo con una "pestaña" (tab) en la esquina superior izquierda
  // 
  // ┌────┐
  // │pkg │  <- pestaña
  // ├────┴───────────┐
  // │ MyPackage      │
  // │                │
  // │   (vacío)      │ <- área para hijos
  // │                │
  // └────────────────┘
  
  const width = node.width || 200
  const height = node.height || 150
  const tabHeight = 30
  const tabWidth = 80
  
  return <g
    id={node.id}
    onClick={() => onSelect(node.id)}
    onMouseDown={onDragStart}
    style={{ cursor: 'move' }}
  >
    // Rectángulo principal (cuerpo del package)
    <rect
      x={node.pos.x}
      y={node.pos.y + tabHeight}
      width={width}
      height={height - tabHeight}
      fill={NODE_COLORS.package.bg}
      stroke={NODE_COLORS.package.border}
      strokeWidth={isSelected ? 2 : 1}
    />
    
    // Pestaña (header) - forma L
    <path
      d={`M ${node.pos.x + tabWidth} ${node.pos.y}
           L ${node.pos.x + width} ${node.pos.y}
           L ${node.pos.x + width} ${node.pos.y + tabHeight}
           L ${node.pos.x} ${node.pos.y + tabHeight}
           L ${node.pos.x} ${node.pos.y}
           Z`}
      fill={NODE_COLORS.package.header}
      stroke={NODE_COLORS.package.border}
      strokeWidth={isSelected ? 2 : 1}
    />
    
    // Etiqueta "«package»"
    <text
      x={node.pos.x + 5}
      y={node.pos.y + 15}
      fontSize={9}
      fontStyle="italic"
    >
      «package»
    </text>
    
    // Nombre del package
    <text
      x={node.pos.x + 5}
      y={node.pos.y + tabHeight + 20}
      fontSize={12}
      fontWeight="bold"
    >
      {node.name}
    </text>
  </g>
```

### 4.5 Actualizar classLayout.ts (agregar calcPackageSize)

**Nueva función en `src/diagrams/class/layout/classLayout.ts`:**

```
function calcPackageSize(
  packageNode: PackageNode,
  childNodes: ClassDiagramNode[]
): { width: number, height: number }
  
  // Calcula tamaño del paquete para contener a todos sus hijos
  // sin que se sobrepongan
  
  if !childNodes or childNodes.length === 0:
    return { width: 200, height: 150 }  // default size
  
  // Encontrar AABB (axis-aligned bounding box) de todos los hijos
  minX = min(node.pos.x for node in childNodes)
  minY = min(node.pos.y for node in childNodes)
  maxX = max(node.pos.x + calcWidth(node) for node in childNodes)
  maxY = max(node.pos.y + calcHeight(node, calcWidth(node)) for node in childNodes)
  
  childBoundsWidth = maxX - minX
  childBoundsHeight = maxY - minY
  
  // Package debe ser más grande que sus hijos + padding
  const PADDING = 20
  
  return {
    width: childBoundsWidth + PADDING * 2,
    height: childBoundsHeight + PADDING * 2,
  }
```

### 4.6 Comprobación post-Fase 3

- ✅ Puedo escribir "package MyPackage" en DSL
- ✅ Se parsea y crea nodo correctamente
- ✅ Validator valida (rechaza packages con métodos)
- ✅ Se renderiza visualmente como rectángulo + pestaña
- ✅ Puedo seleccionar y mover package

---

## 5. FASE 4: Collision Detection & Anchoring

### Objetivo

Detectar cuando se arrastra un nodo dentro de un package y anclarlo visualmente.

### 5.1 Crear collision detection utilities

**Crear `src/shared/utils/collision.ts`:**

```
Tipos:
type AABB = { x: number, y: number, w: number, h: number }

function getAABB(node: ClassDiagramNode): AABB
  // Retorna axis-aligned bounding box del nodo
  
  if node.type === 'package':
    return {
      x: node.pos.x,
      y: node.pos.y,
      w: node.width || 200,
      h: node.height || 150,
    }
  else:
    width = calcWidth(node)
    height = calcHeight(node, width)
    return {
      x: node.pos.x,
      y: node.pos.y,
      w: width,
      h: height,
    }

function pointInRect(point: { x: number, y: number }, rect: AABB): boolean
  // ¿Está el punto dentro del rectángulo?
  return point.x >= rect.x &&
         point.x <= rect.x + rect.w &&
         point.y >= rect.y &&
         point.y <= rect.y + rect.h

function rectOverlap(rect1: AABB, rect2: AABB): boolean
  // ¿Se sobrelapan dos rectángulos?
  return !(rect1.x + rect1.w < rect2.x ||
           rect2.x + rect2.w < rect1.x ||
           rect1.y + rect1.h < rect2.y ||
           rect2.y + rect2.h < rect1.y)

function findContainingPackage(
  node: ClassDiagramNode,
  allNodes: ClassDiagramNode[]
): PackageNode | null
  
  // Busca el paquete que contiene este nodo
  // Criterio: si el CENTRO del nodo está dentro del paquete
  
  for each candidate in allNodes:
    if candidate.type !== 'package':
      continue
    
    nodeBounds = getAABB(node)
    packageBounds = getAABB(candidate)
    
    // Centro del nodo
    nodeCenter = {
      x: nodeBounds.x + nodeBounds.w / 2,
      y: nodeBounds.y + nodeBounds.h / 2
    }
    
    // ¿Centro está dentro del package?
    if pointInRect(nodeCenter, packageBounds):
      return candidate
  
  return null
```

**Importante**: Todas son funciones puras → testeable sin React.

### 5.2 Store actions para parent-child

**Actualizar `src/useDiagramStore.ts`:**

```
Agregar al DiagramState interface:

interface DiagramState {
  // ... existing properties
  
  // Nuevas acciones para parent-child
  addChild: (parentId: string, childId: string) => void
  removeChild: (parentId: string, childId: string) => void
  getChildren: (parentId: string) => ClassDiagramNode[]
  getParent: (childId: string) => PackageNode | null
}

Implementación en Zustand:

addChild: (parentId: string, childId: string) =>
  set((state) => ({
    nodes: state.nodes.map((n) => {
      if n.id === parentId && n.type === 'package':
        n.children = n.children || []
        if not n.children.includes(childId):
          n.children.push(childId)
      return n
    })
  }))

removeChild: (parentId: string, childId: string) =>
  set((state) => ({
    nodes: state.nodes.map((n) => {
      if n.id === parentId && n.type === 'package' && n.children:
        n.children = n.children.filter((id) => id !== childId)
      return n
    })
  }))

getChildren: (parentId: string) =>
  parent = state.nodes.find((n) => n.id === parentId)
  if not parent or parent.type !== 'package':
    return []
  return state.nodes.filter((n) => parent.children?.includes(n.id))

getParent: (childId: string) =>
  childNode = state.nodes.find((n) => n.id === childId)
  if not childNode:
    return null
  return findContainingPackage(childNode, state.nodes) as PackageNode | null
```

### 5.3 Hook para drag con collision detection

**Crear `src/diagrams/class/hooks/useDragWithCollision.ts`:**

```
interface DragCollisionEvent {
  inCollision: boolean
  containingPackageId: string | null
  nodeId: string
}

function useDragWithCollision(
  nodeId: string,
  onMove: (newPos: NodePos) => void,
  onCollisionChange?: (event: DragCollisionEvent) => void
)

  const [dragState, setDragState] = useState({
    startPos: { x: 0, y: 0 },
    originalPos: { x: 0, y: 0 },
    lastContainingPackage: null
  })
  
  const node = useDiagramStore((s) => s.nodes.find((n) => n.id === nodeId))
  const allNodes = useDiagramStore((s) => s.nodes)
  const addChild = useDiagramStore((s) => s.addChild)
  const removeChild = useDiagramStore((s) => s.removeChild)
  const getParent = useDiagramStore((s) => s.getParent)
  
  function handleDragStart(e: MouseEvent)
    setDragState({
      startPos: { x: e.clientX, y: e.clientY },
      originalPos: node.pos,
      lastContainingPackage: getParent(nodeId)
    })
  
  function handleDragMove(e: MouseEvent)
    if not dragState.startPos:
      return
    
    // Calcular nueva posición
    dx = e.clientX - dragState.startPos.x
    dy = e.clientY - dragState.startPos.y
    
    currentPos = {
      x: dragState.originalPos.x + dx,
      y: dragState.originalPos.y + dy,
    }
    
    // Mover nodo
    onMove(currentPos)
    
    // Detectar colisión
    temporaryNode = { ...node, pos: currentPos }
    newContainingPackage = findContainingPackage(temporaryNode, allNodes)
    
    // Si cambió el package contenedor, emitir evento
    if newContainingPackage?.id !== dragState.lastContainingPackage?.id:
      setDragState({
        ...dragState,
        lastContainingPackage: newContainingPackage
      })
      
      onCollisionChange?.({
        inCollision: !!newContainingPackage,
        containingPackageId: newContainingPackage?.id || null,
        nodeId: nodeId,
      })
  
  function handleDragEnd()
    // Al soltar, anclar o desanclar según estado final
    finalContainingPackage = findContainingPackage(node, allNodes)
    
    if finalContainingPackage:
      addChild(finalContainingPackage.id, nodeId)
    else:
      // Desanclar de cualquier padre anterior
      oldParent = getParent(nodeId)
      if oldParent:
        removeChild(oldParent.id, nodeId)
    
    setDragState(null)
  
  return {
    onDragStart: handleDragStart,
    onDragMove: handleDragMove,
    onDragEnd: handleDragEnd,
  }
```

### 5.4 Visual feedback durante drag

**En Canvas.tsx o ClassNodeRenderer.tsx:**

```
// Mientras se arrastra un nodo y hay colisión:
// - El paquete contenedor recibe clase CSS "collision-target"
// - Border color cambia a "#3b82f6" (azul)
// - Opacidad reduce ligeramente

// Cuando termina el drag y el nodo quedó anclado:
// - Pequeño icono "🔗" aparece en la esquina del nodo
// - Indica que está anclado al package padre

function renderNodeWithAnchorIndicator(node: ClassDiagramNode, parent: PackageNode | null)
  // Renderizar el nodo normalmente (ClassNodeRenderer)
  renderClassNode(node)
  
  // Si está anclado a un package, agregar icono
  if parent:
    <text
      x={node.pos.x + calcWidth(node) - 15}
      y={node.pos.y + 12}
      fontSize={8}
      title="Anchored to package"
    >
      🔗
    </text>
```

### 5.5 Comprobación post-Fase 4

- ✅ Arrastro un nodo sobre un package → se resalta visualmente
- ✅ Suelto dentro del package → se ancla (icono 🔗 visible)
- ✅ Suelto fuera → se desancla
- ✅ Funciona con múltiples packages

---

## 6. FASE 5: Parent-Child Hierarchy & Cascading Moves

### Objetivo

Cuando muevo un paquete, sus hijos se mueven también (cascading).

### 6.1 Store action para movimientos con cascada

**Actualizar `src/useDiagramStore.ts`:**

```
Agregar action:

moveNodeWithChildren: (nodeId: string, newPos: NodePos) =>
  set((state) => {
    node = state.nodes.find((n) => n.id === nodeId)
    if not node:
      return state
    
    // Calcular offset
    offset = {
      x: newPos.x - node.pos.x,
      y: newPos.y - node.pos.y,
    }
    
    // Actualizar posición del nodo
    updatedNodes = state.nodes.map((n) => {
      if n.id === nodeId:
        return { ...n, pos: newPos }
      
      // Si el nodo es un hijo de nodeId, moverlo también
      if node.children and node.children.includes(n.id):
        return {
          ...n,
          pos: {
            x: n.pos.x + offset.x,
            y: n.pos.y + offset.y,
          }
        }
      
      return n
    })
    
    return { nodes: updatedNodes }
  })
```

### 6.2 Actualizar drag handlers

**En ClassNodeRenderer.tsx:**

```
// Reemplazar en onMouseMove/drag handlers:

// Antes:
moveNode(nodeId, newPos)

// Ahora:
moveNodeWithChildren(nodeId, newPos)

// El store se encarga de mover los hijos
```

### 6.3 Comportamiento de desanclado

**Opción elegida: Desanclar automáticamente**

```
// Si un nodo anclado se mueve fuera del package padre:
// - No hay restricción de "no puedes salir"
// - El hook useDragWithCollision automaticamente llama removeChild()
// - Cuando suelta fuera del padre, se desancla
```

### 6.4 Comprobación post-Fase 5

- ✅ Muevo un package → sus hijos se mueven junto (offset correcto)
- ✅ Muevo un hijo → solo se mueve el hijo, no el padre
- ✅ Icono 🔗 persiste mientras está anclado
- ✅ Desanclar al soltar fuera del padre
- ✅ Comportamiento visual fluido y sin sorpresas

---

## 7. FASE 6: Mejora UI - Privacidad de Métodos/Atributos

### Objetivo

Reemplazar `<select>` HTML por un componente custom `VisibilityButton` más visual y mejor UX.

### 7.1 Crear VisibilityButton.tsx

**Crear `src/shared/components/VisibilityButton.tsx`:**

```
interface VisibilityButtonProps {
  value: Visibility  // '+', '-', '#', '~'
  onChange: (newValue: Visibility) => void
}

const VISIBILITY_OPTIONS = [
  { symbol: '+', label: 'Public', color: '#10b981' },
  { symbol: '-', label: 'Private', color: '#ef4444' },
  { symbol: '#', label: 'Protected', color: '#f59e0b' },
  { symbol: '~', label: 'Package', color: '#8b5cf6' },
]

function VisibilityButton({ value, onChange })
  const [isOpen, setIsOpen] = useState(false)
  const ref = useRef(null)
  
  // Cerrar popover al clickear afuera
  useEffect(() => {
    function handleClickOutside(e):
      if ref.current and not ref.current.contains(e.target):
        setIsOpen(false)
    
    if isOpen:
      document.addEventListener('mousedown', handleClickOutside)
    
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [isOpen])
  
  return <div ref={ref} className="visibility-button-wrapper">
    // Botón principal
    <button
      className="visibility-btn"
      onClick={() => setIsOpen(!isOpen)}
      title={`Visibility: ${VISIBILITY_CONFIG[value].label}`}
      style={{
        color: VISIBILITY_CONFIG[value].color,
        fontWeight: 'bold',
      }}
    >
      {value}
    </button>
    
    // Popover con opciones
    {isOpen && (
      <div className="visibility-popover">
        {VISIBILITY_OPTIONS.map((opt) => (
          <button
            key={opt.symbol}
            className="visibility-option"
            onClick={() => {
              onChange(opt.symbol as Visibility)
              setIsOpen(false)
            }}
          >
            <span
              className="visibility-symbol"
              style={{ color: opt.color }}
            >
              {opt.symbol}
            </span>
            <span className="visibility-label">
              {opt.label}
            </span>
          </button>
        ))}
      </div>
    )}
  </div>

CSS:
.visibility-button-wrapper {
  position: relative;
  display: inline-block;
}

.visibility-btn {
  width: 18px;
  height: 18px;
  padding: 0;
  border: 1px solid #ccc;
  background: white;
  cursor: pointer;
  font-size: 12px;
  border-radius: 2px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.visibility-btn:hover {
  background: #f5f5f5;
  border-color: #999;
}

.visibility-popover {
  position: absolute;
  top: calc(100% + 2px);
  left: 0;
  background: white;
  border: 1px solid #ddd;
  border-radius: 3px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.15);
  z-index: 1000;
  min-width: 130px;
}

.visibility-option {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 8px;
  width: 100%;
  border: none;
  background: none;
  cursor: pointer;
  font-size: 11px;
  text-align: left;
}

.visibility-option:hover {
  background: #f0f0f0;
}

.visibility-symbol {
  font-weight: bold;
  min-width: 16px;
}

.visibility-label {
  font-size: 10px;
  color: #666;
}
```

### 7.2 Actualizar Sidebar.tsx

**En la sección de attributes:**

```
// Antes:
<select value={attr.vis} onChange={(e) => handleVisChange(e.value)}>
  <option value="+">Public</option>
  ...
</select>

// Después:
<VisibilityButton
  value={attr.vis}
  onChange={(newVis) => {
    const updatedAttrs = selectedNode.attributes.map((a) =>
      a.name === attr.name ? { ...a, vis: newVis } : a
    )
    updateNode(selectedNodeId, { attributes: updatedAttrs })
  }}
/>

// Mismo patrón en sección de methods
```

### 7.3 Crear shared/components/index.ts

**Nuevo archivo:**

```typescript
export { VisibilityButton } from './VisibilityButton'
```

### 7.4 Asegurar símbolos visibles en ClassNode

**En ClassNodeRenderer.tsx:**

```
Renderizar símbolos de privacidad con colores:

function renderAttribute(attr: UMLAttribute, y: number)
  color = VISIBILITY_CONFIG[attr.vis].color
  
  <text
    x={5}
    y={y}
    fontSize={10}
    fill={color}
    fontWeight="bold"
  >
    {attr.vis}
  </text>
  
  <text
    x={20}
    y={y}
    fontSize={11}
    fill="#000"
  >
    {attr.name} : {attr.type}
  </text>
```

### 7.5 Comprobación post-Fase 6

- ✅ Click en símbolo de privacidad abre popover
- ✅ 4 opciones con colores y etiquetas claras
- ✅ Seleccionar actualiza atributo/método
- ✅ Símbolos en nodos tienen colores correctos
- ✅ Popover se cierra al seleccionar o clickear afuera

---

## 8. FASE 7: DSL Parser & Serializer (Packages)

### Objetivo

Agregar soporte para parsing y serialización de "package" en el DSL.

### 8.1 Actualizar DslPanel.tsx parser

**En `src/diagrams/class/parser.ts`:**

```
function parseDSL(dslText: string): ClassDiagramNode[]
  
  nodes = []
  lines = dslText.split('\n')
  
  for each line in lines:
    trimmed = line.trim()
    
    // Syntax: package Name
    if trimmed.startsWith('package '):
      match = trimmed.match(/^package\s+(\w+)/)
      if match:
        name = match[1]
        node = {
          id: `pkg_${generateId()}`,
          type: 'package',
          name: name,
          stereotype: null,
          pos: { x: 0, y: 0 },
          children: [],
          width: 200,
          height: 150,
        }
        nodes.push(node)
    
    // Syntax: class Name { ... } (existente)
    else if trimmed.startsWith('class '):
      node = parseClassNode(line, ...)
      nodes.push(node)
    
    // ... resto de tipos
  
  return nodes
```

### 8.2 Crear serializer para packages

**En `src/diagrams/class/parser.ts`:**

```
function packageToDSL(node: PackageNode): string
  // Retorna representación DSL
  // Nota: NO incluye información de children
  
  return `package ${node.name}`

function diagramToDSL(nodes: ClassDiagramNode[], relations: ClassRelationEdge[]): string
  
  // Serializa todo el diagrama a DSL
  
  lines = []
  
  // Ordenar: packages primero, luego otros
  sortedNodes = [
    ...nodes.filter((n) => n.type === 'package'),
    ...nodes.filter((n) => n.type !== 'package'),
  ]
  
  for each node in sortedNodes:
    if node.type === 'package':
      lines.push(packageToDSL(node))
    else:
      lines.push(nodeToDS(node))  // existente
  
  lines.push('')  // línea en blanco
  
  for each relation in relations:
    lines.push(relationToDSL(relation))  // existente
  
  return lines.join('\n')
```

### 8.3 Decisión: DSL NO persiste anchoring

**Documentación clara en DslPanel.tsx:**

```typescript
/**
 * DSL Format Notes:
 * 
 * - Package syntax: "package Name"
 * - Packages do NOT store their children in DSL
 * - Anchoring is VISUAL ONLY (Runtime state, not persisted)
 * - Syncing from DSL will reset all parent-child relationships
 * 
 * Why?
 * - DSL defines structural/static elements (what exists)
 * - Anchoring is layout/dynamic information (visual organization)
 * - They are separate concerns
 * 
 * Future enhancement: Store anchoring in DSL comments
 * Example: "class User { ... } // @anchored-to: pkg_main"
 */
```

### 8.4 Comprobación post-Fase 7

- ✅ Escribo "package MyPkg" en DSL → se parsea
- ✅ Serializar un diagram con packages → retorna "package MyPkg"
- ✅ Sync desde DSL: pierde anchoring (como está documentado)
- ✅ Documentación clara en UI

---

## 9. FASE 8: Testing & Integration

### Objetivo

Validar que todas las fases funcionan correctamente juntas.

### 9.1 Test de collision detection

**Crear `src/shared/utils/__tests__/collision.test.ts`:**

```
describe('collision detection', () => {
  
  describe('pointInRect', () => {
    it('returns true for point inside rect', () => {
      point = { x: 50, y: 50 }
      rect = { x: 0, y: 0, w: 100, h: 100 }
      expect(pointInRect(point, rect)).toBe(true)
    })
    
    it('returns false for point outside rect', () => {
      expect(pointInRect({ x: 150, y: 150 }, rect)).toBe(false)
    })
    
    it('handles corner and boundary points correctly', () => {
      // Corner
      expect(pointInRect({ x: 0, y: 0 }, rect)).toBe(true)
      // Boundary
      expect(pointInRect({ x: 100, y: 50 }, rect)).toBe(true)
      // Just outside
      expect(pointInRect({ x: 101, y: 50 }, rect)).toBe(false)
    })
  })
  
  describe('rectOverlap', () => {
    it('returns true for overlapping rects', () => {
      rect1 = { x: 0, y: 0, w: 100, h: 100 }
      rect2 = { x: 50, y: 50, w: 100, h: 100 }
      expect(rectOverlap(rect1, rect2)).toBe(true)
    })
    
    it('returns false for non-overlapping rects', () => {
      rect1 = { x: 0, y: 0, w: 100, h: 100 }
      rect2 = { x: 200, y: 200, w: 100, h: 100 }
      expect(rectOverlap(rect1, rect2)).toBe(false)
    })
    
    it('handles touching rects (boundary, no overlap)', () => {
      rect1 = { x: 0, y: 0, w: 100, h: 100 }
      rect2 = { x: 100, y: 0, w: 100, h: 100 }
      expect(rectOverlap(rect1, rect2)).toBe(false)
    })
  })
  
  describe('findContainingPackage', () => {
    it('finds package when node center is inside', () => {
      pkg = createPackageNode('pkg1', { x: 0, y: 0 }, 200, 150)
      node = createClassNode('cls1', { x: 50, y: 50 })
      
      result = findContainingPackage(node, [pkg, node])
      expect(result?.id).toBe('pkg1')
    })
    
    it('returns null when node is outside all packages', () => {
      pkg = createPackageNode('pkg1', { x: 0, y: 0 }, 200, 150)
      node = createClassNode('cls1', { x: 300, y: 300 })
      
      result = findContainingPackage(node, [pkg])
      expect(result).toBeNull()
    })
  })
})
```

### 9.2 Test de cascading moves

**Crear integration test:**

```
describe('cascading moves', () => {
  
  it('moves children when parent package is moved', () => {
    // Setup
    pkg = createPackageNode('pkg1', { x: 0, y: 0 })
    cls1 = createClassNode('cls1', { x: 50, y: 50 })
    cls2 = createClassNode('cls2', { x: 100, y: 50 })
    
    store.addNode(pkg)
    store.addNode(cls1)
    store.addNode(cls2)
    store.addChild('pkg1', 'cls1')
    store.addChild('pkg1', 'cls2')
    
    // Act: move package +100 in X, +100 in Y
    store.moveNodeWithChildren('pkg1', { x: 100, y: 100 })
    
    // Assert
    pkg = store.nodes.find((n) => n.id === 'pkg1')
    cls1 = store.nodes.find((n) => n.id === 'cls1')
    cls2 = store.nodes.find((n) => n.id === 'cls2')
    
    expect(pkg.pos).toEqual({ x: 100, y: 100 })
    expect(cls1.pos).toEqual({ x: 150, y: 150 })  // +100, +100
    expect(cls2.pos).toEqual({ x: 200, y: 150 })  // +100, +100
  })
  
  it('does NOT move children when child is moved independently', () => {
    // Setup
    pkg = createPackageNode('pkg1', { x: 0, y: 0 })
    cls1 = createClassNode('cls1', { x: 50, y: 50 })
    
    store.addNode(pkg)
    store.addNode(cls1)
    store.addChild('pkg1', 'cls1')
    
    // Act: move child
    store.moveNode('cls1', { x: 100, y: 100 })
    
    // Assert: package NO se mueve
    pkg = store.nodes.find((n) => n.id === 'pkg1')
    expect(pkg.pos).toEqual({ x: 0, y: 0 })
  })
})
```

### 9.3 E2E: Full workflow

**Test que simula usuario:**

```
describe('E2E: Package anchoring workflow', () => {
  
  it('complete workflow: create, anchor, move, deanchor', async () => {
    // 1. Create package via DSL
    dslText = 'package API\nclass User { ... }'
    store.loadFromDSL(dslText)
    
    // 2. Verify nodes created
    pkg = store.nodes.find((n) => n.type === 'package' && n.name === 'API')
    cls = store.nodes.find((n) => n.type === 'class' && n.name === 'User')
    
    expect(pkg).toBeDefined()
    expect(cls).toBeDefined()
    
    // 3. Simulate drag cls into pkg
    // - Render both on Canvas
    // - Simulate mousedown on cls
    // - Simulate mousemove to position inside pkg
    //   -> collision detection triggers
    //   -> pkg gets visual highlight (border blue)
    // - Simulate mouseup inside pkg
    //   -> cls gets anchored
    //   -> icon 🔗 appears
    
    store.addChild(pkg.id, cls.id)
    
    // 4. Move package
    store.moveNodeWithChildren(pkg.id, { x: 150, y: 150 })
    
    // Verify cls moved too
    cls = store.nodes.find((n) => n.id === cls.id)
    expect(cls.pos).toEqual({ x: 200, y: 200 })
    
    // 5. Deanchor by dragging out of pkg
    store.moveNode(cls.id, { x: 400, y: 400 })
    store.removeChild(pkg.id, cls.id)
    
    // Verify deanchored
    parent = store.getParent(cls.id)
    expect(parent).toBeNull()
  })
})
```

### 9.4 Render test

**Crear `src/diagrams/class/components/__tests__/PackageNodeRenderer.test.tsx`:**

```
describe('PackageNodeRenderer', () => {
  
  it('renders package with correct dimensions', () => {
    pkg = {
      id: 'pkg1',
      type: 'package',
      name: 'MyPackage',
      pos: { x: 50, y: 50 },
      width: 200,
      height: 150,
    }
    
    // Render to SVG
    svg = renderToSVG(<PackageNodeRenderer node={pkg} isSelected={false} />)
    
    // Verify structure
    rect = svg.querySelector('rect')
    expect(rect.getAttribute('width')).toBe('200')
    expect(rect.getAttribute('height')).toBe('120')  // height - tabHeight
    
    // Verify text
    text = svg.querySelector('text')
    expect(text.textContent).toContain('MyPackage')
  })
  
  it('highlights when selected', () => {
    svg = renderToSVG(<PackageNodeRenderer node={pkg} isSelected={true} />)
    rect = svg.querySelector('rect')
    expect(rect.getAttribute('stroke-width')).toBe('2')
  })
})
```

### 9.5 Comprobación post-Fase 8

- ✅ Todos los tests pasan
- ✅ Coverage ≥ 80% para funciones críticas
- ✅ E2E: crea → ancla → mueve → desancla
- ✅ Sin regressions en funcionalidad existente

---

## 10. Estructura de Carpetas Final

```
src/
│
├── shared/
│   ├── types/
│   │   ├── base.ts                    # Point, Rect, NodePos, Visibility
│   │   └── index.ts                   # re-exports
│   │
│   ├── utils/
│   │   ├── geometry.ts                # (moved from src/utils/)
│   │   ├── textMeasurement.ts         # helper para medir text
│   │   ├── collision.ts               # NEW: AABB, collision detection
│   │   └── index.ts                   # re-exports
│   │
│   └── components/
│       ├── VisibilityButton.tsx       # NEW: visibility selector UI
│       └── index.ts                   # re-exports
│
├── diagrams/
│   └── class/
│       ├── types.ts                   # UMLAttribute, ClassDiagramNode, etc.
│       ├── constants.ts               # NEW: HEADER_H, ROW_H, colors, etc.
│       ├── parser.ts                  # NEW: parseDSL, diagramToDSL
│       ├── validator.ts               # NEW: validation rules
│       │
│       ├── layout/
│       │   └── classLayout.ts         # NEW: calcWidth, calcHeight, calcPackageSize
│       │
│       ├── utils/
│       │   ├── markers.ts             # NEW: marker definitions for relations
│       │   └── index.ts               # re-exports
│       │
│       ├── hooks/
│       │   └── useDragWithCollision.ts # NEW: drag + collision detection hook
│       │
│       └── components/
│           ├── ClassNodeRenderer.tsx  # (refactored ClassNode.tsx)
│           ├── ClassRelationRenderer.tsx # (refactored RelationLine.tsx)
│           ├── PackageNodeRenderer.tsx  # NEW: package rendering
│           └── index.ts               # re-exports
│
├── App.tsx                            # (no cambios)
├── Canvas.tsx                         # (refactor minimal: imports)
├── DslPanel.tsx                       # (refactor minimal: imports + parser usage)
├── Sidebar.tsx                        # (refactor: imports + VisibilityButton)
├── Palette.tsx                        # (refactor minimal: imports)
├── ChatBox.tsx                        # (no cambios)
├── main.tsx                           # (no cambios)
│
├── useDiagramStore.ts                 # (actualizar: + actions para parent-child + moveNodeWithChildren)
│
└── hooks/                             # (optional, nuevo folder)
    └── (posible mover allá useDragWithCollision)
```

---

## 11. Orden de Ejecución Recomendado

### Sprint 1: Fundación (5-6h)

1. ✅ **Fase 1** (2h): Refactor types e imports
   - Crear estructura shared/ + diagrams/class/
   - Compilar y verificar
   - **Commit**: `"refactor: reorganize types into shared and class-specific layers"`

2. ✅ **Fase 2** (3h): Extract layout, markers, constants
   - Mover ClassNode.tsx → ClassNodeRenderer.tsx
   - Extract layout.ts, markers.ts, constants.ts
   - Actualizar imports
   - **Commit**: `"refactor: isolate class diagram logic into reusable modules"`

3. ✅ **Fase 6** (1h): VisibilityButton UI
   - Crear componente
   - Integrar en Sidebar
   - **Commit**: `"feat: add VisibilityButton component for improved UX"`

### Sprint 2: Features (9.5h)

4. ✅ **Fase 3** (2h): Package Node
   - Types, parser, validator, renderer
   - **Commit**: `"feat: add Package node UML type"`

5. ✅ **Fase 4 + 5** (4h): Collision + Cascading
   - collision.ts functions
   - Store actions
   - Hook useDragWithCollision
   - **Commit 1**: `"feat: implement collision detection for package anchoring"`
   - **Commit 2**: `"feat: implement cascading moves for parent-child hierarchy"`

6. ✅ **Fase 7** (1.5h): DSL support
   - Parser + serializer
   - **Commit**: `"feat: add DSL support for package nodes"`

7. ✅ **Fase 8** (2h): Testing
   - Unit tests: collision.ts
   - Integration tests: cascade moves
   - E2E: full workflow
   - **Commit**: `"test: comprehensive test suite for collision and cascading moves"`

---

## 12. Riesgos y Mitigaciones

### Riesgo: Imports rotos durante refactor

**Probabilidad**: Alta | **Impacto**: Alto

**Mitigación**:
1. Hacer Fase 1 con extremo cuidado
2. Después de cada movimiento de archivo, compilar
3. Usar path aliases en `vite.config.ts`:
   ```javascript
   resolve: {
     alias: {
       '@': '/src'
     }
   }
   ```
4. Hacer test visual: verificar que diagrama se renderiza igual

### Riesgo: Collision detection buggy

**Probabilidad**: Media | **Impacto**: Medio

**Mitigación**:
1. Test exhaustivo de edge cases (corners, overlapping packages)
2. Geometría simple: solo AABBs (no círculos ni polígonos)
3. Debug visual: opción para renderizar AABBs en Canvas
4. Test con >1 package superpuesto

### Riesgo: Cascading moves rompe visual

**Probabilidad**: Baja | **Impacto**: Medio

**Mitigación**:
1. Test básico: mover padre 100px, verificar hijo se mueve 100px
2. Verificar que no hay "clipping" (hijos salen del canvas)
3. Límites visuales: hijo no puede ir más allá de bounds globales

### Riesgo: Performance con muchos paquetes

**Probabilidad**: Baja | **Impacto**: Bajo

**Mitigación**:
1. No recalcular AABBs en cada mousemove
2. Usar `useMemo` en hooks
3. Lazy-calculate solo cuando nodo se está moviendo

### Riesgo: DSL sync pierde anchoring

**Probabilidad**: Baja | **Impacto**: Bajo

**Mitigación**:
1. ✅ Documentar claramente en DslPanel
2. Future: guardar anchoring en comentarios DSL

---

## 13. Decisiones de Diseño

### ¿Separar shared/ y diagrams/?

**Decisión**: Sí.

**Reasoning**:
- Facilita agregar nuevos tipos de diagramas (ER, Secuencia)
- Shared es reutilizable por cualquier diagrama
- Diagrams/class/ es específico

### ¿Por qué no BaseNode genérico?

**Decisión**: No (por ahora). Mantener ClassDiagramNode específico.

**Reasoning**:
- TypeScript generics pueden volverse complejos rápidamente
- Mejor empezar monolítico y refactor si crece
- Future: si agregan ER + Secuencia → entonces generics

### ¿Por qué Package no persiste children en DSL?

**Decisión**: No persistir en DSL.

**Reasoning**:
- DSL = blueprint estático (qué nodos existen)
- Anchoring = layout dinámico (visual + runtime)
- Separación de concerns
- Future: si necesitan, guardar en store persistence (JSON)

### ¿Por qué VisibilityButton vs <select>?

**Decisión**: Popover con botones.

**Reasoning**:
- Menos clics (no multi-level)
- Más visual (colores, símbolos grandes)
- Mejor UX en grid apretado
- Cierre automático (fluido)

---

## 14. Checklist de Validación Post-Refactoring

### Fase 1
- [ ] Proyecto compila sin errores
- [ ] `src/shared/types/base.ts` existe
- [ ] `src/diagrams/class/types.ts` existe
- [ ] Todos los imports resuelven
- [ ] App funciona visualmente igual

### Fase 2
- [ ] `classLayout.ts` exporta `calcWidth`, `calcHeight`, `measureText`
- [ ] `markers.ts` exporta markers config
- [ ] `constants.ts` contiene todas las constantes
- [ ] Drag & drop funciona igual
- [ ] Nodos se renderizan con mismo tamaño

### Fase 3
- [ ] `parseDSL("package MyPkg")` → nodo con type: 'package'
- [ ] `PackageNodeRenderer` se renderiza
- [ ] Validator rechaza packages con métodos
- [ ] Seleccionar y mover package funciona

### Fase 4
- [ ] Tests de collision.ts pasan al 100%
- [ ] Drag visual feedback aparece
- [ ] Al soltar, nodo se ancla
- [ ] `store.children[packageId]` contiene nodo

### Fase 5
- [ ] Mover package → hijos se mueven con offset correcto
- [ ] Mover hijo → padre NO se mueve
- [ ] Icono 🔗 visible en anclados
- [ ] Deanchor funciona

### Fase 6
- [ ] VisibilityButton en Sidebar
- [ ] Click abre popover
- [ ] Seleccionar actualiza atributo/método
- [ ] Colores según privacidad

### Fase 7
- [ ] DSL parsea "package Name"
- [ ] Serializer retorna "package Name"
- [ ] Documentación sobre no-persistencia

### Fase 8
- [ ] Tests pasan 100%
- [ ] Coverage ≥ 80%
- [ ] E2E completo funciona
- [ ] No hay regressions

---

## 15. Próximos Pasos (Future Work)

Después de completar las 8 fases:

### Short-term (1-2 sprints)
- [ ] Undo/redo para moves
- [ ] Persist a localStorage
- [ ] Export SVG / PNG
- [ ] Search/filter nodes

### Medium-term (1-2 meses)
- [ ] Soportar otro diagrama (ER, Secuencia)
- [ ] Colaboración en tiempo real
- [ ] Theming (dark mode)

### Long-term
- [ ] AI-powered diagram generation
- [ ] Version control
- [ ] Plugin system

---

**FIN DEL PLAN**

Este documento es vivo. Actualizar según cambios reales durante implementación.

**Última actualización**: 2026-04-29
