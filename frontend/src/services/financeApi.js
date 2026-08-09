/** API base: empty in dev (Vite proxy). Set VITE_API_URL in production if API is on another host. */
const API_BASE = import.meta.env.VITE_API_URL?.replace(/\/$/, '') ?? ''

export function isApiConfigured() {
  return true
}

export function isApiEnabled() {
  return true
}

async function fetchJsonFromApi(path, options = {}) {
  const url = `${API_BASE}${path}`

  let response
  try {
    response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers ?? {}),
      },
    })
  } catch (error) {
    throw new Error(
      `Network error calling ${url}. Is the backend running? (npm run dev)`,
      { cause: error },
    )
  }

  if (!response.ok) {
    throw new Error(`API ${path} failed: ${response.status}`)
  }

  return response.json()
}

export function filterToQuery(filter) {
  const params = new URLSearchParams({
    granularity: filter.granularity,
    year: String(filter.year),
    month: String(filter.month),
    day: String(filter.day),
    week: String(filter.week),
    weekYear: String(filter.weekYear),
    quarter: String(filter.quarter),
    includeSalary: 'true',
  })
  return params.toString()
}

export async function fetchFinanceData() {
  return fetchJsonFromApi('/api/v1/finance')
}

export async function fetchFinancePeriod(filter) {
  return fetchJsonFromApi(`/api/v1/finance/period?${filterToQuery(filter)}`)
}

export async function fetchFinanceRevision() {
  return fetchJsonFromApi('/api/v1/finance/revision')
}

export async function fetchMe() {
  return fetchJsonFromApi('/api/v1/me')
}

export async function fetchSalaryProfile() {
  return fetchJsonFromApi('/api/v1/salary/profile')
}

export async function saveSalaryProfile(payload) {
  return fetchJsonFromApi('/api/v1/salary/profile', {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

export async function calculateSalaryViaApi(inputs) {
  return fetchJsonFromApi('/api/v1/salary/calculate', {
    method: 'POST',
    body: JSON.stringify(inputs),
  })
}

let accessTokenProvider = null

export function setAccessTokenProvider(provider) {
  accessTokenProvider = provider
}

export function getAccessTokenProvider() {
  return accessTokenProvider
}
