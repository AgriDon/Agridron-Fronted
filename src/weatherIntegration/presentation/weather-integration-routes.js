const weatherHistoryView = () => import('./views/weather-history-view.vue');

/**
 * Routes of the Weather Integration bounded context.
 */
export const weatherIntegrationRoutes = [
    {
        path: '/clima',
        name: 'clima',
        component: weatherHistoryView,
        meta: { title: 'Historial climático' }
    }
];
