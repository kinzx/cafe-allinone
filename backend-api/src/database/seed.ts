import { existsSync, readFileSync } from 'fs';
import { join } from 'path';
import { Pool } from 'pg';

function loadLocalEnv(): void {
  const envPath = join(__dirname, '..', '..', '.env');
  if (existsSync(envPath) && typeof process.loadEnvFile === 'function') {
    process.loadEnvFile(envPath);
  }
}

async function runSeed(): Promise<void> {
  loadLocalEnv();
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error('DATABASE_URL is required');
  }

  const pool = new Pool({ connectionString: databaseUrl });
  const seedFile = join(
    __dirname,
    '..',
    '..',
    'migrations',
    '010_seed_initial.sql',
  );

  try {
    const sql = readFileSync(seedFile, 'utf8');
    await pool.query(sql);
    console.log('Seed data applied: 010_seed_initial.sql');
  } finally {
    await pool.end();
  }
}

runSeed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
