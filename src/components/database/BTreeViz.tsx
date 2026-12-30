import type { BTreeStepConfig } from '@/types';

interface BTreeVizProps {
  config: BTreeStepConfig;
}

export function BTreeViz({ config }: BTreeVizProps) {
  const visited = new Set(config.visitedNodes);

  const nodeStyle = (id: string) => {
    const active = visited.has(id);
    return {
      padding: '6px 12px',
      borderRadius: 9,
      border: `1.5px solid ${active ? 'var(--accent)' : 'var(--edge)'}`,
      background: active ? 'var(--accent-soft)' : 'var(--face)',
      color: active ? 'var(--accent-2)' : 'var(--ink)',
      fontFamily: 'var(--mono)',
      fontSize: 12,
      fontWeight: 700,
      boxShadow: active ? '2px 2px 0 var(--accent)' : '2px 2px 0 var(--line-2)',
      whiteSpace: 'nowrap' as const,
    };
  };

  return (
    <div
      className="sq-slab sq-slab--aside"
      style={{ padding: 14, width: '100%', maxWidth: 420 }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 12,
        }}
      >
        <span style={{ fontFamily: 'var(--mono)', fontSize: 12, fontWeight: 700, color: 'var(--ink)' }}>
          {config.indexName}
        </span>
        <span className="sq-count-badge">{config.totalKeys} keys</span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18 }}>
        {/* Root */}
        <div className={visited.has('root') ? 'anim-visit-a' : ''} style={nodeStyle('root')}>
          [ 105 ]
        </div>

        {/* Internal Level */}
        <div style={{ display: 'flex', justifyContent: 'space-around', width: '100%', position: 'relative' }}>
          <svg
            style={{ position: 'absolute', top: -18, left: 0, width: '100%', height: 18, overflow: 'visible', pointerEvents: 'none' }}
            viewBox="0 0 360 18"
            preserveAspectRatio="none"
          >
            <line
              x1="180"
              y1="0"
              x2="90"
              y2="18"
              stroke={visited.has('internal-l') ? 'var(--accent)' : 'var(--line-2)'}
              strokeWidth={visited.has('internal-l') ? 2.5 : 1.5}
            />
            <line
              x1="180"
              y1="0"
              x2="270"
              y2="18"
              stroke={visited.has('internal-r') ? 'var(--accent)' : 'var(--line-2)'}
              strokeWidth={visited.has('internal-r') ? 2.5 : 1.5}
            />
          </svg>
          <div className={visited.has('internal-l') ? 'anim-visit-a' : ''} style={nodeStyle('internal-l')}>
            102 | 104
          </div>
          <div className={visited.has('internal-r') ? 'anim-visit-a' : ''} style={nodeStyle('internal-r')}>
            107 | 108
          </div>
        </div>

        {/* Leaf Level */}
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6, width: '100%' }}>
          {[
            { id: 'leaf-101', label: '101–102' },
            { id: 'leaf-104', label: '103–104' },
            { id: 'leaf-107', label: '105–107' },
            { id: 'leaf-109', label: '108–109' },
          ].map((leaf) => (
            <div
              key={leaf.id}
              className={visited.has(leaf.id) ? 'anim-visit-b' : ''}
              style={{
                ...nodeStyle(leaf.id),
                padding: '5px 7px',
                fontSize: 10.5,
              }}
            >
              {leaf.label}
            </div>
          ))}
        </div>
      </div>

      <div
        style={{
          marginTop: 14,
          paddingTop: 10,
          borderTop: '1px dashed var(--line-2)',
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 8,
          fontSize: 11.5,
        }}
      >
        <div style={{ background: 'var(--ok-soft)', color: 'var(--ok)', padding: '6px 9px', borderRadius: 8, fontWeight: 700 }}>
          Index hops: {config.hops}
        </div>
        <div style={{ background: 'var(--warn-soft)', color: 'var(--warn)', padding: '6px 9px', borderRadius: 8, fontWeight: 700 }}>
          Full scan: {config.seqScans} rows
        </div>
      </div>
    </div>
  );
}
