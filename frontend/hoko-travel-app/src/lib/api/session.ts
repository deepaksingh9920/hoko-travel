const TOKEN_STORAGE_KEY = 'hoko_travel_token'
const BUSINESS_STORAGE_KEY = 'hoko_travel_business_id'

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY)
}

export function getStoredBusinessId(): string | null {
  return localStorage.getItem(BUSINESS_STORAGE_KEY)
}

export function setStoredSession(
  token: string | null,
  businessId: string | null,
): void {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token)
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY)
  }
  if (businessId) {
    localStorage.setItem(BUSINESS_STORAGE_KEY, businessId)
  } else {
    localStorage.removeItem(BUSINESS_STORAGE_KEY)
  }
}
