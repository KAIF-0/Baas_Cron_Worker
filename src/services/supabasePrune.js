import { createClient } from '@supabase/supabase-js';

const validateTarget = (target) => {
  const required = ['url', 'serviceRoleKey', 'table'];
  const missing = required.filter((field) => !target?.[field]);

  if (missing.length) {
    throw new Error(`Supabase target is missing required fields: ${missing.join(', ')}`);
  }
};

const createSupabaseClient = ({ url, serviceRoleKey }) =>
  createClient(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

const pruneTable = async (supabase, { schema = 'public', table }) => {
  const { data: rows, error: selectError } = await supabase.schema(schema).from(table).select('id');
  if (selectError) {
    throw new Error(`Failed to list rows from ${schema}.${table}: ${selectError.message}`);
  }

  const ids = (rows ?? []).map((row) => row.id).filter((id) => id !== null && id !== undefined);
  if (!ids.length) {
    return 0;
  }

  const { error: deleteError } = await supabase.schema(schema).from(table).delete().in('id', ids);
  if (deleteError) {
    throw new Error(`Failed to delete rows from ${schema}.${table}: ${deleteError.message}`);
  }

  return ids.length;
};

export const pruneAndRecordSupabaseTarget = async (target, value) => {
  validateTarget(target);

  const supabase = createSupabaseClient(target);
  const deletedCount = await pruneTable(supabase, target);

  const recordKey = target.recordKey ?? 'number';
  const data = recordKey ? { [recordKey]: value ?? Math.floor(Math.random() * 10) } : {};

  const { data: insertedRows, error: insertError } = await supabase
    .schema(target.schema ?? 'public')
    .from(target.table)
    .insert(data)
    .select();

  if (insertError) {
    throw new Error(`Failed to insert row into ${(target.schema ?? 'public')}.${target.table}: ${insertError.message}`);
  }

  return {
    platform: 'supabase',
    url: target.url,
    schema: target.schema ?? 'public',
    table: target.table,
    deletedCount,
    insertedCount: insertedRows?.length ?? 0,
  };
};

export const pruneAndRecordSupabaseTargets = async (targets, value) =>
  Promise.all((targets ?? []).map((target) => pruneAndRecordSupabaseTarget(target, value)));
