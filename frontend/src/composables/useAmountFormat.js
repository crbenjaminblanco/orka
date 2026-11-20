import { computed } from 'vue'
import {
  amountFormatMode,
  initAmountFormat,
  setAmountFormatMode,
} from '@/utils/amountFormatStore'

export function useAmountFormat() {
  const isCompact = computed(() => amountFormatMode.value === 'compact')

  return {
    mode: amountFormatMode,
    isCompact,
    setMode: setAmountFormatMode,
    initAmountFormat,
  }
}

export { amountFormatMode, initAmountFormat, setAmountFormatMode }
