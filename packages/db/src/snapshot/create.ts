import { DatabaseSync } from 'node:sqlite'
import { fromHandle, type Snapshot } from './open.ts'

/**
 * The snapshot's shape, as SQL (ADR 0044).
 *
 * Written by hand rather than generated: there are no migrations any more. A change here reaches a snapshot that is
 * already published through `upgrade.ts`, which adds whatever the file lacks. The shape here is the one
 * `src/schema/*.ts` declares, and the schema test holds the two together.
 */
const TABLES = [
  `create table sources (
    id text primary key,
    slug text not null unique,
    url text not null,
    trust text not null,
    flags text not null default '[]',
    origins text not null default '[]',
    blocked integer not null default 0,
    group_name text,
    name text,
    subtitle text,
    description text,
    icon_url text,
    header_url text,
    tint text,
    website text,
    patreon_url text,
    featured_apps text not null default '[]',
    feed_nsfw integer not null default 0,
    kind text not null default 'unknown',
    app_count integer not null default 0,
    localized text,
    status text not null default 'never',
    error text,
    consecutive_failures integer not null default 0,
    next_fetch_at integer,
    last_fetched_at integer,
    last_changed_at integer,
    etag text,
    last_modified text,
    content_hash text,
    bytes integer,
    duration_ms integer
  )`,
  `create table apps (
    source_id text not null references sources(id) on delete cascade,
    bundle_id text not null,
    marketplace_id text,
    name text not null,
    subtitle text,
    developer text,
    description text,
    icon_url text,
    tint text,
    category text,
    screenshots text,
    permissions text,
    beta integer not null default 0,
    patreon text,
    kinds text not null default '[]',
    latest_version text,
    latest_date integer,
    min_os text,
    size integer,
    icon_blur text,
    localized text,
    primary key (source_id, bundle_id)
  )`,
  `create table catalog (
    bundle_id text primary key,
    canonical_source_id text not null,
    source_ids text not null default '[]',
    source_count integer not null default 0,
    name text not null,
    subtitle text,
    developer text,
    screenshots text,
    icon_url text,
    tint text,
    category text,
    category_from text not null default 'none',
    emulator integer not null default 0,
    kinds text not null default '[]',
    latest_date integer,
    flags text not null default '[]',
    labels text,
    min_trust_rank integer not null default 3
  )`,
  `create table news (
    source_id text not null references sources(id) on delete cascade,
    identifier text not null,
    date integer,
    title text,
    caption text,
    tint text,
    image_url text,
    url text,
    app_bundle_id text,
    notify integer not null default 0,
    primary key (source_id, identifier)
  )`,
  `create table versions (
    source_id text not null references sources(id) on delete cascade,
    bundle_id text not null,
    version text not null,
    build text not null default '',
    date integer,
    notes text,
    download_url text,
    asset_urls text,
    size integer,
    min_os text,
    max_os text,
    sha256 text,
    kind text,
    position integer not null default 0,
    primary key (source_id, bundle_id, version, build)
  )`,
  `create table fetch_log (
    id integer primary key autoincrement,
    source_id text not null references sources(id) on delete cascade,
    at integer not null,
    status text not null,
    http_status integer,
    bytes integer,
    duration_ms integer,
    warnings text,
    changed integer not null default 0
  )`,
  `create table image_health (
    url text primary key,
    status text not null,
    checked_at integer not null,
    content_type text,
    width integer,
    height integer
  )`,
  `create table category_overrides (
    bundle_id text primary key,
    category text not null
  )`,
  `create table emulator_overrides (
    bundle_id text primary key,
    emulator integer not null
  )`,
  `create table app_store_facts (
    bundle_id text primary key,
    genre text,
    artist text,
    checked_at integer not null
  )`
]

const INDEXES = [
  'create index sources_next_fetch_at_idx on sources(next_fetch_at)',
  'create index sources_blocked_idx on sources(blocked)',
  'create index apps_category_idx on apps(category)',
  'create index apps_source_idx on apps(source_id)',
  'create index apps_bundle_idx on apps(bundle_id)',
  'create index catalog_latest_date_idx on catalog(latest_date)',
  'create index catalog_category_idx on catalog(category)',
  'create index news_date_idx on news(date)',
  'create index news_source_idx on news(source_id)',
  'create index versions_app_idx on versions(source_id, bundle_id, position)',
  'create index fetch_log_source_at_idx on fetch_log(source_id, at)'
]

/**
 * Search, as FTS5 over the catalogue's own rows (§6, rewritten 2026-09-07).
 *
 * `content='catalog'` keeps no copy of the text: the index stores the terms and reads the columns back from the
 * table, so the file carries the words once. It is rebuilt at the end of a run rather than maintained by triggers,
 * because a run rewrites the catalogue wholesale and a trigger per row would cost more than the rebuild.
 */
const SEARCH = `create virtual table catalog_fts using fts5(
  name, subtitle, developer, bundle_id,
  content='catalog', content_rowid='rowid',
  tokenize='unicode61 remove_diacritics 2'
)`

/**
 * The index follows the table, so nothing has to remember to rebuild it.
 *
 * This is FTS5's own external-content pattern. The generated `tsvector` it replaces made the same argument the other
 * way — a trigger is a second place the rule lives — but an external-content index has no other way to be told, and
 * a stale one is invisible until a search misses. `rebuildSearchIndex` stays for the bulk load, where doing this per
 * row would cost more than doing it once.
 */
const SEARCH_TRIGGERS = [
  `create trigger catalog_fts_insert after insert on catalog begin
    insert into catalog_fts(rowid, name, subtitle, developer, bundle_id)
    values (new.rowid, new.name, new.subtitle, new.developer, new.bundle_id);
  end`,
  `create trigger catalog_fts_delete after delete on catalog begin
    insert into catalog_fts(catalog_fts, rowid, name, subtitle, developer, bundle_id)
    values ('delete', old.rowid, old.name, old.subtitle, old.developer, old.bundle_id);
  end`,
  `create trigger catalog_fts_update after update on catalog begin
    insert into catalog_fts(catalog_fts, rowid, name, subtitle, developer, bundle_id)
    values ('delete', old.rowid, old.name, old.subtitle, old.developer, old.bundle_id);
    insert into catalog_fts(rowid, name, subtitle, developer, bundle_id)
    values (new.rowid, new.name, new.subtitle, new.developer, new.bundle_id);
  end`
]

/** Every statement a fresh snapshot needs, in order. */
export const SCHEMA_SQL = [...TABLES, ...INDEXES, SEARCH, ...SEARCH_TRIGGERS]

/** Creates the file and its shape, and hands back a writable database over it. */
export function createSnapshot(path: string): Snapshot {
  const file = new DatabaseSync(path)
  file.exec('pragma foreign_keys = on')
  for (const statement of SCHEMA_SQL) {
    file.exec(statement)
  }

  return fromHandle(file)
}
