<script setup>
import { useRoute } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useMenuStore } from '@/stores/menu'
import { useAsideStatusStore } from '@/stores/asideStatus'
import AsideMenu from './AsideMenu.vue'

const route = useRoute()
const menuStore = useMenuStore()
const { menus, loading } = storeToRefs(menuStore)
const { collapse } = storeToRefs(useAsideStatusStore())
</script>

<template>
  <div class="aside">
    <div class="brand" :class="{ collapsed: collapse }">
      <div class="brand-mark">枫</div>
      <div v-show="!collapse" class="brand-text">
        <div class="brand-name">枫落监控</div>
        <div class="brand-caption">Fengluo Monitor</div>
      </div>
    </div>

    <el-scrollbar class="aside-scroll">
      <el-menu
        :default-active="route.path"
        :collapse="collapse"
        :collapse-transition="false"
        router
        class="aside-menu"
      >
        <AsideMenu :items="menus" />
      </el-menu>

      <div v-if="loading" class="aside-tip">菜单加载中…</div>
      <div v-else-if="!menus.length" class="aside-tip">当前账号暂无菜单权限</div>
    </el-scrollbar>

    <div v-show="!collapse" class="aside-bottom">
      <div class="aside-tip">所有请求经微服务网关转发</div>
    </div>
  </div>
</template>

<style scoped>
.aside {
  height: 100%;
  display: flex;
  flex-direction: column;
  padding: 16px 10px 12px;
}

.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 4px 8px 20px;
  min-height: 58px;
}

.brand.collapsed {
  justify-content: center;
  padding-left: 0;
  padding-right: 0;
}

.brand-mark {
  width: 34px;
  height: 34px;
  flex: none;
  display: grid;
  place-items: center;
  border: 1px dashed rgba(255, 255, 255, 0.32);
  border-radius: 9px;
  background: rgba(255, 255, 255, 0.05);
  color: rgba(255, 255, 255, 0.78);
  font-size: 14px;
}

.brand-name {
  font-size: 17px;
  font-weight: 600;
  letter-spacing: -0.02em;
  white-space: nowrap;
}

.brand-caption {
  margin-top: 2px;
  color: var(--app-faint);
  font-size: 10px;
  letter-spacing: 0.04em;
  white-space: nowrap;
}

.aside-scroll {
  flex: 1;
  min-height: 0;
}

.aside-menu {
  --el-menu-bg-color: transparent;
  --el-menu-text-color: var(--app-muted);
  --el-menu-active-color: #fff;
  --el-menu-hover-bg-color: rgba(255, 255, 255, 0.055);
  --el-menu-item-height: 42px;
  --el-menu-sub-item-height: 38px;
  border-right: none;
  padding: 0 2px;
}

.aside-menu :deep(.el-menu-item),
.aside-menu :deep(.el-sub-menu__title) {
  border-radius: 8px;
  margin-bottom: 2px;
}

.aside-menu :deep(.el-menu-item.is-active) {
  background: rgba(10, 132, 255, 0.16);
  color: #fff;
}

.aside-menu :deep(.el-menu-item.is-active .el-icon) {
  color: #72b7ff;
}

.aside-menu :deep(.el-menu--inline) {
  background: transparent;
}

.aside-tip {
  padding: 10px 12px;
  color: var(--app-faint);
  font-size: 11px;
  line-height: 1.5;
}

.aside-bottom {
  border-top: 1px solid var(--app-border);
  padding-top: 8px;
}
</style>
