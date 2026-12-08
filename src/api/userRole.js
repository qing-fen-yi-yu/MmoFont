import { http } from '@/utils/request'

/** 更新用户-角色映射权限 */
export const updateUserRole = (payload) => http.put('/userRole/update/userRole', payload)

/** 用户-角色映射分页查询 */
export const pageUserRoles = (query) => http.post('/userRole/page/query', query)

/** 添加用户-角色映射 */
export const addUserRole = (payload) => http.post('/userRole/add/userRole', payload)

/** 删除用户的角色映射（降级为普通用户） */
export const removeUserRoleByUser = (userId) => http.delete(`/userRole/del/${userId}`)

/** 批量设置用户角色 */
export const batchUserRoles = (list) => http.post('/userRole/batch', list)

/** 查询用户当前生效的角色 ID */
export const getRoleIdByUserId = (userId) => http.get('/userRole/query/byUserId', { userId })

/** 删除 user_role 映射 */
export const deleteUserRole = (id) => http.delete('/userRole/del', { id })
