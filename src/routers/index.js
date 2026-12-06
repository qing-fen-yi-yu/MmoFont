import { names } from '@ctrl/tinycolor'
import { from } from 'form-data'
import path from 'node:path'
import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path:"/",
      name:"home",
      component: ()=> import("../views/home/index.vue")
    },{
      path:"/login",
      name:"login",
      component: () => import("../views/login/index.vue")
    }
  ]
})

export default router
