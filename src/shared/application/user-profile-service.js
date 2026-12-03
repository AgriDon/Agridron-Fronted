import { UserProfileApi } from '../infrastructure/user-profile-api.js'

/**
 * Application service for user profile and settings management.
 */
export class UserProfileService {
  #api

  constructor(api = new UserProfileApi()) {
    this.#api = api
  }

  getCurrentUser = (id) => this.#api.getUserProfile(id)
  updateProfile = (id, payload) => this.#api.updateUserProfile(id, payload)
  updatePreferences = (id, preferences) => this.#api.updateUserProfile(id, { preferences })
}
