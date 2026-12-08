<script setup>
import { computed, onMounted, onUnmounted } from 'vue'
import { storeToRefs } from 'pinia'
import AsideView from '@/views/home/components/HomeAside.vue'
import HeaderView from '@/views/home/components/HomeHeader.vue'
import MainView from '@/views/home/components/HomeMain.vue'
import { useAsideStatusStore } from '@/stores/asideStatus'
import { useAuthStore } from '@/stores/auth'
import { useMenuStore } from '@/stores/menu'

const asideStore = useAsideStatusStore()
const authStore = useAuthStore()
const menuStore = useMenuStore()
const { collapse } = storeToRefs(asideStore)

const asideWidth = computed(() => (collapse.value ? '64px' : '224px'))

const handleResize = () => {
  asideStore.syncByWidth()
}

onMounted(() => {
  window.addEventListener('resize', handleResize)
  handleResize()

  if (!menuStore.loaded) {
    menuStore.fetchMenus()
  }
  if (!authStore.profile) {
    authStore.fetchProfile().catch(() => {})
  }
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
})
</script>

<template>
  <el-container class="home">
    <el-aside :width="asideWidth" class="home-aside">
      <AsideView />
    </el-aside>
    <el-container class="home-body">
      <el-header class="home-header" height="64px">
        <HeaderView />
      </el-header>
      <el-main class="home-main">
        <MainView />
      </el-main>
    </el-container>
  </el-container>
</template>

<style scoped>
.home {
  height: 100vh;
  background: var(--app-bg);
}

.home-aside {
  border-right: 1px solid var(--app-border);
  background: rgba(31, 31, 35, 0.92);
  transition: width 0.28s cubic-bezier(0.4, 0, 0.2, 1);
  overflow: hidden;
}

.home-body {
  min-width: 0;
}

.home-header {
  display: flex;
  align-items: center;
  padding: 0;
  border-bottom: 1px solid var(--app-border);
  background: rgba(23, 23, 26, 0.86);
  backdrop-filter: blur(18px);
}

.home-main {
  padding: 0;
  overflow-y: auto;
  background:
    radial-gradient(circle at 18% -10%, rgba(10, 132, 255, 0.12), transparent 42%),
    var(--app-bg);
}
</style>
