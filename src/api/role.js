import { http } from '@/utils/request'

/** 角色分页查询 */
export const pageRoles = (query) => http.post('/role/page/query', query)

/** 角色详情 */
export const getRole = (id) => http.get(`/role/detail/${id}`)

/** 批量查询角色 */
export const getRolesByIds = (ids = []) => http.get('/role/detail', { ids: ids.join(',') })

/** 新增角色 */
export const addRole = (payload) => http.post('/role/add', payload)

/** 修改角色 */
export const updateRole = (payload) => http.put('/role/update', payload)

/** 启用/停用角色 */
export const updateRoleStatus = (payload) => http.put('/role/update/status', payload)

/** 删除角色 */
export const deleteRole = (id) => http.delete(`/role/${id}`)

/** 查询角色已绑定的菜单/权限 ID */
export const getRoleMenuIds = (roleId) => http.get(`/role/menu/${roleId}`)

/** 清空角色授权 */
export const clearRoleMenus = (roleId) => http.delete(`/role/menu/${roleId}`)

/** 保存角色授权 { roleId, menuIds } */
export const saveRoleMenus = (payload) => http.put('/role/menu', payload)

/** 手动重新发布权限缓存 */
export const republishPrivilege = () => http.post('/role/privilege/republish')
