ALTER TABLE "catalog" ADD COLUMN "subtitle" text;--> statement-breakpoint
ALTER TABLE "catalog" ADD COLUMN "developer" text;--> statement-breakpoint
ALTER TABLE "catalog" ADD COLUMN "screenshots" jsonb;--> statement-breakpoint
ALTER TABLE "catalog" drop column "search";--> statement-breakpoint
ALTER TABLE "catalog" ADD COLUMN "search" "tsvector" GENERATED ALWAYS AS (to_tsvector('simple', coalesce(name, '') || ' ' || coalesce(subtitle, '') || ' ' || coalesce(developer, '') || ' ' || bundle_id)) STORED NOT NULL;--> statement-breakpoint
CREATE INDEX "catalog_search_idx" ON "catalog" USING gin ("search");
