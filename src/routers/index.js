import { createRouter, createWebHistory } from 'vue-router'

const routes = [
    {
      path:"/",
      name:"home",
      component: ()=> import("@/views/home/index.vue"),
      children: [
        {
          path: "aside",
          name: "aside",
          component: () => import("@/views/home/components/HomeAside.vue")
        },
        {
          path:"header",
          name:"header",
          component:() => import("@/views/home/components/HomeHeader.vue")
        },
        {
          path:"",
          name:"main",
          component:() => import("@/views/home/components/HomeHeader.vue")
        }
      ],
    },{
      path:"/login",
      name:"login",
      component: () => import("../views/login/index.vue")
    }
  ];
const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
})
export default router
