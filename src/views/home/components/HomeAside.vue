<script setup>
import { useRoute } from 'vue-router'
import { Location } from '@element-plus/icons-vue'
const props = defineProps({
  collapse: {
    type: Boolean,
    default: false
  }
})

const route = useRoute()
</script>

<template>
  <div class="aside">
    <el-menu
      :default-active="route.path" 
      class="el-menu-vertical-demo"
      :collapse="props.collapse" 
      :collapse-transition="false" 
      router
    >
      <el-sub-menu index="1">
        <template #title>
          <el-icon><Location /></el-icon>
          <span>导航1</span>
        </template>
        <el-menu-item index="/sub1">子选项1</el-menu-item>
        <el-menu-item index="/sub2">子选项2</el-menu-item>
      </el-sub-menu>
    </el-menu>
  </div>
</template>

<style scoped>
.aside {
  height: 100vh; 
  border-right: none;
}

.el-menu-vertical-demo {
  border-right: none;
}
</style>