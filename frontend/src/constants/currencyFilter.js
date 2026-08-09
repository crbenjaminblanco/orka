/** Combined FX total in CRC — default currency filter. */
export const CURRENCY_FILTER_TOTAL = 'CRC_ALL'

/** Combined FX total in USD. */
export const CURRENCY_FILTER_USD_ALL = 'USD_ALL'

export const CURRENCY_FILTER_OPTIONS = Object.freeze([
  CURRENCY_FILTER_TOTAL,
  CURRENCY_FILTER_USD_ALL,
  'CRC',
  'USD',
])

/** All currencies converted into one display currency. */
export function isCombinedCurrencyTab(currencyTab) {
  return (
    currencyTab === CURRENCY_FILTER_TOTAL ||
    currencyTab === CURRENCY_FILTER_USD_ALL ||
    !currencyTab
  )
}

export function displayCurrencyForFilter(currencyTab = CURRENCY_FILTER_TOTAL) {
  if (!currencyTab || currencyTab === CURRENCY_FILTER_TOTAL) return 'CRC'
  if (currencyTab === CURRENCY_FILTER_USD_ALL) return 'USD'
  return currencyTab
}
