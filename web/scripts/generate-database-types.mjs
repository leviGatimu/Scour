// Generates the public Supabase type contract directly from local PostgreSQL catalogs.
import fs from 'node:fs/promises';
import pg from 'pg';
const url = new URL(
  process.env.SCOUR_DATABASE_URL ?? 'postgresql://postgres:postgres@127.0.0.1:54322/postgres',
);
if (!['localhost', '127.0.0.1'].includes(url.hostname)) throw Error('Local database required');
const c = new pg.Client({ connectionString: url.href, connectionTimeoutMillis: 5000 });
await c.connect();
try {
  const enums = (
    await c.query(
      "select t.typname,array_agg(e.enumlabel::text order by e.enumsortorder) labels from pg_type t join pg_enum e on e.enumtypid=t.oid join pg_namespace n on n.oid=t.typnamespace where n.nspname='public' group by t.typname",
    )
  ).rows;
  const enumNames = new Set(enums.map((e) => e.typname));
  function type(t) {
    if (t.endsWith('[]')) return '(' + type(t.slice(0, -2)) + ')[]';
    if (enumNames.has(t)) return "Database['public']['Enums'][" + JSON.stringify(t) + ']';
    if (['json', 'jsonb'].includes(t)) return 'Json';
    if (['boolean', 'bool'].includes(t)) return 'boolean';
    if (
      [
        'integer',
        'int4',
        'smallint',
        'int2',
        'bigint',
        'int8',
        'numeric',
        'real',
        'double precision',
        'float8',
        'float4',
      ].includes(t)
    )
      return 'number';
    if (t === 'void') return 'undefined';
    return 'string';
  }
  const tables = (
    await c.query(
      "select table_name from information_schema.tables where table_schema='public' and table_type='BASE TABLE' order by table_name",
    )
  ).rows;
  let defs = [];
  for (const { table_name: name } of tables) {
    const columns = (
      await c.query(
        'select a.attname name,format_type(a.atttypid,null) typ,not a.attnotnull nullable,a.attgenerated generated,a.attidentity identity,pg_get_expr(d.adbin,d.adrelid) default_value from pg_attribute a left join pg_attrdef d on d.adrelid=a.attrelid and d.adnum=a.attnum where a.attrelid=$1::regclass and a.attnum>0 and not a.attisdropped order by a.attnum',
        ['public.' + name],
      )
    ).rows;
    const props = (kind) =>
      columns
        .filter((x) => kind === 'Row' || !x.generated)
        .map(
          (x) =>
            JSON.stringify(x.name) +
            (kind === 'Update' || (kind === 'Insert' && (x.nullable || x.default_value || x.identity))
              ? '?'
              : '') +
            ': ' +
            type(x.typ) +
            (x.nullable ? ' | null' : '') +
            ';',
        )
        .join('\n');
    const relations = (
      await c.query(
        "select con.conname,ft.relname referenced,array(select attname::text from pg_attribute where attrelid=con.conrelid and attnum=any(con.conkey) order by array_position(con.conkey,attnum)) columns,array(select attname::text from pg_attribute where attrelid=con.confrelid and attnum=any(con.confkey) order by array_position(con.confkey,attnum)) referenced_columns from pg_constraint con join pg_class ft on ft.oid=con.confrelid join pg_namespace n on n.oid=ft.relnamespace where con.contype='f' and con.conrelid=$1::regclass and n.nspname='public'",
        ['public.' + name],
      )
    ).rows;
    defs.push(
      JSON.stringify(name) +
        ': { Row: {' +
        props('Row') +
        '}; Insert: {' +
        props('Insert') +
        '}; Update: {' +
        props('Update') +
        '}; Relationships: [' +
        relations
          .map(
            (r) =>
              '{foreignKeyName:' +
              JSON.stringify(r.conname) +
              '; columns:' +
              JSON.stringify(r.columns) +
              '; isOneToOne:false; referencedRelation:' +
              JSON.stringify(r.referenced) +
              '; referencedColumns:' +
              JSON.stringify(r.referenced_columns) +
              '}',
          )
          .join(',') +
        ']; }',
    );
  }
  const functions = (
    await c.query(
      "select p.proname name,p.proargnames names,p.proargmodes modes,p.pronargdefaults defaults,p.proretset setof,format_type(p.prorettype,null) result,array(select format_type(oid,null) from unnest(coalesce(p.proallargtypes,p.proargtypes::oid[])) oid) types from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.prokind='f' order by p.proname",
    )
  ).rows;
  const fdefs = functions
    .filter((f) => f.names?.length)
    .map((f) => {
      const args = [],
        out = [];
      let inputs = f.types.filter((_, i) => !f.modes || ['i', 'b'].includes(f.modes[i])).length;
      let index = 0;
      for (let i = 0; i < f.types.length; i++) {
        let key = JSON.stringify(f.names[i]);
        if (!f.modes || ['i', 'b'].includes(f.modes[i])) {
          args.push(key + (index >= inputs - f.defaults ? '?' : '') + ': ' + type(f.types[i]) + ' | null;');
          index++;
        } else out.push(key + ': ' + type(f.types[i]) + ' | null;');
      }
      let result = out.length ? '{' + out.join('') + '}' : type(f.result);
      return (
        JSON.stringify(f.name) +
        ':{Args:{' +
        args.join('') +
        '};Returns:' +
        result +
        (f.setof ? '[]' : '') +
        '}'
      );
    });
  // Include no-argument API functions too.
  for (const f of functions.filter((f) => !f.names?.length))
    fdefs.push(
      JSON.stringify(f.name) +
        ':{Args:Record<PropertyKey,never>;Returns:' +
        type(f.result) +
        (f.setof ? '[]' : '') +
        '}',
    );
  const output =
    '// Generated by scripts/generate-database-types.mjs. Do not edit manually.\nexport type Json=string|number|boolean|null|{[key:string]:Json|undefined}|Json[];\nexport type Database={public:{Tables:{' +
    defs.join(';') +
    '};Views:Record<string,never>;Functions:{' +
    fdefs.join(';') +
    '};Enums:{' +
    enums.map((e) => JSON.stringify(e.typname) + ':' + e.labels.map(JSON.stringify).join('|')).join(';') +
    '};CompositeTypes:Record<string,never>}};\n';
  await fs.writeFile('src/server/db/database.types.ts', output);
  console.log('Generated ' + tables.length + ' table and ' + fdefs.length + ' function types.');
} finally {
  await c.end();
}
