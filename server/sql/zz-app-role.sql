-- Gives the app its own limited account, so it never connects as the superuser.
-- Runs by itself for a new database. For an older one, see README.md.
-- Safe to run again, for example after changing APP_DB_PASSWORD.
\set ON_ERROR_STOP on
\getenv app_password APP_DB_PASSWORD

SELECT 'CREATE ROLE playtrove_app'
WHERE NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'playtrove_app') \gexec

ALTER ROLE playtrove_app LOGIN PASSWORD :'app_password' NOSUPERUSER NOCREATEDB NOCREATEROLE;

-- The server adds missing tables and columns when it starts, so it owns them.
GRANT USAGE, CREATE ON SCHEMA public TO playtrove_app;
SELECT format('ALTER TABLE public.%I OWNER TO playtrove_app', tablename)
FROM pg_tables WHERE schemaname = 'public' \gexec
