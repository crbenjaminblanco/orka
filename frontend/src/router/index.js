import { createRouter, createWebHistory } from '@ionic/vue-router'
import TabsLayout from '@/layouts/TabsLayout.vue'
import { isAuthConfigured } from '@/config/amplify'
import { useAuth } from '@/composables/useAuth'

const routes = [
  { path: '/', redirect: '/tabs/home' },
  {
    path: '/login',
    component: () => import('@/features/auth/LoginPage.vue'),
    meta: { public: true },
  },
  {
    path: '/tabs/',
    component: TabsLayout,
    children: [
      { path: '', redirect: '/tabs/home' },
      {
        path: 'assistant',
        redirect: (to) => ({
          path: '/tabs/home',
          query: { ...to.query, chat: '1' },
        }),
      },
      { path: 'home', component: () => import('@/features/home/HomePage.vue') },
      { path: 'income', component: () => import('@/features/income/IncomePage.vue') },
      { path: 'expenses', component: () => import('@/features/expenses/ExpensesPage.vue') },
      { path: 'loans', component: () => import('@/features/loans/LoansPage.vue') },
      { path: 'analytics', component: () => import('@/features/analytics/AnalyticsPage.vue') },
      { path: 'salary', component: () => import('@/features/salary/SalaryCalculatorPage.vue') },
    ],
  },
  {
    path: '/detail/:type/:index',
    component: () => import('@/features/detail/DetailPage.vue'),
  },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
})

router.beforeEach(async (to) => {
  if (!isAuthConfigured() || to.meta.public) return true

  const auth = useAuth()
  if (!auth.initialized.value) {
    await auth.initAuth()
  }

  if (!auth.isAuthenticated.value) {
    return { path: '/login', query: { redirect: to.fullPath } }
  }

  return true
})

export default router
