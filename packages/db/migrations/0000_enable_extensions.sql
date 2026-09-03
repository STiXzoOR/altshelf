-- Trigram matching, for the typo-tolerant half of search (spec §6): a similarity match on name above 0.3, unioned
-- with the full-text result. The GIN indexes in the next migration need the operator class this provides, so it has
-- to exist before them. Neon offers pg_trgm as a standard extension; PGlite ships it as a contrib
-- module that `withTestDb` registers, so the same statement works in production and in tests.
CREATE EXTENSION IF NOT EXISTS pg_trgm;
