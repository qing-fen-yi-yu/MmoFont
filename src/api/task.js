import { http } from '@/utils/request'

/** 获取 spring 调度任务 */
export const getScheduledTasks = (service, instanceId) =>
  http.get('/taskDefinition/get/scheduled/task', { service, instanceId })

/** 根据任务 Id 执行任务 */
export const runTask = (id, { instanceId, service, test = false } = {}) =>
  http.post(`/taskDefinition/run/task/${id}`, undefined, {
    params: { instanceId, service, test },
  })

/** 新增任务 */
export const addTask = (payload) => http.post('/taskDefinition/add', payload)

/** 根据 taskId 取消任务 */
export const cancelTask = (params) => http.post('/taskDefinition/cancel', undefined, { params })

/** 删除任务 */
export const deleteTask = (id) => http.delete(`/taskDefinition/del/${id}`)

/** 根据 Id 获取任务详细信息 */
export const getTask = (id) => http.get(`/taskDefinition/getById/${id}`)

/** 获取当前等待运行的任务 */
export const getWaitingTasks = (params) =>
  http.post('/taskDefinition/get/wait/task', undefined, { params })

/** 分页获取任务执行记录 */
export const pageExecutions = (query) => http.post('/taskExecution/getRecord/page', query)

/** 根据 id 获取任务执行信息 */
export const getExecution = (id) => http.get(`/taskExecution/getRecordBy/${id}`)

/** 获取最近 5 分钟内的任务执行记录 */
export const getRecentExecutions = (params) => http.get('/taskExecution/getRecentlyRecord', params)

/** 接收写入任务执行数据（内部接口） */
export const addExecutionRecords = (records) => http.post('/taskExecution/addRecord', records)
