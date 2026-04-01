// Test setup file
// Warn if environment variables are missing (don't exit, let tests skip gracefully)
const missingVars = [];
if (!process.env.NEXT_PUBLIC_SUPABASE_URL) missingVars.push('NEXT_PUBLIC_SUPABASE_URL');
if (!process.env.SUPABASE_SERVICE_ROLE_KEY) missingVars.push('SUPABASE_SERVICE_ROLE_KEY');

if (missingVars.length > 0) {
  console.warn('\n⚠️  Integration tests skipped - missing environment variables:');
  missingVars.forEach(v => console.warn(`  - ${v}`));
  console.warn('\n📖 See GET_SERVICE_ROLE_KEY.md for setup instructions\n');
}
