import { onMounted, onUnmounted } from 'vue'
import { fetchFinanceRevision } from '@/services/financeApi'
import { reloadData } from '@/composables/useFinances'
import { reloadSalaryFromApi } from '@/composables/useSalaryCalculator'

const POLL_MS = 1500

/** In dev, poll JSON revision and refresh UI when backend/data changes. */
export function useFinanceAutoRefresh() {
  let timer = null
  let lastRevision = null

  async function pollRevision() {
    try {
      const { revision } = await fetchFinanceRevision()
      if (lastRevision !== null && revision !== lastRevision) {
        await Promise.all([reloadData(), reloadSalaryFromApi()])
      }
      lastRevision = revision
    } catch {
      // API restarting after nodemon — retry on next tick
    }
  }

  onMounted(() => {
    if (!import.meta.env.DEV) return

    pollRevision()
    timer = window.setInterval(pollRevision, POLL_MS)
  })

  onUnmounted(() => {
    if (timer !== null) window.clearInterval(timer)
  })
}
