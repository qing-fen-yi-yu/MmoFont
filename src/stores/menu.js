import { ref } from 'vue'
import { defineStore } from 'pinia'
import { getRoleMenu } from '@/apis/HomeAside'

/**
 * 后端未配置菜单时使用的内置导航，保证系统仍可访问。
 * path 必须与 router 中的路由保持一致。
 */
const FALLBACK_MENUS = [
  { id: 'dashboard', menuName: '运行总览', path: '/dashboard', icon: 'Odometer' },
  { id: 'thread-pool', menuName: '线程池', path: '/threadpools', icon: 'Cpu' },
  { id: 'task', menuName: '任务调度', path: '/tasks', icon: 'Timer' },
  {
    id: 'system',
    menuName: '系统管理',
    icon: 'Setting',
    children: [
      { id: 'users', menuName: '用户管理', path: '/system/users', icon: 'User' },
      { id: 'roles', menuName: '角色管理', path: '/system/roles', icon: 'UserFilled' },
      { id: 'menus', menuName: '菜单管理', path: '/system/menus', icon: 'Menu' },
    ],
  },
]

function normalizeNode(node) {
  const children = Array.isArray(node.children)
    ? node.children.map(normalizeNode).filter(Boolean)
    : []
  const path = node.path || ''
  if (!children.length && !path) return null
  return {
    id: node.id ?? path ?? node.menuName,
    menuName: node.menuName || node.name || '未命名菜单',
    path,
    icon: node.icon || '',
    sort: node.sort ?? 0,
    children,
  }
}

function normalizeMenus(list) {
  if (!Array.isArray(list)) return []
  return list
    .filter((item) => item && item.visible !== 0 && item.type !== 'B' && item.status !== 0)
    .map(normalizeNode)
    .filter(Boolean)
    .sort((a, b) => a.sort - b.sort)
}

export const useMenuStore = defineStore('menu', () => {
  const menus = ref([])
  const loading = ref(false)
  const loaded = ref(false)
  const fallback = ref(false)

  async function fetchMenus() {
    loading.value = true
    try {
      const list = normalizeMenus(await getRoleMenu())
      if (list.length) {
        menus.value = list
        fallback.value = false
      } else {
        menus.value = FALLBACK_MENUS
        fallback.value = true
      }
    } catch {
      menus.value = FALLBACK_MENUS
      fallback.value = true
    } finally {
      loaded.value = true
      loading.value = false
    }
    return menus.value
  }

  function reset() {
    menus.value = []
    loaded.value = false
    fallback.value = false
  }

  return { menus, loading, loaded, fallback, fetchMenus, reset }
})
