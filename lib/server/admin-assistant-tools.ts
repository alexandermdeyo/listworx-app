import type { SupabaseClient } from '@supabase/supabase-js';
import { ADMIN_READABLE } from '@/lib/admin-data-schema';

// Read-only data tools for the admin Assistant. Every table and column is checked
// against ADMIN_READABLE; nothing here can insert, update, delete, send or post.

const OPS = ['eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'ilike', 'in', 'is_null', 'not_null'] as const;
type Filter = { column: string; op: (typeof OPS)[number]; value?: unknown };

const filterSchema = {
  type: 'array',
  description: 'Optional filters, all must match. ilike uses % wildcards (e.g. "%paint%"). in takes an array.',
  items: {
    type: 'object',
    properties: { column: { type: 'string' }, op: { type: 'string', enum: [...OPS] }, value: {} },
    required: ['column', 'op'],
  },
};

export const ADMIN_TOOLS = [
  {
    name: 'query_table',
    description: 'Read rows from one ListWorx table (read only). Returns at most 100 rows. Use count_rows for totals.',
    input_schema: {
      type: 'object',
      properties: {
        table: { type: 'string', enum: Object.keys(ADMIN_READABLE) },
        columns: { type: 'array', items: { type: 'string' }, description: 'Columns to return. Omit for all readable columns.' },
        filters: filterSchema,
        order_by: { type: 'string' },
        ascending: { type: 'boolean' },
        limit: { type: 'integer', minimum: 1, maximum: 100 },
      },
      required: ['table'],
    },
  },
  {
    name: 'count_rows',
    description: 'Count rows in one ListWorx table that match the filters (read only).',
    input_schema: { type: 'object', properties: { table: { type: 'string', enum: Object.keys(ADMIN_READABLE) }, filters: filterSchema }, required: ['table'] },
  },
];

/** Table list for the system prompt. */
export function adminSchemaSummary() {
  return Object.entries(ADMIN_READABLE).map(([t, cols]) => `- ${t}: ${cols.join(', ')}`).join('\n');
}

function check(table: string, cols: string[]) {
  const allowed = ADMIN_READABLE[table];
  if (!allowed) throw new Error(`Table "${table}" is not available.`);
  const bad = cols.filter((c) => !allowed.includes(c));
  if (bad.length) throw new Error(`Not available in ${table}: ${bad.join(', ')}`);
  return allowed;
}

function applyFilters(q: any, filters: Filter[]) {
  for (const f of filters) {
    if (!OPS.includes(f.op)) throw new Error(`Unknown filter op ${f.op}`);
    if (f.op === 'is_null') q = q.is(f.column, null);
    else if (f.op === 'not_null') q = q.not(f.column, 'is', null);
    else if (f.op === 'in') q = q.in(f.column, Array.isArray(f.value) ? f.value : [f.value]);
    else q = q[f.op](f.column, f.value);
  }
  return q;
}

export async function runAdminTool(db: SupabaseClient<any>, name: string, input: any): Promise<string> {
  try {
    const table = String(input?.table || '');
    const filters: Filter[] = Array.isArray(input?.filters) ? input.filters : [];
    const allowed = check(table, filters.map((f) => f.column));
    if (name === 'count_rows') {
      const { count, error } = await applyFilters(db.from(table).select('*', { count: 'exact', head: true }), filters);
      if (error) throw new Error(error.message);
      return JSON.stringify({ table, count: count ?? 0 });
    }
    if (name === 'query_table') {
      const cols: string[] = Array.isArray(input?.columns) && input.columns.length ? input.columns : allowed;
      check(table, cols);
      if (input?.order_by) check(table, [input.order_by]);
      let q = applyFilters(db.from(table).select(cols.join(',')), filters);
      if (input?.order_by) q = q.order(input.order_by, { ascending: input.ascending === true });
      const limit = Math.min(100, Math.max(1, Number(input?.limit) || 25));
      const { data, error } = await q.limit(limit);
      if (error) throw new Error(error.message);
      const text = JSON.stringify({ table, rows: data });
      return text.length > 60000 ? text.slice(0, 60000) + '…(truncated: ask for fewer columns or rows)' : text;
    }
    throw new Error(`Unknown tool ${name}`);
  } catch (err: any) {
    return JSON.stringify({ error: err?.message || String(err) });
  }
}
