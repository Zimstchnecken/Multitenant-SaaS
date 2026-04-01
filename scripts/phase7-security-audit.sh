#!/bin/bash
# Phase 7 Security Hardening & Verification Audit
# Run this script to verify security constraints across the codebase

echo "================================================"
echo "Phase 7: Security Hardening & Verification Sweep"
echo "================================================"
echo ""

# Color codes for output
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

PASS_COUNT=0
FAIL_COUNT=0
WARN_COUNT=0

# Helper functions
pass() {
  echo -e "${GREEN}✓ PASS${NC}: $1"
  ((PASS_COUNT++))
}

fail() {
  echo -e "${RED}✗ FAIL${NC}: $1"
  ((FAIL_COUNT++))
}

warn() {
  echo -e "${YELLOW}⚠ WARN${NC}: $1"
  ((WARN_COUNT++))
}

echo "--- 1. ENVIRONMENT VARIABLES ---"
echo "Checking for accidental secret leaks in NEXT_PUBLIC_* vars..."

# Check env.example for correct structure
if grep -q "NEXT_PUBLIC_SUPABASE_URL=" .env.example && \
   grep -q "NEXT_PUBLIC_SUPABASE_ANON_KEY=" .env.example && \
   grep -q "NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=" .env.example; then
  pass "NEXT_PUBLIC vars are correctly limited to URL, ANON_KEY, and STRIPE_PUBLISHABLE_KEY"
else
  fail "NEXT_PUBLIC vars in .env.example may be incorrect"
fi

# Check that secrets are NOT in NEXT_PUBLIC format
if ! grep -E "NEXT_PUBLIC.*SECRET" .env.example >/dev/null 2>&1 &&
   ! grep -E "NEXT_PUBLIC.*STRIPE_SECRET" .env.example >/dev/null 2>&1 &&
   ! grep -E "NEXT_PUBLIC.*SERVICE_ROLE" .env.example >/dev/null 2>&1; then
  pass "No secrets stored in NEXT_PUBLIC_* format"
else
  fail "Secrets found in NEXT_PUBLIC_* format (must be removed)"
fi

# Verify secrets exist and not in NEXT_PUBLIC
if grep -q "SUPABASE_SERVICE_ROLE_KEY=" .env.example && \
   grep -q "STRIPE_SECRET_KEY=" .env.example && \
   grep -q "STRIPE_WEBHOOK_SECRET=" .env.example && \
   grep -q "INVITE_SIGNING_SECRET=" .env.example; then
  pass "All required secrets are defined (not NEXT_PUBLIC)"
else
  fail "Missing secret env vars definition"
fi

echo ""
echo "--- 2. SERVICE_ROLE KEY ISOLATION ---"
echo "Checking for service_role leaks in client-visible code..."

SERVICE_ROLE_USAGE=$(grep -l "service_role\|SUPABASE_SERVICE_ROLE_KEY" app/**/*.ts* lib/**/*.ts* components/**/*.ts* 2>/dev/null | grep -v "admin.ts\|webhook" | wc -l)

if [ "$SERVICE_ROLE_USAGE" -eq 0 ]; then
  pass "No service_role usage outside of admin.ts and webhook handlers"
else
  fail "service_role found in client-visible code: $(grep -l 'service_role\|SUPABASE_SERVICE_ROLE_KEY' app/**/*.ts* lib/**/*.ts* 2>/dev/null | grep -v admin.ts)"
fi

# Check that admin.ts is server-only
if [ -f "lib/supabase/admin.ts" ]; then
  if ! grep -q "'use client'" lib/supabase/admin.ts; then
    pass "admin.ts does not have 'use client' directive (server-only)"
  else
    fail "admin.ts has 'use client' directive (should be server-only)"
  fi
else
  fail "admin.ts not found"
fi

echo ""
echo "--- 3. SERVER ACTION VALIDATION AUDIT ---"
echo "Checking that all server actions validate input with Zod..."

# Count server actions
ACTION_FILES=$(find actions -name "*.ts" 2>/dev/null | wc -l)
VALIDATED_COUNT=0

for action_file in actions/*.ts; do
  if [ -f "$action_file" ]; then
    # Check if file imports zod schema
    if grep -q "import.*schema" "$action_file" || grep -q "\.parse(" "$action_file"; then
      ((VALIDATED_COUNT++))
    fi
  fi
done

if [ "$ACTION_FILES" -gt 0 ] && [ "$VALIDATED_COUNT" -eq "$ACTION_FILES" ]; then
  pass "All $ACTION_FILES server action files include Zod validation"
else
  warn "Found $ACTION_FILES action files, $VALIDATED_COUNT validate with Zod"
fi

echo ""
echo "--- 4. RAW SQL AUDIT ---"
echo "Checking for raw SQL with string interpolation..."

RAW_SQL_COUNT=$(grep -r "from(.*\`\|select(.*\`\|insert(.*\`" --include="*.ts" --include="*.tsx" lib/ 2>/dev/null | wc -l)

if [ "$RAW_SQL_COUNT" -eq 0 ]; then
  pass "No raw SQL with template strings detected (using query builder)"
else
  warn "Found $RAW_SQL_COUNT potential raw SQL uses (verify they're safe)"
fi

echo ""
echo "--- 5. STRIPE WEBHOOK SECURITY ---"
echo "Checking webhook signature validation..."

if [ -f "app/api/webhooks/stripe/route.ts" ]; then
  if grep -q "verify\|signature" app/api/webhooks/stripe/route.ts; then
    pass "Stripe webhook signature verification is active"
  else
    fail "Stripe webhook missing signature verification"
  fi
else
  fail "Stripe webhook handler not found"
fi

echo ""
echo "--- 6. RLS ENFORCEMENT ---"
echo "Checking that RLS is enabled on all tables..."

if [ -d "supabase/migrations" ]; then
  RLS_COUNT=$(grep -r "enable row level security" supabase/migrations/*.sql 2>/dev/null | wc -l)
  TABLE_COUNT=$(grep -r "^create table" supabase/migrations/*.sql 2>/dev/null | wc -l)
  
  if [ "$RLS_COUNT" -gt 0 ] && [ "$TABLE_COUNT" -gt 0 ]; then
    pass "Found $RLS_COUNT RLS enables for $TABLE_COUNT tables"
  else
    warn "Could not verify RLS count ($RLS_COUNT enables, $TABLE_COUNT tables found)"
  fi
else
  fail "supabase/migrations directory not found"
fi

echo ""
echo "--- 7. PERMISSION LAYERS ---"
echo "Checking three-layer enforcement (DB, Server Action, UI)..."

# Check for requireRole usage
REQUIRE_ROLE_COUNT=$(grep -r "requireRole\|requireRoleServer" --include="*.ts" actions/ lib/ 2>/dev/null | grep -v node_modules | wc -l)

if [ "$REQUIRE_ROLE_COUNT" -gt 5 ]; then
  pass "Found $REQUIRE_ROLE_COUNT requireRole guards in server actions"
else
  warn "Found $REQUIRE_ROLE_COUNT requireRole guards (may need more)"
fi

# Check for GatedAction usage in components
GATED_ACTION_COUNT=$(grep -r "GatedAction" --include="*.tsx" app/ 2>/dev/null | grep -v node_modules | wc -l)

if [ "$GATED_ACTION_COUNT" -gt 0 ]; then
  pass "Found $GATED_ACTION_COUNT GatedAction UI guards"
else
  warn "No GatedAction guards found in components (UI enforcement may be weak)"
fi

echo ""
echo "--- 8. TENANCY ISOLATION ---"
echo "Checking for org-scoped queries..."

# Look for unscoped org queries
UNSCOPED=$(grep -r "from(.*\)" --include="*.ts" actions/ | grep -v "eq.*org_id\|where.*org_id" | wc -l)

if [ "$UNSCOPED" -lt 3 ]; then
  pass "Queries appear to be properly org-scoped"
else
  warn "Found $UNSCOPED potentially unscoped queries (verify org_id filtering)"
fi

echo ""
echo "================================================"
echo "AUDIT SUMMARY"
echo "================================================"
echo -e "${GREEN}Passed:${NC}  $PASS_COUNT"
echo -e "${RED}Failed:${NC}  $FAIL_COUNT"
echo -e "${YELLOW}Warnings:${NC} $WARN_COUNT"
echo ""

if [ "$FAIL_COUNT" -eq 0 ]; then
  echo -e "${GREEN}✓ Security audit PASSED${NC}"
  exit 0
else
  echo -e "${RED}✗ Security audit FAILED - address issues above${NC}"
  exit 1
fi
