import axios from 'axios'
import type {
  LoginRequest,
  LoginResponse,
  PostSummary,
  PostDetail,
  PageResponse,
  CreatePostRequest,
  UpdatePostRequest,
  DashboardStats,
  User,
  Template,
  CreateTemplateRequest,
  UpdateTemplateRequest,
  Career,
  CareerData,
  CareerProfile,
  PostReactionResponse,
  PromptTemplate,
  CreatePromptTemplateRequest,
  UpdatePromptTemplateRequest,
  CategoryTree,
  Category,
  CreateCategoryRequest,
  UpdateCategoryRequest,
  BlogDashboardData,
} from '@/types'
import { DEFAULT_LOCALE, type Locale } from '@/lib/i18n/config'

// 공개 조회 API 는 접두사 없는 /api 경로라 URL 로 언어를 알 수 없다. ko 가 아니면 lang 쿼리로 넘긴다.
const langParam = (lang?: Locale): Record<string, string> => (lang && lang !== DEFAULT_LOCALE ? { lang } : {})

const API_URL = '/api'  // Next.js API Routes 사용

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Request interceptor to add auth token
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
  }
  return config
})

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('token')
        window.location.href = '/auth/login'
      }
    }
    return Promise.reject(error)
  }
)

// Auth APIs
export const login = async (data: LoginRequest): Promise<LoginResponse> => {
  const response = await api.post<LoginResponse>('/auth/login', data)
  return response.data
}

export const logout = async (): Promise<void> => {
  await api.post('/auth/logout')
}

export const getCurrentUser = async (): Promise<User> => {
  const response = await api.get<User>('/auth/me')
  return response.data
}

// Post APIs
export const getPosts = async (
  page = 0,
  size = 10,
  tag?: string,
  sortBy?: 'recent' | 'popular',
  date?: string,
  lang?: Locale,
): Promise<PageResponse<PostSummary>> => {
  const params = new URLSearchParams({ page: page.toString(), size: size.toString(), ...langParam(lang) })
  if (tag) params.append('tag', tag)
  if (sortBy) params.append('sortBy', sortBy)
  if (date) params.append('date', date)

  const response = await api.get<PageResponse<PostSummary>>(`/posts?${params}`)
  return response.data
}

export const getPost = async (id: number): Promise<PostDetail> => {
  const response = await api.get<PostDetail>(`/posts/${id}`)
  return response.data
}

export const createPost = async (data: CreatePostRequest): Promise<PostDetail> => {
  const response = await api.post<PostDetail>('/posts', data)
  return response.data
}

export const updatePost = async (id: number, data: UpdatePostRequest): Promise<PostDetail> => {
  const response = await api.put<PostDetail>(`/posts/${id}`, data)
  return response.data
}

export const deletePost = async (id: number): Promise<void> => {
  await api.delete(`/posts/${id}`)
}

// Post Reaction APIs
export const getPostReactions = async (
  postId: number,
  facebookId?: string | null
): Promise<PostReactionResponse> => {
  const params = new URLSearchParams()
  if (facebookId) {
    params.append('facebookId', facebookId)
  }
  const response = await api.get<PostReactionResponse>(
    `/posts/${postId}/reactions?${params.toString()}`
  )
  return response.data
}

export const togglePostReaction = async (
  postId: number,
  reactionType: 'LIKE' | 'DISLIKE',
  facebookId?: string | null
): Promise<PostReactionResponse> => {
  const response = await api.post<PostReactionResponse>(`/posts/${postId}/reactions`, {
    reactionType,
    facebookId: facebookId || null,
  })
  return response.data
}

export const searchPosts = async (
  keyword: string,
  page = 0,
  size = 10,
  lang?: Locale
): Promise<PageResponse<PostSummary>> => {
  const params = new URLSearchParams({ keyword, page: String(page), size: String(size), ...langParam(lang) })
  const response = await api.get<PageResponse<PostSummary>>(`/posts/search?${params}`)
  return response.data
}

// Tag APIs
export const getTags = async (): Promise<string[]> => {
  const response = await api.get<string[]>('/tags')
  return response.data
}

export const getAllTags = async (): Promise<string[]> => {
  const response = await api.get<string[]>('/tags')
  return response.data
}

// File APIs
export const uploadFile = async (file: File): Promise<{ url: string; filename: string }> => {
  const formData = new FormData()
  formData.append('file', file)

  const response = await api.post<{ url: string; filename: string }>(
    '/files/upload',
    formData,
    {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    }
  )
  return response.data
}

export const getFileUrl = (filename: string): string => {
  return `/api/files/${filename}`
}

// Admin APIs
export const getDashboardStats = async (): Promise<DashboardStats> => {
  const response = await api.get<DashboardStats>('/admin/dashboard')
  return response.data
}

export const getAllPostsForAdmin = async (
  page = 0,
  size = 10
): Promise<PageResponse<PostSummary>> => {
  const response = await api.get<PageResponse<PostSummary>>(
    `/admin/posts?page=${page}&size=${size}`
  )
  return response.data
}

// Template APIs
export const getTemplates = async (): Promise<Template[]> => {
  const response = await api.get<Template[]>('/templates')
  return response.data
}

export const getTemplate = async (id: number): Promise<Template> => {
  const response = await api.get<Template>(`/admin/templates/${id}`)
  return response.data
}

export const createTemplate = async (data: CreateTemplateRequest): Promise<Template> => {
  const response = await api.post<Template>('/admin/templates', data)
  return response.data
}

export const updateTemplate = async (id: number, data: UpdateTemplateRequest): Promise<Template> => {
  const response = await api.put<Template>(`/admin/templates/${id}`, data)
  return response.data
}

export const deleteTemplate = async (id: number): Promise<void> => {
  await api.delete(`/admin/templates/${id}`)
}

// Prompt Template APIs
export const getPromptTemplates = async (
  page = 0,
  size = 10
): Promise<PageResponse<PromptTemplate>> => {
  const response = await api.get<PageResponse<PromptTemplate>>(
    `/admin/prompts?page=${page}&size=${size}`
  )
  return response.data
}

export const getPromptTemplatesList = async (): Promise<PromptTemplate[]> => {
  const response = await api.get<PromptTemplate[]>('/admin/prompts/list')
  return response.data
}

export const getPromptTemplate = async (id: number): Promise<PromptTemplate> => {
  const response = await api.get<PromptTemplate>(`/admin/prompts/${id}`)
  return response.data
}

export const createPromptTemplate = async (
  data: CreatePromptTemplateRequest
): Promise<PromptTemplate> => {
  const response = await api.post<PromptTemplate>('/admin/prompts', data)
  return response.data
}

export const updatePromptTemplate = async (
  id: number,
  data: UpdatePromptTemplateRequest
): Promise<PromptTemplate> => {
  const response = await api.put<PromptTemplate>(`/admin/prompts/${id}`, data)
  return response.data
}

export const deletePromptTemplate = async (id: number): Promise<void> => {
  await api.delete(`/admin/prompts/${id}`)
}

// Career APIs
export const getCareerData = async (lang?: Locale): Promise<CareerData> => {
  const response = await api.get<CareerData>('/career', { params: langParam(lang) })
  return response.data
}

export const getCareers = async (): Promise<Career[]> => {
  const response = await api.get<CareerData>('/career')
  return response.data.careers
}

export const getCareerProfile = async (): Promise<CareerProfile> => {
  const response = await api.get<CareerProfile>('/career/profile')
  return response.data
}

export const updateCareerProfile = async (data: Partial<CareerProfile>): Promise<CareerProfile> => {
  const response = await api.put<CareerProfile>('/career/profile', data)
  return response.data
}

export const createCareer = async (data: Omit<Career, 'id'>): Promise<Career> => {
  const response = await api.post<Career>('/career', data)
  return response.data
}

export const updateCareer = async (id: string, data: Partial<Career>): Promise<Career> => {
  const response = await api.put<Career>(`/career/${id}`, data)
  return response.data
}

export const deleteCareer = async (id: string): Promise<void> => {
  await api.delete(`/career/${id}`)
}

// OpenAI Title Suggestion API
export const suggestPostTitle = async (content: string): Promise<string[]> => {
  const response = await api.post<{ suggestions: string[] }>('/admin/posts/suggest-title', {
    content,
  })
  return response.data.suggestions
}

// Category APIs (Public)
export const getCategoryTree = async (includePrivate = false): Promise<CategoryTree> => {
  const params = includePrivate ? '?includePrivate=true' : ''
  const response = await api.get<CategoryTree>(`/categories${params}`)
  return response.data
}

export const getCategoryPosts = async (
  slug: string,
  page = 0,
  size = 10,
  lang?: Locale
): Promise<{
  category: Category & { postCount?: number }
  posts: PageResponse<PostSummary>
}> => {
  const response = await api.get(`/categories/${slug}`, { params: { page, size, ...langParam(lang) } })
  return response.data
}

// Category APIs (Admin)
export const getAdminCategoryTree = async (): Promise<CategoryTree> => {
  const response = await api.get<CategoryTree>('/admin/categories')
  return response.data
}

export const getAdminCategory = async (id: number): Promise<Category> => {
  const response = await api.get<Category>(`/admin/categories/${id}`)
  return response.data
}

export const createCategory = async (data: CreateCategoryRequest): Promise<Category> => {
  const response = await api.post<Category>('/admin/categories', data)
  return response.data
}

export const updateCategory = async (
  id: number,
  data: UpdateCategoryRequest
): Promise<Category> => {
  const response = await api.put<Category>(`/admin/categories/${id}`, data)
  return response.data
}

export const deleteCategory = async (id: number): Promise<void> => {
  await api.delete(`/admin/categories/${id}`)
}

// Blog Dashboard API (Public)
export const getBlogDashboard = async (isAdmin = false, lang?: Locale): Promise<BlogDashboardData> => {
  const response = await api.get<BlogDashboardData>('/dashboard', {
    params: { ...(isAdmin && { admin: 'true' }), ...langParam(lang) },
  })
  return response.data
}

export default api

