USE nsuk_hostelhub;

-- Extend the existing role set while preserving every current user role.
ALTER TABLE users
  MODIFY COLUMN role ENUM('student', 'staff', 'admin') NOT NULL DEFAULT 'student',
  ADD COLUMN staff_approval_status ENUM('pending', 'approved', 'rejected') NULL DEFAULT NULL AFTER is_active,
  ADD KEY idx_users_staff_approval (role, staff_approval_status);

INSERT IGNORE INTO schema_migrations (version)
VALUES ('002_admin_and_staff_approval.sql');
