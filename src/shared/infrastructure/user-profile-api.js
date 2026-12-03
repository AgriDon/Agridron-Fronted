import { BaseApi, AUTH_USER_STORAGE_KEY } from './base-api.js'
import { ENDPOINTS, buildUrl } from '@/config/env.js'

const DEFAULT_PREFERENCES = {
  emailNotifications: true,
  appNotifications: true,
  weatherAlerts: true
}

const extrasStorageKey = (id) => `agridron_user_profile_extras_${id}`

const readLocalExtras = (id) => {
  if (typeof localStorage === 'undefined' || !id) return {}
  try {
    const raw = localStorage.getItem(extrasStorageKey(id))
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

const writeLocalExtras = (id, patch) => {
  if (typeof localStorage === 'undefined' || !id) return {}
  const current = readLocalExtras(id)
  const next = {
    ...current,
    ...patch,
    preferences: {
      ...DEFAULT_PREFERENCES,
      ...(current.preferences || {}),
      ...(patch.preferences || {})
    }
  }
  localStorage.setItem(extrasStorageKey(id), JSON.stringify(next))
  return next
}

const readStoredSessionUser = (id) => {
  if (typeof localStorage === 'undefined' || !id) return null
  try {
    const raw = localStorage.getItem(AUTH_USER_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    return Number(parsed?.id) === Number(id) ? parsed : null
  } catch {
    return null
  }
}

const normalizeProfile = (apiUser, extras = {}) => {
  const fullName = (apiUser?.fullName || apiUser?.name || '').trim()
  return {
    id: apiUser?.id ?? null,
    fullName,
    name: fullName,
    email: apiUser?.email || '',
    role: apiUser?.role || '',
    phoneNumber: apiUser?.phoneNumber || '',
    status: apiUser?.status || '',
    emailVerified: Boolean(apiUser?.emailVerified),
    avatar: extras.avatar ?? apiUser?.avatar ?? '',
    preferences: {
      ...DEFAULT_PREFERENCES,
      ...(extras.preferences || {}),
      ...(apiUser?.preferences || {})
    }
  }
}

/**
 * Shared infrastructure service for retrieving and updating authenticated user profile settings.
 */
export class UserProfileApi extends BaseApi {
  getUserProfile = async (id) => {
    if (!id) return null
    const extras = readLocalExtras(id)
    try {
      const res = await this.http.get(`${buildUrl(ENDPOINTS.users)}/${id}`)
      return normalizeProfile(res.data, extras)
    } catch {
      const storedUser = readStoredSessionUser(id)
      return storedUser ? normalizeProfile(storedUser, extras) : null
    }
  }

  updateUserProfile = async (id, data) => {
    if (!id) {
      throw new Error('Authenticated user ID is required to update profile')
    }

    const hasServerFields =
      data.fullName !== undefined || data.name !== undefined || data.phoneNumber !== undefined

    let apiUser = null
    if (hasServerFields) {
      const payload = {
        fullName: String(data.fullName ?? data.name ?? '').trim(),
        phoneNumber: data.phoneNumber ? String(data.phoneNumber).trim() : null
      }
      const res = await this.http.patch(`${buildUrl(ENDPOINTS.users)}/${id}`, payload)
      apiUser = res.data
    }

    const extrasPatch = {}
    if (data.avatar !== undefined) extrasPatch.avatar = data.avatar
    if (data.preferences !== undefined) extrasPatch.preferences = data.preferences
    const savedExtras =
      Object.keys(extrasPatch).length > 0 ? writeLocalExtras(id, extrasPatch) : readLocalExtras(id)

    if (apiUser) {
      return normalizeProfile(apiUser, savedExtras)
    }

    const storedUser = readStoredSessionUser(id)
    if (storedUser) {
      return normalizeProfile(storedUser, savedExtras)
    }

    const current = await this.getUserProfile(id)
    return current ? normalizeProfile(current, savedExtras) : { id, ...savedExtras }
  }
}
