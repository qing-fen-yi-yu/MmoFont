import { ref } from 'vue'
import { defineStore } from 'pinia'
export const useAsideStatusStore = defineStore('asideStatus', () => {
  const collapse = ref(false)

  const setCollapse = (val) => {
    collapse.value = val
  }

  const toggleCollapse = () => {
    collapse.value = !collapse.value
  }

  const syncByWidth = () => {
  collapse.value = window.innerWidth < window.screen.width * 0.5 || window.innerWidth < 1000
  }

  return { collapse, setCollapse, toggleCollapse, syncByWidth }
})