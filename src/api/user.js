import { http } from '@/utils/request'

/** 用户分页查询 */
export const pageUsers = (query) => http.post('/user/page/query', query)

/** 用户详情 */
export const getUser = (id) => http.get(`/user/detail/${id}`)

/** 批量查询用户 */
export const getUsersByIds = (userIds = []) =>
  http.get('/user/detail', { userIds: userIds.join(',') })

/** 管理端新增用户 */
export const addUser = (payload) => http.post('/user/add', payload)

/** 修改用户资料 */
export const updateUser = (payload) => http.put('/user/update', payload)

/** 启用/停用用户 */
export const updateUserStatus = (payload) => http.put('/user/update/status', payload)

/** 重置用户密码 */
export const resetPassword = (payload) => http.put('/user/resetPassword', payload)

/** 删除用户 */
export const deleteUser = (id) => http.delete('/user/del', { id })

/** 批量删除用户 */
export const batchDeleteUsers = (ids) => http.request({ url: '/user/batch', method: 'delete', data: ids })
