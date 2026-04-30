# Detalles Técnicos: FASE 4 & 5

## Arquitectura de Cambios

### 1. Collision Detection System

**Archivo:** `src/shared/utils/collision.ts`

La detección de colisiones usa AABB (Axis-Aligned Bounding Box) para eficiencia:

```typescript
// Obtiene dimensiones exactas de cada nodo
getClassNodeBounds(node) → {x, y, w, h}

// Calcula si un nodo está completamente dentro de un package
findContainingPackage(node, allNodes, getNodeBounds)
  - Busca en orden inverso (último package agregado = más específico)
  - Aplica margin de 10px para mejor UX
  - Solo packages pueden ser padres (por ahora)
```

**Validaciones:**
- No puede haber self-parenting (parentId === childId)
- Solo packages pueden ser padres
- Margen de detección es de 10px (configurable)

### 2. State Management

**Archivo:** `src/useDiagramStore.ts`

Nueva estructura en `DiagramState`:

```typescript
nodeParent: Map<string, string> // nodeId → parentPackageId

// Acciones de parent-child
addChild(parentId, childId)
removeChild(parentId, childId)
getChildren(parentId) → string[]
getParent(childId) → string | null

// Movimiento en cascada
moveNodeWithChildren(id, pos)
  - Si es package: mueve todos los hijos con offset
  - Si es hijo: solo se mueve el nodo
```

**Uso de Zustand:**
- `set()` para actualizar estado
- `get()` para acceder al estado actual (en `moveNodeWithChildren`)
- `Map` para relaciones padre-hijo (eficiente O(1) lookup)

### 3. Drag with Collision Detection

**Archivo:** `src/shared/hooks/useDragWithCollision.ts`

```typescript
useDragWithCollision({
  nodeId,
  nodePos,
  onMove,
  onDragEnd,
  allNodes,
  getNodeBounds,
})

// Retorna
{
  isInCollision: boolean,
  containingPackageId: string | null,
  onPointerDown, onPointerMove, onPointerUp,
  dragRef
}
```

**Implementación:**
- `dragRef`: useRef para estado que NO se renderiza (offset del mouse)
- `collisionState`: useState para estado que SÍ se renderiza (isInCollision, packageId)
- `lastCollisionStateRef`: useRef para comparar cambios sin renderizar
- Notifica cambios de colisión en tiempo real

**Flujo de Drag:**
1. `onPointerDown`: Captura offset inicial
2. `onPointerMove`: 
   - Calcula nueva posición
   - Busca package que contiene
   - Actualiza estado de colisión
   - Llama `onMove()` del componente
3. `onPointerUp`:
   - Llama `onDragEnd()` con estado final
   - El componente decide si anclar o desanclar

### 4. Node Renderers

**ClassNodeRenderer.tsx:**
```typescript
- Usa useDragWithCollision en lugar de useDragNode
- onDragEnd ancla/desancla automáticamente
- Visual feedback: borde verde si isInCollision
```

**PackageNodeRenderer.tsx:**
```typescript
- Usa useDragWithCollision con moveNodeWithChildren
- onDragEnd vacío (package no se ancla a otro)
- Visual feedback: borde verde si isReceivingDrop
- isReceivingDrop = isInCollision && containingPackageId === node.id
```

### 5. Move Cascading

**Algoritmo en `moveNodeWithChildren`:**

```
Si el nodo es un package:
  - Calcula offset = newPos - oldPos
  - Para cada hijo (obtenido con getChildren):
    - newChildPos = oldChildPos + offset
  - Actualiza todos los nodos en una sola transacción

Si el nodo es hijo:
  - Solo se mueve el nodo (normal)
```

**Ventajas:**
- Movimiento suave y predecible
- Todos los nodos se actualizan juntos (una transacción)
- No requiere recursión (no hay nested packages por ahora)

## Performance Considerations

### Collision Detection
- O(n) búsqueda lineal de packages (aceptable para diagramas pequeños/medianos)
- Usa AABB para cálculos rápidos (no hay curvas, solo rectángulos)
- Se ejecuta en `onPointerMove` (durante drag)

### State Updates
- `Map` para `nodeParent` = O(1) lookup
- `getChildren()` = O(n) pero n es pequeño (nodos por package)
- Un solo render por drag move (no múltiples actualizaciones)

### Optimizaciones (futuras)
- Spatial indexing si hay muchos packages
- Debounce de collision detection
- Virtual rendering para muchos nodos

## Type Safety

### Nueva interfaz en types.ts
```typescript
nodeParent: Map<string, string>
moveNodeWithChildren: (id: string, pos: NodePos) => void
addChild: (parentId: string, childId: string) => void
getChildren: (parentId: string) => string[]
getParent: (childId: string) => string | null
```

### TypeScript features usados
- `Partial<DiagramNode>` para type casting seguro
- `NodeWithType` interface local en collision.ts
- Generic `Map<string, string>` con tipos explícitos
- `instanceof` checks para validación de nodos

## Compatibilidad

### Backward Compatibility
- ✅ Existentes `useDragNode` no se modificó
- ✅ `moveNode` sigue funcionando (solo mueve un nodo)
- ✅ Componentes que no usan collision no se afectan
- ✅ Sidebar funciona con ambos sistemas

### Breaking Changes
- ❌ Ninguno (todas las nuevas APIs son opcionales)

## Testing Strategy

### Unit Tests (recomendado)
```typescript
// Collision utils
getAABB → debe retornar rect correcto
pointInRect → debe detectar puntos correctos
rectOverlap → debe detectar solapamiento
findContainingPackage → debe encontrar package o null

// Store actions
addChild → debe agregar a Map
removeChild → debe remover de Map
getChildren → debe retornar lista correcta
moveNodeWithChildren → debe mover todos los nodos
```

### Integration Tests
```typescript
// Drag and drop
Arrastrar clase sobre package → debe anclar
Soltar fuera → debe desanclar
Mover package → debe mover hijos
```

### Manual Testing
Ver PHASES_4_5_IMPLEMENTATION.md → Testing Manual

## Edge Cases Manejados

1. **Dragging padre y hijo al mismo tiempo:** No es posible en UI (solo se selecciona uno)
2. **Eliminar package:** `deleteNode` limpia `nodeParent` entries
3. **Cambiar tipo de nodo a package:** Se limpian children
4. **Package dentro de package:** Actualmente no permitido (validación en `addChild`)
5. **Circular dependencies:** No posible (solo packages pueden ser padres)

## Future Enhancements

1. **Nested packages:**
   - Modificar `addChild` para permitir package padre
   - Cambiar `moveNodeWithChildren` a recursivo
   - Actualizar `findContainingPackage` para buscar más específico

2. **Persistencia en DSL:**
   - Agregar `parents` array al JSON
   - Cargar `nodeParent` Map durante parsing

3. **Undo/Redo:**
   - Capturar estado anterior en `onDragEnd`
   - Usar middleware de Zustand

4. **Validación Circular:**
   - Agregar DFS en `addChild` para detectar ciclos
   - Error message si se detecta

5. **UI Enhancements:**
   - Ícono de cadena 🔗 en nodo anclado
   - Highlight de padre cuando se selecciona hijo
   - Zoom automático a package cuando se selecciona
