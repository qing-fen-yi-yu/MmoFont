import { createApp } from 'vue'
import App from './App.vue'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
<<<<<<< HEAD
const app = createApp(App);
app.use(ElementPlus);
app.use()
=======
import cors from 'cors'


const app = createApp(App);
app.use(ElementPlus);
app.use(cors());
>>>>>>> 68396d1 (请求配置工具类)
app.mount('#app');
