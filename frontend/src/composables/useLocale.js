import { computed } from 'vue'
import { i18n } from '@/i18n'

export function useLocale() {
  const locale = computed({
    get: () => i18n.global.locale.value,
    set: (value) => {
      i18n.global.locale.value = value
      localStorage.setItem('locale', value)
      document.documentElement.lang = value
    },
  })

  const options = [
    { value: 'es', label: 'Español' },
    { value: 'en', label: 'English' },
  ]

  return { locale, options }
}
