import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import * as authApi from '@/api/auth'
import { clearTokens, getAccessToken, setTokens } from '@/utils/request'

export const useAuthStore = defineStore('auth', () => {
  const authenticated = ref(Boolean(getAccessToken()))
  const userId = ref(null)
  const profile = ref(null)
  const loginLoading = ref(false)

  const displayName = computed(
    () => profile.value?.nickname || profile.value?.username || '未登录用户'
  )
  const avatarText = computed(() => displayName.value.slice(0, 1))
  const isSuperAdmin = computed(() => profile.value?.superAdmin === 1)

  async function login(payload) {
    loginLoading.value = true
    try {
      const pair = await authApi.login(payload)
      setTokens(pair)
      authenticated.value = true
      // 资料接口失败不应阻断登录，页面仍可正常进入
      await fetchProfile().catch(() => null)
      return pair
    } finally {
      loginLoading.value = false
    }
  }

  async function fetchProfile() {
    const id = await authApi.getCurrentUserId()
    userId.value = id ?? null
    if (id === null || id === undefined) {
      profile.value = null
      return null
    }
    profile.value = await authApi.getUserDetail(id)
    return profile.value
  }

  async function updateProfile(info) {
    await authApi.updateMyInfo(info)
    return fetchProfile()
  }

  async function changePassword(payload) {
    await authApi.updatePassword(payload)
  }

  async function logout() {
    try {
      await authApi.logout()
    } catch {
      // 令牌可能已经过期，退出登录仍然要清理本地状态
    } finally {
      reset()
    }
  }

  function reset() {
    clearTokens()
    authenticated.value = false
    userId.value = null
    profile.value = null
  }

  return {
    authenticated,
    userId,
    profile,
    loginLoading,
    displayName,
    avatarText,
    isSuperAdmin,
    login,
    fetchProfile,
    updateProfile,
    changePassword,
    logout,
    reset,
  }
})
