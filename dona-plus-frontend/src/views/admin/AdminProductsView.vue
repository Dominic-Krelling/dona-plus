<script setup>
import { onMounted, reactive, ref, watch } from 'vue'
import AdminNav from '../../components/AdminNav.vue'
import ConfirmModal from '../../components/ConfirmModal.vue'
import ProductImage from '../../components/ProductImage.vue'
import { useAsyncData } from '../../composables/useAsyncData'
import { useDebouncedValue } from '../../composables/useDebouncedValue'
import { useToast } from '../../composables/useToast'
import { createProduct, deleteProduct, listAdminProducts, updateProduct } from '../../services/adminService'
import { getCategories } from '../../services/catalogService'
import { formatCurrency } from '../../utils/format'

const toast = useToast()
const search = ref('')
const debounced = useDebouncedValue(search, 400)
const page = ref(1)

const list = useAsyncData(async () => (await listAdminProducts({ search: debounced.value || undefined, page: page.value, limit: 10 })).data, null)
const categories = ref([])

const reload = () => list.load()

watch(debounced, () => { page.value = 1; reload() })
watch(page, reload)
onMounted(async () => {
  reload()
  try { categories.value = (await getCategories()).data } catch { /* o select fica vazio */ }
})

// formulário (criar/editar)
const showForm = ref(false)
const editingId = ref(null)
const saving = ref(false)
const formError = ref('')
const fieldErrors = ref({})
const file = ref(null)
const blank = () => ({ name: '', description: '', price: '', originalPrice: '', categoryId: '', stock: 50, isPlusSize: false, isActive: true, imageUrl: '' })
const form = reactive(blank())

function openCreate() {
  editingId.value = null
  Object.assign(form, blank())
  file.value = null
  formError.value = ''
  fieldErrors.value = {}
  showForm.value = true
}

function openEdit(p) {
  editingId.value = p.id
  Object.assign(form, {
    name: p.name, description: p.description || '', price: String(p.price).replace('.', ','),
    originalPrice: p.originalPrice ? String(p.originalPrice).replace('.', ',') : '',
    categoryId: p.categoryId, stock: p.stock, isPlusSize: p.isPlusSize, isActive: p.isActive, imageUrl: ''
  })
  file.value = null
  formError.value = ''
  fieldErrors.value = {}
  showForm.value = true
}

function onFile(e) {
  file.value = e.target.files?.[0] || null
}

async function save() {
  formError.value = ''
  fieldErrors.value = {}

  const body = new FormData()
  for (const [k, v] of Object.entries(form)) {
    if (v === '' && k !== 'originalPrice' && k !== 'description') continue
    body.append(k, v)
  }
  if (file.value) body.append('image', file.value)

  saving.value = true
  try {
    const res = editingId.value ? await updateProduct(editingId.value, body) : await createProduct(body)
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

// exclusão
const toDelete = ref(null)
const deleting = ref(false)

async function confirmDelete() {
  deleting.value = true
  try {
    const res = await deleteProduct(toDelete.value.id)
    toast.success(res.message)
    toDelete.value = null
    // apagou o último item da página? volta uma página
    if (list.data.value.items.length === 1 && page.value > 1) page.value--
    else await reload()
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
      <div><h1>Administração de produtos</h1><p>Cadastre, altere e remova produtos da loja.</p></div>
      <button type="button" class="btn btn-primary" @click="openCreate">Novo produto</button>
    </header>

    <div class="field" style="max-width: 360px">
      <label for="a-busca">Buscar por nome</label>
      <input id="a-busca" v-model="search" class="input" type="search" maxlength="100" />
    </div>

    <div v-if="list.loading.value && !list.data.value" class="state-box">Carregando…</div>
    <div v-else-if="list.error.value" class="state-box" role="alert">
      {{ list.error.value }}
      <div><button type="button" class="btn btn-outline btn-sm" @click="reload">Tentar novamente</button></div>
    </div>
    <div v-else-if="list.data.value && !list.data.value.items.length" class="state-box">Nenhum produto encontrado.</div>

    <div v-else-if="list.data.value" class="card tablewrap">
      <table class="table">
        <thead><tr><th>Foto</th><th>Produto</th><th>Categoria</th><th>Preço</th><th>Estoque</th><th>Situação</th><th><span class="sr-only">Ações</span></th></tr></thead>
        <tbody>
          <tr v-for="p in list.data.value.items" :key="p.id">
            <td class="thumb"><ProductImage :image="p.image" :name="p.name" :id="p.id" /></td>
            <td><strong>{{ p.name }}</strong><br /><span v-if="p.isPlusSize" class="badge badge-new">Plus Size</span></td>
            <td>{{ p.category?.name }}</td>
            <td>{{ formatCurrency(p.price) }}<span v-if="p.isPromotion" class="price-old">{{ formatCurrency(p.originalPrice) }}</span></td>
            <td>{{ p.stock }}</td>
            <td>{{ p.isActive ? 'Ativo' : 'Inativo' }}</td>
            <td class="acts">
              <button type="button" class="btn btn-outline btn-sm" @click="openEdit(p)">Editar</button>
              <button type="button" class="btn btn-danger btn-sm" @click="toDelete = p">Excluir</button>
            </td>
          </tr>
        </tbody>
      </table>
      <nav v-if="list.data.value.pagination.totalPages > 1" class="pager" aria-label="Paginação">
        <button type="button" class="btn btn-outline btn-sm" :disabled="page <= 1" @click="page--">Anterior</button>
        <span>Página {{ page }} de {{ list.data.value.pagination.totalPages }}</span>
        <button type="button" class="btn btn-outline btn-sm" :disabled="!list.data.value.pagination.hasMore" @click="page++">Próxima</button>
      </nav>
    </div>

    <ConfirmModal v-model="showForm" :title="editingId ? 'Editar produto' : 'Novo produto'" :confirm-text="'Salvar'" :busy="saving" @confirm="save">
      <p v-if="formError" class="form-error" role="alert">{{ formError }}</p>
      <div class="field"><label for="f-nome">Nome</label><input id="f-nome" v-model="form.name" class="input" :class="{ 'is-invalid': fieldErrors.name }" maxlength="150" /><span v-if="fieldErrors.name" class="field-error">{{ fieldErrors.name }}</span></div>
      <div class="field"><label for="f-desc">Descrição</label><textarea id="f-desc" v-model="form.description" class="input" rows="3" maxlength="2000"></textarea></div>
      <div class="two">
        <div class="field"><label for="f-preco">Preço (R$)</label><input id="f-preco" v-model="form.price" class="input" :class="{ 'is-invalid': fieldErrors.price }" inputmode="decimal" placeholder="149,90" /><span v-if="fieldErrors.price" class="field-error">{{ fieldErrors.price }}</span></div>
        <div class="field"><label for="f-orig">Preço anterior (promoção)</label><input id="f-orig" v-model="form.originalPrice" class="input" :class="{ 'is-invalid': fieldErrors.originalPrice }" inputmode="decimal" placeholder="opcional" /><span v-if="fieldErrors.originalPrice" class="field-error">{{ fieldErrors.originalPrice }}</span></div>
      </div>
      <div class="two">
        <div class="field"><label for="f-cat">Categoria</label>
          <select id="f-cat" v-model="form.categoryId" class="select" :class="{ 'is-invalid': fieldErrors.categoryId }"><option value="" disabled>Selecione</option><option v-for="c in categories" :key="c.id" :value="c.id">{{ c.name }}</option></select>
          <span v-if="fieldErrors.categoryId" class="field-error">{{ fieldErrors.categoryId }}</span></div>
        <div class="field"><label for="f-est">Estoque</label><input id="f-est" v-model.number="form.stock" type="number" min="0" class="input" /><span v-if="fieldErrors.stock" class="field-error">{{ fieldErrors.stock }}</span></div>
      </div>
      <div class="field"><label for="f-img">Foto (JPG, PNG ou WEBP, até 5 MB)</label><input id="f-img" type="file" accept="image/jpeg,image/png,image/webp" @change="onFile" /></div>
      <div class="field"><label for="f-url">ou URL da imagem</label><input id="f-url" v-model="form.imageUrl" class="input" :class="{ 'is-invalid': fieldErrors.imageUrl }" placeholder="https://…" /><span v-if="fieldErrors.imageUrl" class="field-error">{{ fieldErrors.imageUrl }}</span></div>
      <label class="check"><input v-model="form.isPlusSize" type="checkbox" /> Linha Plus Size</label>
      <label class="check" style="margin-top: 8px"><input v-model="form.isActive" type="checkbox" /> Visível na loja</label>
    </ConfirmModal>

    <ConfirmModal
      :model-value="Boolean(toDelete)"
      title="Excluir produto?"
      :message="toDelete ? `“${toDelete.name}” será removido da loja, dos favoritos e dos carrinhos. O histórico de pedidos é mantido.` : ''"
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
.thumb { width: 64px; }
.acts { display: flex; gap: 8px; }
.two { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.pager { display: flex; justify-content: center; align-items: center; gap: 16px; padding-top: 14px; }
@media (max-width: 520px) { .two { grid-template-columns: 1fr; } }
</style>
