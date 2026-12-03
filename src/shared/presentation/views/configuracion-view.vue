<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { useToast } from 'primevue/usetoast'
import { UserProfileService } from '@/shared/application/user-profile-service.js'
import { useIamStore } from '@/iam/application/iam.store.js'

const { t } = useI18n()
const router = useRouter()
const toast = useToast()
const userService = new UserProfileService()
const iamStore = useIamStore()

// Active tab
const activeTab = ref('perfil')

const tabs = computed(() => [
  { id: 'perfil', label: t('settings.tabs.profile') },
  { id: 'notificaciones', label: t('settings.tabs.notifications') },
  { id: 'seguridad', label: t('settings.tabs.security') },
  { id: 'integraciones', label: t('settings.tabs.integrations') }
])

const formatRoleLabel = (role) => {
  const normalized = String(role || '').toLowerCase()
  if (normalized === 'farmer' || normalized === 'agricultor') return t('iam.roles.farmer')
  if (normalized === 'operator' || normalized === 'operador') return t('iam.roles.operator')
  return role || ''
}

// User data initialized from authenticated session
const loading = ref(true)
const saving = ref(false)
const avatarLoadFailed = ref(false)
const user = ref({
  id: iamStore.user?.id ?? null,
  name: iamStore.user?.fullName || '',
  email: iamStore.user?.email || '',
  phoneNumber: iamStore.user?.phoneNumber || '',
  role: iamStore.user?.role || '',
  avatar: '',
  preferences: {
    emailNotifications: true,
    appNotifications: true,
    weatherAlerts: true
  }
})

const userInitials = computed(() => {
  const parts = String(user.value.name || '').trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'U'
  return parts.slice(0, 2).map((part) => part[0].toUpperCase()).join('')
})

// Edit profile dialog
const showEditDialog = ref(false)
const editForm = ref({
  name: '',
  email: '',
  phoneNumber: '',
  avatar: ''
})
const feedbackMessage = ref('')

const applySessionFallback = () => {
  if (!iamStore.user) return
  user.value = {
    ...user.value,
    id: iamStore.user.id,
    name: iamStore.user.fullName || user.value.name,
    email: iamStore.user.email || user.value.email,
    phoneNumber: iamStore.user.phoneNumber || user.value.phoneNumber,
    role: iamStore.user.role || user.value.role
  }
}

const loadUser = async () => {
  const userId = iamStore.user?.id
  if (!userId) {
    loading.value = false
    return
  }

  loading.value = true
  avatarLoadFailed.value = false
  applySessionFallback()

  try {
    const data = await userService.getCurrentUser(userId)
    if (data) {
      user.value = {
        ...user.value,
        id: data.id ?? userId,
        name: data.fullName || data.name || iamStore.user?.fullName || '',
        email: data.email || iamStore.user?.email || '',
        phoneNumber: data.phoneNumber || iamStore.user?.phoneNumber || '',
        role: data.role || iamStore.user?.role || '',
        avatar: data.avatar || '',
        preferences: {
          ...user.value.preferences,
          ...(data.preferences || {})
        }
      }
    }
  } catch (err) {
    console.error('Error cargando perfil:', err)
  } finally {
    loading.value = false
  }
}

watch(() => iamStore.user?.id, (nextId, prevId) => {
  if (nextId && nextId !== prevId) {
    loadUser()
  }
})

const openEditModal = () => {
  editForm.value = {
    name: user.value.name,
    email: user.value.email,
    phoneNumber: user.value.phoneNumber || '',
    avatar: user.value.avatar || ''
  }
  feedbackMessage.value = ''
  showEditDialog.value = true
}

const handleSaveProfile = async () => {
  const userId = iamStore.user?.id || user.value.id
  if (!userId) return

  saving.value = true
  feedbackMessage.value = ''
  try {
    const trimmedName = editForm.value.name.trim()
    const trimmedPhone = editForm.value.phoneNumber ? editForm.value.phoneNumber.trim() : ''
    const trimmedAvatar = editForm.value.avatar ? editForm.value.avatar.trim() : ''

    const updated = await userService.updateProfile(userId, {
      fullName: trimmedName,
      phoneNumber: trimmedPhone || null,
      avatar: trimmedAvatar
    })

    await iamStore.refreshCurrentUser().catch(() => null)

    avatarLoadFailed.value = false
    user.value.name = updated?.fullName || trimmedName
    user.value.phoneNumber = updated?.phoneNumber ?? trimmedPhone
    user.value.avatar = updated?.avatar ?? trimmedAvatar

    window.dispatchEvent(new CustomEvent('user-profile-updated', {
      detail: {
        name: user.value.name,
        email: user.value.email,
        avatar: user.value.avatar
      }
    }))
    showEditDialog.value = false
    toast.add({
      severity: 'success',
      summary: t('toast.success'),
      detail: t('settings.profile.savedSuccess'),
      life: 3000
    })
  } catch (err) {
    feedbackMessage.value = t('settings.profile.saveError')
    toast.add({
      severity: 'error',
      summary: t('toast.error'),
      detail: t('settings.profile.saveError'),
      life: 3000
    })
  } finally {
    saving.value = false
  }
}

const handlePreferenceChange = async () => {
  const userId = iamStore.user?.id || user.value.id
  if (!userId) return
  try {
    await userService.updatePreferences(userId, user.value.preferences)
    toast.add({
      severity: 'info',
      summary: t('toast.info'),
      detail: t('settings.preferences.title'),
      life: 2000
    })
  } catch (err) {
    console.error('Error guardando preferencias:', err)
  }
}

// Security: change password dialog & sign out
const showPasswordDialog = ref(false)
const passwordForm = ref({
  currentPassword: '',
  newPassword: '',
  confirmPassword: ''
})
const passwordError = ref('')

const openChangePasswordModal = () => {
  passwordForm.value = {
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  }
  passwordError.value = ''
  showPasswordDialog.value = true
}

const isStrongPassword = (value) =>
  value.length >= 8 &&
  /[A-Z]/.test(value) &&
  /[a-z]/.test(value) &&
  /[0-9]/.test(value) &&
  /[^A-Za-z0-9]/.test(value)

const handleChangePassword = () => {
  passwordError.value = ''

  if (passwordForm.value.newPassword !== passwordForm.value.confirmPassword) {
    passwordError.value = t('settings.security.passwordMismatch')
    return
  }

  if (!isStrongPassword(passwordForm.value.newPassword)) {
    passwordError.value = t('settings.security.passwordPolicyError')
    return
  }

  // AuthenticationController does not yet expose a password-update endpoint.
  passwordError.value = t('settings.security.passwordEndpointUnavailable')
}

const handleSignOut = async () => {
  await iamStore.signOut()
  await router.replace('/sign-in')
}

// Integrations: live connectivity checks
const checkingIntegrations = ref(false)
const weatherIntegration = ref({ status: 'checking', latencyMs: null, lastChecked: '' })
const backendIntegration = ref({ status: 'checking', latencyMs: null, lastChecked: '' })

const integrationTagSeverity = (status) => {
  if (status === 'connected') return 'success'
  if (status === 'checking') return 'info'
  return 'danger'
}

const integrationStatusLabel = (status) => {
  if (status === 'connected') return t('settings.integrations.connected')
  if (status === 'checking') return t('settings.integrations.checking')
  return t('settings.integrations.disconnected')
}

const pingWeatherService = async () => {
  const start = performance.now()
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), 6000)

  try {
    const response = await fetch(
      'https://api.open-meteo.com/v1/forecast?latitude=-12.0464&longitude=-77.0428&current=temperature_2m',
      { signal: controller.signal }
    )
    const latencyMs = Math.round(performance.now() - start)
    return {
      status: response.ok ? 'connected' : 'disconnected',
      latencyMs,
      lastChecked: new Date().toLocaleTimeString()
    }
  } catch {
    return {
      status: 'disconnected',
      latencyMs: null,
      lastChecked: new Date().toLocaleTimeString()
    }
  } finally {
    clearTimeout(timeoutId)
  }
}

const pingBackendService = async () => {
  const userId = iamStore.user?.id || user.value.id
  const start = performance.now()
  try {
    const profile = userId ? await userService.getCurrentUser(userId) : null
    const latencyMs = Math.round(performance.now() - start)
    return {
      status: profile?.id ? 'connected' : 'disconnected',
      latencyMs,
      lastChecked: new Date().toLocaleTimeString()
    }
  } catch {
    return {
      status: 'disconnected',
      latencyMs: null,
      lastChecked: new Date().toLocaleTimeString()
    }
  }
}

const checkIntegrations = async () => {
  if (checkingIntegrations.value) return
  checkingIntegrations.value = true
  weatherIntegration.value = { ...weatherIntegration.value, status: 'checking' }
  backendIntegration.value = { ...backendIntegration.value, status: 'checking' }

  const [weatherResult, backendResult] = await Promise.all([
    pingWeatherService(),
    pingBackendService()
  ])
  weatherIntegration.value = weatherResult
  backendIntegration.value = backendResult
  checkingIntegrations.value = false
}

watch(activeTab, (tab) => {
  if (tab === 'integraciones') {
    checkIntegrations()
  }
})

onMounted(loadUser)
</script>

<template>
  <div class="settings-view">
    <h1 class="settings-page-title">{{ t('settings.title') }}</h1>

    <div class="settings-card-wrapper">
      <!-- Left Vertical Navigation Tabs -->
      <aside class="settings-sidebar">
        <button
          v-for="tab in tabs"
          :key="tab.id"
          class="tab-button"
          :class="{ 'tab-button--active': activeTab === tab.id }"
          @click="activeTab = tab.id"
        >
          {{ tab.label }}
        </button>
      </aside>

      <!-- Right Main Content Panel -->
      <main class="settings-content-panel">
        <!-- Tab: Perfil -->
        <section v-if="activeTab === 'perfil'" class="tab-content">
          <div class="section-block">
            <h2 class="section-title">{{ t('settings.profile.title') }}</h2>

            <div class="user-info-grid">
              <!-- Avatar -->
              <div class="avatar-container">
                <img
                  v-if="user.avatar && !avatarLoadFailed"
                  :src="user.avatar"
                  :alt="user.name"
                  class="user-avatar-img"
                  @error="avatarLoadFailed = true"
                />
                <div v-else class="user-avatar-fallback" :aria-label="user.name || 'Usuario'">
                  {{ userInitials }}
                </div>
              </div>

              <!-- Details -->
              <div class="user-details">
                <div class="detail-field">
                  <span class="field-label">{{ t('settings.profile.name') }}</span>
                  <span class="field-value">{{ user.name || '—' }}</span>
                </div>

                <div class="detail-field">
                  <span class="field-label">{{ t('settings.profile.email') }}</span>
                  <span class="field-value">{{ user.email || '—' }}</span>
                </div>

                <div class="detail-field">
                  <span class="field-label">{{ t('settings.profile.phone') }}</span>
                  <span class="field-value">{{ user.phoneNumber || t('settings.profile.noPhone') }}</span>
                </div>

                <div class="detail-field">
                  <span class="field-label">{{ t('settings.profile.role') }}</span>
                  <span class="field-value">{{ formatRoleLabel(user.role) || '—' }}</span>
                </div>
              </div>
            </div>

            <!-- Edit Button Row -->
            <div class="edit-action-row">
              <pv-button
                :label="t('settings.profile.editBtn')"
                class="edit-profile-btn"
                @click="openEditModal"
              />
            </div>
          </div>

          <!-- Preferences Section -->
          <div class="section-block preferences-block">
            <h2 class="section-title">{{ t('settings.preferences.title') }}</h2>

            <div class="preference-list">
              <!-- Item 1: Email -->
              <div class="preference-item">
                <div class="preference-info">
                  <i class="pi pi-envelope preference-icon"></i>
                  <span class="preference-text">{{ t('settings.preferences.emailNotifications') }}</span>
                </div>
                <pv-toggle-switch
                  v-model="user.preferences.emailNotifications"
                  @change="handlePreferenceChange"
                  class="preference-switch"
                />
              </div>

              <!-- Item 2: App Notifications -->
              <div class="preference-item">
                <div class="preference-info">
                  <i class="pi pi-bell preference-icon"></i>
                  <span class="preference-text">{{ t('settings.preferences.appNotifications') }}</span>
                </div>
                <pv-toggle-switch
                  v-model="user.preferences.appNotifications"
                  @change="handlePreferenceChange"
                  class="preference-switch"
                />
              </div>

              <!-- Item 3: Weather Alerts -->
              <div class="preference-item">
                <div class="preference-info">
                  <i class="pi pi-cloud preference-icon"></i>
                  <span class="preference-text">{{ t('settings.preferences.weatherAlerts') }}</span>
                </div>
                <pv-toggle-switch
                  v-model="user.preferences.weatherAlerts"
                  @change="handlePreferenceChange"
                  class="preference-switch"
                />
              </div>
            </div>
            <p class="field-hint mt-3">{{ t('settings.profile.localStorageHint') }}</p>
          </div>
        </section>

        <!-- Tab: Notificaciones -->
        <section v-else-if="activeTab === 'notificaciones'" class="tab-content">
          <h2 class="section-title">{{ t('settings.tabs.notifications') }}</h2>
          <p class="tab-placeholder-desc">
            {{ t('settings.preferences.emailNotifications') }} & {{ t('settings.preferences.appNotifications') }}
          </p>
          <div class="preference-list">
            <div class="preference-item">
              <div class="preference-info">
                <i class="pi pi-envelope preference-icon"></i>
                <span class="preference-text">{{ t('settings.preferences.emailNotifications') }}</span>
              </div>
              <pv-toggle-switch v-model="user.preferences.emailNotifications" @change="handlePreferenceChange" />
            </div>
          </div>
        </section>

        <!-- Tab: Seguridad -->
        <section v-else-if="activeTab === 'seguridad'" class="tab-content">
          <h2 class="section-title">{{ t('settings.security.title') }}</h2>
          <p class="tab-placeholder-desc">
            {{ t('settings.security.title') }}
          </p>

          <div class="security-list">
            <div class="security-box">
              <p><strong>{{ t('settings.security.passwordLabel') }}:</strong> ••••••••••••</p>
              <pv-button
                :label="t('settings.security.passwordChange')"
                severity="secondary"
                outlined
                size="small"
                type="button"
                @click="openChangePasswordModal"
              />
            </div>

            <div class="security-box">
              <p><strong>{{ t('settings.security.emailStatusLabel') }}:</strong></p>
              <pv-tag
                :severity="iamStore.user?.emailVerified ? 'success' : 'warn'"
                :value="iamStore.user?.emailVerified ? t('settings.security.verified') : t('settings.security.pending')"
              />
            </div>

            <div class="security-box">
              <p><strong>{{ t('settings.security.sessions') }}:</strong> {{ user.email || '—' }}</p>
              <pv-button
                :label="t('settings.security.signOutBtn')"
                icon="pi pi-sign-out"
                severity="danger"
                outlined
                size="small"
                type="button"
                @click="handleSignOut"
              />
            </div>
          </div>
        </section>

        <!-- Tab: Integraciones -->
        <section v-else-if="activeTab === 'integraciones'" class="tab-content">
          <div class="integrations-header">
            <div>
              <h2 class="section-title">{{ t('settings.integrations.title') }}</h2>
              <p class="tab-placeholder-desc">
                {{ t('settings.integrations.title') }}
              </p>
            </div>
            <pv-button
              :label="t('settings.integrations.recheckBtn')"
              icon="pi pi-refresh"
              severity="secondary"
              outlined
              size="small"
              type="button"
              :loading="checkingIntegrations"
              @click="checkIntegrations"
            />
          </div>

          <div class="security-list">
            <div class="integration-item">
              <div class="integration-meta">
                <strong>{{ t('settings.integrations.weatherService') }}</strong>
                <small v-if="weatherIntegration.lastChecked" class="field-hint">
                  {{ t('settings.integrations.lastChecked') }}: {{ weatherIntegration.lastChecked }}
                  <span v-if="weatherIntegration.latencyMs !== null">
                    ({{ t('settings.integrations.latency', { ms: weatherIntegration.latencyMs }) }})
                  </span>
                </small>
              </div>
              <pv-tag
                :severity="integrationTagSeverity(weatherIntegration.status)"
                :value="integrationStatusLabel(weatherIntegration.status)"
              />
            </div>

            <div class="integration-item">
              <div class="integration-meta">
                <strong>{{ t('settings.integrations.backendService') }}</strong>
                <small v-if="backendIntegration.lastChecked" class="field-hint">
                  {{ t('settings.integrations.lastChecked') }}: {{ backendIntegration.lastChecked }}
                  <span v-if="backendIntegration.latencyMs !== null">
                    ({{ t('settings.integrations.latency', { ms: backendIntegration.latencyMs }) }})
                  </span>
                </small>
              </div>
              <pv-tag
                :severity="integrationTagSeverity(backendIntegration.status)"
                :value="integrationStatusLabel(backendIntegration.status)"
              />
            </div>
          </div>
        </section>
      </main>
    </div>

    <!-- Change Password Dialog -->
    <pv-dialog
      v-model:visible="showPasswordDialog"
      modal
      :header="t('settings.security.changePasswordTitle')"
      :style="{ width: '28rem' }"
    >
      <form class="edit-profile-form" @submit.prevent="handleChangePassword">
        <pv-message v-if="passwordError" severity="warn" :closable="false">
          {{ passwordError }}
        </pv-message>

        <div class="form-group">
          <label for="current-password">{{ t('settings.security.currentPassword') }}</label>
          <pv-input-text
            id="current-password"
            v-model="passwordForm.currentPassword"
            type="password"
            required
            class="w-full"
          />
        </div>

        <div class="form-group">
          <label for="new-password">{{ t('settings.security.newPassword') }}</label>
          <pv-input-text
            id="new-password"
            v-model="passwordForm.newPassword"
            type="password"
            required
            class="w-full"
          />
        </div>

        <div class="form-group">
          <label for="confirm-password">{{ t('settings.security.confirmPassword') }}</label>
          <pv-input-text
            id="confirm-password"
            v-model="passwordForm.confirmPassword"
            type="password"
            required
            class="w-full"
          />
        </div>

        <div class="dialog-actions">
          <pv-button
            :label="t('settings.profile.cancel')"
            type="button"
            text
            severity="secondary"
            @click="showPasswordDialog = false"
          />
          <pv-button :label="t('settings.security.passwordChange')" type="submit" />
        </div>
      </form>
    </pv-dialog>

    <!-- Edit Profile Dialog (HU AU-005) -->
    <pv-dialog
      v-model:visible="showEditDialog"
      modal
      :header="t('settings.profile.editDialogTitle')"
      :style="{ width: '28rem' }"
    >
      <form class="edit-profile-form" @submit.prevent="handleSaveProfile">
        <pv-message v-if="feedbackMessage" severity="error" :closable="false">
          {{ feedbackMessage }}
        </pv-message>

        <div class="form-group">
          <label for="edit-name">{{ t('settings.profile.name') }}</label>
          <pv-input-text id="edit-name" v-model="editForm.name" required class="w-full" />
        </div>

        <div class="form-group">
          <label for="edit-email">{{ t('settings.profile.email') }}</label>
          <pv-input-text id="edit-email" v-model="editForm.email" type="email" disabled class="w-full" />
          <small class="field-hint">{{ t('settings.profile.emailReadOnlyHint') }}</small>
        </div>

        <div class="form-group">
          <label for="edit-phone">{{ t('settings.profile.phone') }}</label>
          <pv-input-text id="edit-phone" v-model="editForm.phoneNumber" class="w-full" />
        </div>

        <div class="form-group">
          <label for="edit-avatar">{{ t('settings.profile.avatarUrl') }}</label>
          <pv-input-text id="edit-avatar" v-model="editForm.avatar" class="w-full" />
        </div>

        <div class="dialog-actions">
          <pv-button :label="t('settings.profile.cancel')" type="button" text severity="secondary" @click="showEditDialog = false" />
          <pv-button :label="t('settings.profile.save')" type="submit" :loading="saving" />
        </div>
      </form>
    </pv-dialog>
  </div>
</template>

<style scoped>
.settings-view {
  width: 100%;
}

.settings-page-title {
  font-size: 1.85rem;
  font-weight: 800;
  color: var(--p-text-color, #111827);
  margin: 0 0 1.5rem 0;
}

/* Outer layout matching mockup */
.settings-card-wrapper {
  display: grid;
  grid-template-columns: 220px 1fr;
  background: var(--p-content-hover-background, #e5e7eb);
  border: 1px solid var(--p-content-border-color, transparent);
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.08);
}

/* Left vertical tabs sidebar */
.settings-sidebar {
  padding: 1.5rem 0.75rem;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.tab-button {
  background: transparent;
  border: none;
  border-left: 3px solid transparent;
  border-radius: 8px;
  padding: 0.85rem 1.25rem;
  text-align: left;
  font-size: 1.05rem;
  font-weight: 600;
  color: var(--p-text-color, #1f2937);
  cursor: pointer;
  transition: all 0.2s ease;
}

.tab-button:hover {
  background: rgba(14, 135, 106, 0.1);
}

.tab-button--active {
  background: rgba(14, 135, 106, 0.2);
  border-left-color: var(--agridron-brand, #0e876a);
  color: var(--p-text-color, #064e3b);
  font-weight: 700;
}

/* Right content panel */
.settings-content-panel {
  background: var(--p-surface-card, var(--p-content-background, #ffffff));
  padding: 2.25rem 2.5rem;
  min-height: 480px;
}

.section-block {
  margin-bottom: 2rem;
}

.section-title {
  font-size: 1.3rem;
  font-weight: 800;
  color: var(--p-text-color, #111827);
  margin: 0 0 1.5rem 0;
}

/* User Info Layout */
.user-info-grid {
  display: flex;
  align-items: center;
  gap: 2.5rem;
  margin-bottom: 1.5rem;
}

.avatar-container {
  width: 120px;
  height: 120px;
  border-radius: 50%;
  overflow: hidden;
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.12);
  flex-shrink: 0;
}

.user-avatar-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.user-avatar-fallback {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--agridron-brand, #0e876a);
  color: #ffffff;
  font-size: 2.25rem;
  font-weight: 800;
  letter-spacing: 0.04em;
}

.user-details {
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
}

.detail-field {
  display: flex;
  flex-direction: column;
}

.field-label {
  font-size: 1rem;
  font-weight: 800;
  color: var(--p-text-color, #111827);
}

.field-value {
  font-size: 1.05rem;
  color: var(--p-text-muted-color, #4b5563);
  font-weight: 500;
}

.field-hint {
  font-size: 0.78rem;
  color: var(--p-text-muted-color, #6b7280);
}

/* Action button */
.edit-action-row {
  display: flex;
  justify-content: flex-end;
  margin-bottom: 2rem;
}

:deep(.edit-profile-btn) {
  background: #19906d !important;
  border-color: #19906d !important;
  color: #ffffff !important;
  padding: 0.65rem 1.75rem !important;
  font-weight: 700 !important;
  border-radius: 8px !important;
}

:deep(.edit-profile-btn:hover) {
  background: #15803d !important;
  border-color: #15803d !important;
}

/* Preferences block */
.preferences-block {
  border-top: 1px solid var(--p-content-border-color, #e5e7eb);
  padding-top: 1.75rem;
}

.preference-list {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
  max-width: 550px;
}

.preference-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.preference-info {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.preference-icon {
  font-size: 1.35rem;
  color: #19906d;
}

.preference-text {
  font-size: 1.05rem;
  font-weight: 600;
  color: var(--p-text-color, #1f2937);
}

/* Custom styling for switch matching mock */
:deep(.p-toggleswitch.p-toggleswitch-checked .p-toggleswitch-slider) {
  background: #19906d !important;
}

/* Form in edit dialog */
.edit-profile-form {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
  margin-top: 0.5rem;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}

.form-group label {
  font-size: 0.9rem;
  font-weight: 700;
  color: var(--p-text-color, #1f2937);
}

.dialog-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
  margin-top: 1rem;
}

.tab-placeholder-desc {
  color: var(--p-text-muted-color, #6b7280);
  margin-bottom: 1.5rem;
  font-size: 0.95rem;
}

.security-list {
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
  max-width: 580px;
}

.integrations-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
  max-width: 580px;
  flex-wrap: wrap;
}

.integration-meta {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
}

.security-box,
.integration-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 1rem 1.25rem;
  background: var(--p-content-hover-background, #f9fafb);
  border: 1px solid var(--p-content-border-color, #e5e7eb);
  color: var(--p-text-color);
  border-radius: 8px;
  max-width: 580px;
}

/* Responsiveness */
@media (max-width: 768px) {
  .settings-card-wrapper {
    grid-template-columns: 1fr;
  }
  .settings-sidebar {
    flex-direction: row;
    overflow-x: auto;
    padding: 0.75rem;
    gap: 0.5rem;
  }
  .tab-button {
    white-space: nowrap;
    padding: 0.6rem 1rem;
    font-size: 0.95rem;
  }
  .settings-content-panel {
    padding: 1.5rem;
  }
}

@media (max-width: 540px) {
  .settings-page-title {
    font-size: 1.5rem;
  }
  .settings-content-panel {
    padding: 1.25rem 1rem;
  }
  .user-info-grid {
    flex-direction: column;
    align-items: center;
    text-align: center;
    gap: 1.25rem;
  }
  .user-details {
    align-items: center;
  }
  .edit-action-row {
    justify-content: center;
  }
  .preference-item {
    gap: 0.75rem;
  }
  .preference-text {
    font-size: 0.92rem;
  }
}
</style>
