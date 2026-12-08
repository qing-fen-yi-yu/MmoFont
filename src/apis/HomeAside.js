import { http } from '@/utils/request'

/**
 * 获取当前登录用户的菜单树。
 * 网关会从 authorization 请求头解析当前用户，因此不需要传 roleId。
 */
export const getRoleMenu = () => http.get('/menu/get/menu/byRole')
