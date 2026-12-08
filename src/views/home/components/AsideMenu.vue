<script setup>
import { resolveMenuIcon } from '@/utils/icons'

defineOptions({ name: 'AsideMenu' })

defineProps({
  items: { type: Array, default: () => [] },
})
</script>

<template>
  <template v-for="item in items" :key="item.id">
    <el-sub-menu v-if="item.children?.length" :index="`group-${item.id}`">
      <template #title>
        <el-icon><component :is="resolveMenuIcon(item.icon)" /></el-icon>
        <span>{{ item.menuName }}</span>
      </template>
      <AsideMenu :items="item.children" />
    </el-sub-menu>
    <el-menu-item v-else :index="item.path">
      <el-icon><component :is="resolveMenuIcon(item.icon)" /></el-icon>
      <template #title>{{ item.menuName }}</template>
    </el-menu-item>
  </template>
</template>
