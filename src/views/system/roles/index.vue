<script setup>
import { nextTick, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Delete, Edit, Lock, Plus, Refresh, RefreshLeft, Search } from '@element-plus/icons-vue'
import {
  addRole,
  clearRoleMenus,
  deleteRole,
  getRoleMenuIds,
  pageRoles,
  republishPrivilege,
  saveRoleMenus,
  updateRole,
  updateRoleStatus,
} from '@/api/role'
import { pageMenus } from '@/api/menu'
import { displayValue, formatDateTime } from '@/utils/format'

const loading = ref(false)
const rows = ref([])
const page = reactive({ current: 1, pageSize: 10, total: 0 })
const filters = reactive({ roleCode: '', roleName: '', status: '' })

const dialogVisible = ref(false)
const dialogMode = ref('create')
const dialogSaving = ref(false)
const formRef = ref()
const form = reactive(createEmptyForm())

const menuVisible = ref(false)
const menuLoading = ref(false)
const menuSaving = ref(false)
const currentRole = ref(null)
const menuTree = ref([])
const menuTreeRef = ref()

const dialogTitle = () => (dialogMode.value === 'create' ? '新增角色' : '编辑角色')

const rules = {
  roleCode: [{ required: true, message: '请输入角色编码', trigger: 'blur' }],
  roleName: [{ required: true, message: '请输入角色名称', trigger: 'blur' }],
}

function createEmptyForm() {
  return { id: null, roleCode: '', roleName: '', description: '', sort: 0 }
}

function buildQuery() {
  const query = { current: page.current, pageSize: page.pageSize }
  if (filters.roleCode.trim()) query.roleCode = filters.roleCode.trim()
  if (filters.roleName.trim()) query.roleName = filters.roleName.trim()
  if (filters.status !== '' && filters.status !== null) query.status = filters.status
  return query
}

async function load() {
  loading.value = true
  try {
    const data = await pageRoles(buildQuery())
    rows.value = data?.records || []
    page.total = Number(data?.total) || 0
  } catch (error) {
    ElMessage.error(error.message || '加载角色列表失败')
  } finally {
    loading.value = false
  }
}

function search() {
  page.current = 1
  load()
}

function resetFilters() {
  Object.assign(filters, { roleCode: '', roleName: '', status: '' })
  page.current = 1
  load()
}

function openCreate() {
  dialogMode.value = 'create'
  Object.assign(form, createEmptyForm())
  dialogVisible.value = true
}

function openEdit(row) {
  dialogMode.value = 'edit'
  Object.assign(form, {
    id: row.id,
    roleCode: row.roleCode || '',
    roleName: row.roleName || '',
    description: row.description || '',
    sort: row.sort ?? 0,
  })
  dialogVisible.value = true
}

async function submit() {
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return
  dialogSaving.value = true
  try {
    if (dialogMode.value === 'create') {
      await addRole({
        roleCode: form.roleCode.trim(),
        roleName: form.roleName.trim(),
        description: form.description.trim(),
        sort: form.sort,
        status: 1,
      })
      ElMessage.success('角色已创建')
    } else {
      await updateRole({
        id: form.id,
        roleName: form.roleName.trim(),
        description: form.description.trim(),
        sort: form.sort,
      })
      ElMessage.success('角色已更新')
    }
    dialogVisible.value = false
    load()
  } catch (error) {
    ElMessage.error(error.message || '保存角色失败')
  } finally {
    dialogSaving.value = false
  }
}

async function toggleStatus(row) {
  const nextStatus = row.status === 1 ? 0 : 1
  const action = nextStatus === 1 ? '启用' : '停用'
  try {
    await ElMessageBox.confirm(`确定${action}角色「${row.roleName}」吗？`, `${action}角色`, {
      type: 'warning',
    })
  } catch {
    return
  }
  try {
    await updateRoleStatus({ id: row.id, status: nextStatus })
    row.status = nextStatus
    ElMessage.success(`已${action}`)
  } catch (error) {
    ElMessage.error(error.message || `${action}失败`)
  }
}

async function removeRole(row) {
  try {
    await ElMessageBox.confirm(`确定删除角色「${row.roleName}」吗？`, '删除角色', {
      type: 'warning',
    })
  } catch {
    return
  }
  try {
    await deleteRole(row.id)
    ElMessage.success('角色已删除')
    load()
  } catch (error) {
    ElMessage.error(error.message || '删除角色失败')
  }
}

function buildTree(list) {
  const nodes = new Map()
  list.forEach((item) => nodes.set(item.id, { ...item, children: [] }))
  const roots = []
  nodes.forEach((node) => {
    if (node.parentId && nodes.has(node.parentId)) {
      nodes.get(node.parentId).children.push(node)
    } else {
      roots.push(node)
    }
  })
  const sortNodes = (arr) => {
    arr.sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0))
    arr.forEach((node) => sortNodes(node.children))
  }
  sortNodes(roots)
  return roots
}

function typeLabel(type) {
  return { D: '目录', M: '菜单', B: '按钮' }[type] || type || '-'
}

async function openMenus(row) {
  currentRole.value = row
  menuVisible.value = true
  menuLoading.value = true
  menuTree.value = []
  try {
    const [pageData, roleMenuIds] = await Promise.all([
      pageMenus({ current: 1, pageSize: 1000 }),
      getRoleMenuIds(row.id).catch(() => []),
    ])
    menuTree.value = buildTree(pageData?.records || [])
    await nextTick()
    menuTreeRef.value?.setCheckedKeys(Array.isArray(roleMenuIds) ? roleMenuIds : [])
  } catch (error) {
    ElMessage.error(error.message || '加载菜单授权数据失败')
  } finally {
    menuLoading.value = false
  }
}

async function saveMenus() {
  if (!currentRole.value || !menuTreeRef.value) return
  menuSaving.value = true
  try {
    const checked = menuTreeRef.value.getCheckedKeys()
    const halfChecked = menuTreeRef.value.getHalfCheckedKeys()
    const menuIds = [...new Set([...checked, ...halfChecked])]
    await saveRoleMenus({ roleId: currentRole.value.id, menuIds })
    ElMessage.success('角色授权已保存')
    menuVisible.value = false
  } catch (error) {
    ElMessage.error(error.message || '保存授权失败')
  } finally {
    menuSaving.value = false
  }
}

async function clearMenus() {
  if (!currentRole.value) return
  try {
    await ElMessageBox.confirm('确定清空该角色的全部菜单授权吗？', '清空授权', {
      type: 'warning',
    })
  } catch {
    return
  }
  try {
    await clearRoleMenus(currentRole.value.id)
    menuTreeRef.value?.setCheckedKeys([])
    ElMessage.success('角色授权已清空')
  } catch (error) {
    ElMessage.error(error.message || '清空授权失败')
  }
}

async function republish() {
  try {
    await republishPrivilege()
    ElMessage.success('权限缓存已重新发布')
  } catch (error) {
    ElMessage.error(error.message || '重新发布失败')
  }
}

onMounted(load)
</script>

<template>
  <div class="page">
    <div class="page-head">
      <div>
        <div class="page-eyebrow">系统管理 · 权限体系</div>
        <h1 class="page-title">角色管理</h1>
        <div class="page-subtitle">维护角色信息并为角色分配菜单与权限</div>
      </div>
      <div class="page-actions">
        <el-button :icon="Refresh" :loading="loading" @click="load">刷新</el-button>
        <el-button :icon="Refresh" @click="republish">重新发布权限缓存</el-button>
        <el-button type="primary" :icon="Plus" @click="openCreate">新增角色</el-button>
      </div>
    </div>

    <section class="panel filter-panel">
      <div class="toolbar">
        <el-input
          v-model="filters.roleCode"
          placeholder="角色编码（精确）"
          clearable
          style="width: 190px"
          @keyup.enter="search"
        />
        <el-input
          v-model="filters.roleName"
          placeholder="角色名称（模糊）"
          clearable
          style="width: 190px"
          @keyup.enter="search"
        />
        <el-select v-model="filters.status" placeholder="状态" clearable style="width: 130px">
          <el-option label="启用" :value="1" />
          <el-option label="停用" :value="0" />
        </el-select>
        <el-button type="primary" :icon="Search" @click="search">查询</el-button>
        <el-button :icon="RefreshLeft" @click="resetFilters">重置</el-button>
      </div>
    </section>

    <section class="panel table-panel">
      <el-table :data="rows" v-loading="loading" row-key="id">
        <el-table-column prop="id" label="ID" width="76" />
        <el-table-column prop="roleCode" label="角色编码" min-width="140" show-overflow-tooltip />
        <el-table-column prop="roleName" label="角色名称" min-width="140" show-overflow-tooltip />
        <el-table-column prop="description" label="角色介绍" min-width="200" show-overflow-tooltip>
          <template #default="{ row }">{{ displayValue(row.description) }}</template>
        </el-table-column>
        <el-table-column prop="sort" label="排序" width="76">
          <template #default="{ row }">{{ displayValue(row.sort) }}</template>
        </el-table-column>
        <el-table-column label="状态" width="84">
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'info'" size="small" effect="dark">
              {{ row.status === 1 ? '启用' : '停用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="创建时间" min-width="160">
          <template #default="{ row }">{{ formatDateTime(row.createdAt) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="270" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" :icon="Lock" @click="openMenus(row)">授权</el-button>
            <el-button link type="primary" :icon="Edit" @click="openEdit(row)">编辑</el-button>
            <el-button
              link
              :type="row.status === 1 ? 'warning' : 'success'"
              @click="toggleStatus(row)"
            >
              {{ row.status === 1 ? '停用' : '启用' }}
            </el-button>
            <el-button link type="danger" :icon="Delete" @click="removeRole(row)">删除</el-button>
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

    <el-dialog v-model="dialogVisible" :title="dialogTitle()" width="520px">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="92px">
        <el-form-item label="角色编码" prop="roleCode">
          <el-input v-model="form.roleCode" :disabled="dialogMode === 'edit'" placeholder="例如 ADMIN" />
        </el-form-item>
        <el-form-item label="角色名称" prop="roleName">
          <el-input v-model="form.roleName" placeholder="例如 平台管理员" />
        </el-form-item>
        <el-form-item label="角色介绍">
          <el-input v-model="form.description" type="textarea" :rows="3" placeholder="可选" />
        </el-form-item>
        <el-form-item label="显示顺序">
          <el-input-number v-model="form.sort" :min="0" :max="9999" style="width: 100%" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="dialogSaving" @click="submit">保存</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="menuVisible" title="角色菜单授权" width="620px">
      <p class="dialog-tip">
        正在为角色「{{ currentRole?.roleName }}」分配菜单与权限，勾选后保存生效。
      </p>
      <div v-loading="menuLoading" class="tree-wrap">
        <el-tree
          ref="menuTreeRef"
          :data="menuTree"
          node-key="id"
          show-checkbox
          default-expand-all
          :props="{ label: 'menuName', children: 'children' }"
        >
          <template #default="{ data }">
            <span class="tree-node">
              <span class="tree-name">{{ data.menuName }}</span>
              <span class="tree-type">{{ typeLabel(data.type) }}</span>
              <span v-if="data.permission" class="tree-perm">{{ data.permission }}</span>
            </span>
          </template>
        </el-tree>
        <div v-if="!menuTree.length && !menuLoading" class="panel-empty">暂无菜单数据</div>
      </div>
      <template #footer>
        <el-button type="danger" plain @click="clearMenus">清空授权</el-button>
        <el-button @click="menuVisible = false">取消</el-button>
        <el-button type="primary" :loading="menuSaving" @click="saveMenus">保存授权</el-button>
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

.tree-wrap {
  max-height: 440px;
  overflow: auto;
  border: 1px solid var(--app-border);
  border-radius: 10px;
  padding: 10px;
  background: rgba(255, 255, 255, 0.015);
}

.tree-node {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
}

.tree-type {
  padding: 0 6px;
  border: 1px solid var(--app-border);
  border-radius: 4px;
  color: var(--app-faint);
  font-size: 10px;
  line-height: 17px;
}

.tree-perm {
  color: var(--app-faint);
  font-family: var(--app-mono);
  font-size: 11px;
}
</style>
