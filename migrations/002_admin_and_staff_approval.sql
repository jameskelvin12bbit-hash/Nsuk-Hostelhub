USE nsuk_hostelhub;

-- Extend the existing role set while preserving every current user role.
ALTER TABLE users
  MODIFY COLUMN role ENUM('student', 'staff', 'admin') NOT NULL DEFAULT 'student';

-- TiDB validates each ALTER against the schema at the start of that statement.
-- Add the index separately, after the new column exists.
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS staff_approval_status ENUM('pending', 'approved', 'rejected') NULL DEFAULT NULL AFTER is_active;

ALTER TABLE users
  ADD KEY IF NOT EXISTS idx_users_staff_approval (role, staff_approval_status);

INSERT INTO schema_migrations (version)
VALUES ('002_admin_and_staff_approval.sql')
ON DUPLICATE KEY UPDATE version = VALUES(version);
