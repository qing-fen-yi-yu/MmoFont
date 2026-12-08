<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Delete, Edit, Plus, Refresh, RefreshLeft, Search, View } from '@element-plus/icons-vue'
import {
  addThreadPool,
  deleteSnapshot,
  deleteSnapshotsByPool,
  deleteThreadPool,
  enableThreadPool,
  getAllSnapshots,
  getSnapshotsByPoolId,
  pageThreadPoolConfigs,
  updateThreadPool,
} from '@/api/threadPool'
import { displayValue, flattenSnapshotMap, formatDateTime } from '@/utils/format'

const REJECTED_POLICIES = [
  'AbortPolicy',
  'CallerRunsPolicy',
  'DiscardPolicy',
  'DiscardOldestPolicy',
]

const loading = ref(false)
const rows = ref([])
const page = reactive({ current: 1, pageSize: 10, total: 0 })
const filters = reactive({ poolName: '', serviceName: '', enabled: '' })

const dialogVisible = ref(false)
const dialogMode = ref('create')
const saving = ref(false)
const formRef = ref()
const form = reactive(createEmptyForm())

const deleteVisible = ref(false)
const deleteTarget = ref(null)
const deleteWithSnapshot = ref(false)
const deleting = ref(false)

const drawerVisible = ref(false)
const drawerLoading = ref(false)
const activePool = ref(null)
const liveSnapshots = ref([])
const configHistory = ref([])
const drawerTab = ref('live')

const dialogTitle = computed(() => (dialogMode.value === 'create' ? '新增线程池' : '编辑线程池'))

const rules = {
  poolName: [{ required: true, message: '请输入线程池名称', trigger: 'blur' }],
  serviceName: [{ required: true, message: '请输入所属服务', trigger: 'blur' }],
  corePoolSize: [{ required: true, message: '请输入核心线程数', trigger: 'blur' }],
  maxPoolSize: [{ required: true, message: '请输入最大线程数', trigger: 'blur' }],
  queueCapacity: [{ required: true, message: '请输入队列容量', trigger: 'blur' }],
}

function createEmptyForm() {
  return {
    id: null,
    poolName: '',
    serviceName: '',
    instanceConfig: '',
    corePoolSize: 4,
    maxPoolSize: 16,
    queueCapacity: 200,
    keepAliveSeconds: 60,
    allowCoreThreadTimeout: 0,
    rejectedPolicy: 'CallerRunsPolicy',
    executorType: 'DYNAMIC',
    description: '',
  }
}

function buildQuery() {
  const query = { current: page.current, pageSize: page.pageSize }
  if (filters.poolName.trim()) query.poolName = filters.poolName.trim()
  if (filters.serviceName.trim()) query.serviceName = filters.serviceName.trim()
  if (filters.enabled !== '' && filters.enabled !== null) query.enabled = filters.enabled
  return query
}

async function load() {
  loading.value = true
  try {
    const data = await pageThreadPoolConfigs(buildQuery())
    rows.value = data?.records || []
    page.total = Number(data?.total) || 0
  } catch (error) {
    ElMessage.error(error.message || '加载线程池配置失败')
  } finally {
    loading.value = false
  }
}

function search() {
  page.current = 1
  load()
}

function resetFilters() {
  filters.poolName = ''
  filters.serviceName = ''
  filters.enabled = ''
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
  Object.assign(form, createEmptyForm(), {
    id: row.id,
    poolName: row.poolName || '',
    serviceName: row.serviceName || '',
    instanceConfig: row.instanceConfig || '',
    corePoolSize: row.corePoolSize ?? 4,
    maxPoolSize: row.maxPoolSize ?? 16,
    queueCapacity: row.queueCapacity ?? 200,
    keepAliveSeconds: row.keepAliveSeconds ?? 60,
    allowCoreThreadTimeout: row.allowCoreThreadTimeout ?? 0,
    rejectedPolicy: row.rejectedPolicy || 'CallerRunsPolicy',
    executorType: row.executorType || 'DYNAMIC',
    description: row.description || '',
  })
  dialogVisible.value = true
}

async function submit() {
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return
  if (Number(form.maxPoolSize) < Number(form.corePoolSize)) {
    ElMessage.warning('最大线程数不能小于核心线程数')
    return
  }

  saving.value = true
  const payload = {
    poolName: form.poolName.trim(),
    serviceName: form.serviceName.trim(),
    instanceConfig: form.instanceConfig.trim(),
    corePoolSize: form.corePoolSize,
    maxPoolSize: form.maxPoolSize,
    queueCapacity: form.queueCapacity,
    keepAliveSeconds: form.keepAliveSeconds,
    allowCoreThreadTimeout: form.allowCoreThreadTimeout ? 1 : 0,
    rejectedPolicy: form.rejectedPolicy,
    executorType: form.executorType,
    description: form.description,
  }
  try {
    if (dialogMode.value === 'create') {
      await addThreadPool(payload)
      ElMessage.success('线程池已创建')
    } else {
      await updateThreadPool({ ...payload, id: form.id })
      ElMessage.success('线程池配置已更新')
    }
    dialogVisible.value = false
    await load()
  } catch (error) {
    ElMessage.error(error.message || '保存失败')
  } finally {
    saving.value = false
  }
}

async function enable(row) {
  try {
    await ElMessageBox.confirm(`确定启用线程池「${row.poolName}」吗？`, '启用线程池', {
      type: 'warning',
    })
  } catch {
    return
  }
  try {
    await enableThreadPool(row.id)
    ElMessage.success('线程池已启用')
    load()
  } catch (error) {
    ElMessage.error(error.message || '启用失败')
  }
}

function openDelete(row) {
  deleteTarget.value = row
  deleteWithSnapshot.value = false
  deleteVisible.value = true
}

async function confirmDelete() {
  if (!deleteTarget.value) return
  deleting.value = true
  try {
    await deleteThreadPool(deleteTarget.value.id, deleteWithSnapshot.value)
    ElMessage.success('线程池已删除')
    deleteVisible.value = false
    await load()
  } catch (error) {
    ElMessage.error(error.message || '删除失败')
  } finally {
    deleting.value = false
  }
}

async function openDrawer(row) {
  activePool.value = row
  drawerTab.value = 'live'
  drawerVisible.value = true
  await loadDrawer()
}

async function loadDrawer() {
  if (!activePool.value) return
  drawerLoading.value = true
  try {
    const [allMap, history] = await Promise.all([
      getAllSnapshots().catch(() => ({})),
      getSnapshotsByPoolId(activePool.value.id).catch(() => []),
    ])
    const all = flattenSnapshotMap(allMap)
    liveSnapshots.value = all.filter(
      (item) =>
        (item.name && item.name === activePool.value.poolName) ||
        (item.service && item.service === activePool.value.serviceName)
    )
    configHistory.value = Array.isArray(history) ? history : []
  } finally {
    drawerLoading.value = false
  }
}

async function removeSnapshot(row) {
  try {
    await ElMessageBox.confirm(`确定删除版本 ${row.version} 的快照吗？`, '删除快照', {
      type: 'warning',
    })
  } catch {
    return
  }
  try {
    await deleteSnapshot(row.id)
    ElMessage.success('快照已删除')
    loadDrawer()
  } catch (error) {
    ElMessage.error(error.message || '删除快照失败')
  }
}

async function removeAllSnapshots() {
  if (!activePool.value) return
  try {
    await ElMessageBox.confirm('将删除该线程池的全部配置快照，是否继续？', '删除全部快照', {
      type: 'warning',
    })
  } catch {
    return
  }
  try {
    await deleteSnapshotsByPool(activePool.value.id)
    ElMessage.success('快照已全部删除')
    loadDrawer()
  } catch (error) {
    ElMessage.error(error.message || '删除快照失败')
  }
}

onMounted(load)
</script>

<template>
  <div class="page">
    <div class="page-head">
      <div>
        <div class="page-eyebrow">工作区 · 运行资源</div>
        <h1 class="page-title">线程池</h1>
        <div class="page-subtitle">管理持久化线程池配置，并查看实时快照与配置版本</div>
      </div>
      <div class="page-actions">
        <el-button :icon="Refresh" :loading="loading" @click="load">刷新</el-button>
        <el-button type="primary" :icon="Plus" @click="openCreate">新增线程池</el-button>
      </div>
    </div>

    <section class="panel filter-panel">
      <div class="toolbar">
        <el-input
          v-model="filters.poolName"
          placeholder="线程池名称"
          clearable
          style="width: 190px"
          @keyup.enter="search"
        />
        <el-input
          v-model="filters.serviceName"
          placeholder="服务名称"
          clearable
          style="width: 190px"
          @keyup.enter="search"
        />
        <el-select v-model="filters.enabled" placeholder="状态" clearable style="width: 130px">
          <el-option label="启用" :value="1" />
          <el-option label="停用" :value="0" />
        </el-select>
        <el-button type="primary" :icon="Search" @click="search">查询</el-button>
        <el-button :icon="RefreshLeft" @click="resetFilters">重置</el-button>
      </div>
    </section>

    <section class="panel table-panel">
      <el-table :data="rows" v-loading="loading" row-key="id">
        <el-table-column prop="poolName" label="线程池" min-width="170" show-overflow-tooltip />
        <el-table-column prop="serviceName" label="服务" min-width="140" show-overflow-tooltip />
        <el-table-column prop="instanceConfig" label="实例" min-width="150" show-overflow-tooltip>
          <template #default="{ row }">{{ displayValue(row.instanceConfig, '服务级配置') }}</template>
        </el-table-column>
        <el-table-column label="核心 / 最大" width="118">
          <template #default="{ row }">
            <span class="mono">{{ displayValue(row.corePoolSize) }} / {{ displayValue(row.maxPoolSize) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="队列容量" width="96">
          <template #default="{ row }">{{ displayValue(row.queueCapacity) }}</template>
        </el-table-column>
        <el-table-column prop="rejectedPolicy" label="拒绝策略" min-width="140" show-overflow-tooltip />
        <el-table-column prop="executorType" label="执行器" width="110">
          <template #default="{ row }">{{ displayValue(row.executorType) }}</template>
        </el-table-column>
        <el-table-column label="状态" width="84">
          <template #default="{ row }">
            <el-tag :type="row.enabled === 1 ? 'success' : 'info'" size="small" effect="dark">
              {{ row.enabled === 1 ? '启用' : '停用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="更新时间" min-width="160">
          <template #default="{ row }">{{ formatDateTime(row.updatedAt || row.createdAt) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="260" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" :icon="View" @click="openDrawer(row)">详情</el-button>
            <el-button link type="primary" :icon="Edit" @click="openEdit(row)">编辑</el-button>
            <el-button
              v-if="row.enabled !== 1"
              link
              type="success"
              @click="enable(row)"
            >
              启用
            </el-button>
            <el-button link type="danger" :icon="Delete" @click="openDelete(row)">删除</el-button>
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

    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="620px">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="118px">
        <el-row :gutter="14">
          <el-col :span="12">
            <el-form-item label="线程池名称" prop="poolName">
              <el-input v-model="form.poolName" placeholder="例如 order-executor" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="所属服务" prop="serviceName">
              <el-input v-model="form.serviceName" placeholder="例如 order-service" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="实例配置">
              <el-input v-model="form.instanceConfig" placeholder="ip:port，留空表示服务级" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="执行器类型">
              <el-select v-model="form.executorType" style="width: 100%">
                <el-option label="DYNAMIC" value="DYNAMIC" />
                <el-option label="DEFAULT" value="DEFAULT" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="核心线程数" prop="corePoolSize">
              <el-input-number v-model="form.corePoolSize" :min="1" :max="10000" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="最大线程数" prop="maxPoolSize">
              <el-input-number v-model="form.maxPoolSize" :min="1" :max="10000" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="队列容量" prop="queueCapacity">
              <el-input-number v-model="form.queueCapacity" :min="0" :max="1000000" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="存活时间">
              <el-input-number
                v-model="form.keepAliveSeconds"
                :min="0"
                :max="86400"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="核心线程超时">
              <el-switch
                v-model="form.allowCoreThreadTimeout"
                :active-value="1"
                :inactive-value="0"
              />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="拒绝策略">
              <el-select v-model="form.rejectedPolicy" style="width: 100%">
                <el-option v-for="item in REJECTED_POLICIES" :key="item" :label="item" :value="item" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label="配置说明">
              <el-input v-model="form.description" type="textarea" :rows="2" placeholder="可选" />
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="submit">保存</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="deleteVisible" title="删除线程池" width="420px">
      <p class="delete-text">
        确定删除线程池「{{ deleteTarget?.poolName }}」吗？该操作不可撤销。
      </p>
      <el-checkbox v-model="deleteWithSnapshot">同时删除该线程池的全部配置快照</el-checkbox>
      <template #footer>
        <el-button @click="deleteVisible = false">取消</el-button>
        <el-button type="danger" :loading="deleting" @click="confirmDelete">删除</el-button>
      </template>
    </el-dialog>

    <el-drawer v-model="drawerVisible" size="820px" :title="`线程池详情 · ${activePool?.poolName || ''}`">
      <div v-loading="drawerLoading" class="drawer-body">
        <el-descriptions :column="3" border size="small" class="drawer-desc">
          <el-descriptions-item label="服务">{{ displayValue(activePool?.serviceName) }}</el-descriptions-item>
          <el-descriptions-item label="实例">
            {{ displayValue(activePool?.instanceConfig, '服务级配置') }}
          </el-descriptions-item>
          <el-descriptions-item label="状态">
            {{ activePool?.enabled === 1 ? '启用' : '停用' }}
          </el-descriptions-item>
          <el-descriptions-item label="核心 / 最大">
            {{ displayValue(activePool?.corePoolSize) }} / {{ displayValue(activePool?.maxPoolSize) }}
          </el-descriptions-item>
          <el-descriptions-item label="队列容量">
            {{ displayValue(activePool?.queueCapacity) }}
          </el-descriptions-item>
          <el-descriptions-item label="拒绝策略">
            {{ displayValue(activePool?.rejectedPolicy) }}
          </el-descriptions-item>
        </el-descriptions>

        <el-tabs v-model="drawerTab">
          <el-tab-pane label="实时快照" name="live">
            <div class="tab-toolbar">
              <span class="text-faint">匹配当前线程池名称或服务的实时上报数据</span>
              <el-button size="small" :icon="Refresh" @click="loadDrawer">刷新</el-button>
            </div>
            <el-table :data="liveSnapshots" size="small" empty-text="">
              <el-table-column prop="threadName" label="线程" min-width="170" show-overflow-tooltip />
              <el-table-column prop="service" label="服务" min-width="120" show-overflow-tooltip />
              <el-table-column label="活跃 / 最大" width="120">
                <template #default="{ row }">
                  <span class="mono">{{ displayValue(row.activeCount) }} / {{ displayValue(row.maxSize) }}</span>
                </template>
              </el-table-column>
              <el-table-column label="队列" width="90">
                <template #default="{ row }">{{ displayValue(row.queueSize) }}</template>
              </el-table-column>
              <el-table-column label="已完成" width="90">
                <template #default="{ row }">{{ displayValue(row.completedTasks) }}</template>
              </el-table-column>
              <el-table-column label="拒绝" width="80">
                <template #default="{ row }">
                  {{ Number(row.rejectedTasks) > 0 ? row.rejectedTasks : '-' }}
                </template>
              </el-table-column>
            </el-table>
            <div v-if="!liveSnapshots.length" class="panel-empty">暂无实时快照</div>
          </el-tab-pane>

          <el-tab-pane label="配置版本" name="history">
            <div class="tab-toolbar">
              <span class="text-faint">共 {{ configHistory.length }} 个快照版本</span>
              <el-button
                size="small"
                type="danger"
                plain
                :disabled="!configHistory.length"
                @click="removeAllSnapshots"
              >
                删除全部快照
              </el-button>
            </div>
            <el-table :data="configHistory" size="small" empty-text="">
              <el-table-column prop="version" label="版本" width="76" />
              <el-table-column prop="changeType" label="变更类型" min-width="110" show-overflow-tooltip />
              <el-table-column label="核心 / 最大" width="118">
                <template #default="{ row }">
                  {{ displayValue(row.corePoolSize) }} / {{ displayValue(row.maxPoolSize) }}
                </template>
              </el-table-column>
              <el-table-column label="队列" width="80">
                <template #default="{ row }">{{ displayValue(row.queueCapacity) }}</template>
              </el-table-column>
              <el-table-column prop="rejectedPolicy" label="拒绝策略" min-width="130" show-overflow-tooltip />
              <el-table-column label="变更时间" min-width="160">
                <template #default="{ row }">{{ formatDateTime(row.changedAt) }}</template>
              </el-table-column>
              <el-table-column label="操作" width="80">
                <template #default="{ row }">
                  <el-button link type="danger" @click="removeSnapshot(row)">删除</el-button>
                </template>
              </el-table-column>
            </el-table>
            <div v-if="!configHistory.length" class="panel-empty">暂无配置快照</div>
          </el-tab-pane>
        </el-tabs>
      </div>
    </el-drawer>
  </div>
</template>

<style scoped>
.filter-panel {
  padding: 14px 18px;
  margin-bottom: 14px;
}

.delete-text {
  margin: 0 0 12px;
  color: var(--app-muted);
  line-height: 1.7;
}

.drawer-body {
  min-height: 220px;
}

.drawer-desc {
  margin-bottom: 18px;
}

.tab-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
  font-size: 12px;
}
</style>
