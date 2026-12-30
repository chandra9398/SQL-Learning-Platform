import { tokenizeSql } from '@/engine/sql/highlighter';

interface SqlPlaygroundEditorProps {
  value: string;
  onChange: (next: string) => void;
  onRun?: () => void;
  height?: number;
}

export function SqlPlaygroundEditor({
  value,
  onChange,
  onRun,
  height = 200,
}: SqlPlaygroundEditorProps) {
  const lines = tokenizeSql(value);

  return (
    <div
      style={{
        position: 'relative',
        height,
        borderRadius: 12,
        border: '1.5px solid var(--code-line)',
        background: 'var(--code-bg)',
        overflow: 'auto',
        fontFamily: 'var(--mono)',
        fontSize: 13,
        lineHeight: '22px',
      }}
    >
      {/* Highlighted underlay */}
      <pre
        aria-hidden="true"
        style={{
          margin: 0,
          padding: '12px 14px 12px 46px',
          whiteSpace: 'pre-wrap',
          wordBreak: 'break-word',
          pointerEvents: 'none',
          color: 'var(--code-ink)',
          minHeight: '100%',
        }}
      >
        {lines.map((tokens, i) => (
          <div key={i} style={{ minHeight: 22, position: 'relative' }}>
            <span
              style={{
                position: 'absolute',
                left: -36,
                width: 26,
                textAlign: 'right',
                color: '#6c665c',
                fontSize: 11,
                userSelect: 'none',
              }}
            >
              {i + 1}
            </span>
            {tokens.length === 0 ? ' ' : tokens.map((tok, j) => (
              <span key={j} className={tok.type === 'plain' ? undefined : `t-${tok.type}`}>
                {tok.value}
              </span>
            ))}
          </div>
        ))}
      </pre>

      {/* Editable transparent textarea overlay */}
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
            e.preventDefault();
            onRun?.();
          }
          if (e.key === 'Tab') {
            e.preventDefault();
            const el = e.currentTarget;
            const start = el.selectionStart;
            const end = el.selectionEnd;
            const next = `${value.slice(0, start)}  ${value.slice(end)}`;
            onChange(next);
            window.requestAnimationFrame(() => {
              el.selectionStart = el.selectionEnd = start + 2;
            });
          }
        }}
        spellCheck={false}
        aria-label="SQL query editor"
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          padding: '12px 14px 12px 46px',
          border: 'none',
          outline: 'none',
          resize: 'none',
          background: 'transparent',
          color: 'transparent',
          caretColor: '#f3f0e9',
          fontFamily: 'var(--mono)',
          fontSize: 13,
          lineHeight: '22px',
          whiteSpace: 'pre-wrap',
          wordBreak: 'break-word',
          overflow: 'hidden',
        }}
      />
    </div>
  );
}
