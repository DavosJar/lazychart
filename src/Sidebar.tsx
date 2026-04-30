import type { ChangeEvent } from 'react';
import type { ClassDiagramNode, NoteNode, UMLAttribute, UMLMethod, UMLEnumLiteral, ClassRelationType } from './diagrams/class/types';
import { VisibilityButton } from './shared/components';
import { useDiagramStore } from './useDiagramStore';

const TYPE_OPTIONS = ['String', 'Int', 'Float', 'Boolean', 'Date', 'List', 'Object', 'void', 'Any', 'Long', 'Double'];

const inputCls   = 'bg-white border border-gray-300 rounded px-1.5 py-0.5 text-xs font-mono text-gray-800 focus:outline-none focus:border-gray-500 w-full';
const selectCls  = 'bg-white border border-gray-300 rounded px-1 py-0.5 text-xs font-mono text-gray-800 focus:outline-none focus:border-gray-500';
const labelCls   = 'text-xs font-mono text-gray-400 uppercase tracking-wide';
const sectionCls = 'mb-4';
const titleCls   = 'text-[9px] font-mono text-gray-400 uppercase tracking-widest pb-1 border-b border-gray-200 mb-2';
const addBtnCls  = 'mt-1.5 w-full text-[10px] font-mono text-gray-400 border border-dashed border-gray-300 rounded py-1 hover:border-gray-500 hover:text-gray-600 transition-colors';
const rmBtnCls   = 'text-gray-400 hover:text-red-500 font-mono text-sm leading-none';

export function Sidebar() {
  const selectedNodeId = useDiagramStore((s) => s.selectedNodeId);
  const selectedRelationId = useDiagramStore((s) => s.selectedRelationId);
  const nodes          = useDiagramStore((s) => s.nodes);
  const relations      = useDiagramStore((s) => s.relations);
  const updateNode     = useDiagramStore((s) => s.updateNode);
  const deleteNode     = useDiagramStore((s) => s.deleteNode);
  const updateRelation = useDiagramStore((s) => s.updateRelation);
  const deleteRelation = useDiagramStore((s) => s.deleteRelation);
  const removeChild    = useDiagramStore((s) => s.removeChild);
  const getParent      = useDiagramStore((s) => s.getParent);
  const getChildren    = useDiagramStore((s) => s.getChildren);

  const node     = nodes.find((n) => n.id === selectedNodeId) ?? null;
  const relation = relations.find((r) => r.id === selectedRelationId) ?? null;
  const parentId = node ? getParent(node.id) : null;
  const childrenIds = node ? getChildren(node.id) : [];

  // ── Attribute handlers ──────────────────────────────────
  const onAttrChange = (idx: number, field: keyof UMLAttribute, value: string) => {
    if (!node || node.type === 'package') return;
    updateNode(node.id, {
      attributes: (node as ClassDiagramNode).attributes.map((a, i) => i === idx ? { ...a, [field]: value } : a),
    });
  };
  const addAttr = () => {
    if (!node || node.type === 'package') return;
    updateNode(node.id, { attributes: [...(node as ClassDiagramNode).attributes, { vis: '-', name: 'newAttr', type: 'String' }] });
  };
  const removeAttr = (idx: number) => {
    if (!node || node.type === 'package') return;
    updateNode(node.id, { attributes: (node as ClassDiagramNode).attributes.filter((_, i) => i !== idx) });
  };

  // ── Method handlers ─────────────────────────────────────
  const onMethodChange = (idx: number, field: keyof UMLMethod, value: unknown) => {
    if (!node || node.type === 'package') return;
    updateNode(node.id, {
      methods: (node as ClassDiagramNode).methods.map((m, i) => (i === idx ? { ...m, [field]: value } : m)),
    });
  };

  const addParam = (mIdx: number) => {
    if (!node || node.type === 'package') return;
    const method = (node as ClassDiagramNode).methods[mIdx];
    onMethodChange(mIdx, 'params', [...method.params, 'arg: String']);
  };

  const updateParam = (mIdx: number, pIdx: number, value: string) => {
    if (!node || node.type === 'package') return;
    const method = (node as ClassDiagramNode).methods[mIdx];
    const newParams = method.params.map((p, i) => (i === pIdx ? value : p));
    onMethodChange(mIdx, 'params', newParams);
  };

  const removeParam = (mIdx: number, pIdx: number) => {
    if (!node || node.type === 'package') return;
    const method = (node as ClassDiagramNode).methods[mIdx];
    onMethodChange(mIdx, 'params', method.params.filter((_, i) => i !== pIdx));
  };
  const addMethod = () => {
    if (!node || node.type === 'package') return;
    updateNode(node.id, { methods: [...(node as ClassDiagramNode).methods, { vis: '+', name: 'method', params: [], return: 'void' }] });
  };
  const removeMethod = (idx: number) => {
    if (!node || node.type === 'package') return;
    updateNode(node.id, { methods: (node as ClassDiagramNode).methods.filter((_, i) => i !== idx) });
  };

  // ── Literal handlers (enum) ─────────────────────────────
  const onLiteralChange = (idx: number, value: string) => {
    if (!node || node.type === 'package') return;
    updateNode(node.id, {
      literals: (node as ClassDiagramNode).literals.map((l, i) => i === idx ? { name: value } : l),
    });
  };
  const addLiteral = () => {
    if (!node || node.type === 'package') return;
    updateNode(node.id, { literals: [...(node as ClassDiagramNode).literals, { name: 'VALUE' }] });
  };
  const removeLiteral = (idx: number) => {
    if (!node || node.type === 'package') return;
    updateNode(node.id, { literals: (node as ClassDiagramNode).literals.filter((_, i) => i !== idx) });
  };

  // ── Empty state ─────────────────────────────────────────
  if (!node && !relation) {
    return (
      <aside className="w-64 shrink-0 bg-gray-50 border-l border-gray-200 flex items-center justify-center min-h-[80px]">
        <p className="text-xs font-mono text-gray-400 text-center leading-relaxed">
          —<br />select a node or relation
        </p>
      </aside>
    );
  }

  // ── Relation Sidebar ─────────────────────────────────────
  if (relation) {
    return (
      <aside className="w-64 shrink-0 bg-gray-50 border-l border-gray-200 flex flex-col overflow-hidden">
        <div className="px-3 py-2 border-b border-gray-200 flex items-center gap-2 shrink-0">
          <span className="text-[10px] font-mono text-gray-400 uppercase tracking-widest flex-1">relation properties</span>
          <button
            onClick={() => deleteRelation(relation.id)}
            className="text-[10px] font-mono text-red-400 hover:text-red-600 border border-red-200 hover:border-red-400 rounded px-1.5 py-0.5 transition-colors"
          >
            ✕
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-3">
          <div className={sectionCls}>
            <div className={titleCls}>type</div>
            <select
              value={relation.type}
              onChange={(e: ChangeEvent<HTMLSelectElement>) => updateRelation(relation.id, { type: e.target.value as ClassRelationType })}
              className={`${selectCls} w-full`}
            >
              {(['association', 'dependency', 'inheritance', 'implementation', 'composition', 'aggregation'] as const).map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>

          <div className={sectionCls}>
            <div className={titleCls}>label</div>
            <input
              type="text"
              value={relation.label || ''}
              onChange={(e) => updateRelation(relation.id, { label: e.target.value })}
              className={inputCls}
              placeholder="e.g. uses, belongs to..."
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className={sectionCls}>
              <div className={titleCls}>from card.</div>
              <input
                type="text"
                value={relation.fromCardinality || ''}
                onChange={(e) => updateRelation(relation.id, { fromCardinality: e.target.value })}
                className={inputCls}
                placeholder="1, 0..*"
              />
            </div>
            <div className={sectionCls}>
              <div className={titleCls}>to card.</div>
              <input
                type="text"
                value={relation.toCardinality || ''}
                onChange={(e) => updateRelation(relation.id, { toCardinality: e.target.value })}
                className={inputCls}
                placeholder="*, 1..1"
              />
            </div>
          </div>
        </div>
      </aside>
    );
  }

  // At this point node is guaranteed to exist (we returned if !node && !relation, and if relation)
  if (!node) return null;

  // ── NOTE NODE SIDEBAR ──────────────────────────────────
  if (node.type === 'note') {
    const noteNode = node as NoteNode;
    return (
      <aside className="w-64 shrink-0 bg-gray-50 border-l border-gray-200 flex flex-col overflow-hidden">
        <div className="px-3 py-2 border-b border-gray-200 flex items-center gap-2 shrink-0">
          <span className="text-[10px] font-mono text-gray-400 uppercase tracking-widest flex-1">note properties</span>
          <button
            onClick={() => deleteNode(node.id)}
            className="text-[10px] font-mono text-red-400 hover:text-red-600 border border-red-200 hover:border-red-400 rounded px-1.5 py-0.5 transition-colors"
          >
            ✕
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3">
          {/* ── Identity ─────────────────────────────── */}
          <div className={sectionCls}>
            <div className={titleCls}>identity</div>

            <div className="mb-2">
              <label className={labelCls}>name</label>
              <input
                type="text"
                value={node.name}
                onChange={(e: ChangeEvent<HTMLInputElement>) =>
                  updateNode(node.id, { name: e.target.value })
                }
                className={`${inputCls} mt-0.5`}
              />
            </div>

            <div className="mb-2">
              <label className={labelCls}>type</label>
              <div className="mt-0.5 px-1.5 py-0.5 bg-yellow-50 rounded text-xs font-mono text-yellow-700 border border-yellow-200">
                note
              </div>
            </div>
          </div>

          {/* ── Note Content ─────────────────────────── */}
          <div className={sectionCls}>
            <div className={titleCls}>content</div>
            <div className="flex flex-col gap-1">
              {noteNode.content.map((line, idx) => (
                <div key={idx} className="grid grid-cols-[1fr_18px] gap-1 items-center">
                  <input
                    type="text"
                    value={line}
                    onChange={(e: ChangeEvent<HTMLInputElement>) => {
                      const newContent = [...noteNode.content];
                      newContent[idx] = e.target.value;
                      updateNode(node.id, { content: newContent });
                    }}
                    className={inputCls}
                  />
                  <button
                    onClick={() => {
                      const newContent = noteNode.content.filter((_, i) => i !== idx);
                      updateNode(node.id, { content: newContent });
                    }}
                    className={rmBtnCls}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
            <button
              onClick={() => updateNode(node.id, { content: [...noteNode.content, 'New line'] })}
              className={addBtnCls}
            >
              + line
            </button>
          </div>

          {/* ── Attached To ──────────────────────────── */}
          <div className={sectionCls}>
            <div className={titleCls}>attached to</div>
            <input
              type="text"
              value={noteNode.attachedToName || ''}
              onChange={(e: ChangeEvent<HTMLInputElement>) =>
                updateNode(node.id, { attachedToName: e.target.value || undefined })
              }
              className={inputCls}
              placeholder="Node name to attach to..."
            />
          </div>
        </div>
      </aside>
    );
  }

  // ── PACKAGE NODE SIDEBAR ─────────────────────────────────
  if (node.type === 'package') {
    return (
      <aside className="w-64 shrink-0 bg-gray-50 border-l border-gray-200 flex flex-col overflow-hidden">
        <div className="px-3 py-2 border-b border-gray-200 flex items-center gap-2 shrink-0">
          <span className="text-[10px] font-mono text-gray-400 uppercase tracking-widest flex-1">package properties</span>
          <button
            onClick={() => deleteNode(node.id)}
            className="text-[10px] font-mono text-red-400 hover:text-red-600 border border-red-200 hover:border-red-400 rounded px-1.5 py-0.5 transition-colors"
          >
            ✕
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3">
          {/* ── Identity ─────────────────────────────────── */}
          <div className={sectionCls}>
            <div className={titleCls}>identity</div>

            <div className="mb-2">
              <label className={labelCls}>name</label>
              <input
                type="text"
                value={node.name}
                onChange={(e: ChangeEvent<HTMLInputElement>) =>
                  updateNode(node.id, { name: e.target.value })
                }
                className={`${inputCls} mt-0.5`}
              />
            </div>

            <div className="mb-2">
              <label className={labelCls}>type</label>
              <div className="mt-0.5 px-1.5 py-0.5 bg-gray-100 rounded text-xs font-mono text-gray-600 border border-gray-200">
                package
              </div>
            </div>
          </div>

          {/* ── Package: Children ─────────────────────────── */}
          <div className={sectionCls}>
            <div className={titleCls}>children (anchored nodes)</div>
            {childrenIds.length === 0 ? (
              <p className="text-[10px] font-mono text-gray-400 italic">
                (drag nodes over this package to anchor them)
              </p>
            ) : (
              <div className="flex flex-col gap-1 max-h-32 overflow-y-auto">
                {childrenIds.map((childId) => {
                  const childNode = nodes.find((n) => n.id === childId);
                  return (
                    <div key={childId} className="flex items-center justify-between bg-white rounded px-1.5 py-0.5 text-[10px] font-mono">
                      <span className="text-gray-600">{childNode?.name || 'unknown'}</span>
                      <button
                        onClick={() => removeChild(node.id, childId)}
                        className={rmBtnCls}
                      >
                        ×
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </aside>
    );
  }

  // ── CLASS DIAGRAM NODE SIDEBAR ───────────────────────────
  const classNode = node as ClassDiagramNode;
  const isEnum       = classNode.type === 'enum';
  const isInterface  = classNode.type === 'interface';
  const hasMethods   = classNode.type === 'class' || classNode.type === 'abstract';

  return (
    <aside className="w-64 shrink-0 bg-gray-50 border-l border-gray-200 flex flex-col overflow-hidden">
      {/* Header */}
      <div className="px-3 py-2 border-b border-gray-200 flex items-center gap-2 shrink-0">
        <span className="text-[10px] font-mono text-gray-400 uppercase tracking-widest flex-1">properties</span>
        <button
          onClick={() => deleteNode(node.id)}
          className="text-[10px] font-mono text-red-400 hover:text-red-600 border border-red-200 hover:border-red-400 rounded px-1.5 py-0.5 transition-colors"
        >
          ✕
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3">

        {/* ── Identity ─────────────────────────────────── */}
        <div className={sectionCls}>
          <div className={titleCls}>identity</div>

          <div className="mb-2">
            <label className={labelCls}>name</label>
            <input
              type="text"
              value={node.name}
              onChange={(e: ChangeEvent<HTMLInputElement>) =>
                updateNode(node.id, { name: e.target.value })
              }
              className={`${inputCls} mt-0.5`}
            />
          </div>

          <div className="mb-2">
            <label className={labelCls}>type</label>
            <select
              value={classNode.type}
              onChange={(e: ChangeEvent<HTMLSelectElement>) => {
                const t = e.target.value as ClassDiagramNode['type'];
                updateNode(node.id, {
                  type: t,
                  stereotype: t !== 'class' ? t : null,
                  // Smart cleanup based on type
                  literals:   t === 'enum' ? (classNode.literals.length ? classNode.literals : [{ name: 'VALUE' }]) : [],
                  attributes: t !== 'enum' && t !== 'interface' ? classNode.attributes : [],
                  methods:    (t === 'class' || t === 'abstract' || t === 'interface') ? classNode.methods : [],
                });
              }}
              className={`${selectCls} w-full mt-0.5`}
            >
              {(['class', 'interface', 'abstract', 'enum'] as const).map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
        </div>

        {/* ── Parent Package ────────────────────────────── */}
        {parentId && (
          <div className={sectionCls}>
            <div className={titleCls}>anchored in package</div>
            <div className="flex items-center justify-between bg-blue-50 border border-blue-200 rounded px-1.5 py-0.5 text-[10px] font-mono">
              <span className="text-blue-700">{nodes.find((n) => n.id === parentId)?.name || 'unknown'}</span>
              <button
                onClick={() => removeChild(parentId, node.id)}
                className="text-blue-400 hover:text-red-500 transition-colors"
              >
                🔗
              </button>
            </div>
          </div>
        )}

        {/* ── Enum: Literals ───────────────────────────── */}
        {isEnum && (
          <div className={sectionCls}>
            <div className={titleCls}>literals</div>
            <div className="flex flex-col gap-1">
              {classNode.literals.map((lit: UMLEnumLiteral, idx) => (
                <div key={idx} className="grid grid-cols-[1fr_18px] gap-1 items-center">
                  <input
                    type="text"
                    value={lit.name}
                    onChange={(e: ChangeEvent<HTMLInputElement>) =>
                      onLiteralChange(idx, e.target.value)
                    }
                    className={`${inputCls} uppercase`}
                  />
                  <button onClick={() => removeLiteral(idx)} className={rmBtnCls}>×</button>
                </div>
              ))}
            </div>
            <button onClick={addLiteral} className={addBtnCls}>+ literal</button>
          </div>
        )}

        {/* ── Non-enum & Non-interface: Attributes ──────── */}
        {!isEnum && !isInterface && (
          <div className={sectionCls}>
            <div className={titleCls}>attributes</div>
            <div className="flex flex-col gap-1">
              {classNode.attributes.map((attr, idx) => (
                <div key={idx} className="grid grid-cols-[24px_1fr_60px_18px] gap-1 items-center">
                  <VisibilityButton
                    value={attr.vis}
                    onChange={(v) => onAttrChange(idx, 'vis', v)}
                  />
                  <input
                    type="text"
                    value={attr.name}
                    onChange={(e: ChangeEvent<HTMLInputElement>) =>
                      onAttrChange(idx, 'name', e.target.value)
                    }
                    className={inputCls}
                  />
                  <select
                    value={attr.type}
                    onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                      onAttrChange(idx, 'type', e.target.value)
                    }
                    className={selectCls}
                  >
                    {TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                  <button onClick={() => removeAttr(idx)} className={rmBtnCls}>×</button>
                </div>
              ))}
            </div>
            <button onClick={addAttr} className={addBtnCls}>+ attribute</button>
          </div>
        )}

        {/* ── class / abstract / interface: Methods ─────── */}
        {(hasMethods || isInterface) && (
          <div className={sectionCls}>
            <div className={titleCls}>methods</div>
            <div className="flex flex-col gap-3">
              {classNode.methods.map((method, mIdx) => (
                <div key={mIdx} className="border border-gray-200 rounded p-1.5 bg-white shadow-sm">
                  <div className="grid grid-cols-[24px_1fr_60px_18px] gap-1 items-center mb-1.5">
                    <VisibilityButton
                      value={method.vis}
                      onChange={(v) => onMethodChange(mIdx, 'vis', v)}
                    />
                    <input
                      type="text"
                      value={method.name}
                      placeholder="name"
                      onChange={(e: ChangeEvent<HTMLInputElement>) =>
                        onMethodChange(mIdx, 'name', e.target.value)
                      }
                      className={inputCls}
                    />
                    <select
                      value={method.return}
                      onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                        onMethodChange(mIdx, 'return', e.target.value)
                      }
                      className={selectCls}
                    >
                      {TYPE_OPTIONS.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                    <button onClick={() => removeMethod(mIdx)} className={rmBtnCls}>
                      ×
                    </button>
                  </div>

                  {/* Parameters list for this method */}
                  <div className="pl-2 border-l-2 border-gray-100 ml-1">
                    <div className="flex flex-col gap-1">
                      {method.params.map((param, pIdx) => (
                        <div key={pIdx} className="grid grid-cols-[1fr_14px] gap-1 items-center">
                          <input
                            type="text"
                            value={param}
                            placeholder="arg: Type"
                            onChange={(e: ChangeEvent<HTMLInputElement>) =>
                              updateParam(mIdx, pIdx, e.target.value)
                            }
                            className="text-[10px] bg-gray-50 border border-gray-200 rounded px-1 py-0.5 font-mono text-gray-700 focus:outline-none focus:border-gray-400 w-full"
                          />
                          <button
                            onClick={() => removeParam(mIdx, pIdx)}
                            className="text-gray-300 hover:text-red-400 text-[10px]"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                    <button
                      onClick={() => addParam(mIdx)}
                      className="text-[9px] font-mono text-gray-400 hover:text-gray-600 mt-1"
                    >
                      + param
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <button onClick={addMethod} className={addBtnCls}>
              + method
            </button>
          </div>
        )}

      </div>
    </aside>
  );
}


