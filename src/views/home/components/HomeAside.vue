<script setup>
import { useRoute } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useAsideStatusStore } from '@/stores/asideStatus'
import { getRoleMenu } from '@/apis/HomeAside'
const route = useRoute()
const { collapse } = storeToRefs(useAsideStatusStore())

const menu = ref(getRoleMenu());</script>

<template>
  <div class="aside">
    <el-menu
      :default-active="route.path"
      class="el-menu-vertical-demo"
      :collapse="collapse"
      :collapse-transition="true"
      router
    >
    <el-sub-menu v-for="itemMenu in menu" key="itemMenu">
        <el-menu-item-group v-if="condition">
        </el-menu-item-group>
    </el-sub-menu>
  </el-menu>
  </div>
</template>

<style scoped>
.aside { height: 100vh; border-right: none; }
vertical-demo {
  border-right: none;
}
</style>