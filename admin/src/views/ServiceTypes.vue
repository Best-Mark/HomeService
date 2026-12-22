<template>
  <div>
    <h2 class="page-title">服务分类</h2>
    <div class="stat-card">
      <el-alert
        type="info"
        :closable="false"
        show-icon
        title="只开放已启用的分类"
        description="停用的分类不再出现在客户发布、筛选与首页；已有订单和师傅服务不受影响。保存后三端即时生效，无需发版。"
      />
      <div class="toolbar">
        <el-button :disabled="saving" @click="addRow">
          <el-icon><Plus /></el-icon><span>新增分类</span>
        </el-button>
        <el-button type="primary" :loading="saving" :disabled="saving" @click="save">保存全部</el-button>
        <span class="summary">共 {{ rows.length }} 项 · 启用 {{ enabledCount }} 项</span>
      </div>
      <el-table :data="rows" size="small" border style="width: 100%">
        <el-table-column label="排序" width="110">
          <template #default="{ $index }">
            <el-button link :disabled="saving || $index === 0" @click="move($index, -1)">
              <el-icon><ArrowUp /></el-icon>
            </el-button>
            <el-button link :disabled="saving || $index === rows.length - 1" @click="move($index, 1)">
              <el-icon><ArrowDown /></el-icon>
            </el-button>
          </template>
        </el-table-column>
        <el-table-column label="启用" width="80">
          <template #default="{ row }">
            <el-switch v-model="row.enabled" :disabled="saving" />
          </template>
        </el-table-column>
        <el-table-column label="图标" width="80">
          <template #default="{ row }">
            <el-input v-model="row.icon" size="small" maxlength="8" placeholder="🧹" />
          </template>
        </el-table-column>
        <el-table-column label="分类标识（入库值）" min-width="140">
          <template #default="{ row }">
            <el-input v-model="row.key" size="small" maxlength="40" :disabled="saving || !row.isNew" placeholder="如：日常保洁" />
          </template>
        </el-table-column>
        <el-table-column label="显示名称" min-width="140">
          <template #default="{ row }">
            <el-input v-model="row.name" size="small" maxlength="40" placeholder="客户看到的名字" />
          </template>
        </el-table-column>
        <el-table-column label="分组" min-width="120">
          <template #default="{ row }">
            <el-input v-model="row.group" size="small" maxlength="40" placeholder="如：家务保洁" />
          </template>
        </el-table-column>
        <el-table-column label="说明" min-width="160">
          <template #default="{ row }">
            <el-input v-model="row.desc" size="small" maxlength="100" placeholder="一句话描述" />
          </template>
        </el-table-column>
        <el-table-column label="操作" width="80">
          <template #default="{ $index }">
            <el-button link type="danger" :disabled="saving" @click="remove($index)">
              <el-icon><Delete /></el-icon>
            </el-button>
          </template>
        </el-table-column>
      </el-table>
      <div class="hint">分类标识保存后不可修改（存量订单按它归类）；如需改名请新增分类后停用旧分类。</div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { ArrowDown, ArrowUp, Delete, Plus } from '@element-plus/icons-vue';
import { api } from '@/api';

interface Row {
  key: string;
  name: string;
  icon: string;
  desc: string;
  group: string;
  enabled: boolean;
  sort: number;
  isNew?: boolean;
}

const rows = ref<Row[]>([]);
const saving = ref(false);
const enabledCount = computed(() => rows.value.filter((row) => row.enabled).length);

async function load() {
  try {
    const list = await api.serviceTypes();
    rows.value = (list || []).map((item: any, index: number) => ({
      key: item.key || '',
      name: item.name || '',
      icon: item.icon || '',
      desc: item.desc || '',
      group: item.group || '',
      enabled: item.enabled !== false,
      sort: Number(item.sort) || index + 1,
    }));
  } catch (e) {
    ElMessage.error(`服务分类加载失败：${(e as Error).message}`);
  }
}

function addRow() {
  if (saving.value) return;
  rows.value.push({
    key: '', name: '', icon: '', desc: '', group: '',
    enabled: true, sort: rows.value.length + 1, isNew: true,
  });
}

function move(index: number, delta: number) {
  if (saving.value) return;
  const target = index + delta;
  if (target < 0 || target >= rows.value.length) return;
  const next = rows.value.slice();
  [next[index], next[target]] = [next[target], next[index]];
  rows.value = next;
}

async function remove(index: number) {
  if (saving.value) return;
  const row = rows.value[index];
  try {
    await ElMessageBox.confirm(
      `删除「${row.name || row.key || '未命名'}」？保存后生效，已有订单不受影响。`,
      '删除分类',
      { type: 'warning' },
    );
    rows.value.splice(index, 1);
  } catch {
    // 取消删除，保留原行
  }
}

/** 保存按钮 loading + disabled + saving 守卫成对防重入，失败保留编辑内容供重试。 */
async function save() {
  if (saving.value) return;
  saving.value = true;
  try {
    const items = rows.value.map((row, index) => ({
      key: row.key.trim(),
      name: row.name.trim(),
      icon: row.icon.trim(),
      desc: row.desc.trim(),
      group: row.group.trim() || '其他服务',
      enabled: row.enabled,
      sort: index + 1,
    }));
    if (!items.length) throw new Error('至少保留一个服务分类');
    if (items.some((item) => !item.key || !item.name)) throw new Error('分类标识与显示名称不能为空');
    const result = await api.saveServiceTypes(items);
    ElMessage.success(`已保存：共 ${result.total} 项，启用 ${result.enabled} 项`);
    await load();
  } catch (e) {
    ElMessage.error(`保存失败：${(e as Error).message}`);
  } finally {
    saving.value = false;
  }
}

onMounted(load);
</script>

<style scoped>
.toolbar { display: flex; align-items: center; gap: 12px; margin-top: 18px; flex-wrap: wrap; }
.summary { color: #606266; font-size: 13px; }
.hint { color: #909399; font-size: 12px; line-height: 1.6; margin-top: 12px; }
</style>
