CREATE TYPE "public"."flag" AS ENUM('nsfw', 'tweaked', 'jailbreak');--> statement-breakpoint
CREATE TYPE "public"."source_kind" AS ENUM('classic', 'pal', 'both', 'unknown');--> statement-breakpoint
CREATE TYPE "public"."source_status" AS ENUM('ok', 'error', 'never');--> statement-breakpoint
CREATE TYPE "public"."trust" AS ENUM('official', 'developer', 'community', 'unverified');--> statement-breakpoint
CREATE TABLE "apps" (
	"source_id" text NOT NULL,
	"bundle_id" text NOT NULL,
	"marketplace_id" text,
	"name" text NOT NULL,
	"subtitle" text,
	"developer" text,
	"description" text,
	"icon_url" text,
	"tint" text,
	"category" text,
	"screenshots" jsonb,
	"permissions" jsonb,
	"beta" boolean DEFAULT false NOT NULL,
	"patreon" jsonb,
	"kinds" text[] DEFAULT '{}' NOT NULL,
	"latest_version" text,
	"latest_date" timestamp with time zone,
	"min_os" text,
	"size" integer,
	"icon_blur" text,
	"localized" jsonb,
	"search" "tsvector" GENERATED ALWAYS AS (to_tsvector('simple', coalesce(name, '') || ' ' || coalesce(subtitle, '') || ' ' || coalesce(developer, '') || ' ' || bundle_id)) STORED NOT NULL,
	CONSTRAINT "apps_source_id_bundle_id_pk" PRIMARY KEY("source_id","bundle_id")
);
--> statement-breakpoint
CREATE TABLE "catalog" (
	"bundle_id" text PRIMARY KEY NOT NULL,
	"canonical_source_id" text NOT NULL,
	"source_ids" text[] DEFAULT '{}' NOT NULL,
	"source_count" integer DEFAULT 0 NOT NULL,
	"name" text NOT NULL,
	"icon_url" text,
	"tint" text,
	"category" text,
	"kinds" text[] DEFAULT '{}' NOT NULL,
	"latest_date" timestamp with time zone,
	"flags" "flag"[] DEFAULT '{}' NOT NULL,
	"min_trust_rank" integer DEFAULT 3 NOT NULL,
	"search" "tsvector" GENERATED ALWAYS AS (to_tsvector('simple', coalesce(name, '') || ' ' || bundle_id)) STORED NOT NULL
);
--> statement-breakpoint
CREATE TABLE "fetch_log" (
	"id" serial PRIMARY KEY NOT NULL,
	"source_id" text NOT NULL,
	"at" timestamp with time zone DEFAULT now() NOT NULL,
	"status" text NOT NULL,
	"http_status" integer,
	"bytes" integer,
	"duration_ms" integer,
	"warnings" jsonb,
	"changed" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "image_health" (
	"url" text PRIMARY KEY NOT NULL,
	"status" text NOT NULL,
	"checked_at" timestamp with time zone DEFAULT now() NOT NULL,
	"content_type" text,
	"width" integer,
	"height" integer
);
--> statement-breakpoint
CREATE TABLE "news" (
	"source_id" text NOT NULL,
	"identifier" text NOT NULL,
	"date" timestamp with time zone,
	"title" text,
	"caption" text,
	"tint" text,
	"image_url" text,
	"url" text,
	"app_bundle_id" text,
	"notify" boolean DEFAULT false NOT NULL,
	CONSTRAINT "news_source_id_identifier_pk" PRIMARY KEY("source_id","identifier")
);
--> statement-breakpoint
CREATE TABLE "sources" (
	"id" text PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"url" text NOT NULL,
	"trust" "trust" NOT NULL,
	"flags" "flag"[] DEFAULT '{}' NOT NULL,
	"origins" text[] DEFAULT '{}' NOT NULL,
	"blocked" boolean DEFAULT false NOT NULL,
	"group_name" text,
	"name" text,
	"subtitle" text,
	"description" text,
	"icon_url" text,
	"header_url" text,
	"tint" text,
	"website" text,
	"patreon_url" text,
	"featured_apps" text[] DEFAULT '{}' NOT NULL,
	"kind" "source_kind" DEFAULT 'unknown' NOT NULL,
	"app_count" integer DEFAULT 0 NOT NULL,
	"localized" jsonb,
	"status" "source_status" DEFAULT 'never' NOT NULL,
	"error" text,
	"consecutive_failures" integer DEFAULT 0 NOT NULL,
	"next_fetch_at" timestamp with time zone,
	"last_fetched_at" timestamp with time zone,
	"last_changed_at" timestamp with time zone,
	"etag" text,
	"last_modified" text,
	"content_hash" text,
	"bytes" integer,
	"duration_ms" integer,
	CONSTRAINT "sources_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "versions" (
	"source_id" text NOT NULL,
	"bundle_id" text NOT NULL,
	"version" text NOT NULL,
	"build" text DEFAULT '' NOT NULL,
	"date" timestamp with time zone,
	"notes" text,
	"download_url" text,
	"asset_urls" jsonb,
	"size" integer,
	"min_os" text,
	"max_os" text,
	"sha256" text,
	"kind" text,
	"position" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "versions_source_id_bundle_id_version_build_pk" PRIMARY KEY("source_id","bundle_id","version","build")
);
--> statement-breakpoint
ALTER TABLE "apps" ADD CONSTRAINT "apps_source_id_sources_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."sources"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fetch_log" ADD CONSTRAINT "fetch_log_source_id_sources_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."sources"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "news" ADD CONSTRAINT "news_source_id_sources_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."sources"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "versions" ADD CONSTRAINT "versions_source_id_sources_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."sources"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "apps_search_idx" ON "apps" USING gin ("search");--> statement-breakpoint
CREATE INDEX "apps_name_trgm_idx" ON "apps" USING gin ("name" gin_trgm_ops);--> statement-breakpoint
CREATE INDEX "apps_category_idx" ON "apps" USING btree ("category");--> statement-breakpoint
CREATE INDEX "apps_source_idx" ON "apps" USING btree ("source_id");--> statement-breakpoint
CREATE INDEX "catalog_search_idx" ON "catalog" USING gin ("search");--> statement-breakpoint
CREATE INDEX "catalog_name_trgm_idx" ON "catalog" USING gin ("name" gin_trgm_ops);--> statement-breakpoint
CREATE INDEX "catalog_latest_date_idx" ON "catalog" USING btree ("latest_date");--> statement-breakpoint
CREATE INDEX "catalog_category_idx" ON "catalog" USING btree ("category");--> statement-breakpoint
CREATE INDEX "fetch_log_source_at_idx" ON "fetch_log" USING btree ("source_id","at");--> statement-breakpoint
CREATE INDEX "news_date_idx" ON "news" USING btree ("date");--> statement-breakpoint
CREATE INDEX "sources_next_fetch_at_idx" ON "sources" USING btree ("next_fetch_at");--> statement-breakpoint
CREATE INDEX "sources_blocked_idx" ON "sources" USING btree ("blocked");--> statement-breakpoint
CREATE INDEX "versions_app_idx" ON "versions" USING btree ("source_id","bundle_id","position");