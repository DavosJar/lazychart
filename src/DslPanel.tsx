import { useState } from 'react';
import { useDiagramStore } from './useDiagramStore';
import { parseClassDiagram, generateDSL, validateDSL } from './diagrams/class/parser';
import { applyAutoLayout } from './diagrams/class/utils/autoLayout';
import { PACKAGE_HEADER_H, PACKAGE_PADDING } from './diagrams/class/constants';

// Helper to convert hierarchy (parentId -> childId[]) to child -> parent mapping
function hierarchyToNodeParent(hierarchy: Map<string, string[]>): Map<string, string> {
  const nodeParent = new Map<string, string>();
  for (const [parentId, childIds] of hierarchy.entries()) {
    for (const childId of childIds) {
      nodeParent.set(childId, parentId);
    }
  }
  return nodeParent;
}

// DSL simplificado — bidireccional canvas ↔ código
// Formato:
//   classchart {
//     package Domain {
//       class User {
//         - id : Int
//         + login() : Boolean
//       }
//     }
//   }

export function DslPanel() {
  const nodes = useDiagramStore((s) => s.nodes);
  const relations = useDiagramStore((s) => s.relations);
  const nodeParent = useDiagramStore((s) => s.nodeParent);
  const addNode = useDiagramStore((s) => s.addNode);
  const deleteNode = useDiagramStore((s) => s.deleteNode);
  const addRelation = useDiagramStore((s) => s.addRelation);
  const deleteRelation = useDiagramStore((s) => s.deleteRelation);

  const getFullDSL = () => {
    const fullDSL = generateDSL(nodes, relations, nodeParent);

    if (nodes.length > 0 || relations.length > 0) {
      return `classchart {\n${fullDSL}\n}`;
    }
    return fullDSL;
  };

  const [dsl, setDsl] = useState(getFullDSL);
  const [error, setError] = useState('');
  const [validationErrors, setValidationErrors] = useState<ReturnType<typeof validateDSL>>([]);

  const apply = () => {
    setError('');
    setValidationErrors([]);

    // Run DSL validation before parsing
    const errors = validateDSL(dsl);
    const criticalErrors = errors.filter(e => e.severity === 'error');

    if (criticalErrors.length > 0) {
      setValidationErrors(errors);
      setError(`DSL validation failed: ${criticalErrors.length} error(s) found`);
      return;
    }

    try {
      const { nodes: parsedNodes, relations: parsedRels, hierarchy } = parseClassDiagram(dsl);

      const existingNodes = [...nodes];
      const existingRels = [...relations];

      for (const n of existingNodes) deleteNode(n.id);
      for (const r of existingRels) deleteRelation(r.id);

      const nameToId = new Map<string, string>();

      // First pass: determine which nodes are children
      const childIds = new Set<string>();
      for (const children of hierarchy.values()) {
        for (const cid of children) childIds.add(cid);
      }

      // Check if parsed nodes have explicit positions from DSL (non-zero)
      const hasExplicitPositions = parsedNodes.some(n => n.pos.x !== 0 || n.pos.y !== 0);

      // If no explicit positions in DSL, apply auto-layout
      let nodesToAdd = parsedNodes;
      if (!hasExplicitPositions) {
        const tempNodeParent = hierarchyToNodeParent(hierarchy);
        nodesToAdd = applyAutoLayout(parsedNodes, tempNodeParent);
      }

      // Track which parsed IDs map to actual store IDs
      // This is needed because the parser generates new IDs (makeId())
      // but we need to maintain the hierarchy relationships
      const parsedIdToStoreId = new Map<string, string>();

      for (const n of nodesToAdd) {
        const old = existingNodes.find(en => en.name === n.name);
        const isChild = childIds.has(n.id);

        // Store the original parsed ID before any modifications
        const parsedId = n.id;
        let storeId = n.id;

        if (old) {
          storeId = old.id;
          n.id = storeId;
          // Keep old position only for root nodes that don't have explicit DSL positions
          if (!isChild && !hasExplicitPositions) {
            n.pos = old.pos;
          }
        }

        // For child nodes, ensure they have non-negative relative positions
        if (isChild) {
          if (n.pos.x < 0 || n.pos.y < 0) {
            // Clamp to non-negative (relative to parent package)
            n.pos = {
              x: Math.max(0, n.pos.x),
              y: Math.max(0, n.pos.y),
            };
          } else if (n.pos.x === 0 && n.pos.y === 0) {
            // Set sensible default if position is (0,0)
            n.pos = { x: PACKAGE_PADDING, y: PACKAGE_HEADER_H + PACKAGE_PADDING };
          }
        }

        // Map the parsed node's id (from parser) to the actual store id
        parsedIdToStoreId.set(parsedId, storeId);
        nameToId.set(n.name, storeId);
        addNode(n);
      }

      // Now apply the hierarchy using the store's setHierarchy action
      // First, we need to convert the hierarchy to use store IDs (not parsed IDs)
      const hierarchyWithStoreIds = new Map<string, string[]>();
      for (const [parentId, childIds] of hierarchy.entries()) {
        const storeParentId = parsedIdToStoreId.get(parentId) || parentId;
        const storeChildIds = childIds.map(cid => parsedIdToStoreId.get(cid) || cid);
        hierarchyWithStoreIds.set(storeParentId, storeChildIds);
      }

      // Apply hierarchy to store (this updates nodeParent map and package children arrays)
      useDiagramStore.getState().setHierarchy(hierarchyWithStoreIds);

      for (const r of parsedRels) {
        const fId = nameToId.get(r.from);
        const tId = nameToId.get(r.to);
        if (fId && tId) {
          r.from = fId;
          r.to = tId;
          addRelation(r);
        }
      }
    } catch (e) {
      setError(String(e));
    }
  };

  const syncFromCanvas = () => {
    setDsl(getFullDSL());
    setError('');
  };

  return (
    <div className="flex flex-col h-full">
      <div className="px-3 py-1.5 border-b border-gray-200 flex items-center gap-2 shrink-0">
        <span className="text-[9px] font-mono text-gray-400 uppercase tracking-widest flex-1">dsl</span>
        <button
          onClick={syncFromCanvas}
          className="text-[9px] font-mono text-gray-400 border border-gray-200 rounded px-1.5 py-0.5 hover:border-gray-400 hover:text-gray-600 transition-colors"
          title="Sync from canvas"
        >
          ↓ sync
        </button>
        <button
          onClick={apply}
          className="text-[9px] font-mono bg-gray-900 text-white rounded px-2 py-0.5 hover:bg-gray-700 transition-colors"
          title="Ctrl+Enter"
        >
          ▶ run
        </button>
      </div>

      <textarea
        value={dsl}
        onChange={(e) => setDsl(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
            e.preventDefault();
            apply();
          }
          if (e.key === 'Tab') {
            e.preventDefault();
            const t = e.currentTarget;
            const s = t.selectionStart;
            setDsl(dsl.slice(0, s) + '  ' + dsl.slice(t.selectionEnd));
            requestAnimationFrame(() => { t.selectionStart = t.selectionEnd = s + 2; });
          }
        }}
        spellCheck={false}
        className="flex-1 resize-none font-mono text-[11px] text-gray-800 bg-gray-50 p-3 focus:outline-none leading-relaxed min-h-0"
        placeholder={`classchart {\n  package Domain {\n    class User {\n      - id : Int\n      + login() : Boolean\n    }\n  }\n\n  enum Status {\n    ACTIVE\n    INACTIVE\n  }\n}`}
      />

      {error && (
        <div className="px-3 py-1.5 text-[9px] font-mono text-red-500 border-t border-red-100 bg-red-50 shrink-0">
          ⚠ {error}
          {validationErrors.length > 0 && (
            <div className="mt-1 max-h-20 overflow-y-auto">
              {validationErrors.map((err, i) => (
                <div key={i} className={err.severity === 'error' ? 'text-red-600' : 'text-yellow-600'}>
                  {err.line && `[Line ${err.line}]`} {err.message}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
