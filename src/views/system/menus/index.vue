<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Delete, Refresh, RefreshLeft, Search } from '@element-plus/icons-vue'
import { deleteMenus, pageMenus } from '@/api/menu'
import { displayValue, formatDateTime } from '@/utils/format'

const loading = ref(false)
const flatRows = ref([])
const treeData = ref([])
const total = ref(0)
const selection = ref([])
const filters = reactive({ type: '', status: '', visible: '' })

const selectedCount = computed(() => selection.value.length)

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

function buildQuery() {
  const query = { current: 1, pageSize: 1000 }
  if (filters.type) query.type = filters.type
  if (filters.status !== '' && filters.status !== null) query.status = filters.status
  if (filters.visible !== '' && filters.visible !== null) query.visible = filters.visible
  return query
}

async function load() {
  loading.value = true
  try {
    const data = await pageMenus(buildQuery())
    flatRows.value = data?.records || []
    treeData.value = buildTree(flatRows.value)
    total.value = Number(data?.total) || flatRows.value.length
  } catch (error) {
    ElMessage.error(error.message || '加载菜单失败')
  } finally {
    loading.value = false
  }
}

function search() {
  load()
}

function handleSelectionChange(rows) {
  selection.value = rows
}

function resetFilters() {
  Object.assign(filters, { type: '', status: '', visible: '' })
  load()
}

async function removeIds(ids) {
  try {
    await ElMessageBox.confirm(`确定删除选中的 ${ids.length} 项菜单/权限吗？`, '删除菜单', {
      type: 'warning',
    })
  } catch {
    return
  }
  try {
    await deleteMenus(ids)
    ElMessage.success('删除成功')
    selection.value = []
    load()
  } catch (error) {
    ElMessage.error(error.message || '删除菜单失败')
  }
}

function removeSelected() {
  if (selection.value.length) {
    removeIds(selection.value.map((item) => item.id))
  }
}

function removeOne(row) {
  removeIds([row.id])
}

function typeLabel(type) {
  return { D: '目录', M: '菜单', B: '按钮' }[type] || type || '-'
}

function typeTag(type) {
  return { D: 'warning', M: 'primary', B: 'info' }[type] || 'info'
}

onMounted(load)
</script>

<template>
  <div class="page">
    <div class="page-head">
      <div>
        <div class="page-eyebrow">系统管理 · 权限体系</div>
        <h1 class="page-title">菜单管理</h1>
        <div class="page-subtitle">查看系统中的目录、菜单与按钮权限</div>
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
          删除选中{{ selectedCount ? `（${selectedCount}）` : '' }}
        </el-button>
      </div>
    </div>

    <el-alert
      class="api-note"
      type="info"
      :closable="false"
      show-icon
      title="当前接口文档中「新增/修改菜单」的请求体为 ID 数组，无法提交完整菜单表单；本页提供查询与删除能力，新增与编辑请由后端管理接口补充。"
    />

    <section class="panel filter-panel">
      <div class="toolbar">
        <el-select v-model="filters.type" placeholder="类型" clearable style="width: 130px">
          <el-option label="目录" value="D" />
          <el-option label="菜单" value="M" />
          <el-option label="按钮" value="B" />
        </el-select>
        <el-select v-model="filters.status" placeholder="状态" clearable style="width: 130px">
          <el-option label="启用" :value="1" />
          <el-option label="停用" :value="0" />
        </el-select>
        <el-select v-model="filters.visible" placeholder="可见性" clearable style="width: 130px">
          <el-option label="显示" :value="1" />
          <el-option label="隐藏" :value="0" />
        </el-select>
        <el-button type="primary" :icon="Search" @click="search">查询</el-button>
        <el-button :icon="RefreshLeft" @click="resetFilters">重置</el-button>
        <span class="text-faint count">共 {{ total }} 项</span>
      </div>
    </section>

    <section class="panel table-panel">
      <el-table
        :data="treeData"
        v-loading="loading"
        row-key="id"
        default-expand-all
        :tree-props="{ children: 'children' }"
        @selection-change="handleSelectionChange"
      >
        <el-table-column type="selection" width="46" />
        <el-table-column prop="menuName" label="名称" min-width="200" show-overflow-tooltip />
        <el-table-column label="类型" width="90">
          <template #default="{ row }">
            <el-tag :type="typeTag(row.type)" size="small" effect="dark">
              {{ typeLabel(row.type) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="path" label="路由 / 资源路径" min-width="170" show-overflow-tooltip>
          <template #default="{ row }">{{ displayValue(row.path) }}</template>
        </el-table-column>
        <el-table-column prop="component" label="组件" min-width="160" show-overflow-tooltip>
          <template #default="{ row }">{{ displayValue(row.component) }}</template>
        </el-table-column>
        <el-table-column prop="permission" label="权限标识" min-width="170" show-overflow-tooltip>
          <template #default="{ row }">
            <span class="mono">{{ displayValue(row.permission) }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="icon" label="图标" width="100">
          <template #default="{ row }">{{ displayValue(row.icon) }}</template>
        </el-table-column>
        <el-table-column prop="sort" label="排序" width="72" />
        <el-table-column label="可见" width="72">
          <template #default="{ row }">{{ row.visible === 1 ? '显示' : '隐藏' }}</template>
        </el-table-column>
        <el-table-column label="状态" width="78">
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'info'" size="small" effect="dark">
              {{ row.status === 1 ? '启用' : '停用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="更新时间" min-width="160">
          <template #default="{ row }">{{ formatDateTime(row.updatedAt || row.createdAt) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="80" fixed="right">
          <template #default="{ row }">
            <el-button link type="danger" :icon="Delete" @click="removeOne(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </section>
  </div>
</template>

<style scoped>
.api-note {
  margin-bottom: 14px;
}

.filter-panel {
  padding: 14px 18px;
  margin-bottom: 14px;
}

.count {
  margin-left: auto;
  font-size: 12px;
}
</style>
