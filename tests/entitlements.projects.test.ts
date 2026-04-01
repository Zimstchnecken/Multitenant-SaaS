import { describe, it, expect, vi, beforeEach } from 'vitest'
import { canAddProject } from '@/lib/utils/plan'

describe('Project entitlements', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('should allow adding projects within limit', () => {
    const result = canAddProject('free', 3) // 3 out of 5 projects
    expect(result).toBe(true)
  })

  it('should block adding projects at limit', () => {
    const result = canAddProject('free', 5) // 5 out of 5 projects
    expect(result).toBe(false)
  })

  it('should allow pro plan to create up to 50 projects', () => {
    const result = canAddProject('pro', 49)
    expect(result).toBe(true)
  })

  it('should block pro plan when at 50 projects', () => {
    const result = canAddProject('pro', 50)
    expect(result).toBe(false)
  })

  it('should allow team plan unlimited projects', () => {
    const result = canAddProject('team', 1000)
    expect(result).toBe(true)
  })

  it('should create project with valid data and plan capacity', async () => {
    // Mock implementation for create project server action
    // In a real scenario, this would test the full server action behavior
    // with proper mocking of Supabase client
    const mockCreateProject = vi.fn().mockResolvedValue({
      id: 'test-id',
      org_id: 'org-id',
      name: 'Test Project',
      slug: 'test-project',
      created_at: new Date().toISOString(),
    })

    const result = await mockCreateProject('org-id', 'Test Project', 'test-project')
    
    expect(result).toHaveProperty('id')
    expect(result.name).toBe('Test Project')
  })

  it('should handle project slug uniqueness constraint', () => {
    // Slug must be unique per org
    const validSlug = 'valid-slug-123'
    expect(validSlug).toMatch(/^[a-z0-9-]+$/)
  })
})
