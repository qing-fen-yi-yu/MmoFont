<script setup>
import { ref, onMounted, onUnmounted } from 'vue'; // 1. 引入 ref 和生命周期钩子
import AsideView from '@/views/home/components/HomeAside.vue';
import HeaderView from '@/views/home/components/HomeHeader.vue';
import MainView from '@/views/home/components/HomeMain.vue';

// 2. 定义响应式变量
const collapse = ref(false);

// 3. 定义处理函数
const handleResize = () => {
  if (window.innerWidth < 500) {
    collapse.value = true;
  } else {
    collapse.value = false; // 建议加上恢复逻辑，否则放大窗口也不会展开
  }
};


onMounted(() => {
  window.addEventListener('resize', handleResize);
  handleResize();
});

onUnmounted(() => {
  window.removeEventListener('resize', handleResize);
});
</script>

<template>
  <div class="home">
    <el-container style="height: 100vh;">
      <el-aside :width="collapse ? '64px' : '200px'">
        <AsideView :collapse="collapse" />
      </el-aside>
      
      <el-container>
        <el-header>
          <HeaderView />
        </el-header>
        <el-main>
          <MainView />
        </el-main>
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