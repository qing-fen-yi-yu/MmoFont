import axios from 'axios'

/**
 * All requests are routed through the backend micro-service gateway.
 * Both tokens are plain HTTP headers:
 *   authorization -> access token
 *   refresh       -> refresh token (only needed by logout / refresh)
 */
export const AUTHORIZATION_HEADER = 'authorization'
export const REFRESH_HEADER = 'refresh'

export const TOKEN_KEY = 'MapleMoToken'
export const REFRESH_TOKEN_KEY = 'MapleRefreshToken'
export const ACCESS_EXPIRES_KEY = 'MapleMoTokenExpiresAt'
export const REFRESH_EXPIRES_KEY = 'MapleRefreshTokenExpiresAt'

const API_BASE = import.meta.env?.VITE_API_BASE ?? 'http://localhost:10000/maple'
const APP_BASE = (import.meta.env?.VITE_APP_BASE ?? import.meta.env.BASE_URL ?? '/').replace(
  /\/+$/,
  ''
)

const SUCCESS_CODE = 200
const UNAUTHORIZED_CODE = 401

let refreshPromise = null

function protectBigInts(text) {
  let result = ''
  let index = 0
  let inString = false
  let escaped = false

  while (index < text.length) {
    const char = text[index]

    if (inString) {
      result += char
      if (escaped) {
        escaped = false
      } else if (char === '\\') {
        escaped = true
      } else if (char === '"') {
        inString = false
      }
      index += 1
      continue
    }

    if (char === '"') {
      inString = true
      result += char
      index += 1
      continue
    }

    if (char === '-' || (char >= '0' && char <= '9')) {
      let end = index + 1
      while (end < text.length && /[0-9.eE+-]/.test(text[end])) end += 1
      const raw = text.slice(index, end)
      const isBigInteger = /^-?\d+$/.test(raw) && raw.replace('-', '').length >= 16
      result += isBigInteger ? `"${raw}"` : raw
      index = end
      continue
    }

    result += char
    index += 1
  }

  return result
}

export function parseJsonPreservingBigInts(data) {
  if (typeof data !== 'string' || !data) return data
  try {
    return JSON.parse(protectBigInts(data))
  } catch {
    return data
  }
}

// ---------------------------------------------------------------------------
// Token storage
// ---------------------------------------------------------------------------

export function getAccessToken() {
  return localStorage.getItem(TOKEN_KEY) || ''
}

export function getRefreshToken() {
  return localStorage.getItem(REFRESH_TOKEN_KEY) || ''
}

export function setTokens(pair) {
  if (!pair) return
  if (pair.accessToken) {
    localStorage.setItem(TOKEN_KEY, pair.accessToken)
  }
  if (pair.refreshToken) {
    localStorage.setItem(REFRESH_TOKEN_KEY, pair.refreshToken)
  }
  const now = Date.now()
  if (pair.accessExpiresIn) {
    localStorage.setItem(ACCESS_EXPIRES_KEY, String(now + pair.accessExpiresIn * 1000))
  }
  if (pair.refreshExpiresIn) {
    localStorage.setItem(REFRESH_EXPIRES_KEY, String(now + pair.refreshExpiresIn * 1000))
  }
}

export function clearTokens() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(REFRESH_TOKEN_KEY)
  localStorage.removeItem(ACCESS_EXPIRES_KEY)
  localStorage.removeItem(REFRESH_EXPIRES_KEY)
}

// ---------------------------------------------------------------------------
// Axios instance
// ---------------------------------------------------------------------------

export const instance = axios.create({
  baseURL: API_BASE,
  timeout: 15000,
  transformResponse: [parseJsonPreservingBigInts],
})

function setHeader(config, name, value) {
  if (!config.headers) config.headers = {}
  if (typeof config.headers.set === 'function') {
    config.headers.set(name, value)
  } else {
    config.headers[name] = value
  }
}

instance.interceptors.request.use(
  (config) => {
    // 每个请求发出前都重新读取 localStorage 中的最新令牌：
    //   authorization -> access token
    //   refresh       -> refresh token
    const token = getAccessToken()
    const refreshToken = getRefreshToken()

    if (token) {
      setHeader(config, AUTHORIZATION_HEADER, token)
    } else if (!config.skipAuth) {
      // 非公开接口没有令牌时不发出请求，直接回到登录页
      redirectToLogin()
      return Promise.reject(new Error('登录已过期，请重新登录'))
    }

    if (refreshToken) {
      setHeader(config, REFRESH_HEADER, refreshToken)
    }

    return config
  },
  (error) => Promise.reject(error)
)

// ---------------------------------------------------------------------------
// Response envelope: { code, message, data, requestId }
// ---------------------------------------------------------------------------

function isEnvelope(payload) {
  return (
    payload !== null &&
    typeof payload === 'object' &&
    !Array.isArray(payload) &&
    Object.prototype.hasOwnProperty.call(payload, 'code') &&
    ('data' in payload || 'message' in payload || 'requestId' in payload)
  )
}

function businessError(payload) {
  const error = new Error(payload?.message || '请求失败')
  error.code = payload?.code
  error.requestId = payload?.requestId
  error.payload = payload
  return error
}

async function retryAfterRefresh(config) {
  config._retried = true
  await ensureRefreshed()
  setHeader(config, AUTHORIZATION_HEADER, getAccessToken())
  return instance.request(config)
}

instance.interceptors.response.use(
  async (response) => {
    const payload = response.data
    if (!isEnvelope(payload)) return payload // e.g. /taskExecution/addRecord returns a raw boolean
    if (payload.code === SUCCESS_CODE) return payload.data

    if (payload.code === UNAUTHORIZED_CODE && !response.config.skipAuth) {
      if (!response.config._retried) {
        try {
          return await retryAfterRefresh(response.config)
        } catch (error) {
          redirectToLogin()
          throw error
        }
      }
      redirectToLogin()
    }
    throw businessError(payload)
  },
  async (error) => {
    const config = error.config
    const status = error.response?.status

    if (status === 401 && config && !config.skipAuth) {
      if (!config._retried) {
        try {
          return await retryAfterRefresh(config)
        } catch (refreshError) {
          redirectToLogin()
          throw refreshError
        }
      }
      redirectToLogin()
    }

    const payload = error.response?.data
    const message = payload?.message || payload?.msg || error.message || '请求失败'
    const normalized = new Error(message)
    normalized.code = payload?.code
    normalized.status = status
    normalized.requestId = payload?.requestId
    normalized.response = error.response
    throw normalized
  }
)

// ---------------------------------------------------------------------------
// Refresh token rotation
// ---------------------------------------------------------------------------

function ensureRefreshed() {
  if (refreshPromise) return refreshPromise

  const refreshToken = getRefreshToken()
  if (!refreshToken) {
    return Promise.reject(new Error('登录已过期，请重新登录'))
  }

  refreshPromise = axios
    .create({
      baseURL: API_BASE,
      timeout: 15000,
      transformResponse: [parseJsonPreservingBigInts],
    })
    .post(
      '/user/refresh',
      { refreshToken },
      {
        headers: {
          [AUTHORIZATION_HEADER]: getAccessToken(),
          [REFRESH_HEADER]: refreshToken,
        },
      }
    )
    .then((response) => {
      const body = response.data
      const pair = isEnvelope(body) ? body.data : body
      if (!pair?.accessToken) {
        throw new Error(body?.message || '刷新令牌失败')
      }
      setTokens(pair)
      return pair
    })
    .catch((error) => {
      clearTokens()
      redirectToLogin()
      throw error
    })
    .finally(() => {
      refreshPromise = null
    })

  return refreshPromise
}

let redirecting = false
function redirectToLogin() {
  if (typeof window === 'undefined' || redirecting) return
  const loginPath = `${APP_BASE}/login`
  if (window.location.pathname === loginPath) return
  redirecting = true
  const redirect = encodeURIComponent(window.location.pathname + window.location.search)
  window.location.replace(`${loginPath}?redirect=${redirect}`)
}

// ---------------------------------------------------------------------------
// Convenience helpers
// ---------------------------------------------------------------------------

export const http = {
  request: (config) => instance.request(config),
  get: (url, params, config = {}) => instance.request({ url, method: 'get', params, ...config }),
  post: (url, data, config = {}) => instance.request({ url, method: 'post', data, ...config }),
  put: (url, data, config = {}) => instance.request({ url, method: 'put', data, ...config }),
  delete: (url, params, config = {}) =>
    instance.request({ url, method: 'delete', params, ...config }),
}

/**
 * Backwards-compatible helper kept from the original project.
 * GET/DELETE arguments are sent as query params unless `config.body` is set.
 */
export const publishRequest = (url, method = 'GET', data, config = {}) => {
  const normalizedMethod = method.toUpperCase()
  const { body, ...rest } = config
  const useQuery = (normalizedMethod === 'GET' || normalizedMethod === 'DELETE') && !body
  return instance.request({
    url,
    method: normalizedMethod,
    ...(useQuery ? { params: data } : { data }),
    ...rest,
  })
}
