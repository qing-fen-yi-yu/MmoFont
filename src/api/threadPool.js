import { http } from '@/utils/request'

/**
 * 查询某个服务的当前线程池快照。
 * 注意：该接口是 GET + JSON request body（按后端文档）。
 */
export const getSnapshotsByService = (query) =>
  http.request({
    url: '/threadPoolConfigSnapshot/get/byService',
    method: 'get',
    params: query,
    data: query,
  })

/** 更新线程池配置 */
export const updateThreadPool = (payload) =>
  http.post('/threadPoolConfigAndSnapshot/updateTP', payload)

/** 根据 ID 查询持久化线程池配置 */
export const getThreadPoolConfig = (id) =>
  http.get(`/threadPoolConfigAndSnapshot/get/storage/${id}`)

/** 分页查询已持久化的线程池配置（GET + body） */
export const pageThreadPoolConfigs = (query) =>
  http.request({
    url: '/threadPoolConfigAndSnapshot/get/storage/page',
    method: 'get',
    params: query,
    data: query,
  })

/** 添加线程池配置 */
export const addThreadPool = (payload) => http.post('/threadPoolConfigAndSnapshot/addTP', payload)

/** 查询所有线程池快照 Map<service, Set<DynamicPoolSnapshot>> */
export const getAllSnapshots = () => http.get('/threadPoolConfigSnapshot/get/all')

/** 删除线程池配置 */
export const deleteThreadPool = (id, withSnapshot = false) =>
  http.delete(`/threadPoolConfigAndSnapshot/deleteTP/${id}/${withSnapshot}`)

/** 根据线程池 id 删除所有快照 */
export const deleteSnapshotsByPool = (poolConfigId) =>
  http.delete(`/threadPoolConfigSnapshot/delete/${poolConfigId}`)

/** 启用线程池 */
export const enableThreadPool = (id) =>
  http.put(`/threadPoolConfigAndSnapshot/enable/${id}`)

/** 根据 Id 查询快照 */
export const getSnapshot = (id) => http.get(`/threadPoolConfigSnapshot/get/${id}`)

/** 根据线程池 Id 查询所有快照 */
export const getSnapshotsByPoolId = (poolConfigId) =>
  http.get(`/threadPoolConfigSnapshot/get/byPoolId/${poolConfigId}`)

/** 根据 Id 删除快照 */
export const deleteSnapshot = (id) => http.delete(`/threadPoolConfigSnapshot/delete/${id}`)
