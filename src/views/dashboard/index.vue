<script setup>
import { computed, onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { CircleCheck, Connection, Cpu, Refresh, Tickets, Warning } from '@element-plus/icons-vue'
import { getAllSnapshots, pageThreadPoolConfigs } from '@/api/threadPool'
import { getExecution, pageExecutions } from '@/api/task'
import {
  displayValue,
  executionStatusLabel,
  executionStatusType,
  flattenSnapshotMap,
  formatDateTime,
  formatDuration,
} from '@/utils/format'

const loading = ref(false)
const snapshots = ref([])
const configTotal = ref(0)
const executions = ref([])

const executionVisible = ref(false)
const executionDetail = ref(null)

const metrics = computed(() => {
  const list = snapshots.value
  const sum = (key, onlyPositive = false) =>
    list.reduce((total, item) => {
      const value = Number(item[key]) || 0
      return total + (onlyPositive ? Math.max(value, 0) : value)
    }, 0)

  return {
    pools: list.length,
    services: new Set(list.map((item) => item.service).filter(Boolean)).size,
    active: sum('activeCount'),
    queue: sum('queueSize'),
    completed: sum('completedTasks'),
    rejected: sum('rejectedTasks', true),
  }
})

const serviceStats = computed(() => {
  const map = new Map()
  for (const item of snapshots.value) {
    const service = item.service || '未知服务'
    if (!map.has(service)) {
      map.set(service, { service, pools: 0, active: 0, max: 0, queue: 0, completed: 0 })
    }
    const stat = map.get(service)
    stat.pools += 1
    stat.active += Number(item.activeCount) || 0
    stat.max += Number(item.maxSize) || 0
    stat.queue += Number(item.queueSize) || 0
    stat.completed += Number(item.completedTasks) || 0
  }
  const list = [...map.values()].sort((a, b) => b.active - a.active)
  const peak = Math.max(...list.map((item) => item.active), 1)
  return list.map((item) => ({ ...item, ratio: Math.round((item.active / peak) * 100) }))
})

const todayLabel = new Intl.DateTimeFormat('zh-CN', {
  month: 'long',
  day: 'numeric',
  weekday: 'long',
}).format(new Date())

async function load() {
  loading.value = true
  try {
    const [snapshotMap, configPage, executionPage] = await Promise.all([
      getAllSnapshots().catch(() => ({})),
      pageThreadPoolConfigs({ current: 1, pageSize: 1 }).catch(() => ({ total: 0 })),
      pageExecutions({ current: 1, pageSize: 6 }).catch(() => ({ records: [] })),
    ])
    snapshots.value = flattenSnapshotMap(snapshotMap)
    configTotal.value = Number(configPage?.total) || 0
    executions.value = executionPage?.records || []
  } catch (error) {
    ElMessage.error(error.message || '加载运行数据失败')
  } finally {
    loading.value = false
  }
}

async function openExecution(row) {
  try {
    executionDetail.value = await getExecution(row.id)
    executionVisible.value = true
  } catch (error) {
    ElMessage.error(error.message || '加载执行详情失败')
  }
}

onMounted(load)
</script>

<template>
  <div class="page">
    <div class="page-head">
      <div>
        <div class="page-eyebrow">{{ todayLabel }} · 开发环境</div>
        <h1 class="page-title">运行总览</h1>
        <div class="page-subtitle">查看线程池、任务与服务的实时运行状态</div>
      </div>
      <div class="page-actions">
        <el-button :icon="Refresh" :loading="loading" @click="load">刷新数据</el-button>
      </div>
    </div>

    <section class="metric-grid" v-loading="loading">
      <article class="panel metric-card">
        <div class="metric-icon blue"><el-icon><Cpu /></el-icon></div>
        <div class="metric-body">
          <div class="metric-label">线程池配置</div>
          <div class="metric-value">{{ configTotal }}</div>
          <div class="metric-note">实时快照 {{ metrics.pools }} 个</div>
        </div>
      </article>

      <article class="panel metric-card">
        <div class="metric-icon green"><el-icon><Connection /></el-icon></div>
        <div class="metric-body">
          <div class="metric-label">在线服务</div>
          <div class="metric-value">{{ metrics.services }}</div>
          <div class="metric-note">已上报线程池快照</div>
        </div>
      </article>

      <article class="panel metric-card">
        <div class="metric-icon blue"><el-icon><Tickets /></el-icon></div>
        <div class="metric-body">
          <div class="metric-label">活跃线程</div>
          <div class="metric-value">{{ metrics.active }}</div>
          <div class="metric-note">当前正在执行任务</div>
        </div>
      </article>

      <article class="panel metric-card">
        <div class="metric-icon orange"><el-icon><Warning /></el-icon></div>
        <div class="metric-body">
          <div class="metric-label">队列积压</div>
          <div class="metric-value">{{ metrics.queue }}</div>
          <div class="metric-note">等待中的任务数</div>
        </div>
      </article>

      <article class="panel metric-card">
        <div class="metric-icon green"><el-icon><CircleCheck /></el-icon></div>
        <div class="metric-body">
          <div class="metric-label">累计完成任务</div>
          <div class="metric-value">{{ metrics.completed }}</div>
          <div class="metric-note">所有线程池合计</div>
        </div>
      </article>

      <article class="panel metric-card">
        <div class="metric-icon red"><el-icon><Warning /></el-icon></div>
        <div class="metric-body">
          <div class="metric-label">拒绝任务</div>
          <div class="metric-value">{{ metrics.rejected }}</div>
          <div class="metric-note">未暴露统计时不计入</div>
        </div>
      </article>
    </section>

    <section class="content-grid">
      <div class="panel">
        <div class="panel-head">
          <div>
            <div class="panel-title">服务活跃线程</div>
            <div class="panel-hint">按服务聚合当前活跃线程数</div>
          </div>
        </div>
        <div class="service-list">
          <div v-for="item in serviceStats" :key="item.service" class="service-row">
            <div class="service-meta">
              <span class="service-name">{{ item.service }}</span>
              <span class="text-faint">{{ item.pools }} 个池 · {{ item.active }} 活跃</span>
            </div>
            <div class="bar-track">
              <div class="bar-fill" :style="{ width: `${Math.max(item.ratio, 3)}%` }"></div>
            </div>
          </div>
          <div v-if="!serviceStats.length" class="panel-empty">暂无线程池快照数据</div>
        </div>
      </div>

      <div class="panel table-panel">
        <div class="panel-head">
          <div>
            <div class="panel-title">最近任务执行</div>
            <div class="panel-hint">最新 {{ executions.length }} 条执行记录</div>
          </div>
        </div>
        <el-table :data="executions" size="small" @row-click="openExecution">
          <el-table-column prop="handler" label="处理器" min-width="130" show-overflow-tooltip />
          <el-table-column prop="serviceName" label="服务" min-width="110" show-overflow-tooltip />
          <el-table-column label="状态" width="82">
            <template #default="{ row }">
              <el-tag :type="executionStatusType(row.status)" size="small" effect="dark">
                {{ executionStatusLabel(row.status) }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="耗时" width="92">
            <template #default="{ row }">{{ formatDuration(row.durationMsg) }}</template>
          </el-table-column>
          <el-table-column label="开始时间" min-width="150">
            <template #default="{ row }">{{ formatDateTime(row.startTime) }}</template>
          </el-table-column>
        </el-table>
      </div>
    </section>

    <section class="panel table-panel snapshot-panel">
      <div class="panel-head">
        <div>
          <div class="panel-title">线程池状态</div>
          <div class="panel-hint">来自各服务上报的实时快照</div>
        </div>
      </div>
      <el-table :data="snapshots" size="small" v-loading="loading">
        <el-table-column prop="name" label="线程池" min-width="150" show-overflow-tooltip />
        <el-table-column prop="service" label="服务" min-width="120" show-overflow-tooltip />
        <el-table-column label="活跃 / 最大线程" width="140">
          <template #default="{ row }">
            <span class="mono">{{ displayValue(row.activeCount) }} / {{ displayValue(row.maxSize) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="核心线程" width="96">
          <template #default="{ row }">{{ displayValue(row.coreSize) }}</template>
        </el-table-column>
        <el-table-column label="队列使用" width="120">
          <template #default="{ row }">
            {{ displayValue(row.queueSize) }} / {{ displayValue(row.remainingCapacity) }}
          </template>
        </el-table-column>
        <el-table-column label="已完成" width="96">
          <template #default="{ row }">{{ displayValue(row.completedTasks) }}</template>
        </el-table-column>
        <el-table-column label="拒绝" width="82">
          <template #default="{ row }">
            {{ Number(row.rejectedTasks) > 0 ? row.rejectedTasks : '-' }}
          </template>
        </el-table-column>
      </el-table>
    </section>

    <el-dialog v-model="executionVisible" title="执行详情" width="620px">
      <template v-if="executionDetail">
        <el-descriptions :column="2" border size="small">
          <el-descriptions-item label="任务 ID">{{ executionDetail.taskId || '-' }}</el-descriptions-item>
          <el-descriptions-item label="处理器">{{ executionDetail.handler || '-' }}</el-descriptions-item>
          <el-descriptions-item label="服务">{{ executionDetail.serviceName || '-' }}</el-descriptions-item>
          <el-descriptions-item label="实例">{{ executionDetail.instanceId || '-' }}</el-descriptions-item>
          <el-descriptions-item label="触发类型">{{ executionDetail.triggerType || '-' }}</el-descriptions-item>
          <el-descriptions-item label="状态">
            <el-tag :type="executionStatusType(executionDetail.status)" size="small">
              {{ executionStatusLabel(executionDetail.status) }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="开始时间">
            {{ formatDateTime(executionDetail.startTime) }}
          </el-descriptions-item>
          <el-descriptions-item label="结束时间">
            {{ formatDateTime(executionDetail.endTime) }}
          </el-descriptions-item>
          <el-descriptions-item label="耗时">
            {{ formatDuration(executionDetail.durationMsg) }}
          </el-descriptions-item>
          <el-descriptions-item label="追踪 ID">{{ executionDetail.traceId || '-' }}</el-descriptions-item>
          <el-descriptions-item label="错误码">{{ displayValue(executionDetail.errorCode) }}</el-descriptions-item>
          <el-descriptions-item label="错误信息">
            {{ executionDetail.errorMessage || '-' }}
          </el-descriptions-item>
        </el-descriptions>
      </template>
      <div v-else class="panel-empty">未获取到详情</div>
    </el-dialog>
  </div>
</template>

<style scoped>
.metric-grid {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 16px;
}

.metric-card {
  display: flex;
  gap: 12px;
  padding: 16px;
  align-items: flex-start;
}

.metric-icon {
  width: 34px;
  height: 34px;
  flex: none;
  display: grid;
  place-items: center;
  border-radius: 9px;
  font-size: 17px;
}

.metric-icon.blue {
  color: #72b7ff;
  background: rgba(10, 132, 255, 0.14);
}

.metric-icon.green {
  color: #6ee787;
  background: rgba(48, 209, 88, 0.12);
}

.metric-icon.orange {
  color: #ffbd5c;
  background: rgba(255, 159, 10, 0.13);
}

.metric-icon.red {
  color: #ff8178;
  background: rgba(255, 69, 58, 0.13);
}

.metric-label {
  color: var(--app-muted);
  font-size: 12px;
}

.metric-value {
  margin: 4px 0 2px;
  font-size: 24px;
  font-weight: 600;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
}

.metric-note {
  color: var(--app-faint);
  font-size: 11px;
}

.content-grid {
  display: grid;
  grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
  gap: 16px;
  margin-bottom: 16px;
}

.service-list {
  padding: 8px 18px 18px;
  display: grid;
  gap: 16px;
}

.service-row {
  padding-top: 8px;
}

.service-meta {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 12px;
  margin-bottom: 7px;
  font-size: 12px;
}

.service-name {
  font-weight: 500;
}

.bar-track {
  height: 6px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.06);
  overflow: hidden;
}

.bar-fill {
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, #0a84ff, #64b5ff);
  transition: width 0.4s ease;
}

.snapshot-panel {
  margin-bottom: 16px;
}

@media (max-width: 1280px) {
  .metric-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 900px) {
  .content-grid {
    grid-template-columns: 1fr;
  }

  .metric-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
