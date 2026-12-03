import { createRouter, createWebHistory } from 'vue-router'
import InicioView from './shared/presentation/views/inicio-view.vue'
import { iamRoutes } from './iam/presentation/iam-routes.js'
import { fieldManagementRoutes } from './fieldManagement/presentation/field-management-routes.js'
import { flightOperationsRoutes } from './flightOperations/presentation/flight-operations-routes.js'
import { weatherIntegrationRoutes } from './weatherIntegration/presentation/weather-integration-routes.js'
import pinia from './pinia.js'
import i18n from './i18n.js'
import { useIamStore } from './iam/application/iam.store.js'
import { setUnauthorizedHandler } from './shared/infrastructure/base-api.js'

const routes = [
  ...iamRoutes,
  {
    path: '/home',
    alias: ['/inicio'],
    name: 'inicio',
    component: InicioView,
    meta: { title: 'Home', titleKey: 'option.home' }
  },
  ...fieldManagementRoutes,
  ...flightOperationsRoutes,
  ...weatherIntegrationRoutes,
  {
    path: '/reports',
    alias: ['/reportes'],
    name: 'reportes',
    component: () => import('./reporting/presentation/views/reports-view.vue'),
    meta: { title: 'Reports', titleKey: 'option.analytics' }
  },
  {
    path: '/inventory',
    alias: ['/inventario'],
    name: 'inventario',
    component: () => import('./inventoryManagement/presentation/views/inventory-view.vue'),
    meta: { title: 'Inventory', titleKey: 'option.inventory' }
  },
  {
    path: '/settings',
    alias: ['/configuracion'],
    name: 'configuracion',
    component: () => import('./shared/presentation/views/configuracion-view.vue'),
    meta: { title: 'Settings', titleKey: 'option.settings' }
  },
  {
    path: '/terms',
    name: 'terms',
    component: () => import('./shared/presentation/views/terms-view.vue'),
    meta: { title: 'Terms and Conditions', public: true }
  },
  {
    path: '/terminos',
    redirect: '/terms'
  },
  {
    path: '/',
    redirect: '/home'
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: () => import('./shared/presentation/views/not-found-view.vue'),
    meta: { title: 'Page Not Found', public: true }
  }
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes
})

setUnauthorizedHandler(() => {
  const currentRoute = router.currentRoute.value
  const isCurrentPublic = currentRoute.matched.some((record) => Boolean(record.meta?.public))
  if (!isCurrentPublic && currentRoute.path !== '/sign-in') {
    router.replace('/sign-in')
  }
})

/** Global navigation guard enforcing document titles and IAM access rules. */
router.beforeEach((to) => {
  const baseTitle = 'AgriDron Solutions'
  const routeTitle = to.meta?.titleKey ? i18n.global.t(to.meta.titleKey) : to.meta?.title
  document.title = routeTitle ? `${baseTitle} - ${routeTitle}` : baseTitle

  const iamStore = useIamStore(pinia)
  const isPublicRoute = to.matched.some((record) => Boolean(record.meta?.public))
  const isGuestOnlyRoute = to.matched.some((record) => Boolean(record.meta?.guestOnly))

  if (!isPublicRoute && !iamStore.isAuthenticated) {
    return {
      path: '/sign-in',
      query: to.fullPath && to.fullPath !== '/home' && to.fullPath !== '/inicio' ? { redirect: to.fullPath } : undefined
    }
  }

  if (isGuestOnlyRoute && iamStore.isAuthenticated) {
    return { path: '/home' }
  }

  return true
})

export default router
