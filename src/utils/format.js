export function formatDateTime(value) {
  if (value === null || value === undefined || value === '') return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

export function formatDuration(ms) {
  if (ms === null || ms === undefined || ms === '') return '-'
  const value = Number(ms)
  if (Number.isNaN(value)) return String(ms)
  if (value < 1000) return `${value} ms`
  if (value < 60_000) return `${(value / 1000).toFixed(2)} s`
  return `${(value / 60_000).toFixed(2)} min`
}

export function displayValue(value, fallback = '-') {
  return value === null || value === undefined || value === '' ? fallback : value
}

export const EXECUTION_STATUS = {
  SUCCESS: { label: '成功', type: 'success' },
  ERROR: { label: '失败', type: 'danger' },
  TIMEOUT: { label: '超时', type: 'warning' },
}

export function executionStatusLabel(status) {
  return EXECUTION_STATUS[status]?.label || status || '-'
}

export function executionStatusType(status) {
  return EXECUTION_STATUS[status]?.type || 'info'
}

export function enabledLabel(value) {
  return value === 1 ? '启用' : '停用'
}

export function enabledType(value) {
  return value === 1 ? 'success' : 'info'
}

/** 将 Map<service, Set<snapshot>> 拍平为数组 */
export function flattenSnapshotMap(map) {
  if (!map || typeof map !== 'object') return []
  return Object.entries(map).flatMap(([service, list]) =>
    (Array.isArray(list) ? list : []).map((item) => ({
      ...item,
      service: item?.service || service,
    }))
  )
}
