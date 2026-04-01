'use client'

import { getStorageInfo } from '@/actions/storage'
import { getCurrentOrgId } from '@/actions/org'
import { useEffect, useState } from 'react'

interface StorageInfo {
  usedBytes: number
  usedGb: number
  limitGb: number
  remainingBytes: number
  remainingGb: number
  fileCount: number
}

export default function StoragePage() {
  const [storageInfo, setStorageInfo] = useState<StorageInfo | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function loadStorageInfo() {
      try {
        const { orgId: fetchedOrgId } = await getCurrentOrgId()
        
        const info = await getStorageInfo(fetchedOrgId)
        setStorageInfo(info)
      } catch (err: unknown) {
        const error = err as Error
        console.error('Failed to load storage info:', error)
        setError('Failed to load storage information')
      } finally {
        setIsLoading(false)
      }
    }

    loadStorageInfo()
  }, [])

  const getProgressColor = (used: number, limit: number) => {
    const percentage = (used / limit) * 100
    if (percentage >= 90) return 'bg-red-500'
    if (percentage >= 75) return 'bg-yellow-500'
    return 'bg-green-500'
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Storage</h1>
          <p className="text-gray-600 mt-2">Manage your organization&apos;s storage</p>
        </div>
        <p className="text-gray-600">Loading storage information...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Storage</h1>
          <p className="text-gray-600 mt-2">Manage your organization&apos;s storage</p>
        </div>
        <div className="p-4 rounded-lg bg-red-50 text-red-800 border border-red-200">
          {error}
        </div>
      </div>
    )
  }

  if (!storageInfo) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Storage</h1>
          <p className="text-gray-600 mt-2">Manage your organization&apos;s storage</p>
        </div>
        <p className="text-gray-600">No storage information available</p>
      </div>
    )
  }

  const usagePercentage = (storageInfo.usedGb / storageInfo.limitGb) * 100

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Storage</h1>
        <p className="text-gray-600 mt-2">Manage your organization&apos;s storage</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="text-sm font-medium text-gray-600">Used Storage</h3>
          <p className="text-2xl font-bold mt-2">{storageInfo.usedGb.toFixed(2)} GB</p>
          <p className="text-xs text-gray-500 mt-1">
            of {storageInfo.limitGb} GB
          </p>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="text-sm font-medium text-gray-600">Remaining Storage</h3>
          <p className="text-2xl font-bold mt-2">{storageInfo.remainingGb.toFixed(2)} GB</p>
          <p className="text-xs text-gray-500 mt-1">
            {((storageInfo.remainingGb / storageInfo.limitGb) * 100).toFixed(0)}% available
          </p>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="text-sm font-medium text-gray-600">Files</h3>
          <p className="text-2xl font-bold mt-2">{storageInfo.fileCount}</p>
          <p className="text-xs text-gray-500 mt-1">total files</p>
        </div>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h2 className="text-lg font-semibold mb-4">Storage Usage</h2>
        <div className="space-y-4">
          <div>
            <div className="flex justify-between text-sm mb-2">
              <span className="font-medium text-gray-700">Usage</span>
              <span className="text-gray-600">{usagePercentage.toFixed(1)}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className={`h-2 rounded-full transition-all ${getProgressColor(storageInfo.usedGb, storageInfo.limitGb)}`}
                style={{ width: `${Math.min(usagePercentage, 100)}%` }}
              />
            </div>
          </div>

          {usagePercentage >= 85 && (
            <div className="p-3 rounded-lg bg-yellow-50 border border-yellow-200">
              <p className="text-sm text-yellow-800">
                You&apos;re using {usagePercentage.toFixed(1)}% of your storage limit. Consider upgrading your plan for more space.
              </p>
            </div>
          )}

          {usagePercentage >= 100 && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200">
              <p className="text-sm text-red-800">
                You&apos;ve exceeded your storage limit. Please upgrade your plan to continue uploading files.
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h2 className="text-lg font-semibold mb-4">Plan Details</h2>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-gray-600">Storage Limit</span>
            <span className="font-medium">{storageInfo.limitGb} GB</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">Current Usage</span>
            <span className="font-medium">{storageInfo.usedGb.toFixed(2)} GB</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">Remaining</span>
            <span className="font-medium">{storageInfo.remainingGb.toFixed(2)} GB</span>
          </div>
        </div>
      </div>
    </div>
  )
}
