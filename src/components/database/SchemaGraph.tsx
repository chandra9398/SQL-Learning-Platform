import '@xyflow/react/dist/style.css';
import {
  Background,
  BackgroundVariant,
  Controls,
  Handle,
  MarkerType,
  Position,
  ReactFlow,
  type Edge,
  type Node,
  type NodeProps,
} from '@xyflow/react';
import { KeyRound, Link2 } from 'lucide-react';
import {
  ECOMMERCE_RELATIONSHIPS,
  ECOMMERCE_TABLES,
  FK_COLORS,
} from '@/data/schemas/ecommerce';
import type { TableSchema } from '@/types';

interface TableNodeData extends Record<string, unknown> {
  schema: TableSchema;
  isSelected: boolean;
  onSelect: (id: number) => void;
}

function SchemaTableNode({ data }: NodeProps<Node<TableNodeData>>) {
  const { schema, isSelected, onSelect } = data;
  return (
    <div
      onClick={() => onSelect(schema.id)}
      className={`sq-slab sq-slab--table tone-${schema.tone}`}
      style={{
        width: 248,
        cursor: 'pointer',
        outline: isSelected ? '2.5px solid var(--accent)' : 'none',
        outlineOffset: 2,
      }}
    >
      <Handle type="target" position={Position.Left} style={{ background: 'var(--edge)', width: 8, height: 8 }} />
      <Handle type="source" position={Position.Right} style={{ background: 'var(--accent)', width: 8, height: 8 }} />
      <Handle type="target" position={Position.Top} id="top" style={{ background: 'var(--edge)', width: 7, height: 7 }} />
      <Handle type="source" position={Position.Bottom} id="bottom" style={{ background: 'var(--accent)', width: 7, height: 7 }} />

      <div className="sq-tb-head" style={{ height: 38 }}>
        <div className="sq-tb-name" style={{ fontSize: 13 }}>
          <span className="sq-tb-dot" />
          <span>{schema.name}</span>
        </div>
        <span className="sq-tb-count">{schema.rowCount}</span>
      </div>

      <div style={{ padding: '6px 10px 8px', display: 'flex', flexDirection: 'column', gap: 3 }}>
        {schema.columns.map((col) => (
          <div
            key={col.name}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 6,
              padding: '3px 6px',
              borderRadius: 5,
              background: col.primaryKey
                ? 'var(--c-soft)'
                : col.foreignKey
                  ? 'var(--surface-2)'
                  : 'transparent',
              fontFamily: 'var(--mono)',
              fontSize: 11,
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: col.primaryKey ? 700 : 500 }}>
              {col.primaryKey && <KeyRound size={11} style={{ color: 'var(--c-ink)' }} />}
              {col.foreignKey && (
                <Link2
                  size={11}
                  style={{ color: FK_COLORS[col.foreignKey.colorIndex % FK_COLORS.length] }}
                />
              )}
              {col.name}
            </span>
            <span style={{ fontSize: 9.5, color: 'var(--muted)' }}>{col.type}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

const nodeTypes = { schemaTable: SchemaTableNode };

interface SchemaGraphProps {
  selectedTableId: number;
  onSelectTable: (id: number) => void;
}

export function SchemaGraph({ selectedTableId, onSelectTable }: SchemaGraphProps) {
  const nodes: Node<TableNodeData>[] = ECOMMERCE_TABLES.map((schema) => ({
    id: schema.name,
    type: 'schemaTable',
    position: schema.position,
    data: {
      schema,
      isSelected: schema.id === selectedTableId,
      onSelect: onSelectTable,
    },
  }));

  const edges: Edge[] = ECOMMERCE_RELATIONSHIPS.map((rel) => {
    const color = FK_COLORS[rel.colorIndex % FK_COLORS.length];
    return {
      id: rel.id,
      source: rel.fromTable,
      target: rel.toTable,
      label: `${rel.fromCol} → ${rel.toCol} (${rel.cardinality})`,
      animated: true,
      style: { stroke: color, strokeWidth: 2 },
      labelStyle: {
        fontFamily: 'var(--mono)',
        fontSize: 10,
        fontWeight: 600,
        fill: 'var(--ink)',
      },
      labelBgStyle: {
        fill: 'var(--surface)',
        fillOpacity: 0.94,
        stroke: color,
        strokeWidth: 1,
      },
      labelBgPadding: [5, 3] as [number, number],
      labelBgBorderRadius: 6,
      markerEnd: {
        type: MarkerType.ArrowClosed,
        color,
      },
    };
  });

  return (
    <div
      style={{
        height: 430,
        width: '100%',
        borderRadius: 14,
        border: '1px solid var(--line-2)',
        background: 'var(--surface-2)',
        overflow: 'hidden',
      }}
    >
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        fitView
        fitViewOptions={{ padding: 0.22 }}
        proOptions={{ hideAttribution: true }}
        minZoom={0.45}
        maxZoom={1.5}
      >
        <Background variant={BackgroundVariant.Dots} gap={22} size={1.2} color="var(--line-2)" />
        <Controls showInteractive={false} />
      </ReactFlow>
    </div>
  );
}
