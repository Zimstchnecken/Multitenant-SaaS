'use client'

import { useState, useEffect } from 'react'
import { createProject, getProjectsList } from '@/actions/projects'
import { getCurrentOrgId } from '@/actions/org'
import { useRouter, useSearchParams } from 'next/navigation'

interface Project {
  id: string
  name: string
  description?: string
  created_at: string
}

export default function ProjectsPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [isLoading, setIsLoading] = useState(false)
  const [isLoadingList, setIsLoadingList] = useState(true)
  const [projects, setProjects] = useState<Project[]>([])
  const [projectCount, setProjectCount] = useState(0)
  const [projectLimit, setProjectLimit] = useState(5)
  const [orgId, setOrgId] = useState<string>('')
  const [error, setError] = useState<string | null>(null)
  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    description: '',
  })

  const statusCode = searchParams.get('status')
  const statusMessages: Record<string, string> = {
    plan_limit_reached: 'Project limit reached. Upgrade your plan to create more projects.',
    success: 'Project created successfully!',
    error: 'Failed to create project. Please try again.',
  }

  // Load projects list and org info
  useEffect(() => {
    async function loadProjects() {
      try {
        const { orgId: fetchedOrgId } = await getCurrentOrgId()
        
        setOrgId(fetchedOrgId)
        
        // Fetch projects
        const projectsData = await getProjectsList(fetchedOrgId)
        setProjects(projectsData.projects)
        setProjectCount(projectsData.projectCount)
        setProjectLimit(projectsData.projectLimit)
      } catch (err) {
        console.error('Failed to load projects:', err)
        setError('Failed to load projects')
      } finally {
        setIsLoadingList(false)
      }
    }

    loadProjects()
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)

    try {
      if (!orgId) throw new Error('Organization not found')
      
      await createProject(
        orgId,
        formData.name,
        formData.slug,
        formData.description
      )

      // Reset form and reload projects
      setFormData({ name: '', slug: '', description: '' })
      router.push('?status=success')
      
      // Reload projects list
      const projectsData = await getProjectsList(orgId)
      setProjects(projectsData.projects)
      setProjectCount(projectsData.projectCount)
    } catch (err: unknown) {
      const error = err as Error
      if (error.message === 'plan_limit_reached') {
        router.push('?status=plan_limit_reached')
      } else {
        setError(error.message || 'Failed to create project')
      }
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Projects</h1>
        <p className="text-gray-600 mt-2">Manage your organization&apos;s projects</p>
      </div>

      {statusCode && statusMessages[statusCode] && (
        <div className={`p-4 rounded-lg ${
          statusCode === 'plan_limit_reached' 
            ? 'bg-yellow-50 text-yellow-800 border border-yellow-200'
            : 'bg-green-50 text-green-800 border border-green-200'
        }`}>
          {statusMessages[statusCode]}
        </div>
      )}

      {error && (
        <div className="p-4 rounded-lg bg-red-50 text-red-800 border border-red-200">
          {error}
        </div>
      )}

      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h2 className="text-lg font-semibold mb-4">Create New Project</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">
              Project Name
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g., Customer Portal"
              className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">
              Project Slug
            </label>
            <input
              type="text"
              value={formData.slug}
              onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
              placeholder="e.g., customer-portal"
              className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">
              Description (Optional)
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Describe your project..."
              rows={3}
              className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="text-sm text-gray-600">
            Projects: {projectCount} / {projectLimit}
          </div>

          <button
            type="submit"
            disabled={isLoading || projectCount >= projectLimit}
            className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed font-medium"
          >
            {isLoading ? 'Creating...' : 'Create Project'}
          </button>
        </form>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h2 className="text-lg font-semibold mb-4">Your Projects</h2>
        {isLoadingList ? (
          <p className="text-gray-600">Loading projects...</p>
        ) : projects.length === 0 ? (
          <p className="text-gray-600">No projects yet. Create one to get started!</p>
        ) : (
          <div className="space-y-2">
            {projects.map((project: Project) => (
              <div key={project.id} className="p-3 border border-gray-200 rounded-lg">
                <h3 className="font-medium">{project.name}</h3>
                {project.description && (
                  <p className="text-sm text-gray-600 mt-1">{project.description}</p>
                )}
                <p className="text-xs text-gray-500 mt-2">
                  Created at {new Date(project.created_at).toLocaleDateString()}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
