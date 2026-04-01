import { describe, it, expect, vi, beforeEach } from 'vitest'
import { canAddStorage, getRemainingStorage } from '@/lib/utils/plan'

describe('Storage entitlements', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('should allow adding storage within free plan limit', () => {
    const currentUsageBytes = 500 * 1024 * 1024 // 500 MB
    const additionalBytes = 400 * 1024 * 1024 // 400 MB

    const result = canAddStorage('free', currentUsageBytes, additionalBytes)
    expect(result).toBe(true)
  })

  it('should block adding storage when exceeding free plan limit', () => {
    const currentUsageBytes = 900 * 1024 * 1024 // 900 MB
    const additionalBytes = 200 * 1024 * 1024 // 200 MB (would exceed 1 GB)

    const result = canAddStorage('free', currentUsageBytes, additionalBytes)
    expect(result).toBe(false)
  })

  it('should allow pro plan to store up to 20 GB', () => {
    const currentUsageBytes = 15 * 1024 * 1024 * 1024 // 15 GB
    const additionalBytes = 4 * 1024 * 1024 * 1024 // 4 GB

    const result = canAddStorage('pro', currentUsageBytes, additionalBytes)
    expect(result).toBe(true)
  })

  it('should block pro plan exceeding 20 GB', () => {
    const currentUsageBytes = 15 * 1024 * 1024 * 1024 // 15 GB
    const additionalBytes = 6 * 1024 * 1024 * 1024 // 6 GB (would exceed 20 GB)

    const result = canAddStorage('pro', currentUsageBytes, additionalBytes)
    expect(result).toBe(false)
  })

  it('should allow team plan to store up to 100 GB', () => {
    const currentUsageBytes = 90 * 1024 * 1024 * 1024 // 90 GB
    const additionalBytes = 9 * 1024 * 1024 * 1024 // 9 GB

    const result = canAddStorage('team', currentUsageBytes, additionalBytes)
    expect(result).toBe(true)
  })

  it('should block team plan exceeding 100 GB', () => {
    const currentUsageBytes = 90 * 1024 * 1024 * 1024 // 90 GB
    const additionalBytes = 11 * 1024 * 1024 * 1024 // 11 GB (would exceed 100 GB)

    const result = canAddStorage('team', currentUsageBytes, additionalBytes)
    expect(result).toBe(false)
  })

  it('should calculate remaining storage correctly for free plan', () => {
    const currentUsageBytes = 200 * 1024 * 1024 // 200 MB
    const remaining = getRemainingStorage('free', currentUsageBytes)
    const expectedRemaining = (1 * 1024 * 1024 * 1024) - currentUsageBytes

    expect(remaining).toBe(expectedRemaining)
  })

  it('should calculate remaining storage correctly for pro plan', () => {
    const currentUsageBytes = 5 * 1024 * 1024 * 1024 // 5 GB
    const remaining = getRemainingStorage('pro', currentUsageBytes)
    const expectedRemaining = (20 * 1024 * 1024 * 1024) - currentUsageBytes

    expect(remaining).toBe(expectedRemaining)
  })

  it('should return zero remaining storage when at limit', () => {
    const currentUsageBytes = 1 * 1024 * 1024 * 1024 // 1 GB (free plan limit)
    const remaining = getRemainingStorage('free', currentUsageBytes)

    expect(remaining).toBe(0)
  })

  it('should return zero remaining storage when over limit', () => {
    const currentUsageBytes = 1.5 * 1024 * 1024 * 1024 // 1.5 GB (exceeds free plan)
    const remaining = getRemainingStorage('free', currentUsageBytes)

    expect(remaining).toBe(0)
  })
})
