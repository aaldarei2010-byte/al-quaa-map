-- Enable pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;

-- This will be run automatically when PostgreSQL container starts
-- Additional tables are managed by Drizzle ORM migrations
