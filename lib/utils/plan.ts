export const PLAN_LIMITS = {
  free: { members: 3, projects: 5, storage_gb: 1 },
  pro: { members: 25, projects: 50, storage_gb: 20 },
  team: { members: Number.POSITIVE_INFINITY, projects: Number.POSITIVE_INFINITY, storage_gb: 100 },
} as const;

export function canAddMember(plan: keyof typeof PLAN_LIMITS, currentCount: number) {
  return currentCount < PLAN_LIMITS[plan].members;
}

export function canAddProject(plan: keyof typeof PLAN_LIMITS, currentCount: number) {
  return currentCount < PLAN_LIMITS[plan].projects;
}

export function canAddStorage(plan: keyof typeof PLAN_LIMITS, currentSizeBytes: number, additionalBytes: number) {
  const limitBytes = PLAN_LIMITS[plan].storage_gb * 1024 * 1024 * 1024;
  return (currentSizeBytes + additionalBytes) <= limitBytes;
}

export function getRemainingStorage(plan: keyof typeof PLAN_LIMITS, currentSizeBytes: number) {
  const limitBytes = PLAN_LIMITS[plan].storage_gb * 1024 * 1024 * 1024;
  return Math.max(0, limitBytes - currentSizeBytes);
}
