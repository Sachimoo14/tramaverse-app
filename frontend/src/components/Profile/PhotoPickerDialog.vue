<template>
	<Teleport to="body">
		<div v-if="modelValue" class="photo-backdrop" @click.self="close">
			<section ref="dialog" class="photo-dialog" role="dialog" aria-modal="true" aria-labelledby="photo-dialog-title" tabindex="-1" @keydown.esc="close">
				<header>
					<div>
						<h2 id="photo-dialog-title">Ganti foto profil</h2>
						<p>Pilih karakter bawaan TramaVerse atau unggah foto sendiri (JPG/PNG, maks. 2 MB).</p>
					</div>
					<button type="button" class="close" aria-label="Tutup" @click="close"><X :size="18" /></button>
				</header>

				<div class="options">
					<button type="button" class="option" :class="{ selected: !current }" :disabled="saving" @click="choose('')">
						<ProfileAvatar :size="76" alt="Karakter TramaVerse" />
						<strong>Karakter TramaVerse</strong>
						<small>Avatar bawaan</small>
					</button>

					<FileUploader
						:file-types="['image/jpeg', 'image/png']"
						:upload-args="{ private: false }"
						:validate-file="validate"
						@success="file => choose(file.file_url)"
						@failure="onFailure"
					>
						<template #default="{ uploading, progress, openFileSelector }">
							<button type="button" class="option" :class="{ selected: Boolean(current) }" :disabled="saving || uploading" @click="openFileSelector">
								<ProfileAvatar v-if="current" :src="current" :size="76" alt="Foto profil saat ini" />
								<span v-else class="upload-icon"><Upload :size="24" /></span>
								<strong>{{ uploading ? `Mengunggah ${progress}%` : current ? 'Ganti foto' : 'Unggah foto' }}</strong>
								<small>JPG/PNG, maks. 2 MB</small>
							</button>
						</template>
					</FileUploader>
				</div>

				<p v-if="error" class="error" role="alert">{{ error }}</p>
				<p v-else-if="saving" class="hint" role="status">Menyimpan foto profil…</p>
			</section>
		</div>
	</Teleport>
</template>

<script setup>
import { nextTick, ref, watch } from 'vue'
import { FileUploader } from 'frappe-ui'
import { Upload, X } from 'lucide-vue-next'
import ProfileAvatar from '@/components/Profile/ProfileAvatar.vue'

const props = defineProps({
	modelValue: { type: Boolean, default: false },
	current: { type: String, default: '' },
	saving: { type: Boolean, default: false },
})
const emit = defineEmits(['update:modelValue', 'select'])
const dialog = ref(null)
const error = ref('')

watch(() => props.modelValue, async open => {
	error.value = ''
	if (open) {
		await nextTick()
		dialog.value?.focus()
	}
})

function close() {
	if (!props.saving) emit('update:modelValue', false)
}

function validate(file) {
	error.value = ''
	if (!['image/jpeg', 'image/png'].includes(file.type)) return (error.value = 'Format foto harus JPG atau PNG.')
	if (file.size > 2 * 1024 * 1024) return (error.value = 'Ukuran foto maksimal 2 MB.')
}

function onFailure() {
	error.value ||= 'Foto belum dapat diunggah. Coba lagi.'
}

function choose(url) {
	error.value = ''
	emit('select', url || '')
}

defineExpose({ setError: message => (error.value = message) })
</script>

<style scoped>
.photo-backdrop{position:fixed;inset:0;z-index:60;display:grid;place-items:center;padding:16px;background:rgba(17,22,48,.55)}
.photo-dialog{width:min(480px,100%);padding:22px;border-radius:18px;background:#fff;color:#1c2140;box-shadow:0 24px 60px rgba(17,22,48,.3);outline:none}
header{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}
h2{margin:0;font-size:18px;font-weight:800}
header p{margin:5px 0 0;font-size:13px;color:#6b7390;line-height:1.5}
.close{display:grid;place-items:center;width:32px;height:32px;flex:none;border-radius:9px;color:#6b7390}
.close:hover{background:#f1f3fa}
.options{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:18px}
.options>:deep(div){display:contents}
.option{display:flex;flex-direction:column;align-items:center;gap:6px;width:100%;padding:16px 10px;border:1.5px solid #e1e5f2;border-radius:14px;background:#fff;color:#1c2140;cursor:pointer}
.option:hover{border-color:#a9b2ff;background:#f8f9ff}
.option.selected{border-color:#3d4ff0;background:#f1f3ff}
.option:disabled{opacity:.6;cursor:wait}
.option strong{margin-top:4px;font-size:14px}
.option small{font-size:12px;color:#7a829a}
.upload-icon{display:grid;place-items:center;width:76px;height:76px;border:2px dashed #c4cbef;border-radius:18px;color:#3d4ff0;background:#f6f7ff}
.error,.hint{margin:14px 0 0;font-size:13px}.error{color:#c22f45}.hint{color:#6b7390}
button:focus-visible{outline:2px solid #3d4ff0;outline-offset:2px}
:global(html[data-theme="dark"] .photo-dialog){background:#192138;color:#e4e8f3}
:global(html[data-theme="dark"] .photo-dialog .option){background:#1d2740;border-color:#303c60;color:#e4e8f3}
@media(max-width:420px){.options{grid-template-columns:1fr}}
</style>
