'use server'

import { createAdminClient } from '@/lib/supabase/admin'
import { createServerClient } from '@/lib/supabase/server'
import { requireRole } from '@/lib/utils/roles.server'
import { canAddStorage, getRemainingStorage, PLAN_LIMITS } from '@/lib/utils/plan'

export async function updateStorageUsage(
  orgId: string,
  fileSizeBytes: number,
  operation: 'add' | 'remove' = 'add'
) {
  const admin = createAdminClient()
  
  // 1. Auth guard — requires member or higher role
  await requireRole(orgId, ['owner', 'admin', 'member'])

  // 2. Get current org
  const { data: org, error: orgError } = await admin
    .from('organizations')
    .select('plan')
    .eq('id', orgId)
    .maybeSingle()

  if (orgError || !org) {
    throw orgError ?? new Error('Organization not found')
  }

  // 3. Get current storage usage
  const { data: storageUsage, error: storageError } = await admin
    .from('org_storage_usage')
    .select('total_size_bytes, file_count')
    .eq('org_id', orgId)
    .maybeSingle()

  if (storageError) {
    throw storageError
  }

  const currentSizeBytes = storageUsage?.total_size_bytes || 0
  const currentFileCount = storageUsage?.file_count || 0

  // 4. For additions, check limit before proceeding
  const plan = org.plan === 'pro' || org.plan === 'team' || org.plan === 'free' ? org.plan : 'free'
  
  if (operation === 'add') {
    if (!canAddStorage(plan, currentSizeBytes, fileSizeBytes)) {
      const error = new Error('storage_limit_reached')
      error.name = 'storage_limit_reached'
      throw error
    }
  }

  // 5. Calculate new values
  const newSizeBytes = operation === 'add' 
    ? currentSizeBytes + fileSizeBytes 
    : Math.max(0, currentSizeBytes - fileSizeBytes)
  
  const newFileCount = operation === 'add'
    ? currentFileCount + 1
    : Math.max(0, currentFileCount - 1)

  // 6. Upsert storage record
  const { data, error } = await admin
    .from('org_storage_usage')
    .upsert({
      org_id: orgId,
      total_size_bytes: newSizeBytes,
      file_count: newFileCount,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'org_id' })
    .select()
    .single()

  if (error) {
    throw error
  }

  return data
}

export async function getStorageInfo(orgId: string) {
  const supabase = await createServerClient()
  
  // 1. Auth guard
  await requireRole(orgId, ['owner', 'admin', 'member', 'viewer'])

  // 2. Get org
  const { data: org, error: orgError } = await supabase
    .from('organizations')
    .select('plan')
    .eq('id', orgId)
    .maybeSingle()

  if (orgError || !org) {
    throw orgError ?? new Error('Organization not found')
  }

  // 3. Get storage usage
  const { data: storageUsage, error: storageError } = await supabase
    .from('org_storage_usage')
    .select('total_size_bytes, file_count')
    .eq('org_id', orgId)
    .maybeSingle()

  if (storageError) {
    throw storageError
  }

  const currentSizeBytes = storageUsage?.total_size_bytes || 0
  const currentFileCount = storageUsage?.file_count || 0

  const storageGb = currentSizeBytes / (1024 * 1024 * 1024)
  const plan = (org.plan === 'pro' || org.plan === 'team' || org.plan === 'free' ? org.plan : 'free') as keyof typeof PLAN_LIMITS
  const plannedStorageGb = PLAN_LIMITS[plan].storage_gb

  const remainingBytes = getRemainingStorage(plan, currentSizeBytes)

  return {
    usedBytes: currentSizeBytes,
    usedGb: storageGb,
    limitGb: plannedStorageGb,
    remainingBytes,
    remainingGb: remainingBytes / (1024 * 1024 * 1024),
    fileCount: currentFileCount,
  }
}
