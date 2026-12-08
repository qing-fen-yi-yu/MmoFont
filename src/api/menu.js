import { http } from '@/utils/request'

/** 获取当前用户菜单（树） */
export const getMyMenus = () => http.get('/menu/get/byRole')

/** 获取当前用户菜单（树，明细） */
export const getMyMenusDetail = () => http.get('/menu/get/menu/byRole')

/**
 * 分页获取菜单数据。
 * 注意：该接口是 GET + JSON request body（按后端文档）。
 */
export const pageMenus = (query) =>
  http.request({ url: '/menu/page/query/menu', method: 'get', params: query, data: query })

/**
 * 以下写接口按 OpenAPI 文档的声明实现：请求体均为菜单 ID 数组。
 * 后端若后续把请求体改为 SysMenu 对象，只需调整这里。
 */
export const addMenu = (ids) => http.post('/menu/add/menu', ids)

export const updateMenu = (menuId, ids) =>
  http.request({ url: '/menu/update/menu', method: 'put', params: { menuId }, data: ids })

export const deleteMenuRole = (menuId, ids) =>
  http.request({ url: '/menu/del/menu_role', method: 'delete', params: { menuId }, data: ids })

export const deleteMenus = (ids) => http.request({ url: '/menu/del/menu', method: 'delete', data: ids })
