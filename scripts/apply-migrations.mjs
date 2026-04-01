#!/usr/bin/env node
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const migrations = [
  '20260329120000_init_multitenancy.sql',
  '20260329133000_org_insert_policy.sql',
  '20260329143000_secure_invites.sql',
  '20260329161000_stripe_webhook_idempotency.sql',
  '20260329170000_projects_and_storage.sql',
];

console.log('📋 SUPABASE SCHEMA INITIALIZATION GUIDE\n');
console.log('=' .repeat(60));
console.log('\n✅ STEP 1: Combine all migrations\n');

// Combine all migrations into one file
let combinedSQL = '';
for (const migration of migrations) {
  const filePath = path.join(__dirname, '..', 'supabase', 'migrations', migration);
  const sql = fs.readFileSync(filePath, 'utf-8');
  combinedSQL += `\n-- ════════════════════════════════════════════════════════════\n`;
  combinedSQL += `-- ${migration}\n`;
  combinedSQL += `-- ════════════════════════════════════════════════════════════\n\n`;
  combinedSQL += sql + '\n';
}

const outputPath = path.join(__dirname, '..', 'schema.sql');
fs.writeFileSync(outputPath, combinedSQL);

console.log(`✓ Combined SQL created at: schema.sql\n`);

console.log('✅ STEP 2: Run in Supabase SQL Editor\n');
console.log('   1. Go to: https://app.supabase.com/project/_/sql/new');
console.log('   2. Open schema.sql (in your editor or copy below)');
console.log('   3. Paste entire SQL content into SQL Editor');
console.log('   4. Click "RUN" button');
console.log('   5. Wait for success message\n');

console.log('=' .repeat(60));
console.log('\n📝 SQL CONTENT (copy this):\n');
console.log(combinedSQL);

console.log('\n' + '=' .repeat(60));
console.log('\n✅ After running in Supabase:\n');
console.log('   npm run dev');
console.log('   → http://localhost:3001');
console.log('   → Sign up → Create organization\n');
