-- TECHLURA ExamHub: Read-Only Pre-Flight Inspection Script
-- Run this FIRST in Supabase SQL Editor when reusing an existing TECHLURA Supabase project.
-- It does NOT modify, delete, or overwrite any existing tables, functions, or policies.

-- 1. List all existing tables in public schema
SELECT table_schema, table_name, table_type
FROM information_schema.tables
WHERE table_schema IN ('public', 'storage')
ORDER BY table_schema, table_name;

-- 2. List existing functions in public schema
SELECT routine_schema, routine_name, routine_type
FROM information_schema.routines
WHERE routine_schema = 'public'
ORDER BY routine_name;

-- 3. List existing RLS policies in public schema
SELECT schemaname, tablename, policyname, permissive, roles, cmd
FROM pg_policies
WHERE schemaname = 'public'
ORDER BY tablename, policyname;

-- 4. Check for any name collisions with examhub_ prefix
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name LIKE 'examhub_%';
