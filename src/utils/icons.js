import {
  Bell,
  Cpu,
  DataLine,
  Files,
  Grid,
  Histogram,
  List,
  Menu,
  Monitor,
  Odometer,
  Operation,
  Setting,
  Tickets,
  Timer,
  User,
  UserFilled,
} from '@element-plus/icons-vue'

const ICONS = {
  Bell,
  Cpu,
  DataLine,
  Files,
  Grid,
  Histogram,
  List,
  Menu,
  Monitor,
  Odometer,
  Operation,
  Setting,
  Tickets,
  Timer,
  User,
  UserFilled,
}

/** 后端的 icon 字段可能是 'Cpu' / 'el-icon-cpu' / 'cpu'，统一做一次宽松匹配 */
export function resolveMenuIcon(name) {
  if (!name) return Grid
  const key = String(name)
    .replace(/^el-icon-/i, '')
    .replace(/[-_\s]/g, '')
    .toLowerCase()
  const matched = Object.keys(ICONS).find((iconName) => iconName.toLowerCase() === key)
  return matched ? ICONS[matched] : Grid
}
