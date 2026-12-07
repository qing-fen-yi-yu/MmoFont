<script setup>
import AsideView from '@/views/home/components/HomeAside.vue'
import HeaderView from '@/views/home/components/HomeHeader.vue'
import MainView from '@/views/home/components/HomeMain.vue'
import { onMounted,onUnmounted } from 'vue'
import { useAsideStatusStore } from '@/stores/asideStatus'


const asideStore = useAsideStatusStore()
const handleResize = () => {
  asideStore.syncByWidth()
}
onMounted(() => {
  window.addEventListener('resize', handleResize)
  handleResize()
})
onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
})
</script>

<template>
  <div class="home">
    <el-container style="height: 100vh;">
      <el-aside :width="collapse ? '64px' : '200px'">
        <AsideView />
      </el-aside>
      <el-container>
        <el-header><HeaderView /></el-header>
        <el-main><MainView /></el-main>
      </el-container>
    </el-container>
  </div>
</template>

<style scoped>
.el-aside {
  transition: width 0.3s;
  overflow-x: hidden;
}
</style>