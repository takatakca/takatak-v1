-- EMPLOIDIRECT tenant-scoped employer access.
-- Separate from manage_jobs, which controls internal TAKATAK job/worker operations.
ALTER TYPE "PermissionKey" ADD VALUE IF NOT EXISTS 'manage_employment';
