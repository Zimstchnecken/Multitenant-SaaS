'use server'

import { createAdminClient } from '@/lib/supabase/admin'
import { createServerClient } from '@/lib/supabase/server'
import { requireRole } from '@/lib/utils/roles.server'
import { createProjectSchema } from '@/lib/utils/schemas'
import { canAddProject } from '@/lib/utils/plan'

export async function createProject(
  orgId: string,
  name: string,
  slug: string,
  description?: string
) {
  const admin = createAdminClient()
  
  // 1. Auth guard — requires member or higher role
  await requireRole(orgId, ['owner', 'admin', 'member'])

  // 2. Get current org to check plan
  const { data: org, error: orgError } = await admin
    .from('organizations')
    .select('plan')
    .eq('id', orgId)
    .maybeSingle()

  if (orgError || !org) {
    throw orgError ?? new Error('Organization not found')
  }

  // 3. Check project limit
  const { count: projectCount, error: countError } = await admin
    .from('projects')
    .select('id', { count: 'exact', head: true })
    .eq('org_id', orgId)

  if (countError) {
    throw countError
  }

  const plan = org.plan === 'pro' || org.plan === 'team' || org.plan === 'free' ? org.plan : 'free'
  
  if (!canAddProject(plan, projectCount || 0)) {
    const error = new Error('plan_limit_reached')
    error.name = 'plan_limit_reached'
    throw error
  }

  // 4. Validate input
  const parsed = createProjectSchema.parse({ orgId, name, slug, description })

  // 5. Get current user ID
  const supabase = await createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    throw new Error('User not authenticated')
  }

  // 6. Create project
  const { data, error } = await admin
    .from('projects')
    .insert({
      org_id: parsed.orgId,
      name: parsed.name,
      slug: parsed.slug,
      description: parsed.description,
      created_by: user.id,
    })
    .select()
    .single()

  if (error) {
    if (error.code === '23505') {
      throw new Error('Project slug already exists in this organization')
    }
    throw error
  }

  return data
}

export async function getProjectsList(orgId: string) {
  const supabase = await createServerClient()
  
  // 1. Auth guard — anyone in the org can list projects
  await requireRole(orgId, ['owner', 'admin', 'member', 'viewer'])

  // 2. Get org and project count
  const { data: org } = await supabase
    .from('organizations')
    .select('plan')
    .eq('id', orgId)
    .single()

  if (!org) {
    throw new Error('Organization not found')
  }

  // 3. Get projects
  const { data: projects } = await supabase
    .from('projects')
    .select('*')
    .eq('org_id', orgId)
    .order('created_at', { ascending: false })

  // 4. Get count for limit display
  const { count } = await supabase
    .from('projects')
    .select('id', { count: 'exact', head: true })
    .eq('org_id', orgId)

  const planLimits = {
    free: { projects: 5 },
    pro: { projects: 50 },
    team: { projects: Infinity },
  }

  return {
    projects: projects || [],
    projectCount: count || 0,
    projectLimit: planLimits[org.plan as keyof typeof planLimits]?.projects || 5,
  }
}
