import { http } from '@/utils/request'

/** 后端支持的验证码类型 */
export const CAPTCHA_TYPES = ['LINECAPTCHA', 'CIRCLECAPTCHA', 'SHEARCAPTCHA']

/** 申请图形验证码；未指定类型时每次随机选择，避免总是同一种验证码 */
export const getCaptcha = (codeTypeEnum) => {
  const type =
    codeTypeEnum || CAPTCHA_TYPES[Math.floor(Math.random() * CAPTCHA_TYPES.length)]
  return http.get('/user/applyCode', { codeTypeEnum: type }, { skipAuth: true })
}

/** 登录，返回 { accessToken, refreshToken, accessExpiresIn, refreshExpiresIn } */
export const login = (payload) => http.post('/user/login', payload, { skipAuth: true })

/** 注册 */
export const register = (payload) => http.post('/user/register', payload, { skipAuth: true })

/** 手动刷新令牌 */
export const refreshToken = (refreshTokenValue) =>
  http.post('/user/refresh', { refreshToken: refreshTokenValue }, { skipAuth: true, sendRefresh: true })

/** 退出登录，网关要求 authorization + refresh 两个请求头 */
export const logout = () => http.post('/user/logout', undefined, { sendRefresh: true })

/** 获取当前登录用户 Id */
export const getCurrentUserId = () => http.get('/user/me')

/** 用户详情 */
export const getUserDetail = (id) => http.get(`/user/detail/${id}`)

/** 更新我的用户信息 */
export const updateMyInfo = (info) => http.put('/user/update/myInfo', info)

/** 修改当前登录用户密码 */
export const updatePassword = (payload) => http.put('/user/password', payload)
