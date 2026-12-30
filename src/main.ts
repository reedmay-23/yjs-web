import { createApp } from 'vue'
import './assets/css/style.css'
import './assets/css/themes.css'
import App from './App.vue'
import router from './router'
import { initTheme } from './themes'

initTheme()

createApp(App).use(router).mount('#app')
