# REFACTORING_PLAN — Quick Start Guide

📖 **Lee primero**: [REFACTORING_PLAN.md](./REFACTORING_PLAN.md) (completo y accionable)

---

## 🎯 En 60 segundos

**Qué**: Refactorizar lazychart de monolito a arquitectura modular en 8 fases.

**Por qué**: Facilitar agregar nuevos tipos de diagramas, mejorar testabilidad, mantener código limpio.

**Tiempo total**: ~15.5 horas de desarrollo.

**Resultado**: 
- Carpeta `src/shared/` (tipos base, utilidades reutilizables)
- Carpeta `src/diagrams/class/` (lógica específica de UML)
- Nuevas features: Package nodes, collision detection, UI mejorada

---

## 🗂️ Estructura del Plan

```
REFACTORING_PLAN.md
├── 1. OVERVIEW              <- Lee esto primero
├── 2. FASE 1 (2h)           <- Refactor types e imports
├── 3. FASE 2 (3h)           <- Extract layout, markers, constants
├── 4. FASE 3 (2h)           <- Package Node (nuevo tipo UML)
├── 5. FASE 4 (2h)           <- Collision detection
├── 6. FASE 5 (2h)           <- Cascading moves
├── 7. FASE 6 (1h)           <- VisibilityButton UI
├── 8. FASE 7 (1.5h)         <- DSL parser para packages
├── 9. FASE 8 (2h)           <- Testing e integración
├── 10. Estructura Final      <- Carpetas resultado
├── 11. Orden Recomendado    <- Cómo ejecutar
├── 12-15. Riesgos, Decisiones, Checklist
```

---

## ⚡ Quick Checklist: ¿Por dónde empiezo?

### Semana 1 (5-6 horas)

- [ ] **Lunes**: Lee OVERVIEW + Fase 1-2 (planificación)
- [ ] **Martes-Miércoles**: Ejecuta Fase 1 (2h) + Fase 2 (3h)
  - Refactor types.ts → shared/ + diagrams/class/
  - Extract layout.ts, markers.ts, constants.ts
  - Compilar y verificar imports
- [ ] **Jueves**: Fase 6 (1h) - UI quick win visible
  - VisibilityButton component
  - Integrar en Sidebar
  - **Resultado**: Feature visible que mejora UX inmediatamente

### Semana 2 (9.5 horas)

- [ ] **Lunes**: Fase 3 (2h) - Package Node
  - Tipos, parser, validator, renderer
- [ ] **Martes-Miércoles**: Fase 4 + 5 (4h) - Collision + Cascading
  - collision.ts utilities
  - Store actions
  - Hook useDragWithCollision
  - **Resultado**: Feature completa de anchoring visual
- [ ] **Jueves**: Fase 7 (1.5h) - DSL support
  - Parser + serializer para packages
- [ ] **Viernes**: Fase 8 (2h) - Testing
  - Unit tests
  - E2E
  - Validación

---

## 🔍 Por Fase: Lo Más Importante

### Fase 1: Estructura de Capas (2h)
**Qué hacer**: Reorganizar tipos sin cambiar lógica.
- Crear `src/shared/types/base.ts` (Point, Visibility, etc.)
- Crear `src/diagrams/class/types.ts` (UMLAttribute, ClassDiagramNode, etc.)
- Actualizar imports en 7 archivos
- **Riesgo**: Imports rotos → **Mitigación**: Compilar después de cada cambio

### Fase 2: Extract de Lógica (3h)
**Qué hacer**: Sacar funciones monolíticas a módulos.
- Extract `classLayout.ts` (calcWidth, calcHeight, measureText)
- Extract `markers.ts` (definiciones de relaciones)
- Extract `constants.ts` (tamaños, colores)
- Refactor `ClassNode.tsx` → `ClassNodeRenderer.tsx`
- **Riesgo**: Lógica se quiebra → **Mitigación**: Test visual después

### Fase 3: Package Node (2h)
**Qué hacer**: Agregar nuevo tipo de diagrama.
- Actualizar `ClassDiagramNode` type
- Actualizar parser DSL
- Crear validator
- Crear `PackageNodeRenderer.tsx`
- **Riesgo**: Validación incorrecta → **Mitigación**: Test edge cases

### Fase 4: Collision Detection (2h)
**Qué hacer**: Detectar cuándo un nodo está dentro de un package.
- `collision.ts` (puro, testeable)
- Store actions para parent-child
- Hook `useDragWithCollision`
- **Riesgo**: Bugs de geometría → **Mitigación**: Test exhaustivo

### Fase 5: Cascading Moves (2h)
**Qué hacer**: Mover hijos cuando se mueve el padre.
- Store action `moveNodeWithChildren`
- Actualizar drag handlers
- **Riesgo**: Hijos se mueven al revés → **Mitigación**: Test offset

### Fase 6: VisibilityButton (1h)
**Qué hacer**: Mejorar UI de privacidad.
- Crear `VisibilityButton.tsx` component
- Reemplazar `<select>` en Sidebar
- **Beneficio**: Feature visible + rápida

### Fase 7: DSL Parser (1.5h)
**Qué hacer**: Serializar packages a DSL.
- Agregar parser para "package Name"
- Crear serializer
- **Nota**: DSL no persiste anchoring (es intencional)

### Fase 8: Testing (2h)
**Qué hacer**: Validar todo funciona junto.
- Unit tests: collision.ts
- Integration tests: cascading
- E2E: crear → anclar → mover → desanclar

---

## 💡 Conceptos Clave

### Shared vs Diagrams

```
shared/         <- Lo que usan TODOS los diagramas
  types/        <- Point, Rect, Visibility (agnóstico)
  utils/        <- geometry, collision, textMeasurement
  components/   <- VisibilityButton (reutilizable)

diagrams/       <- Lo que es específico de UN diagrama
  class/        <- Lógica y componentes de UML class
    types/      <- UMLAttribute, ClassDiagramNode (específico)
    layout/     <- calcWidth, calcHeight (específico)
    constants/  <- HEADER_H, NODE_COLORS (específico)
    components/ <- ClassNodeRenderer, PackageNodeRenderer
```

### Package = Contenedor Visual

```
┌────┐
│pkg │  <- pestaña
├────┴───────────┐
│ MyPackage      │
│  [Class1]      │ <- hijo anclado
│  [Class2]      │ <- hijo anclado
│                │
└────────────────┘

children: ["class1", "class2"]  <- almacenado en store
```

### Collision Detection Flow

```
1. Usuario arrastra nodo
2. onDragMove: calcular nueva posición
3. findContainingPackage(newPos, allNodes) → ¿En qué paquete estoy?
4. Si cambió: emitir evento visual (resaltar package)
5. onDragEnd: 
   - Si dentro de package → addChild() ✓
   - Si fuera → removeChild() ✓
```

### Cascading Moves Flow

```
moveNodeWithChildren(packageId, newPos)
  ↓
  Calcular offset = newPos - oldPos
  ↓
  Para cada hijo en package.children:
    childNewPos = childOldPos + offset
    updateNode(childId, pos: childNewPos)
```

---

## ⚠️ Riesgos Principales

| Riesgo | Solución |
|--------|----------|
| Imports rotos | Hacer 1 cambio a la vez, compilar después |
| Collision detection buggy | Test exhaustivo con edge cases |
| Cascading moves rompe UI | Test básico: mover 100px, verificar hijos se mueven 100px |
| Performance | Lazy-calculate AABB solo cuando se necesita |
| DSL pierde anchoring | Documentado intentionalmente (future: guardar en JSON) |

---

## 🚀 Al Terminar Fase 8

✅ Proyecto refactorizado con arquitectura modular
✅ Nuevas features (Packages, collision detection, UI mejorada)
✅ Tests que validan funcionalidad
✅ Documentación clara en código

**Next steps**:
- Undo/redo (feature request común)
- Persist a localStorage
- Soportar otro tipo de diagrama (ER, Secuencia)

---

## 📚 Documentación Relacionada

- **[REFACTORING_PLAN.md](./REFACTORING_PLAN.md)** — Plan completo y detallado (lo que estás leyendo)
- **[ARCHITECTURE.md](./ARCHITECTURE.md)** — Arquitectura general del proyecto
- **[README.md](./README.md)** — Setup y overview general

---

## 🤔 Preguntas Frecuentes

**¿Puedo hacer las fases en otro orden?**
No recomendado. 1-2 son base (necesarias para 3-8). Pero 3-7 son relativamente independientes. 8 es al final.

**¿Cuánto tiempo si soy lento?**
Estimaciones son para 1 dev experimentado. Agregar 25-50% si eres nuevo en la codebase.

**¿Qué pasa si me equivoco?**
Git commits pequeños después de cada fase. Si algo sale mal, `git reset --hard` al último commit de fase anterior.

**¿Necesito TypeScript stricto?**
Recomendado. El plan asume `strict: true` en tsconfig.

**¿Y si el cliente quiere cambios a mitad?**
Termina al menos Fase 2 (es base). Luego puedes parar y mergear.

---

**Última actualización**: 2026-04-29

**Status**: ✅ Listo para ejecutar

---

### Comandos útiles mientras ejecutas el plan

```bash
# Ver cambios desde último commit
git status
git diff

# Compilar (si es vite)
npm run dev      # dev server
npm run build    # build

# Tests
npm run test
npm run test -- --coverage

# Buscar imports de un archivo
grep -r "from './types'" src/

# Ver estructura de carpetas
tree src/
```

---

¿Listo? → Abre `REFACTORING_PLAN.md` y comienza por **Sección 1. OVERVIEW**.
