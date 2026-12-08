<script setup>
import { onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Close, Delete, Plus, Refresh, RefreshLeft, Search, VideoPlay, View } from '@element-plus/icons-vue'
import * as taskApi from '@/api/task'
import {
  displayValue,
  executionStatusLabel,
  executionStatusType,
  formatDateTime,
  formatDuration,
} from '@/utils/format'

const activeTab = ref('records')
const context = reactive({ service: '', instanceId: '', instanceConfig: '' })

// --- execution records ------------------------------------------------------

const executionLoading = ref(false)
const executions = ref([])
const executionPage = reactive({ current: 1, pageSize: 10, total: 0 })
const executionFilters = reactive({
  taskId: '',
  serviceName: '',
  instanceId: '',
  status: '',
  runRange: [],
  runMs: null,
})

const executionDetailVisible = ref(false)
const executionDetail = ref(null)

function buildExecutionQuery() {
  const query = { current: executionPage.current, pageSize: executionPage.pageSize }
  if (executionFilters.taskId.trim()) query.taskId = executionFilters.taskId.trim()
  if (executionFilters.serviceName.trim()) query.serviceName = executionFilters.serviceName.trim()
  if (executionFilters.instanceId.trim()) query.instanceId = executionFilters.instanceId.trim()
  if (executionFilters.status) query.status = executionFilters.status
  if (Array.isArray(executionFilters.runRange) && executionFilters.runRange.length === 2) {
    query.runStartTime = executionFilters.runRange[0]
    query.runEndTime = executionFilters.runRange[1]
  }
  if (executionFilters.runMs !== null && executionFilters.runMs !== '') {
    query.runMs = executionFilters.runMs
  }
  return query
}

async function loadExecutions() {
  executionLoading.value = true
  try {
    const data = await taskApi.pageExecutions(buildExecutionQuery())
    executions.value = data?.records || []
    executionPage.total = Number(data?.total) || 0
  } catch (error) {
    ElMessage.error(error.message || '加载执行记录失败')
  } finally {
    executionLoading.value = false
  }
}

function searchExecutions() {
  executionPage.current = 1
  loadExecutions()
}

function resetExecutionFilters() {
  Object.assign(executionFilters, {
    taskId: '',
    serviceName: '',
    instanceId: '',
    status: '',
    runRange: [],
    runMs: null,
  })
  executionPage.current = 1
  loadExecutions()
}

async function openExecution(row) {
  try {
    executionDetail.value = await taskApi.getExecution(row.id)
    executionDetailVisible.value = true
  } catch (error) {
    ElMessage.error(error.message || '加载执行详情失败')
  }
}

// --- task tools -------------------------------------------------------------

const taskIdQuery = ref('')
const taskDetail = ref(null)
const taskLoading = ref(false)

const toolLoading = ref(false)
const toolTab = ref('scheduled')
const scheduledTasks = ref([])
const waitingTasks = ref([])
const recentExecutions = ref([])

const runResultVisible = ref(false)
const runResults = ref([])

async function lookupTask() {
  const id = taskIdQuery.value.trim()
  if (!id) {
    ElMessage.warning('请输入任务 ID')
    return
  }
  taskLoading.value = true
  try {
    taskDetail.value = await taskApi.getTask(id)
    ElMessage.success('已获取任务信息')
  } catch (error) {
    taskDetail.value = null
    ElMessage.error(error.message || '未找到该任务')
  } finally {
    taskLoading.value = false
  }
}

function ensureContext(requireInstance = true) {
  if (!context.service.trim()) {
    ElMessage.warning('请先填写服务名称')
    return false
  }
  if (requireInstance && !context.instanceId.trim()) {
    ElMessage.warning('请先填写实例 ID')
    return false
  }
  return true
}

async function loadToolData() {
  if (!ensureContext(toolTab.value !== 'recent')) return
  toolLoading.value = true
  try {
    if (toolTab.value === 'scheduled') {
      scheduledTasks.value =
        (await taskApi.getScheduledTasks(context.service.trim(), context.instanceId.trim())) || []
    } else if (toolTab.value === 'waiting') {
      waitingTasks.value =
        (await taskApi.getWaitingTasks({
          service: context.service.trim(),
          instanceId: context.instanceId.trim(),
        })) || []
    } else {
      recentExecutions.value =
        (await taskApi.getRecentExecutions({
          service: context.service.trim(),
          instanceConfig: context.instanceConfig.trim() || undefined,
        })) || []
    }
  } catch (error) {
    ElMessage.error(error.message || '查询失败')
  } finally {
    toolLoading.value = false
  }
}

async function runTask() {
  if (!taskDetail.value?.id) return
  if (!ensureContext(true)) return
  try {
    await ElMessageBox.confirm(
      `确定立即执行任务「${taskDetail.value.taskName || taskDetail.value.id}」吗？`,
      '执行任务',
      { type: 'warning' }
    )
  } catch {
    return
  }
  try {
    const result =
      (await taskApi.runTask(taskDetail.value.id, {
        service: context.service.trim(),
        instanceId: context.instanceId.trim(),
      })) || []
    runResults.value = Array.isArray(result) ? result : [result]
    runResultVisible.value = true
  } catch (error) {
    ElMessage.error(error.message || '执行任务失败')
  }
}

async function cancelTask() {
  if (!taskDetail.value?.id) return
  if (!ensureContext(false)) return
  try {
    await ElMessageBox.confirm('确定取消该任务吗？', '取消任务', { type: 'warning' })
  } catch {
    return
  }
  try {
    await taskApi.cancelTask({
      taskId: String(taskDetail.value.id),
      service: context.service.trim(),
      instanceConfig: context.instanceConfig.trim(),
    })
    ElMessage.success('任务已取消')
  } catch (error) {
    ElMessage.error(error.message || '取消任务失败')
  }
}

async function removeTask() {
  if (!taskDetail.value?.id) return
  try {
    await ElMessageBox.confirm('删除后不可恢复，确定删除该任务吗？', '删除任务', { type: 'warning' })
  } catch {
    return
  }
  try {
    await taskApi.deleteTask(taskDetail.value.id)
    ElMessage.success('任务已删除')
    taskDetail.value = null
    taskIdQuery.value = ''
    loadExecutions()
  } catch (error) {
    ElMessage.error(error.message || '删除任务失败')
  }
}

// --- add task ---------------------------------------------------------------

const addVisible = ref(false)
const addSaving = ref(false)
const addFormRef = ref()
const addForm = reactive(createEmptyTask())

const addRules = {
  taskName: [{ required: true, message: '请输入任务名称', trigger: 'blur' }],
  handler: [{ required: true, message: '请输入处理器标识', trigger: 'blur' }],
  cronExpression: [{ required: true, message: '请输入 Cron 表达式', trigger: 'blur' }],
}

function createEmptyTask() {
  return {
    taskName: '',
    handler: '',
    cronExpression: '',
    service: '',
    instanceConfig: '',
    priority: 0,
    timeoutSeconds: 60,
    retryCount: 0,
    retryIntervalSeconds: 60,
    concurrentPolicy: '',
    misfirePolicy: '',
    paramsJson: '',
    description: '',
    status: 1,
  }
}

function openAdd() {
  Object.assign(addForm, createEmptyTask(), {
    service: context.service.trim(),
    instanceConfig: context.instanceConfig.trim(),
  })
  addVisible.value = true
}

async function submitAdd() {
  const valid = await addFormRef.value.validate().catch(() => false)
  if (!valid) return
  if (addForm.paramsJson.trim()) {
    try {
      JSON.parse(addForm.paramsJson)
    } catch {
      ElMessage.warning('任务参数必须是合法的 JSON')
      return
    }
  }
  addSaving.value = true
  try {
    await taskApi.addTask({
      ...addForm,
      taskName: addForm.taskName.trim(),
      handler: addForm.handler.trim(),
      cronExpression: addForm.cronExpression.trim(),
      service: addForm.service.trim(),
      instanceConfig: addForm.instanceConfig.trim(),
      taskType: 'BEAN',
      schedulerType: 'DEFAULT',
    })
    ElMessage.success('任务已创建')
    addVisible.value = false
    taskIdQuery.value = ''
  } catch (error) {
    ElMessage.error(error.message || '新增任务失败')
  } finally {
    addSaving.value = false
  }
}

onMounted(loadExecutions)
</script>

<template>
  <div class="page">
    <div class="page-head">
      <div>
        <div class="page-eyebrow">工作区 · 调度中心</div>
        <h1 class="page-title">任务调度</h1>
        <div class="page-subtitle">检索任务执行记录，查询任务定义与调度状态</div>
      </div>
      <div class="page-actions">
        <el-button :icon="Refresh" @click="loadExecutions">刷新记录</el-button>
        <el-button type="primary" :icon="Plus" @click="openAdd">新增任务</el-button>
      </div>
    </div>

    <section class="panel context-panel">
      <div class="context-label">
        <div class="panel-title">服务上下文</div>
        <div class="panel-hint">执行、取消与调度查询都需要服务与实例信息</div>
      </div>
      <div class="toolbar">
        <el-input v-model="context.service" placeholder="service，例如 order-service" style="width: 210px" />
        <el-input v-model="context.instanceId" placeholder="instanceId" style="width: 180px" />
        <el-input v-model="context.instanceConfig" placeholder="instanceConfig（ip:port，可选）" style="width: 230px" />
      </div>
    </section>

    <el-tabs v-model="activeTab" class="page-tabs">
      <el-tab-pane label="执行记录" name="records">
        <section class="panel filter-panel">
          <div class="toolbar">
            <el-input
              v-model="executionFilters.taskId"
              placeholder="任务 ID"
              clearable
              style="width: 150px"
              @keyup.enter="searchExecutions"
            />
            <el-input
              v-model="executionFilters.serviceName"
              placeholder="服务名"
              clearable
              style="width: 160px"
              @keyup.enter="searchExecutions"
            />
            <el-input
              v-model="executionFilters.instanceId"
              placeholder="实例 ID"
              clearable
              style="width: 150px"
              @keyup.enter="searchExecutions"
            />
            <el-select v-model="executionFilters.status" placeholder="状态" clearable style="width: 120px">
              <el-option label="成功" value="SUCCESS" />
              <el-option label="失败" value="ERROR" />
              <el-option label="超时" value="TIMEOUT" />
            </el-select>
            <el-date-picker
              v-model="executionFilters.runRange"
              type="datetimerange"
              value-format="YYYY-MM-DD HH:mm:ss"
              range-separator="至"
              start-placeholder="开始时间"
              end-placeholder="结束时间"
              style="width: 340px"
            />
            <el-input-number
              v-model="executionFilters.runMs"
              :min="0"
              :controls="false"
              placeholder="耗时 ≥ (ms)"
              style="width: 140px"
            />
            <el-button type="primary" :icon="Search" @click="searchExecutions">查询</el-button>
            <el-button :icon="RefreshLeft" @click="resetExecutionFilters">重置</el-button>
          </div>
        </section>

        <section class="panel table-panel">
          <el-table :data="executions" v-loading="executionLoading" row-key="id" @row-click="openExecution">
            <el-table-column prop="taskId" label="任务 ID" min-width="140" show-overflow-tooltip />
            <el-table-column prop="handler" label="处理器" min-width="130" show-overflow-tooltip />
            <el-table-column prop="serviceName" label="服务" min-width="120" show-overflow-tooltip />
            <el-table-column prop="instanceId" label="实例" min-width="120" show-overflow-tooltip />
            <el-table-column prop="triggerType" label="触发" width="86" />
            <el-table-column label="状态" width="84">
              <template #default="{ row }">
                <el-tag :type="executionStatusType(row.status)" size="small" effect="dark">
                  {{ executionStatusLabel(row.status) }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="开始时间" min-width="160">
              <template #default="{ row }">{{ formatDateTime(row.startTime) }}</template>
            </el-table-column>
            <el-table-column label="耗时" width="96">
              <template #default="{ row }">{{ formatDuration(row.durationMsg) }}</template>
            </el-table-column>
            <el-table-column prop="retryCount" label="重试" width="70" />
            <el-table-column label="操作" width="80" fixed="right">
              <template #default="{ row }">
                <el-button link type="primary" :icon="View" @click.stop="openExecution(row)">
                  详情
                </el-button>
              </template>
            </el-table-column>
          </el-table>

          <div class="pager">
            <el-pagination
              v-model:current-page="executionPage.current"
              v-model:page-size="executionPage.pageSize"
              :total="executionPage.total"
              :page-sizes="[10, 20, 50, 100]"
              layout="total, sizes, prev, pager, next"
              background
              @current-change="loadExecutions"
              @size-change="searchExecutions"
            />
          </div>
        </section>
      </el-tab-pane>

      <el-tab-pane label="调度工具" name="tools">
        <div class="tool-grid">
          <section class="panel tool-card">
            <div class="panel-head">
              <div>
                <div class="panel-title">任务定义查询</div>
                <div class="panel-hint">按任务 ID 获取定义并执行操作</div>
              </div>
            </div>
            <div class="tool-body">
              <div class="toolbar">
                <el-input
                  v-model="taskIdQuery"
                  placeholder="请输入任务 ID"
                  clearable
                  style="width: 220px"
                  @keyup.enter="lookupTask"
                />
                <el-button type="primary" :icon="Search" :loading="taskLoading" @click="lookupTask">
                  查询
                </el-button>
              </div>

              <template v-if="taskDetail">
                <el-descriptions :column="2" border size="small" class="task-desc">
                  <el-descriptions-item label="任务 ID">{{ displayValue(taskDetail.id) }}</el-descriptions-item>
                  <el-descriptions-item label="任务名称">{{ displayValue(taskDetail.taskName) }}</el-descriptions-item>
                  <el-descriptions-item label="处理器">{{ displayValue(taskDetail.handler) }}</el-descriptions-item>
                  <el-descriptions-item label="Cron">{{ displayValue(taskDetail.cronExpression) }}</el-descriptions-item>
                  <el-descriptions-item label="服务">{{ displayValue(taskDetail.service) }}</el-descriptions-item>
                  <el-descriptions-item label="实例配置">{{ displayValue(taskDetail.instanceConfig) }}</el-descriptions-item>
                  <el-descriptions-item label="状态">
                    {{ taskDetail.status === 1 ? '启用' : '禁用' }}
                  </el-descriptions-item>
                  <el-descriptions-item label="优先级">{{ displayValue(taskDetail.priority) }}</el-descriptions-item>
                  <el-descriptions-item label="超时(秒)">{{ displayValue(taskDetail.timeoutSeconds) }}</el-descriptions-item>
                  <el-descriptions-item label="重试次数">{{ displayValue(taskDetail.retryCount) }}</el-descriptions-item>
                  <el-descriptions-item label="并发策略">{{ displayValue(taskDetail.concurrentPolicy) }}</el-descriptions-item>
                  <el-descriptions-item label="错过策略">{{ displayValue(taskDetail.misfirePolicy) }}</el-descriptions-item>
                  <el-descriptions-item label="描述" :span="2">{{ displayValue(taskDetail.description) }}</el-descriptions-item>
                  <el-descriptions-item label="参数" :span="2">
                    <span class="mono params">{{ displayValue(taskDetail.paramsJson) }}</span>
                  </el-descriptions-item>
                </el-descriptions>

                <div class="tool-actions">
                  <el-button type="primary" :icon="VideoPlay" @click="runTask">立即执行</el-button>
                  <el-button :icon="Close" @click="cancelTask">取消任务</el-button>
                  <el-button type="danger" plain :icon="Delete" @click="removeTask">删除任务</el-button>
                </div>
              </template>
              <div v-else class="panel-empty">输入任务 ID 查询任务定义</div>
            </div>
          </section>

          <section class="panel tool-card">
            <div class="panel-head">
              <div>
                <div class="panel-title">调度状态查询</div>
                <div class="panel-hint">使用上方服务上下文查询</div>
              </div>
              <el-button size="small" :icon="Refresh" :loading="toolLoading" @click="loadToolData">
                查询
              </el-button>
            </div>
            <div class="tool-body">
              <el-radio-group v-model="toolTab" size="small" class="tool-tabs">
                <el-radio-button value="scheduled">已调度任务</el-radio-button>
                <el-radio-button value="waiting">等待运行</el-radio-button>
                <el-radio-button value="recent">最近 5 分钟</el-radio-button>
              </el-radio-group>

              <el-table
                v-if="toolTab === 'scheduled'"
                :data="scheduledTasks"
                size="small"
                empty-text=""
                v-loading="toolLoading"
              >
                <el-table-column prop="scheduledTaskName" label="Spring 任务名称" min-width="260" show-overflow-tooltip />
                <el-table-column label="可取消" width="90">
                  <template #default="{ row }">{{ row.cancel ? '是' : '否' }}</template>
                </el-table-column>
              </el-table>

              <el-table
                v-else-if="toolTab === 'waiting'"
                :data="waitingTasks"
                size="small"
                empty-text=""
                v-loading="toolLoading"
              >
                <el-table-column prop="taskId" label="任务 ID" min-width="150" show-overflow-tooltip />
                <el-table-column prop="beanName" label="处理器" min-width="150" show-overflow-tooltip />
                <el-table-column prop="taskStatus" label="状态" width="100" />
                <el-table-column prop="triggerType" label="触发" width="90" />
                <el-table-column prop="cron" label="Cron" min-width="140" show-overflow-tooltip />
              </el-table>

              <el-table
                v-else
                :data="recentExecutions"
                size="small"
                empty-text=""
                v-loading="toolLoading"
              >
                <el-table-column prop="taskId" label="任务 ID" min-width="140" show-overflow-tooltip />
                <el-table-column prop="handler" label="处理器" min-width="130" show-overflow-tooltip />
                <el-table-column label="状态" width="84">
                  <template #default="{ row }">
                    <el-tag :type="executionStatusType(row.status)" size="small" effect="dark">
                      {{ executionStatusLabel(row.status) }}
                    </el-tag>
                  </template>
                </el-table-column>
                <el-table-column label="开始时间" min-width="160">
                  <template #default="{ row }">{{ formatDateTime(row.startTime) }}</template>
                </el-table-column>
                <el-table-column label="耗时" width="96">
                  <template #default="{ row }">{{ formatDuration(row.durationMsg) }}</template>
                </el-table-column>
              </el-table>

              <div
                v-if="
                  (toolTab === 'scheduled' && !scheduledTasks.length) ||
                  (toolTab === 'waiting' && !waitingTasks.length) ||
                  (toolTab === 'recent' && !recentExecutions.length)
                "
                class="panel-empty"
              >
                暂无数据，请确认服务上下文后点击查询
              </div>
            </div>
          </section>
        </div>
      </el-tab-pane>
    </el-tabs>

    <el-dialog v-model="addVisible" title="新增任务" width="660px">
      <el-form ref="addFormRef" :model="addForm" :rules="addRules" label-width="108px">
        <el-row :gutter="14">
          <el-col :span="12">
            <el-form-item label="任务名称" prop="taskName">
              <el-input v-model="addForm.taskName" placeholder="任务名称" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="处理器" prop="handler">
              <el-input v-model="addForm.handler" placeholder="Bean 名称或处理器标识" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="Cron" prop="cronExpression">
              <el-input v-model="addForm.cronExpression" placeholder="0 0/5 * * * ?" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="服务">
              <el-input v-model="addForm.service" placeholder="service" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="实例配置">
              <el-input v-model="addForm.instanceConfig" placeholder="ip:port（可选）" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="优先级">
              <el-input-number v-model="addForm.priority" :min="0" :max="999" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="超时(秒)">
              <el-input-number v-model="addForm.timeoutSeconds" :min="0" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="重试次数">
              <el-input-number v-model="addForm.retryCount" :min="0" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="重试间隔">
              <el-input-number v-model="addForm.retryIntervalSeconds" :min="0" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="并发策略">
              <el-input v-model="addForm.concurrentPolicy" placeholder="可选" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="错过策略">
              <el-input v-model="addForm.misfirePolicy" placeholder="可选" />
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label="任务参数">
              <el-input
                v-model="addForm.paramsJson"
                type="textarea"
                :rows="3"
                placeholder='JSON 字符串，例如 {"orderId": 1}'
              />
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label="任务描述">
              <el-input v-model="addForm.description" type="textarea" :rows="2" placeholder="可选" />
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
      <template #footer>
        <el-button @click="addVisible = false">取消</el-button>
        <el-button type="primary" :loading="addSaving" @click="submitAdd">创建任务</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="executionDetailVisible" title="执行详情" width="620px">
      <template v-if="executionDetail">
        <el-descriptions :column="2" border size="small">
          <el-descriptions-item label="任务 ID">{{ displayValue(executionDetail.taskId) }}</el-descriptions-item>
          <el-descriptions-item label="处理器">{{ displayValue(executionDetail.handler) }}</el-descriptions-item>
          <el-descriptions-item label="服务">{{ displayValue(executionDetail.serviceName) }}</el-descriptions-item>
          <el-descriptions-item label="实例">{{ displayValue(executionDetail.instanceId) }}</el-descriptions-item>
          <el-descriptions-item label="触发类型">{{ displayValue(executionDetail.triggerType) }}</el-descriptions-item>
          <el-descriptions-item label="状态">
            <el-tag :type="executionStatusType(executionDetail.status)" size="small">
              {{ executionStatusLabel(executionDetail.status) }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="开始时间">{{ formatDateTime(executionDetail.startTime) }}</el-descriptions-item>
          <el-descriptions-item label="结束时间">{{ formatDateTime(executionDetail.endTime) }}</el-descriptions-item>
          <el-descriptions-item label="耗时">{{ formatDuration(executionDetail.durationMsg) }}</el-descriptions-item>
          <el-descriptions-item label="追踪 ID">{{ displayValue(executionDetail.traceId) }}</el-descriptions-item>
          <el-descriptions-item label="错误码">{{ displayValue(executionDetail.errorCode) }}</el-descriptions-item>
          <el-descriptions-item label="错误信息">{{ displayValue(executionDetail.errorMessage) }}</el-descriptions-item>
        </el-descriptions>
      </template>
      <div v-else class="panel-empty">未获取到详情</div>
    </el-dialog>

    <el-dialog v-model="runResultVisible" title="任务执行结果" width="560px">
      <el-table :data="runResults" size="small">
        <el-table-column prop="taskExecutionStatus" label="状态" width="110" />
        <el-table-column prop="execution" label="执行信息" min-width="180" show-overflow-tooltip />
        <el-table-column prop="runRes" label="结果" min-width="180" show-overflow-tooltip />
      </el-table>
      <div v-if="!runResults.length" class="panel-empty">没有返回执行结果</div>
      <template #footer>
        <el-button type="primary" @click="runResultVisible = false">知道了</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.context-panel {
  display: flex;
  align-items: center;
  gap: 18px;
  flex-wrap: wrap;
  padding: 14px 18px;
  margin-bottom: 14px;
}

.context-label {
  min-width: 220px;
}

.page-tabs {
  --el-tabs-header-height: 42px;
}

.filter-panel {
  padding: 14px 18px;
  margin-bottom: 14px;
}

.tool-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 16px;
}

.tool-body {
  padding: 16px 18px 18px;
}

.task-desc {
  margin: 14px 0;
}

.params {
  word-break: break-all;
}

.tool-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.tool-tabs {
  margin-bottom: 12px;
}

@media (max-width: 1100px) {
  .tool-grid {
    grid-template-columns: 1fr;
  }
}
</style>
