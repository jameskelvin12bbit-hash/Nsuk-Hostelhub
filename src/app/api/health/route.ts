import { databaseSetupMessage, missingSqlConfiguration, sqlPool } from '@/lib/sql-db'

export const runtime = 'nodejs'

export async function GET() {
  const missingConfiguration = missingSqlConfiguration()
  if (missingConfiguration.length) {
    return Response.json(
      { status: 'unavailable', database: 'unconfigured', missingConfiguration },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    )
  }
  try {
    await sqlPool().query('SELECT 1')
    const [rows] = await sqlPool().query(
      `SELECT TABLE_NAME FROM information_schema.tables
       WHERE TABLE_SCHEMA = DATABASE()
         AND TABLE_NAME IN ('users', 'complaints', 'complaint_updates', 'sessions')`,
    )
    const present = new Set((rows as Array<{ TABLE_NAME: string }>).map(({ TABLE_NAME }) => TABLE_NAME))
    const requiredTables = ['users', 'complaints', 'complaint_updates', 'sessions']
    const missingTables = requiredTables.filter((table) => !present.has(table))
    if (missingTables.length) {
      return Response.json(
        { status: 'unavailable', database: 'schema-missing', missingTables, migration: 'migrations/001_create_hostelhub.sql' },
        { status: 503, headers: { 'Cache-Control': 'no-store' } },
      )
    }
    const [columnRows] = await sqlPool().query(
      `SELECT COLUMN_NAME, COLUMN_TYPE FROM information_schema.columns
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'users'
         AND COLUMN_NAME IN ('role', 'staff_approval_status')`,
    )
    const columns = new Map((columnRows as Array<{ COLUMN_NAME: string; COLUMN_TYPE: string }>).map((column) => [column.COLUMN_NAME, column.COLUMN_TYPE]))
    const [indexRows] = await sqlPool().query(
      `SELECT INDEX_NAME FROM information_schema.statistics
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'users'
         AND INDEX_NAME = 'idx_users_staff_approval' LIMIT 1`,
    )
    const [migrationRows] = await sqlPool().execute(
      'SELECT version FROM schema_migrations WHERE version = ? LIMIT 1',
      ['002_admin_and_staff_approval.sql'],
    )
    if (
      !columns.has('staff_approval_status') ||
      !columns.get('role')?.includes("'admin'") ||
      !(indexRows as unknown[]).length ||
      !(migrationRows as unknown[]).length
    ) {
      return Response.json(
        { status: 'unavailable', database: 'schema-update-required', migration: 'migrations/002_admin_and_staff_approval.sql' },
        { status: 503, headers: { 'Cache-Control': 'no-store' } },
      )
    }
    return Response.json({ status: 'ok', database: 'connected' }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    const code = typeof error === 'object' && error && 'code' in error ? String(error.code) : 'UNKNOWN'
    console.error('[api/health] Database check failed', { code })
    return Response.json({ status: 'unavailable', database: 'unavailable', message: databaseSetupMessage(error) }, { status: 503, headers: { 'Cache-Control': 'no-store' } })
  }
}
