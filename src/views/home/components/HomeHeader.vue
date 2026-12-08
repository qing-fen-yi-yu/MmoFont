<script setup>
import { computed, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { ElMessage, ElMessageBox } from 'element-plus'
import { ArrowDown, Expand, Fold, Lock, SwitchButton, User } from '@element-plus/icons-vue'
import { useAuthStore } from '@/stores/auth'
import { useMenuStore } from '@/stores/menu'
import { useAsideStatusStore } from '@/stores/asideStatus'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const menuStore = useMenuStore()
const asideStore = useAsideStatusStore()
const { collapse } = storeToRefs(asideStore)
const { profile, displayName, avatarText } = storeToRefs(authStore)

const crumbGroup = computed(() => route.meta.group || '工作区')
const crumbTitle = computed(() => route.meta.title || '')
const today = new Intl.DateTimeFormat('zh-CN', {
  month: 'long',
  day: 'numeric',
  weekday: 'long',
}).format(new Date())

const profileVisible = ref(false)
const passwordVisible = ref(false)
const savingProfile = ref(false)
const savingPassword = ref(false)

const profileForm = reactive({
  username: '',
  nickname: '',
  email: '',
  phone: '',
  avatarUrl: '',
})

const passwordForm = reactive({
  oldPassword: '',
  newPassword: '',
  confirmPassword: '',
})

function openProfile() {
  Object.assign(profileForm, {
    username: profile.value?.username || '',
    nickname: profile.value?.nickname || '',
    email: profile.value?.email || '',
    phone: profile.value?.phone || '',
    avatarUrl: profile.value?.avatarUrl || '',
  })
  profileVisible.value = true
}

function openPassword() {
  Object.assign(passwordForm, { oldPassword: '', newPassword: '', confirmPassword: '' })
  passwordVisible.value = true
}

async function submitProfile() {
  if (!profileForm.nickname.trim()) {
    ElMessage.warning('昵称不能为空')
    return
  }
  savingProfile.value = true
  try {
    // 后端文档中 UserInfo 的字段名为中文，同时附带英文键以兼容字段重命名
    await authStore.updateProfile({
      用户名: profileForm.username,
      真实姓名: profileForm.nickname,
      邮箱地址: profileForm.email,
      phone: profileForm.phone,
      avatarUrl: profileForm.avatarUrl,
      username: profileForm.username,
      nickname: profileForm.nickname,
      email: profileForm.email,
    })
    ElMessage.success('个人资料已更新')
    profileVisible.value = false
  } catch (error) {
    ElMessage.error(error.message || '更新个人资料失败')
  } finally {
    savingProfile.value = false
  }
}

async function submitPassword() {
  if (!passwordForm.oldPassword || !passwordForm.newPassword) {
    ElMessage.warning('请填写原密码和新密码')
    return
  }
  if (passwordForm.newPassword !== passwordForm.confirmPassword) {
    ElMessage.warning('两次输入的新密码不一致')
    return
  }
  savingPassword.value = true
  try {
    await authStore.changePassword({
      oldPassword: passwordForm.oldPassword,
      newPassword: passwordForm.newPassword,
    })
    ElMessage.success('密码修改成功，请重新登录')
    passwordVisible.value = false
    await authStore.logout()
    menuStore.reset()
    router.replace({ name: 'login' })
  } catch (error) {
    ElMessage.error(error.message || '修改密码失败')
  } finally {
    savingPassword.value = false
  }
}

async function handleCommand(command) {
  if (command === 'profile') {
    openProfile()
    return
  }
  if (command === 'password') {
    openPassword()
    return
  }
  if (command === 'logout') {
    try {
      await ElMessageBox.confirm('确定要退出当前账号吗？', '退出登录', {
        confirmButtonText: '退出',
        cancelButtonText: '取消',
        type: 'warning',
      })
    } catch {
      return
    }
    await authStore.logout()
    menuStore.reset()
    ElMessage.success('已退出登录')
    router.replace({ name: 'login' })
  }
}
</script>

<template>
  <header class="header">
    <div class="header-left">
      <el-button text class="collapse-btn" @click="asideStore.toggleCollapse()">
        <el-icon :size="18">
          <component :is="collapse ? Expand : Fold" />
        </el-icon>
      </el-button>
      <el-breadcrumb separator="/">
        <el-breadcrumb-item>{{ crumbGroup }}</el-breadcrumb-item>
        <el-breadcrumb-item>{{ crumbTitle }}</el-breadcrumb-item>
      </el-breadcrumb>
    </div>

    <div class="header-right">
      <span class="today">{{ today }}</span>
      <el-dropdown trigger="click" @command="handleCommand">
        <button class="user-button" type="button">
          <el-avatar :size="30" :src="profile?.avatarUrl || undefined">
            {{ avatarText }}
          </el-avatar>
          <span class="user-name">{{ displayName }}</span>
          <el-icon class="arrow"><ArrowDown /></el-icon>
        </button>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item command="profile" :icon="User">个人资料</el-dropdown-item>
            <el-dropdown-item command="password" :icon="Lock">修改密码</el-dropdown-item>
            <el-dropdown-item command="logout" :icon="SwitchButton" divided>
              退出登录
            </el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
    </div>
  </header>

  <el-dialog v-model="profileVisible" title="个人资料" width="460px">
    <el-form label-width="82px" :model="profileForm">
      <el-form-item label="用户名">
        <el-input v-model="profileForm.username" disabled />
      </el-form-item>
      <el-form-item label="昵称">
        <el-input v-model="profileForm.nickname" placeholder="用户显示名称" />
      </el-form-item>
      <el-form-item label="邮箱">
        <el-input v-model="profileForm.email" placeholder="name@example.com" />
      </el-form-item>
      <el-form-item label="手机号">
        <el-input v-model="profileForm.phone" placeholder="手机号" />
      </el-form-item>
      <el-form-item label="头像地址">
        <el-input v-model="profileForm.avatarUrl" placeholder="https://..." />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="profileVisible = false">取消</el-button>
      <el-button type="primary" :loading="savingProfile" @click="submitProfile">保存</el-button>
    </template>
  </el-dialog>

  <el-dialog v-model="passwordVisible" title="修改密码" width="420px">
    <el-form label-width="82px" :model="passwordForm">
      <el-form-item label="原密码">
        <el-input v-model="passwordForm.oldPassword" type="password" show-password />
      </el-form-item>
      <el-form-item label="新密码">
        <el-input v-model="passwordForm.newPassword" type="password" show-password />
      </el-form-item>
      <el-form-item label="确认密码">
        <el-input v-model="passwordForm.confirmPassword" type="password" show-password />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="passwordVisible = false">取消</el-button>
      <el-button type="primary" :loading="savingPassword" @click="submitPassword">
        确认修改
      </el-button>
    </template>
  </el-dialog>
</template>

<style scoped>
.header {
  width: 100%;
  height: 100%;
  padding: 0 20px 0 10px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.collapse-btn {
  color: var(--app-muted);
  padding: 8px;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 16px;
}

.today {
  color: var(--app-faint);
  font-size: 12px;
  white-space: nowrap;
}

.user-button {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 3px 8px 3px 3px;
  border: 1px solid transparent;
  border-radius: 999px;
  background: transparent;
  color: var(--app-text);
  cursor: pointer;
  transition: background-color 0.2s ease;
}

.user-button:hover {
  background: rgba(255, 255, 255, 0.06);
}

.user-name {
  font-size: 13px;
  max-width: 140px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.arrow {
  color: var(--app-faint);
  font-size: 12px;
}
</style>
