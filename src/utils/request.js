import axios from 'axios';

const API_BASE = import.meta.env?.VITE_API_BASE ?? 'https://localhost:10000/maple';
const APP_BASE = import.meta.env?.VITE_APP_BASE ?? '';
const TOKEN_KEY = 'MapleMoToken';

export const instance = axios.create({
    baseURL: API_BASE,
    timeout: 15000,
    headers:{
        "authorization":getAccessToken() || '',
    }
});

export const publishRequest = (url, method = 'GET', data, config = {}) => {
    const m = method.toUpperCase();
    return instance.request({
        url,
        method: m,
        ...(m === 'GET' || m === 'DELETE' ? { params: data } : { data }),
        ...config,
    });
};

instance.interceptors.request.use(
    (config) => {
        //如果令牌获取失败
        if(!config.headers["authorization"] || config.headers["authorization"] === '') {
            const token = getAccessToken();
            if (token) {
                config.headers["authorization"] = token;
            } else if (!config.skipAuth) {
                redirectToLogin();
                return Promise.reject(new Error('令牌不存在，请重新登录'));
            }
        }
        return config;
    },
    (error) => Promise.reject(error),
);

function getAccessToken(){
    return localStorage.getItem(TOKEN_KEY);
}

instance.interceptors.response.use(
    (res) => res.data,
    (error) => {
        const status = error.response?.status;
        if (status === 401) {
            localStorage.removeItem(TOKEN_KEY);
            redirectToLogin();
        }
        const message = error.response?.data?.message ?? error.message ?? '请求失败';
        return Promise.reject(new Error(message));
    },
);

let redirecting = false;
function redirectToLogin() {
    if (redirecting) return;
    redirecting = true;
    location.href = `${APP_BASE}/login`;
}