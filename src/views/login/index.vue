<script setup>
import { onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Key, Lock, User } from '@element-plus/icons-vue'
import { getCaptcha } from '@/api/auth'
import { useAuthStore } from '@/stores/auth'
import { useMenuStore } from '@/stores/menu'

const REMEMBER_KEY = 'MapleRememberedUsername'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const menuStore = useMenuStore()

const formRef = ref()
const form = reactive({
  username: '',
  password: '',
  code: '',
  codeId: '',
  rememberMe: true,
})

const captchaImage = ref('')
const captchaLoading = ref(false)
const submitting = ref(false)

const rules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }],
  code: [{ required: true, message: '请输入验证码', trigger: 'blur' }],
}

function toImageSrc(image) {
  if (!image) return ''
  if (image.startsWith('data:') || /^https?:\/\//.test(image)) return image
  return `data:image/png;base64,${image}`
}

async function loadCaptcha() {
  captchaLoading.value = true
  try {
    const data = await getCaptcha()
    captchaImage.value = toImageSrc(data?.image)
    form.codeId = data?.id !== null && data?.id !== undefined ? String(data.id) : ''
    form.code = ''
  } catch (error) {
    captchaImage.value = ''
    ElMessage.error(error.message || '验证码加载失败，请稍后重试')
  } finally {
    captchaLoading.value = false
  }
}

async function submit() {
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return
  if (!form.codeId) {
    ElMessage.warning('验证码未加载，请点击图片刷新')
    return
  }

  submitting.value = true
  try {
    await authStore.login({
      username: form.username,
      password: form.password,
      code: form.code,
      codeId: form.codeId,
      rememberMe: form.rememberMe,
    })
    if (form.rememberMe) {
      localStorage.setItem(REMEMBER_KEY, form.username)
    } else {
      localStorage.removeItem(REMEMBER_KEY)
    }
    await menuStore.fetchMenus()
    ElMessage.success('登录成功')
    const redirect =
      typeof route.query.redirect === 'string' && route.query.redirect.startsWith('/')
        ? route.query.redirect
        : '/dashboard'
    router.replace(redirect)
  } catch (error) {
    ElMessage.error(error.message || '登录失败')
    loadCaptcha()
  } finally {
    submitting.value = false
  }
}

onMounted(() => {
  const remembered = localStorage.getItem(REMEMBER_KEY)
  if (remembered) {
    form.username = remembered
    form.rememberMe = true
  }
  loadCaptcha()
})
</script>

<template>
  <div class="login-page">
    <div class="login-visual">
      <div class="visual-inner">
        <div class="brand">
          <div class="brand-mark">枫</div>
          <div>
            <div class="brand-name">枫落监控</div>
            <div class="brand-caption">Fengluo Monitor</div>
          </div>
        </div>

        <h1 class="visual-title">让每一次调度<br />都有迹可循</h1>
        <p class="visual-subtitle">
          线程池、任务调度与权限体系的一体化运行视图，经由微服务网关统一认证。
        </p>

        <div class="visual-points">
          <div class="point">
            <span class="point-dot"></span>
            <div>
              <div class="point-title">实时线程池快照</div>
              <div class="point-desc">按服务与实例查看活跃线程、队列与拒绝次数</div>
            </div>
          </div>
          <div class="point">
            <span class="point-dot"></span>
            <div>
              <div class="point-title">任务执行追踪</div>
              <div class="point-desc">调度记录、耗时与错误信息统一检索</div>
            </div>
          </div>
          <div class="point">
            <span class="point-dot"></span>
            <div>
              <div class="point-title">双令牌无感续期</div>
              <div class="point-desc">authorization / refresh 令牌自动轮换</div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="login-panel">
      <div class="login-card">
        <div class="login-heading">
          <div class="eyebrow">开发环境 · 控制台</div>
          <h2>登录</h2>
          <p>使用平台账号进入监控控制台</p>
        </div>

        <el-form
          ref="formRef"
          :model="form"
          :rules="rules"
          label-position="top"
          size="large"
          @keyup.enter="submit"
        >
          <el-form-item label="用户名" prop="username">
            <el-input v-model="form.username" placeholder="请输入用户名" :prefix-icon="User" />
          </el-form-item>
          <el-form-item label="密码" prop="password">
            <el-input
              v-model="form.password"
              type="password"
              show-password
              placeholder="请输入密码"
              :prefix-icon="Lock"
            />
          </el-form-item>
          <el-form-item label="验证码" prop="code">
            <div class="captcha-row">
              <el-input v-model="form.code" placeholder="请输入验证码" :prefix-icon="Key" />
              <button
                type="button"
                class="captcha-box"
                :disabled="captchaLoading"
                title="点击刷新验证码"
                @click="loadCaptcha"
              >
                <img v-if="captchaImage" :src="captchaImage" alt="验证码" width="124" height="40"/>
                <span v-else>{{ captchaLoading ? '加载中' : '点击刷新' }}</span>
              </button>
            </div>
          </el-form-item>

          <div class="login-options">
            <el-checkbox v-model="form.rememberMe">记住用户名</el-checkbox>
            <button type="button" class="link-btn" @click="loadCaptcha">刷新验证码</button>
          </div>

          <el-button
            type="primary"
            class="submit-btn"
            size="large"
            :loading="submitting"
            @click="submit"
          >
            登录
          </el-button>
        </el-form>

        <div class="login-foot">所有请求均经由后端微服务网关转发</div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.login-page {
  min-height: 100vh;
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(420px, 0.85fr);
  background: var(--app-bg);
}

.login-visual {
  position: relative;
  display: flex;
  align-items: center;
  padding: 56px clamp(36px, 6vw, 88px);
  overflow: hidden;
  background:
    radial-gradient(circle at 20% 12%, rgba(10, 132, 255, 0.22), transparent 46%),
    radial-gradient(circle at 82% 76%, rgba(48, 209, 88, 0.08), transparent 40%),
    linear-gradient(155deg, #1b1b20 0%, #17171a 58%, #141416 100%);
  border-right: 1px solid var(--app-border);
}

.login-visual::after {
  content: '';
  position: absolute;
  inset: 0;
  background-image: radial-gradient(rgba(255, 255, 255, 0.08) 1px, transparent 1px);
  background-size: 26px 26px;
  mask-image: linear-gradient(to bottom, rgba(0, 0, 0, 0.5), transparent 72%);
  pointer-events: none;
}

.visual-inner {
  position: relative;
  z-index: 1;
  max-width: 520px;
}

.brand {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 64px;
}

.brand-mark {
  width: 44px;
  height: 44px;
  display: grid;
  place-items: center;
  border: 1px dashed rgba(255, 255, 255, 0.32);
  border-radius: 11px;
  background: rgba(255, 255, 255, 0.05);
  font-size: 17px;
}

.brand-name {
  font-size: 20px;
  font-weight: 600;
  letter-spacing: -0.02em;
}

.brand-caption {
  margin-top: 2px;
  color: var(--app-faint);
  font-size: 11px;
  letter-spacing: 0.08em;
}

.visual-title {
  margin: 0;
  font-size: clamp(34px, 4.2vw, 52px);
  line-height: 1.12;
  font-weight: 600;
  letter-spacing: -0.035em;
}

.visual-subtitle {
  margin: 20px 0 42px;
  max-width: 430px;
  color: var(--app-muted);
  font-size: 14px;
  line-height: 1.7;
}

.visual-points {
  display: grid;
  gap: 18px;
}

.point {
  display: flex;
  gap: 12px;
  align-items: flex-start;
}

.point-dot {
  width: 7px;
  height: 7px;
  margin-top: 7px;
  border-radius: 50%;
  background: var(--app-green);
  box-shadow: 0 0 0 4px rgba(48, 209, 88, 0.1);
  flex: none;
}

.point-title {
  font-size: 13px;
  font-weight: 500;
}

.point-desc {
  margin-top: 3px;
  color: var(--app-faint);
  font-size: 12px;
}

.login-panel {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px clamp(28px, 4vw, 64px);
  background: #19191c;
}

.login-card {
  width: 100%;
  max-width: 380px;
}

.login-heading {
  margin-bottom: 28px;
}

.eyebrow {
  color: var(--app-faint);
  font-size: 11px;
  letter-spacing: 0.08em;
  margin-bottom: 8px;
}

.login-heading h2 {
  margin: 0;
  font-size: 28px;
  font-weight: 600;
  letter-spacing: -0.02em;
}

.login-heading p {
  margin: 8px 0 0;
  color: var(--app-muted);
  font-size: 13px;
}

.captcha-row {
  display: flex;
  gap: 10px;
  width: 100%;
}

.captcha-box {
  width: 124px;
  height: 40px;
  flex: none;
  display: grid;
  place-items: center;
  overflow: hidden;
  border: 1px solid var(--el-border-color);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.04);
  color: var(--app-faint);
  font-size: 12px;
  cursor: pointer;
  padding: 0;
}

.captcha-box img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.login-options {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 2px 0 22px;
}

.link-btn {
  border: none;
  background: none;
  color: var(--app-accent);
  font-size: 12px;
  cursor: pointer;
  padding: 0;
}

.submit-btn {
  width: 100%;
}

.login-foot {
  margin-top: 26px;
  text-align: center;
  color: var(--app-faint);
  font-size: 11px;
}

@media (max-width: 960px) {
  .login-page {
    grid-template-columns: 1fr;
  }

  .login-visual {
    display: none;
  }
}
</style>
