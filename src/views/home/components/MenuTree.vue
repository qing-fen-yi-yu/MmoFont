<script setup>
import AsideMenu from './AsideMenu.vue'

defineOptions({ name: 'MenuTree' })

defineProps({
  items: { type: Array, default: () => [] },
})
</script>

<template>
  <AsideMenu :items="items" />
</template>
