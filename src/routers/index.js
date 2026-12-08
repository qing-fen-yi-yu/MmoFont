import { createRouter, createWebHistory } from 'vue-router'
import { getAccessToken } from '@/utils/request'

const routes = [
  {
    path: '/login',
    name: 'login',
    component: () => import('@/views/login/index.vue'),
    meta: { public: true, title: '登录' },
  },
  {
    path: '/',
    component: () => import('@/views/home/index.vue'),
    redirect: '/dashboard',
    children: [
      {
        path: 'dashboard',
        name: 'dashboard',
        alias: ['/home', '/overview', '/index'],
        component: () => import('@/views/dashboard/index.vue'),
        meta: { title: '运行总览', group: '工作区' },
      },
      {
        path: 'threadpools',
        name: 'threadpools',
        alias: ['/threadpool', '/thread-pool', '/threadPool'],
        component: () => import('@/views/threadpool/index.vue'),
        meta: { title: '线程池', group: '工作区' },
      },
      {
        path: 'tasks',
        name: 'tasks',
        alias: ['/task', '/taskDefinition', '/task-definition'],
        component: () => import('@/views/task/index.vue'),
        meta: { title: '任务调度', group: '工作区' },
      },
      {
        path: 'system/users',
        name: 'users',
        alias: ['/system/user', '/user'],
        component: () => import('@/views/system/users/index.vue'),
        meta: { title: '用户管理', group: '系统管理' },
      },
      {
        path: 'system/roles',
        name: 'roles',
        alias: ['/system/role', '/role'],
        component: () => import('@/views/system/roles/index.vue'),
        meta: { title: '角色管理', group: '系统管理' },
      },
      {
        path: 'system/menus',
        name: 'menus',
        alias: ['/system/menu', '/menu'],
        component: () => import('@/views/system/menus/index.vue'),
        meta: { title: '菜单管理', group: '系统管理' },
      },
    ],
  },
  { path: '/:pathMatch(.*)*', redirect: '/dashboard' },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
})

router.beforeEach((to) => {
  document.title = to.meta.title ? `${to.meta.title} · 枫落监控` : '枫落监控'
  const loggedIn = Boolean(getAccessToken())

  if (to.meta.public) {
    if (to.name === 'login' && loggedIn) {
      const redirect = typeof to.query.redirect === 'string' ? to.query.redirect : '/dashboard'
      return redirect.startsWith('/') ? redirect : '/dashboard'
    }
    return true
  }

  if (!loggedIn) {
    return { name: 'login', query: { redirect: to.fullPath } }
  }
  return true
})

export default router
