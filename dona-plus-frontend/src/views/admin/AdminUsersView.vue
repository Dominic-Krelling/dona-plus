<script setup>
import { onMounted, reactive, ref, watch } from 'vue'
import AdminNav from '../../components/AdminNav.vue'
import ConfirmModal from '../../components/ConfirmModal.vue'
import { useAsyncData } from '../../composables/useAsyncData'
import { useDebouncedValue } from '../../composables/useDebouncedValue'
import { useToast } from '../../composables/useToast'
import { createAdminUser, listAdminUsers, setUserAdmin } from '../../services/adminService'
import { useAuthStore } from '../../stores/auth'

const toast = useToast()
const auth = useAuthStore()

const search = ref('')
const debounced = useDebouncedValue(search, 400)
const onlyAdmins = ref(false)
const page = ref(1)

const list = useAsyncData(async () => (await listAdminUsers({
  search: debounced.value || undefined,
  role: onlyAdmins.value ? 'admin' : undefined,
  page: page.value,
  limit: 20
})).data, null)
const reload = () => list.load()

watch([debounced, onlyAdmins], () => { page.value = 1; reload() })
watch(page, reload)
onMounted(reload)

// criar administrador novo
const showForm = ref(false)
const saving = ref(false)
const formError = ref('')
const fieldErrors = ref({})
const form = reactive({ fullName: '', email: '', password: '' })

function openForm() {
  Object.assign(form, { fullName: '', email: '', password: '' })
  formError.value = ''
  fieldErrors.value = {}
  showForm.value = true
}

async function save() {
  formError.value = ''
  fieldErrors.value = {}
  saving.value = true
  try {
    const res = await createAdminUser({ ...form })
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

// promover / remover acesso
const target = ref(null)
const changing = ref(false)

async function confirmChange() {
  changing.value = true
  try {
    const res = await setUserAdmin(target.value.id, !target.value.isAdmin)
    toast.success(res.message)
    target.value = null
    await reload()
  } catch (err) {
    toast.error(err.message)
    target.value = null
  } finally {
    changing.value = false
  }
}
</script>

<template>
  <div class="container">
    <AdminNav />
    <header class="page-head head">
      <div><h1>Administradores</h1><p>Quem pode gerenciar produtos, banners e outros administradores.</p></div>
      <button type="button" class="btn btn-primary" @click="openForm">Novo administrador</button>
    </header>

    <div class="filters">
      <div class="field"><label for="u-busca">Buscar por nome ou e-mail</label>
        <input id="u-busca" v-model="search" class="input" type="search" maxlength="100" /></div>
      <label class="check"><input v-model="onlyAdmins" type="checkbox" /> Mostrar só administradores</label>
    </div>

    <div v-if="list.loading.value && !list.data.value" class="state-box">Carregando…</div>
    <div v-else-if="list.error.value" class="state-box" role="alert">
      {{ list.error.value }}
      <div><button type="button" class="btn btn-outline btn-sm" @click="reload">Tentar novamente</button></div>
    </div>
    <div v-else-if="list.data.value && !list.data.value.items.length" class="state-box">Nenhum usuário encontrado.</div>

    <div v-else-if="list.data.value" class="card tablewrap">
      <table class="table">
        <thead><tr><th>Nome</th><th>E-mail</th><th>Acesso</th><th><span class="sr-only">Ações</span></th></tr></thead>
        <tbody>
          <tr v-for="u in list.data.value.items" :key="u.id">
            <td><strong>{{ u.fullName }}</strong><span v-if="u.id === auth.user?.id" class="you"> (você)</span></td>
            <td>{{ u.email }}</td>
            <td><span class="pill" :class="u.isAdmin ? 'pill-on' : 'pill-off'">{{ u.isAdmin ? 'Administrador' : 'Cliente' }}</span>
              <span v-if="u.isBlocked" class="pill pill-off">Bloqueado</span></td>
            <td class="acts">
              <button v-if="u.id !== auth.user?.id" type="button" class="btn btn-sm" :class="u.isAdmin ? 'btn-danger' : 'btn-outline'" @click="target = u">
                {{ u.isAdmin ? 'Remover acesso' : 'Tornar administrador' }}
              </button>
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

    <ConfirmModal v-model="showForm" title="Novo administrador" confirm-text="Cadastrar" :busy="saving" @confirm="save">
      <p v-if="formError" class="form-error" role="alert">{{ formError }}</p>
      <div class="field"><label for="n-nome">Nome completo</label><input id="n-nome" v-model="form.fullName" class="input" :class="{ 'is-invalid': fieldErrors.fullName }" maxlength="100" autocomplete="off" /><span v-if="fieldErrors.fullName" class="field-error">{{ fieldErrors.fullName }}</span></div>
      <div class="field"><label for="n-email">E-mail</label><input id="n-email" v-model="form.email" type="email" class="input" :class="{ 'is-invalid': fieldErrors.email }" maxlength="150" autocomplete="off" /><span v-if="fieldErrors.email" class="field-error">{{ fieldErrors.email }}</span></div>
      <div class="field"><label for="n-senha">Senha inicial</label><input id="n-senha" v-model="form.password" type="password" class="input" :class="{ 'is-invalid': fieldErrors.password }" autocomplete="new-password" /><span v-if="fieldErrors.password" class="field-error">{{ fieldErrors.password }}</span></div>
      <p class="hint">Se a pessoa já tem conta na loja, use "Tornar administrador" na lista em vez de criar outra.</p>
    </ConfirmModal>

    <ConfirmModal
      :model-value="Boolean(target)"
      :title="target?.isAdmin ? 'Remover acesso de administrador?' : 'Tornar administrador?'"
      :message="target ? (target.isAdmin
        ? `${target.fullName} deixa de poder gerenciar produtos, banners e administradores.`
        : `${target.fullName} poderá gerenciar produtos, banners e criar outros administradores.`) : ''"
      :confirm-text="target?.isAdmin ? 'Remover acesso' : 'Tornar administrador'"
      :danger="Boolean(target?.isAdmin)"
      :busy="changing"
      @update:model-value="(v) => { if (!v) target = null }"
      @confirm="confirmChange"
    />
  </div>
</template>

<style scoped>
.head { display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; flex-wrap: wrap; }
.filters { display: flex; gap: 18px; align-items: flex-end; flex-wrap: wrap; }
.filters .field { min-width: 260px; }
.tablewrap { overflow-x: auto; padding: 12px; }
.acts { text-align: right; }
.you { color: var(--muted); font-weight: 400; }
.pill { display: inline-block; padding: 2px 10px; border-radius: 999px; font-size: 85%; font-weight: 600; margin-right: 6px; }
.pill-on { background: #e3f3e4; color: var(--ok); }
.pill-off { background: #f0eee9; color: var(--muted); }
.hint { color: var(--muted); font-size: 90%; }
.pager { display: flex; justify-content: center; align-items: center; gap: 16px; padding-top: 14px; }
</style>
