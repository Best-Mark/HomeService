<template>
  <div>
    <h2 class="page-title">运营概览</h2>
    <el-row :gutter="20">
      <el-col :span="6" v-for="s in stats" :key="s.label">
        <div class="stat-card">
          <div class="muted">{{ s.label }}</div>
          <div class="stat-value">{{ s.value }}</div>
        </div>
      </el-col>
    </el-row>
    <el-row :gutter="20" style="margin-top: 20px">
      <el-col :span="16">
        <div class="stat-card">
          <h3>核心业务流程</h3>
          <el-steps direction="vertical" :active="4">
            <el-step title="培训认证准入" description="机构录入成绩 → 生成唯一结业证书码 → 持证注册" />
            <el-step title="C端撮合交易" description="标准商城 / 发布需求 → LBS 智能匹配 → 在线支付托管" />
            <el-step title="履约打卡" description="师傅接单 → 地理围栏签到 → 服务进度 → 用户验收" />
            <el-step title="资金结算" description="验收通过 → 扣佣 → 散单/商单分账 → 师傅提现" />
          </el-steps>
        </div>
      </el-col>
      <el-col :span="8">
        <div class="stat-card">
          <h3>快捷入口</h3>
          <el-link type="primary" href="#/orders">订单管理 →</el-link><br />
          <el-link type="primary" href="#/companies">企业认证审核 →</el-link><br />
          <el-link type="primary" href="#/finance">财务结算 →</el-link><br />
          <el-link type="primary" href="#/settings">系统配置 →</el-link>
        </div>
      </el-col>
    </el-row>
  </div>
</template>

<script setup lang="ts">
const stats = [
  { label: '今日订单', value: '—' },
  { label: '认证师傅', value: '—' },
  { label: '待审企业', value: '—' },
  { label: '平台交易额', value: '—' },
];
</script>

<style scoped>
.stat-value {
  font-size: 32px;
  font-weight: 700;
  color: #1a9c7a;
  margin-top: 8px;
}
.muted {
  color: #8a8f99;
}
h3 {
  margin: 0 0 20px;
}
.el-link {
  margin-bottom: 12px;
}
</style>
