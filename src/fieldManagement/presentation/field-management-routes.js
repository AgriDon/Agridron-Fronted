const fincasView = () => import('./views/fincas-view.vue');
const fincaFormView = () => import('./views/finca-form-view.vue');
const parcelasView = () => import('./views/parcelas-view.vue');
const parcelaFormView = () => import('./views/parcela-form-view.vue');
const parcelaDetailView = () => import('./views/parcela-detail-view.vue');
const cultivoView = () => import('./views/cultivo-view.vue');
const cultivoFormView = () => import('./views/cultivo-form-view.vue');
const cultivoDetailView = () => import('./views/cultivo-detail-view.vue');

export const fieldManagementRoutes = [
    {
        path: '/farms',
        alias: ['/fincas'],
        name: 'fincas',
        component: fincasView,
        meta: { title: 'Farms', titleKey: 'option.farm' }
    },
    {
        path: '/farms/edit/:id?',
        alias: ['/fincas/edit/:id?'],
        name: 'fincas-edit',
        component: fincaFormView,
        meta: { title: 'Farm Form', titleKey: 'option.farm' }
    },
    {
        path: '/parcels',
        alias: ['/parcelas'],
        name: 'parcelas',
        component: parcelasView,
        meta: { title: 'Parcels', titleKey: 'option.parcel' }
    },
    {
        path: '/parcels/edit/:id?',
        alias: ['/parcelas/edit/:id?'],
        name: 'parcelas-edit',
        component: parcelaFormView,
        meta: { title: 'Parcel Form', titleKey: 'option.parcel' }
    },
    {
        path: '/parcels/:id(\\d+)',
        alias: ['/parcelas/:id(\\d+)'],
        name: 'parcela-detail',
        component: parcelaDetailView,
        meta: { title: 'Parcel Details', titleKey: 'option.parcel' }
    },
    {
        path: '/crops',
        alias: ['/cultivos'],
        name: 'cultivos',
        component: cultivoView,
        meta: { title: 'Crops', titleKey: 'option.crop' }
    },
    {
        path: '/crops/edit/:id?',
        alias: ['/cultivos/edit/:id?'],
        name: 'cultivos-edit',
        component: cultivoFormView,
        meta: { title: 'Crop Form', titleKey: 'option.crop' }
    },
    {
        path: '/crops/:id(\\d+)',
        alias: ['/cultivos/:id(\\d+)'],
        name: 'cultivo-detail',
        component: cultivoDetailView,
        meta: { title: 'Crop Details', titleKey: 'option.crop' }
    }
];

export default fieldManagementRoutes;
