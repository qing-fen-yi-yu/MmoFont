import { createApp } from 'vue'
import App from './App.vue'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import cors from 'cors'
import router from './router'

const app = createApp(App);
app.use(ElementPlus);
app.use(cors());
app.use(router);
app.mount('#app');