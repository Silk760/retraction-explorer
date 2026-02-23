import { execSync } from 'child_process';
import path from 'path';

const root = path.resolve(__dirname, '..');

function run(label: string, script: string) {
  console.log(`\n${'='.repeat(60)}`);
  console.log(`Step: ${label}`);
  console.log('='.repeat(60));

  try {
    execSync(`npx tsx ${script}`, {
      cwd: root,
      stdio: 'inherit',
      env: { ...process.env },
    });
  } catch (err) {
    console.error(`\nFailed at step: ${label}`);
    process.exit(1);
  }
}

const startTime = Date.now();

run('1. Initialize database', 'scripts/init-db.ts');
run('2. Download CSV', 'scripts/download-csv.ts');
run('3. Ingest CSV data', 'scripts/ingest-csv.ts');
run('4. Enrich institutions with OpenAlex', 'scripts/enrich-institutions.ts');

const elapsed = ((Date.now() - startTime) / 1000 / 60).toFixed(1);
console.log(`\n${'='.repeat(60)}`);
console.log(`All steps complete in ${elapsed} minutes.`);
console.log('='.repeat(60));
