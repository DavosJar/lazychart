import { useState, useRef } from 'react';
import { useDiagramStore } from './useDiagramStore';

// ── LLM config ─────────────────────────────────────────────
// Cambia estos valores antes de usar
const LLM_API_KEY   = '';                               // ← pon tu API key aquí
const LLM_MODEL     = 'claude-opus-4-5';
const LLM_API_URL   = 'https://api.anthropic.com/v1/messages';
const LLM_MAX_TOKENS = 2000;

const SYSTEM_PROMPT = {
  role: 'system',
  content: `You are an expert assistant in software design and UML diagrams.
The user describes classes, entities, or structures and you return ONLY a valid JSON with this exact shape, no additional text, no markdown:

{
  "nodes": [
    {
      "id": "n_001",
      "type": "class",
      "name": "ClassName",
      "stereotype": null,
      "pos": { "x": 80, "y": 80 },
      "attributes": [
        { "vis": "-", "name": "id", "type": "Int" }
      ],
      "methods": [
        { "vis": "+", "name": "toString", "params": [], "return": "String" }
      ]
    }
  ],
  "relations": []
}

Rules:
- type can be: class | interface | abstract | enum
- vis can be: + | - | # | ~
- Distribute nodes without overlapping (x: 80-800, y: 80-500, minimum 200px separation)
- Ids must be unique: n_001, n_002...
- Return ONLY the JSON, nothing else.`,
};

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

export function ChatBox() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput]       = useState('');
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState('');
  const bottomRef               = useRef<HTMLDivElement>(null);

  const nodes    = useDiagramStore((s) => s.nodes);
  const addNode  = useDiagramStore((s) => s.addNode);

  const send = async () => {
    const text = input.trim();
    if (!text || loading) return;

    const newMessages: Message[] = [...messages, { role: 'user', content: text }];
    setMessages(newMessages);
    setInput('');
    setLoading(true);
    setError('');

    try {
      const res = await fetch(LLM_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type':        'application/json',
          'x-api-key':           LLM_API_KEY,
          'anthropic-version':   '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true',
        },
        body: JSON.stringify({
          model:      LLM_MODEL,
          max_tokens: LLM_MAX_TOKENS,
          system:     SYSTEM_PROMPT.content,
          messages:   newMessages.map((m) => ({ role: m.role, content: m.content })),
        }),
      });

      const data = await res.json();
      const raw  = data?.content?.[0]?.text ?? '';

      // Try to parse JSON from response
      let parsed: { nodes?: unknown[]; relations?: unknown[] } | null = null;
      try {
        const clean = raw.replace(/```json|```/g, '').trim();
        parsed = JSON.parse(clean);
      } catch {
        // Not JSON — show as text reply
      }

      if (parsed?.nodes && Array.isArray(parsed.nodes)) {
        // Merge: evitar duplicados por id
        const existingIds = new Set(nodes.map((n) => n.id));
        for (const n of parsed.nodes as Parameters<typeof addNode>[0][]) {
          if (!existingIds.has(n.id)) addNode(n);
        }
        setMessages([...newMessages, { role: 'assistant', content: '✓ Nodos generados en el canvas.' }]);
      } else {
        setMessages([...newMessages, { role: 'assistant', content: raw || 'Sin respuesta.' }]);
      }
    } catch (err) {
      setError('Error al conectar con la API.');
    } finally {
      setLoading(false);
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
    }
  };

  const onKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  return (
    <div className="flex flex-col h-full border-t border-gray-200">
      {/* Header */}
      <div className="px-3 py-1.5 border-b border-gray-200 shrink-0">
        <span className="text-[9px] font-mono text-gray-400 uppercase tracking-widest">ai assistant</span>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-3 py-2 flex flex-col gap-2 min-h-0">
        {messages.length === 0 && (
          <p className="text-[10px] font-mono text-gray-300 text-center mt-4">
            Describe your diagram here and the assistant will generate the corresponding nodes and relations on the canvas. You can also ask for suggestions or improvements to your design.
          </p>
        )}
        {messages.map((m, i) => (
          <div
            key={i}
            className={`text-[10px] font-mono rounded px-2 py-1.5 leading-relaxed whitespace-pre-wrap ${
              m.role === 'user'
                ? 'bg-gray-100 text-gray-700 self-end max-w-[90%]'
                : 'bg-white border border-gray-200 text-gray-600 self-start max-w-[90%]'
            }`}
          >
            {m.content}
          </div>
        ))}
        {loading && (
          <div className="text-[10px] font-mono text-gray-400 self-start">pensando…</div>
        )}
        {error && (
          <div className="text-[10px] font-mono text-red-400">{error}</div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="shrink-0 flex gap-1.5 p-2 border-t border-gray-200">
        <textarea
          rows={2}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={onKey}
          placeholder="Describe el diagrama… (Enter para enviar)"
          className="flex-1 resize-none text-[10px] font-mono border border-gray-300 rounded px-2 py-1 focus:outline-none focus:border-gray-500 leading-relaxed"
        />
        <button
          onClick={send}
          disabled={loading || !input.trim()}
          className="text-[10px] font-mono border border-gray-300 rounded px-2 hover:bg-gray-100 disabled:opacity-30 transition-colors shrink-0"
        >
          ↵
        </button>
      </div>
    </div>
  );
}
