/**
 * Flight Operations Bounded Context routes configuration.
 * Modular routing following Evans DDD / Learning Center architecture.
 */
export const flightOperationsRoutes = [
  {
    path: '/drones',
    name: 'drones',
    component: () => import('./views/drones-view.vue'),
    meta: { title: 'Drone Fleet', titleKey: 'option.drone' }
  },
  {
    path: '/drones/:id(\\d+)',
    name: 'drone-detail',
    component: () => import('./views/dron-detail-view.vue'),
    meta: { title: 'Drone Details', titleKey: 'option.drone' }
  },
  {
    path: '/drones/edit/:id?',
    name: 'drones-edit',
    component: () => import('./views/dron-form-view.vue'),
    meta: { title: 'Drone Form', titleKey: 'option.drone' }
  },
  {
    path: '/misiones',
    name: 'misiones',
    component: () => import('./views/mission-management-view.vue'),
    meta: { title: 'Missions', titleKey: 'option.missions' }
  },
  {
    path: '/misiones/:id(\\d+)/monitoreo',
    name: 'mision-monitoreo',
    component: () => import('./views/mission-monitoring-view.vue'),
    meta: { title: 'Mission Live Cockpit', titleKey: 'mission.monitoring.title' }
  }
]
