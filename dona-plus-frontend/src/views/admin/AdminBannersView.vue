<script setup>
import { onMounted, reactive, ref } from 'vue'
import AdminNav from '../../components/AdminNav.vue'
import ConfirmModal from '../../components/ConfirmModal.vue'
import { useAsyncData } from '../../composables/useAsyncData'
import { useToast } from '../../composables/useToast'
import { createBanner, deleteBanner, listAdminBanners, updateBanner } from '../../services/adminService'
import { mediaUrl } from '../../utils/media'

const toast = useToast()
const list = useAsyncData(async () => (await listAdminBanners()).data, null)
const reload = () => list.load()
onMounted(reload)

const showForm = ref(false)
const editing = ref(null)
const saving = ref(false)
const formError = ref('')
const fieldErrors = ref({})
const file = ref(null)
const removeImage = ref(false)
const blank = () => ({ kicker: '', title: '', highlight: '', text: '', buttonText: '', linkUrl: '', position: 0, isActive: true, imageUrl: '' })
const form = reactive(blank())

function openCreate() {
  editing.value = null
  Object.assign(form, blank(), { position: (list.data.value?.length ?? 0) })
  file.value = null
  removeImage.value = false
  formError.value = ''
  fieldErrors.value = {}
  showForm.value = true
}

function openEdit(b) {
  editing.value = b
  Object.assign(form, {
    kicker: b.kicker || '', title: b.title, highlight: b.highlight || '', text: b.text || '',
    buttonText: b.buttonText || '', linkUrl: b.linkUrl || '', position: b.position, isActive: b.isActive, imageUrl: ''
  })
  file.value = null
  removeImage.value = false
  formError.value = ''
  fieldErrors.value = {}
  showForm.value = true
}

async function save() {
  formError.value = ''
  fieldErrors.value = {}

  const body = new FormData()
  for (const [k, v] of Object.entries(form)) {
    if (k === 'imageUrl' && v === '') continue
    body.append(k, v)
  }
  if (file.value) body.append('image', file.value)
  if (removeImage.value) body.append('removeImage', 'true')

  saving.value = true
  try {
    const res = editing.value ? await updateBanner(editing.value.id, body) : await createBanner(body)
    toast.success(res.message)
    showForm.value = false
    await reload()
  } catch (err) {
    formError.value = err.message
    for (const e of err.errors || []) fieldErrors.value[e.field] = e.message
  } finally {
    saving.value = false
  }
}

const toDelete = ref(null)
const deleting = ref(false)

async function confirmDelete() {
  deleting.value = true
  try {
    toast.success((await deleteBanner(toDelete.value.id)).message)
    toDelete.value = null
    await reload()
  } catch {
    /* toast de erro vem do interceptor */
  } finally {
    deleting.value = false
  }
}
</script>

<template>
  <div class="container">
    <AdminNav />
    <header class="page-head head">
      <div>
        <h1>Banners da área inicial</h1>
        <p>Os banners ativos giram no topo da página inicial, na ordem abaixo. Imagem recomendada: 1200×760 px.</p>
      </div>
      <button type="button" class="btn btn-primary" @click="openCreate">Novo banner</button>
    </header>

    <div v-if="list.loading.value && !list.data.value" class="state-box">Carregando…</div>
    <div v-else-if="list.error.value" class="state-box" role="alert">
      {{ list.error.value }}
      <div><button type="button" class="btn btn-outline btn-sm" @click="reload">Tentar novamente</button></div>
    </div>
    <div v-else-if="list.data.value && !list.data.value.length" class="state-box">
      Nenhum banner cadastrado. A home mostra o banner padrão até você criar o primeiro.
    </div>

    <div v-else-if="list.data.value" class="card tablewrap">
      <table class="table">
        <thead><tr><th>Imagem</th><th>Texto</th><th>Link</th><th>Ordem</th><th>Situação</th><th><span class="sr-only">Ações</span></th></tr></thead>
        <tbody>
          <tr v-for="b in list.data.value" :key="b.id">
            <td class="thumb">
              <img v-if="b.image" :src="mediaUrl(b.image)" :alt="b.title" />
              <span v-else class="noimg">sem imagem</span>
            </td>
            <td><strong>{{ b.title }} {{ b.highlight }}</strong><br /><span class="muted">{{ b.kicker }}</span></td>
            <td class="muted">{{ b.linkUrl || '—' }}</td>
            <td>{{ b.position }}</td>
            <td>{{ b.isActive ? 'Ativo' : 'Inativo' }}</td>
            <td class="acts">
              <button type="button" class="btn btn-outline btn-sm" @click="openEdit(b)">Editar</button>
              <button type="button" class="btn btn-danger btn-sm" @click="toDelete = b">Excluir</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <ConfirmModal v-model="showForm" :title="editing ? 'Editar banner' : 'Novo banner'" confirm-text="Salvar" :busy="saving" @confirm="save">
      <p v-if="formError" class="form-error" role="alert">{{ formError }}</p>
      <div class="field"><label for="b-kicker">Texto pequeno (opcional)</label><input id="b-kicker" v-model="form.kicker" class="input" maxlength="60" placeholder="NOVA COLEÇÃO" /></div>
      <div class="field"><label for="b-title">Título</label><input id="b-title" v-model="form.title" class="input" :class="{ 'is-invalid': fieldErrors.title }" maxlength="100" placeholder="Vista a sua" /><span v-if="fieldErrors.title" class="field-error">{{ fieldErrors.title }}</span></div>
      <div class="field"><label for="b-high">Destaque (aparece em dourado, opcional)</label><input id="b-high" v-model="form.highlight" class="input" maxlength="100" placeholder="melhor versão" /></div>
      <div class="field"><label for="b-text">Frase (opcional)</label><input id="b-text" v-model="form.text" class="input" :class="{ 'is-invalid': fieldErrors.text }" maxlength="200" /><span v-if="fieldErrors.text" class="field-error">{{ fieldErrors.text }}</span></div>
      <div class="two">
        <div class="field"><label for="b-btn">Texto do botão</label><input id="b-btn" v-model="form.buttonText" class="input" maxlength="40" placeholder="Conheça a nova coleção" /></div>
        <div class="field"><label for="b-link">Link do botão</label><input id="b-link" v-model="form.linkUrl" class="input" :class="{ 'is-invalid': fieldErrors.linkUrl }" placeholder="/produtos?promo=true" /><span v-if="fieldErrors.linkUrl" class="field-error">{{ fieldErrors.linkUrl }}</span></div>
      </div>
      <div class="field"><label for="b-img">Imagem (JPG, PNG ou WEBP, até 5 MB)</label><input id="b-img" type="file" accept="image/jpeg,image/png,image/webp" @change="file = $event.target.files?.[0] || null" /></div>
      <div class="field"><label for="b-url">ou URL da imagem</label><input id="b-url" v-model="form.imageUrl" class="input" :class="{ 'is-invalid': fieldErrors.imageUrl }" placeholder="https://…" /><span v-if="fieldErrors.imageUrl" class="field-error">{{ fieldErrors.imageUrl }}</span></div>
      <label v-if="editing?.image" class="check"><input v-model="removeImage" type="checkbox" /> Remover a imagem atual</label>
      <div class="two" style="margin-top: 12px">
        <div class="field"><label for="b-pos">Ordem (menor aparece primeiro)</label><input id="b-pos" v-model.number="form.position" type="number" min="0" max="999" class="input" /><span v-if="fieldErrors.position" class="field-error">{{ fieldErrors.position }}</span></div>
        <label class="check" style="align-self: center"><input v-model="form.isActive" type="checkbox" /> Banner ativo</label>
      </div>
    </ConfirmModal>

    <ConfirmModal
      :model-value="Boolean(toDelete)"
      title="Excluir banner?"
      :message="toDelete ? `“${toDelete.title} ${toDelete.highlight || ''}” deixará de aparecer na página inicial.` : ''"
      confirm-text="Excluir"
      danger
      :busy="deleting"
      @update:model-value="(v) => { if (!v) toDelete = null }"
      @confirm="confirmDelete"
    />
  </div>
</template>

<style scoped>
.head { display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; flex-wrap: wrap; }
.tablewrap { overflow-x: auto; padding: 12px; }
.thumb { width: 120px; }
.thumb img { width: 110px; height: 70px; object-fit: cover; border-radius: 8px; }
.noimg { color: var(--muted); font-size: .8rem; }
.muted { color: var(--muted); font-size: .88rem; }
.acts { display: flex; gap: 8px; }
.two { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
@media (max-width: 520px) { .two { grid-template-columns: 1fr; } }
</style>
