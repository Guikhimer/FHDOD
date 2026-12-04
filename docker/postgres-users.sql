\getenv runtime_password FHDOD_RUNTIME_PASSWORD
\getenv migrator_password FHDOD_MIGRATOR_PASSWORD
SELECT format('CREATE ROLE fhdod_runtime LOGIN PASSWORD %L', :'runtime_password') \gexec
SELECT format('CREATE ROLE fhdod_migrator LOGIN PASSWORD %L', :'migrator_password') \gexec
GRANT CONNECT ON DATABASE fhdod TO fhdod_runtime, fhdod_migrator;
GRANT USAGE, CREATE ON SCHEMA public TO fhdod_migrator;
GRANT USAGE ON SCHEMA public TO fhdod_runtime;
ALTER DEFAULT PRIVILEGES FOR ROLE fhdod_migrator IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO fhdod_runtime;
ALTER DEFAULT PRIVILEGES FOR ROLE fhdod_migrator IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO fhdod_runtime;
