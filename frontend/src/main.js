import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import { i18n } from './i18n'
import { useTheme } from './composables/useTheme'
import { configureAmplify } from './config/amplify'
import { setAccessTokenProvider } from './services/financeApi'
import { useAuth } from './composables/useAuth'

import { IonicVue } from '@ionic/vue'

import '@ionic/vue/css/core.css'
import '@ionic/vue/css/normalize.css'
import '@ionic/vue/css/structure.css'
import '@ionic/vue/css/typography.css'
import '@ionic/vue/css/padding.css'
import '@ionic/vue/css/float-elements.css'
import '@ionic/vue/css/text-alignment.css'
import '@ionic/vue/css/text-transformation.css'
import '@ionic/vue/css/flex-utils.css'
import '@ionic/vue/css/display.css'
import '@ionic/vue/css/palettes/dark.class.css'

import './styles/main.css'

configureAmplify()

const { initTheme } = useTheme()
initTheme()

const { getAccessToken, initAuth } = useAuth()
setAccessTokenProvider(() => getAccessToken())

const app = createApp(App)
  .use(IonicVue)
  .use(router)
  .use(i18n)

router.isReady().then(async () => {
  await initAuth()
  app.mount('#app')
})
