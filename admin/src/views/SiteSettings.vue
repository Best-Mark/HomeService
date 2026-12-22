<template>
  <div>
    <h2 class="page-title">网站管理</h2>
    <div class="stat-card">
      <el-alert
        type="info"
        :closable="false"
        show-icon
        title="站点信息与 SEO"
        description="LOGO、标题、关键词、网站简介存库为唯一真相源；保存后立即重烘前端 title / meta / og / favicon，无需发版。"
      />
      <el-form :model="form" label-width="110px" class="site-form">
        <el-form-item label="网站 LOGO">
          <div class="logo-row">
            <img v-if="form.logo" :src="form.logo" class="logo-preview" alt="网站 LOGO 预览" />
            <div v-else class="logo-placeholder">未设置</div>
            <el-button :loading="uploading" :disabled="uploading" @click="pickFile">上传 LOGO</el-button>
            <el-button v-if="form.logo" link type="danger" @click="form.logo = ''">移除</el-button>
            <input ref="fileInput" type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden @change="onFile" />
          </div>
          <div class="hint">建议正方形 PNG/JPG，≤5MB；同时用于首页、favicon 和分享卡片</div>
        </el-form-item>
        <el-form-item label="网站标题">
          <el-input v-model="form.title" maxlength="60" show-word-limit placeholder="浏览器标题与首页主标题" />
        </el-form-item>
        <el-form-item label="SEO 关键词">
          <el-input v-model="form.keywords" maxlength="255" show-word-limit placeholder="逗号分隔，如：家政服务,上门保洁,家电清洗" />
        </el-form-item>
        <el-form-item label="网站简介">
          <el-input v-model="form.description" type="textarea" :rows="3" maxlength="500" show-word-limit placeholder="搜索结果与分享卡片摘要" />
        </el-form-item>
        <el-form-item label="品牌标语">
          <el-input v-model="form.slogan" maxlength="60" show-word-limit placeholder="一句话标语，简介为空时作兜底" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :loading="saving" :disabled="saving" @click="save">保存并生效</el-button>
          <span class="hint">保存后即时重烘前端页面，无需重新部署</span>
        </el-form-item>
      </el-form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { api } from '@/api';

interface SiteForm {
  logo: string;
  title: string;
  keywords: string;
  description: string;
  slogan: string;
}

const form = reactive<SiteForm>({ logo: '', title: '', keywords: '', description: '', slogan: '' });
const fileInput = ref<HTMLInputElement | null>(null);
const uploading = ref(false);
const saving = ref(false);

async function load() {
  try {
    const data = await api.getSite();
    if (data) Object.assign(form, data);
  } catch (e) {
    ElMessage.error(`站点配置加载失败：${(e as Error).message}`);
  }
}

function pickFile() {
  if (uploading.value) return;
  fileInput.value?.click();
}

/** 上传成功只写入表单，需点「保存并生效」才落库（与 MShop 商城配置同口径） */
async function onFile(e: Event) {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file || uploading.value) return;
  uploading.value = true;
  try {
    const res = await api.uploadImage(file);
    if (!res?.url) throw new Error('服务端未返回图片地址');
    form.logo = res.url;
    ElMessage.success('LOGO 已上传，记得点「保存并生效」');
  } catch (err) {
    ElMessage.error(`上传失败：${(err as Error).message}`);
  } finally {
    uploading.value = false;
  }
}

async function save() {
  if (saving.value) return;
  saving.value = true;
  try {
    const data = await api.saveSite({ ...form });
    Object.assign(form, data);
    ElMessage.success('已保存，前端 SEO 已同步更新');
  } catch (e) {
    ElMessage.error(`保存失败：${(e as Error).message}`);
  } finally {
    saving.value = false;
  }
}

onMounted(load);
</script>

<style scoped>
.site-form { max-width: 760px; margin-top: 20px; }
.logo-row { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
.logo-preview { width: 64px; height: 64px; object-fit: contain; border: 1px solid #e4e7ed; border-radius: 6px; background: #fff; }
.logo-placeholder { width: 64px; height: 64px; display: grid; place-items: center; border: 1px dashed #c0c4cc; border-radius: 6px; color: #909399; font-size: 12px; }
.hint { color: #909399; font-size: 12px; line-height: 1.6; }
</style>
