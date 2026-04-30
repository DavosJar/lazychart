# Guía de Uso: Collision Detection & Anchoring (FASE 4 & 5)

## Inicio Rápido

### Crear y Anclar Nodos en un Package

1. **Crear un Package**
   - Usa el Palette para crear un nodo de tipo "package"
   - Dale un nombre (ej: "MyPackage")

2. **Crear Nodos Dentro**
   - Crea clases, interfaces, etc.
   - Posiciónalosfuera del package inicialmente

3. **Arrastrar Nodos al Package**
   - Arrastra un nodo hacia el package
   - Verás el borde del package cambiar a **verde (#10b981)**
   - El borde será más grueso (2.5px)
   - Cuando sueltes, el nodo se **ancla automáticamente**

### Mover Package con Hijos

1. **Selecciona el Package**
   - Click sobre el package
   - Se resalta con borde negro

2. **Arrastra el Package**
   - Todos los nodos anclados se mueven **juntos**
   - Mantienen su posición relativa

3. **Los Hijos se Adaptan**
   - No necesitas hacer nada especial
   - El movimiento es automático

### Desanclar Nodos

**Método 1: Arrastrando Fuera**
1. Arrastra el nodo fuera del package
2. Cuando esté fuera, el borde del package vuelve a normal
3. El nodo se desancla automáticamente

**Método 2: Desde el Sidebar**
1. Selecciona el nodo anclado
2. En el Sidebar, busca la sección "anchored in package"
3. Click en el icono 🔗 para desanclar

## Interfaz de Usuario

### Sidebar - Nodo Anclado

```
Identity
  name: [MyClass]
  type: class

anchored in package
  📦 MyPackage  [🔗]  ← Click para desanclar
```

### Sidebar - Package con Hijos

```
Identity
  name: [MyPackage]
  type: package

children (anchored nodes)
  MyClass    [×]  ← Click para remover
  MyInterface [×]
  MyEnum     [×]
```

## Validaciones Automáticas

- ❌ Un nodo no puede ser padre de sí mismo
- ❌ Solo packages pueden ser padres
- ❌ Un nodo no puede tener más de un parent
- ✅ No hay circular dependencies (diseño lo previene)

## Casos de Uso

### Caso 1: Organización de Clases en Packages

```
MyProject (package)
  ├─ User (class)
  ├─ Product (class)
  └─ Order (class)

Utilities (package)
  ├─ Logger (class)
  └─ Helper (interface)
```

**Pasos:**
1. Crea los dos packages
2. Crea las clases
3. Arrastra cada clase al package correspondiente
4. Mover todo el package mueve las clases juntas

### Caso 2: Subpaquetes (No soportado aún)

Por ahora, no puedes tener packages dentro de packages.
Esto se agregará en una futura fase.

### Caso 3: Reorganizar Rápidamente

1. Arrastra clase fuera del package actual
2. Arrastra clase al nuevo package
3. Los hijos del package anterior se actualizan automáticamente

## Comportamiento en Diferentes Situaciones

### Cuando Copias un Diagrama
- ✅ Los anchorings se copian
- ✅ Los nodos anclados quedan en el mismo package

### Cuando Borras un Package
- ✅ Sus hijos se desanclan automáticamente
- ✅ Los hijos NO se borran, solo se desanclan

### Cuando Borras un Nodo Anclado
- ✅ Se elimina del diagrama
- ✅ Se desancla automáticamente del package

### Cuando Cambias el Tipo de un Nodo
- ✅ El anchoring se mantiene
- ✅ Puedes cambiar una clase a interface sin problemas

### Cuando Exportas/Sincronizas
- ⚠️ **Los anchorings NO se guardan en el DSL**
- ℹ️ Son solo visuales/runtime
- ℹ️ Próxima vez que abras, los nodos no estarán anclados

## Performance

- Detección de colisión: O(n) donde n = número de packages
- Lookups de parent/child: O(1) usando Maps internas
- Rendering: Solo actualiza cuando cambia la colisión

Es rápido incluso con 100+ nodos.

## Troubleshooting

### "El nodo no se ancla cuando lo suelto en el package"
1. ¿Está el nodo completamente dentro del package?
   - Debe estar al menos 10px adentro del borde
2. ¿El package está seleccionado?
   - No importa, puede estar deseleccionado
3. ¿El nodo tiene ya un parent?
   - Puede cambiar de parent sin problemas

### "El nodo se movió lejos cuando arrastré el package"
- ¡Es normal! El offset se calcula correctamente
- El nodo debería mantener su posición relativa
- Verifica que el offset sea el esperado

### "No puedo ver que el package está recibiendo el drop"
1. ¿El borde está verde?
   - Mira el color del borde mientras arrastras
2. ¿El nodo está completamente dentro?
   - Acércalo más al centro del package
3. ¿Qué tipo de nodo es?
   - Solo class, interface, enum se pueden anclar
   - Los packages NO se pueden anclar (aún)

### "El Sidebar no muestra el parent/children"
1. ¿Seleccionaste el nodo correcto?
   - Click directo sobre el nodo
2. ¿El nodo está realmente anclado?
   - Intenta arrastrarlo fuera y dentro de nuevo
3. ¿Recargaste la página?
   - Los anchorings se pierden al recargar (aún no se persisten)

## Atajos y Tips

- **Drag rápido:** Arrastra, suelta, listo - no necesitas confirmación
- **Feedback visual:** El borde verde es tu confirmación de colisión
- **Desanclar rápido:** Click en el 🔗 del Sidebar
- **Mover junto:** Siempre arrastra el package, no los hijos
- **Ver estructura:** Abre el Sidebar del package para ver todos los hijos

## Limitaciones Actuales

1. **No hay persistencia:** Los anchorings se pierden al cerrar
2. **No hay nested packages:** Packages no pueden contener packages
3. **No hay validación circular:** (aunque el diseño lo previene)
4. **No hay undo/redo:** Para anchorings
5. **No hay búsqueda:** Basada en packages

## Próximas Mejoras Planeadas

- [ ] Persistencia en DSL (guardar anchorings)
- [ ] Nested packages (packages dentro de packages)
- [ ] Undo/Redo para anchorings
- [ ] Icono 🔗 en nodo anclado
- [ ] Highlight visual de padres/hijos
- [ ] Búsqueda de nodos por package

## API para Desarrolladores

Si necesitas acceder a la información de anchorings:

```typescript
// En un componente React
import { useDiagramStore } from './useDiagramStore';

const MyComponent = () => {
  const getParent = useDiagramStore(s => s.getParent);
  const getChildren = useDiagramStore(s => s.getChildren);
  const addChild = useDiagramStore(s => s.addChild);
  const removeChild = useDiagramStore(s => s.removeChild);

  // Obtener parent de un nodo
  const parentId = getParent('node_123');

  // Obtener children de un package
  const childrenIds = getChildren('package_456');

  // Anclar un nodo
  addChild('package_456', 'node_123');

  // Desanclar
  removeChild('package_456', 'node_123');

  return (
    <div>
      Parent: {parentId}
      Children: {childrenIds.join(', ')}
    </div>
  );
};
```

## Soporte

Para reportar bugs o sugerencias:
1. Describe el paso a paso que reprodujo el bug
2. Incluye el estado de los nodos (anclados, sueltos, etc.)
3. Menciona si el bug ocurre también sin anchorings
