<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Delete, Edit, Key, Plus, Refresh, RefreshLeft, Search, User } from '@element-plus/icons-vue'
import * as userApi from '@/api/user'
import { pageRoles } from '@/api/role'
import { addUserRole, getRoleIdByUserId, removeUserRoleByUser, updateUserRole } from '@/api/userRole'
import { displayValue, formatDateTime } from '@/utils/format'

const loading = ref(false)
const rows = ref([])
const selection = ref([])
const page = reactive({ current: 1, pageSize: 10, total: 0 })
const filters = reactive({ name: '', loginIp: '', loginRange: [] })
const roles = ref([])

const addVisible = ref(false)
const addSaving = ref(false)
const addFormRef = ref()
const addForm = reactive(createEmptyAdd())

const editVisible = ref(false)
const editSaving = ref(false)
const editFormRef = ref()
const editForm = reactive({ id: null, nickname: '', email: '', phone: '', avatarUrl: '' })

const resetVisible = ref(false)
const resetSaving = ref(false)
const resetFormRef = ref()
const resetForm = reactive({ userId: null, username: '', newPassword: '' })

const roleVisible = ref(false)
const roleSaving = ref(false)
const roleUser = ref(null)
const roleForm = reactive({ roleId: null })
const roleHasMapping = ref(false)

const selectedCount = computed(() => selection.value.length)

const addRules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [{ required: true, message: '请输入初始密码', trigger: 'blur' }],
}

const resetRules = {
  newPassword: [{ required: true, message: '请输入新密码', trigger: 'blur' }],
}

function createEmptyAdd() {
  return {
    username: '',
    nickname: '',
    password: '',
    email: '',
    phone: '',
    roleId: null,
  }
}

function buildQuery() {
  const query = { current: page.current, pageSize: page.pageSize }
  if (filters.name.trim()) query.name = filters.name.trim()
  if (filters.loginIp.trim()) query.loginIp = filters.loginIp.trim()
  if (Array.isArray(filters.loginRange) && filters.loginRange.length === 2) {
    query.loginStart = filters.loginRange[0]
    query.loginEnd = filters.loginRange[1]
  }
  return query
}

async function load() {
  loading.value = true
  try {
    const data = await userApi.pageUsers(buildQuery())
    rows.value = data?.records || []
    page.total = Number(data?.total) || 0
  } catch (error) {
    ElMessage.error(error.message || '加载用户列表失败')
  } finally {
    loading.value = false
  }
}

function search() {
  page.current = 1
  load()
}

function handleSelectionChange(rows) {
  selection.value = rows
}

function resetFilters() {
  Object.assign(filters, { name: '', loginIp: '', loginRange: [] })
  page.current = 1
  load()
}

async function loadRoles() {
  try {
    const data = await pageRoles({ current: 1, pageSize: 200 })
    roles.value = data?.records || []
  } catch {
    roles.value = []
  }
}

function openAdd() {
  Object.assign(addForm, createEmptyAdd())
  addVisible.value = true
}

async function submitAdd() {
  const valid = await addFormRef.value.validate().catch(() => false)
  if (!valid) return
  addSaving.value = true
  try {
    await userApi.addUser({
      ...addForm,
      username: addForm.username.trim(),
      nickname: addForm.nickname.trim() || addForm.username.trim(),
      email: addForm.email.trim(),
      phone: addForm.phone.trim(),
      roleId: addForm.roleId ?? undefined,
    })
    ElMessage.success('用户已创建')
    addVisible.value = false
    load()
  } catch (error) {
    ElMessage.error(error.message || '新增用户失败')
  } finally {
    addSaving.value = false
  }
}

function openEdit(row) {
  Object.assign(editForm, {
    id: row.id,
    nickname: row.nickname || '',
    email: row.email || '',
    phone: row.phone || '',
    avatarUrl: row.avatarUrl || '',
  })
  editVisible.value = true
}

async function submitEdit() {
  editSaving.value = true
  try {
    await userApi.updateUser({
      id: editForm.id,
      nickname: editForm.nickname.trim(),
      email: editForm.email.trim(),
      phone: editForm.phone.trim(),
      avatarUrl: editForm.avatarUrl.trim(),
    })
    ElMessage.success('用户资料已更新')
    editVisible.value = false
    load()
  } catch (error) {
    ElMessage.error(error.message || '更新用户失败')
  } finally {
    editSaving.value = false
  }
}

async function toggleStatus(row) {
  const nextStatus = row.status === 1 ? 0 : 1
  const action = nextStatus === 1 ? '启用' : '停用'
  try {
    await ElMessageBox.confirm(`确定${action}用户「${row.username}」吗？`, `${action}用户`, {
      type: 'warning',
    })
  } catch {
    return
  }
  try {
    await userApi.updateUserStatus({ id: row.id, status: nextStatus })
    row.status = nextStatus
    ElMessage.success(`已${action}`)
  } catch (error) {
    ElMessage.error(error.message || `${action}失败`)
  }
}

function openReset(row) {
  Object.assign(resetForm, { userId: row.id, username: row.username, newPassword: '' })
  resetVisible.value = true
}

async function submitReset() {
  const valid = await resetFormRef.value.validate().catch(() => false)
  if (!valid) return
  resetSaving.value = true
  try {
    await userApi.resetPassword({
      userId: resetForm.userId,
      newPassword: resetForm.newPassword,
    })
    ElMessage.success('密码已重置')
    resetVisible.value = false
  } catch (error) {
    ElMessage.error(error.message || '重置密码失败')
  } finally {
    resetSaving.value = false
  }
}

async function removeUser(row) {
  try {
    await ElMessageBox.confirm(`确定删除用户「${row.username}」吗？`, '删除用户', {
      type: 'warning',
    })
  } catch {
    return
  }
  try {
    await userApi.deleteUser(row.id)
    ElMessage.success('用户已删除')
    load()
  } catch (error) {
    ElMessage.error(error.message || '删除用户失败')
  }
}

async function removeSelected() {
  if (!selection.value.length) return
  try {
    await ElMessageBox.confirm(
      `确定批量删除选中的 ${selection.value.length} 个用户吗？`,
      '批量删除',
      { type: 'warning' }
    )
  } catch {
    return
  }
  try {
    await userApi.batchDeleteUsers(selection.value.map((item) => item.id))
    ElMessage.success('批量删除成功')
    selection.value = []
    load()
  } catch (error) {
    ElMessage.error(error.message || '批量删除失败')
  }
}

async function openRole(row) {
  roleUser.value = row
  roleForm.roleId = null
  roleHasMapping.value = false
  roleVisible.value = true
  try {
    const roleId = await getRoleIdByUserId(row.id)
    roleForm.roleId = roleId || null
    roleHasMapping.value = Boolean(roleId)
  } catch {
    roleForm.roleId = null
    roleHasMapping.value = false
  }
}

async function submitRole() {
  if (!roleUser.value) return
  if (roleForm.roleId === null || roleForm.roleId === undefined) {
    ElMessage.warning('请选择角色')
    return
  }
  roleSaving.value = true
  try {
    const payload = { userId: roleUser.value.id, roleId: roleForm.roleId }
    if (roleHasMapping.value) {
      await updateUserRole(payload)
    } else {
      await addUserRole(payload)
    }
    ElMessage.success('用户角色已更新')
    roleVisible.value = false
  } catch (error) {
    ElMessage.error(error.message || '更新角色失败')
  } finally {
    roleSaving.value = false
  }
}

async function clearRole() {
  if (!roleUser.value) return
  try {
    await ElMessageBox.confirm('将清除该用户的角色映射并降级为普通用户，是否继续？', '清除角色', {
      type: 'warning',
    })
  } catch {
    return
  }
  try {
    await removeUserRoleByUser(roleUser.value.id)
    ElMessage.success('已降级为普通用户')
    roleVisible.value = false
  } catch (error) {
    ElMessage.error(error.message || '操作失败')
  }
}

onMounted(() => {
  load()
  loadRoles()
})
</script>

<template>
  <div class="page">
    <div class="page-head">
      <div>
        <div class="page-eyebrow">系统管理 · 权限体系</div>
        <h1 class="page-title">用户管理</h1>
        <div class="page-subtitle">维护平台账号、状态与角色归属</div>
      </div>
      <div class="page-actions">
        <el-button :icon="Refresh" :loading="loading" @click="load">刷新</el-button>
        <el-button
          type="danger"
          plain
          :icon="Delete"
          :disabled="!selectedCount"
          @click="removeSelected"
        >
          批量删除{{ selectedCount ? `（${selectedCount}）` : '' }}
        </el-button>
        <el-button type="primary" :icon="Plus" @click="openAdd">新增用户</el-button>
      </div>
    </div>

    <section class="panel filter-panel">
      <div class="toolbar">
        <el-input
          v-model="filters.name"
          placeholder="用户名 / 昵称"
          clearable
          style="width: 190px"
          @keyup.enter="search"
        />
        <el-input
          v-model="filters.loginIp"
          placeholder="登录 IP"
          clearable
          style="width: 170px"
          @keyup.enter="search"
        />
        <el-date-picker
          v-model="filters.loginRange"
          type="datetimerange"
          value-format="YYYY-MM-DD HH:mm:ss"
          range-separator="至"
          start-placeholder="登录开始"
          end-placeholder="登录结束"
          style="width: 340px"
        />
        <el-button type="primary" :icon="Search" @click="search">查询</el-button>
        <el-button :icon="RefreshLeft" @click="resetFilters">重置</el-button>
      </div>
    </section>

    <section class="panel table-panel">
      <el-table
        :data="rows"
        v-loading="loading"
        row-key="id"
        @selection-change="handleSelectionChange"
      >
        <el-table-column type="selection" width="46" />
        <el-table-column prop="id" label="ID" width="76" />
        <el-table-column prop="username" label="用户名" min-width="130" show-overflow-tooltip />
        <el-table-column prop="nickname" label="昵称" min-width="130" show-overflow-tooltip />
        <el-table-column prop="email" label="邮箱" min-width="170" show-overflow-tooltip>
          <template #default="{ row }">{{ displayValue(row.email) }}</template>
        </el-table-column>
        <el-table-column prop="phone" label="手机号" min-width="130">
          <template #default="{ row }">{{ displayValue(row.phone) }}</template>
        </el-table-column>
        <el-table-column label="状态" width="84">
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'info'" size="small" effect="dark">
              {{ row.status === 1 ? '正常' : '禁用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="超级管理员" width="106">
          <template #default="{ row }">
            <el-tag v-if="row.superAdmin === 1" type="warning" size="small" effect="dark">是</el-tag>
            <span v-else class="text-faint">否</span>
          </template>
        </el-table-column>
        <el-table-column label="最近登录" min-width="160">
          <template #default="{ row }">{{ formatDateTime(row.lastLoginAt) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="300" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" :icon="Edit" @click="openEdit(row)">编辑</el-button>
            <el-button link type="primary" :icon="User" @click="openRole(row)">角色</el-button>
            <el-button
              link
              :type="row.status === 1 ? 'warning' : 'success'"
              @click="toggleStatus(row)"
            >
              {{ row.status === 1 ? '停用' : '启用' }}
            </el-button>
            <el-button link type="primary" :icon="Key" @click="openReset(row)">重置密码</el-button>
            <el-button link type="danger" :icon="Delete" @click="removeUser(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="pager">
        <el-pagination
          v-model:current-page="page.current"
          v-model:page-size="page.pageSize"
          :total="page.total"
          :page-sizes="[10, 20, 50, 100]"
          layout="total, sizes, prev, pager, next"
          background
          @current-change="load"
          @size-change="search"
        />
      </div>
    </section>

    <el-dialog v-model="addVisible" title="新增用户" width="520px">
      <el-form ref="addFormRef" :model="addForm" :rules="addRules" label-width="92px">
        <el-form-item label="用户名" prop="username">
          <el-input v-model="addForm.username" placeholder="登录用户名，系统内唯一" />
        </el-form-item>
        <el-form-item label="昵称">
          <el-input v-model="addForm.nickname" placeholder="为空时使用用户名" />
        </el-form-item>
        <el-form-item label="初始密码" prop="password">
          <el-input v-model="addForm.password" type="password" show-password />
        </el-form-item>
        <el-form-item label="邮箱">
          <el-input v-model="addForm.email" placeholder="name@example.com" />
        </el-form-item>
        <el-form-item label="手机号">
          <el-input v-model="addForm.phone" />
        </el-form-item>
        <el-form-item label="初始角色">
          <el-select v-model="addForm.roleId" clearable placeholder="默认普通用户" style="width: 100%">
            <el-option
              v-for="role in roles"
              :key="role.id"
              :label="`${role.roleName} (${role.roleCode})`"
              :value="role.id"
            />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="addVisible = false">取消</el-button>
        <el-button type="primary" :loading="addSaving" @click="submitAdd">创建</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="editVisible" title="编辑用户资料" width="520px">
      <el-form ref="editFormRef" :model="editForm" label-width="92px">
        <el-form-item label="昵称">
          <el-input v-model="editForm.nickname" />
        </el-form-item>
        <el-form-item label="邮箱">
          <el-input v-model="editForm.email" />
        </el-form-item>
        <el-form-item label="手机号">
          <el-input v-model="editForm.phone" />
        </el-form-item>
        <el-form-item label="头像地址">
          <el-input v-model="editForm.avatarUrl" placeholder="https://..." />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="editVisible = false">取消</el-button>
        <el-button type="primary" :loading="editSaving" @click="submitEdit">保存</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="resetVisible" title="重置密码" width="440px">
      <p class="dialog-tip">正在为用户「{{ resetForm.username }}」重置登录密码。</p>
      <el-form ref="resetFormRef" :model="resetForm" :rules="resetRules" label-width="82px">
        <el-form-item label="新密码" prop="newPassword">
          <el-input v-model="resetForm.newPassword" type="password" show-password />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="resetVisible = false">取消</el-button>
        <el-button type="primary" :loading="resetSaving" @click="submitReset">确认重置</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="roleVisible" title="用户角色" width="460px">
      <p class="dialog-tip">
        为用户「{{ roleUser?.username }}」设置当前生效角色。一个用户仅保留一个角色映射。
      </p>
      <el-select v-model="roleForm.roleId" clearable placeholder="请选择角色" style="width: 100%">
        <el-option
          v-for="role in roles"
          :key="role.id"
          :label="`${role.roleName} (${role.roleCode})`"
          :value="role.id"
        />
      </el-select>
      <template #footer>
        <el-button type="danger" plain @click="clearRole">降级为普通用户</el-button>
        <el-button @click="roleVisible = false">取消</el-button>
        <el-button type="primary" :loading="roleSaving" @click="submitRole">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.filter-panel {
  padding: 14px 18px;
  margin-bottom: 14px;
}

.dialog-tip {
  margin: 0 0 14px;
  color: var(--app-muted);
  line-height: 1.7;
  font-size: 13px;
}
</style>
