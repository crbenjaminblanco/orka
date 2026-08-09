/**
 * USD/CRC reference rates from BCCR, published via Ministerio de Hacienda API.
 * @see https://api.hacienda.go.cr/indicadores/tc/dolar
 * Indicators BCCR: 317 compra, 318 venta.
 */

const HACIENDA_USD_URL = 'https://api.hacienda.go.cr/indicadores/tc/dolar'

export async function fetchUsdCrcFromHacienda(fetchImpl = fetch) {
  const response = await fetchImpl(HACIENDA_USD_URL, {
    headers: { Accept: 'application/json' },
  })
  if (!response.ok) {
    throw new Error(`Hacienda FX HTTP ${response.status}`)
  }

  const data = await response.json()
  const compra = Number(data?.compra?.valor)
  const venta = Number(data?.venta?.valor)
  const fecha = data?.venta?.fecha || data?.compra?.fecha || null

  if (!Number.isFinite(compra) || !Number.isFinite(venta) || compra <= 0 || venta <= 0) {
    throw new Error('Hacienda FX payload missing compra/venta')
  }

  return {
    base: 'USD',
    quote: 'CRC',
    compra,
    venta,
    mid: Math.round(((compra + venta) / 2) * 100) / 100,
    fecha,
    source: 'bccr',
    provider: 'hacienda.go.cr',
    providerUrl: HACIENDA_USD_URL,
  }
}
