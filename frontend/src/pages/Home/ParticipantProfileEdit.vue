<template>
	<main class="profile-edit">
		<div class="edit-content">
			<nav class="crumb" aria-label="Breadcrumb">
				<router-link :to="{ name: 'Dashboard' }">Dasbor</router-link><span aria-hidden="true">/</span>
				<router-link :to="{ name: 'ParticipantProfile' }">Profil saya</router-link><span aria-hidden="true">/</span>
				<span>Edit profil</span>
			</nav>
			<h1>Edit profil</h1>
			<p class="intro">Tanda <span class="req">*</span> wajib diisi. Email dan password diubah di <router-link :to="{ name: 'ParticipantSettings' }">Pengaturan</router-link>.</p>

			<div v-if="profile.error" class="load-error" role="alert">
				Data profil belum dapat dimuat.
				<button type="button" @click="profile.reload()">Coba lagi</button>
			</div>

			<div class="edit-layout">
				<form class="edit-main" novalidate @submit.prevent="save">
					<section class="card photo-card">
						<ProfileAvatar :src="photo" :size="104" :alt="`Foto profil ${form.full_name || 'peserta'}`" />
						<div>
							<h2>Foto profil</h2>
							<p>Pilih karakter bawaan TramaVerse atau unggah foto sendiri (JPG/PNG, maks. 2 MB).</p>
							<button type="button" class="btn primary small" @click="photoOpen = true">Ganti foto profil</button>
						</div>
					</section>

					<section class="card">
						<h2>Data diri</h2>
						<div class="grid">
							<label class="field">
								<span>Nama lengkap <span class="req" aria-hidden="true">*</span></span>
								<input v-model="form.full_name" autocomplete="name" required maxlength="140" :aria-invalid="Boolean(errors.full_name)" aria-describedby="name-hint" />
								<small id="name-hint" :class="{ invalid: errors.full_name }">{{ errors.full_name || 'Nama ini dicetak di sertifikat.' }}</small>
							</label>
							<label class="field">
								<span>Username <span class="req" aria-hidden="true">*</span></span>
								<input v-model="form.username" autocomplete="username" required maxlength="20" :aria-invalid="Boolean(errors.username)" aria-describedby="username-hint" @input="form.username = form.username.toLowerCase()" />
								<small id="username-hint" :class="{ invalid: errors.username }">{{ errors.username || '4–20 karakter: huruf kecil, angka, titik, garis bawah.' }}</small>
							</label>
							<label class="field">
								<span>Nomor WhatsApp</span>
								<input v-model="form.mobile_no" type="tel" autocomplete="tel" maxlength="30" placeholder="+62 812-0000-0000" aria-describedby="phone-hint" />
								<small id="phone-hint">Untuk pengingat belajar dan OTP.</small>
							</label>
							<label class="field">
								<span>Kota / domisili</span>
								<input v-model="form.city" autocomplete="address-level2" maxlength="80" placeholder="contoh: Jakarta" />
							</label>
							<label class="field">
								<span>Institusi / perusahaan</span>
								<input v-model="form.college" autocomplete="organization" maxlength="140" placeholder="contoh: Universitas Indonesia" />
							</label>
							<label class="field">
								<span>Status / pekerjaan</span>
								<select v-model="form.profession" aria-describedby="status-hint">
									<option value="">Pilih status</option>
									<option v-for="status in profileStatuses" :key="status" :value="status">{{ status }}</option>
								</select>
								<small id="status-hint">Membantu kami merekomendasikan kelas.</small>
							</label>
						</div>
					</section>

					<section ref="interestSection" class="card">
						<div class="section-head">
							<div>
								<h2>Minat belajar</h2>
								<p>Boleh pilih lebih dari satu. Dipakai untuk rekomendasi course dan notifikasi Promo &amp; Event.</p>
							</div>
							<button type="button" class="btn line" :aria-expanded="pickerOpen" aria-controls="interest-picker" @click="pickerOpen = !pickerOpen">
								{{ pickerOpen ? 'Tutup daftar minat' : 'Pilih minat' }}
							</button>
						</div>
						<div v-if="form.interests.length" class="chips">
							<span v-for="interest in form.interests" :key="interest" class="chip">
								{{ interest }}
								<button type="button" :aria-label="`Hapus minat ${interest}`" @click="toggleInterest(interest)"><X :size="12" :stroke-width="2.5" /></button>
							</span>
						</div>
						<p v-else class="empty-note">Belum ada minat dipilih.</p>

						<div v-if="pickerOpen" id="interest-picker" class="picker">
							<div class="picker-tools">
								<label class="search">
									<Search :size="16" aria-hidden="true" />
									<input v-model="interestQuery" type="search" placeholder="Cari minat..." aria-label="Cari minat" />
								</label>
								<div class="filters" role="group" aria-label="Kategori minat">
									<button v-for="group in filterGroups" :key="group" type="button" :class="{ active: interestGroup === group }" :aria-pressed="interestGroup === group" @click="interestGroup = group">{{ group }}</button>
								</div>
							</div>
							<div class="options">
								<label v-for="interest in visibleInterests" :key="interest" class="option" :class="{ checked: form.interests.includes(interest) }">
									<input type="checkbox" :checked="form.interests.includes(interest)" @change="toggleInterest(interest)" />
									<span>{{ interest }}</span>
								</label>
								<p v-if="!visibleInterests.length" class="empty-note">Minat tidak ditemukan.</p>
							</div>
							<div class="picker-foot">
								<span>{{ form.interests.length }} minat dipilih</span>
								<div>
									<button type="button" class="btn ghost" :disabled="!form.interests.length" @click="form.interests = []">Hapus semua</button>
									<button type="button" class="btn primary small" @click="pickerOpen = false">Selesai</button>
								</div>
							</div>
						</div>
					</section>

					<section class="card">
						<h2>Tautan</h2>
						<div class="grid">
							<label class="field">
								<span>LinkedIn</span>
								<input v-model="form.linkedin" type="url" inputmode="url" maxlength="200" placeholder="https://linkedin.com/in/..." :aria-invalid="Boolean(errors.linkedin)" />
								<small v-if="errors.linkedin" class="invalid">{{ errors.linkedin }}</small>
							</label>
							<label class="field">
								<span>GitHub</span>
								<input v-model="form.github" type="url" inputmode="url" maxlength="200" placeholder="https://github.com/..." :aria-invalid="Boolean(errors.github)" />
								<small v-if="errors.github" class="invalid">{{ errors.github }}</small>
							</label>
						</div>
					</section>

					<section class="card save-bar">
						<p :class="{ error: saveError, success: saved && !dirty }" role="status">
							{{ saveError || (dirty ? 'Perubahan belum disimpan.' : saved ? 'Perubahan berhasil disimpan.' : 'Belum ada perubahan.') }}
						</p>
						<div>
							<button type="button" class="btn ghost" :disabled="saving" @click="cancel">Batal</button>
							<button type="submit" class="btn primary" :disabled="saving">{{ saving ? 'Menyimpan…' : 'Simpan perubahan' }}</button>
						</div>
					</section>
				</form>

				<aside class="edit-side">
					<ProfileChecklist :person="draftPerson" />
				</aside>
			</div>
		</div>

		<PhotoPickerDialog
			ref="photoPicker"
			v-model="photoOpen"
			:current="photo"
			:saving="photoSaving"
			@select="selectPhoto"
		/>
	</main>
</template>

<script setup>
import { computed, nextTick, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { call, createResource } from 'frappe-ui'
import { Search, X } from 'lucide-vue-next'
import ProfileAvatar from '@/components/Profile/ProfileAvatar.vue'
import ProfileChecklist from '@/components/Profile/ProfileChecklist.vue'
import PhotoPickerDialog from '@/components/Profile/PhotoPickerDialog.vue'
import { usePhotoChange } from '@/components/Profile/usePhotoChange'
import { usersStore } from '@/stores/user'
import { allInterests, errorMessage, interestGroups, profileStatuses } from '@/utils/profile'

const route = useRoute()
const router = useRouter()
const { userResource } = usersStore()

const fields = ['full_name', 'username', 'mobile_no', 'city', 'college', 'profession', 'linkedin', 'github']
const blank = () => ({ ...Object.fromEntries(fields.map(key => [key, ''])), interests: [] })
const form = reactive(blank())
const original = ref(JSON.stringify(blank()))
const errors = reactive({})
const photo = ref('')
const saving = ref(false)
const saved = ref(false)
const saveError = ref('')
const pickerOpen = ref(true)
const scrollToInterests = route.query.minat === '1'
const interestQuery = ref('')
const interestGroup = ref('Semua')
const interestSection = ref(null)
const filterGroups = ['Semua', ...Object.keys(interestGroups)]

function load(data) {
	if (!data) return
	fields.forEach(key => (form[key] = data[key] || ''))
	form.interests = [...(data.interests || [])]
	photo.value = data.user_image || ''
	original.value = JSON.stringify(form)
}

const profile = createResource({
	url: 'lms.lms.participant_dashboard.get_profile',
	auto: true,
	async onSuccess(data) {
		load(data)
		if (scrollToInterests) {
			await nextTick()
			interestSection.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
		}
	},
})

const { open: photoOpen, saving: photoSaving, picker: photoPicker, select: selectPhoto } = usePhotoChange(url => (photo.value = url))

const dirty = computed(() => JSON.stringify(form) !== original.value)
const draftPerson = computed(() => ({ ...form, user_image: photo.value }))

const visibleInterests = computed(() => {
	const query = interestQuery.value.trim().toLowerCase()
	const pool = interestGroup.value === 'Semua' ? allInterests : interestGroups[interestGroup.value]
	return pool.filter(item => item.toLowerCase().includes(query))
})

watch(dirty, value => value && (saved.value = false))

function toggleInterest(interest) {
	form.interests = form.interests.includes(interest)
		? form.interests.filter(item => item !== interest)
		: allInterests.filter(item => item === interest || form.interests.includes(item))
}

function validate() {
	Object.keys(errors).forEach(key => delete errors[key])
	if (!form.full_name.trim()) errors.full_name = 'Nama lengkap wajib diisi.'
	if (!/^[a-z0-9._]{4,20}$/.test(form.username.trim())) errors.username = 'Gunakan 4–20 karakter: huruf kecil, angka, titik, garis bawah.'
	if (form.linkedin.trim() && !/^https:\/\/(www\.)?linkedin\.com\/\S+$/.test(form.linkedin.trim())) errors.linkedin = 'Tautan harus diawali https://linkedin.com/'
	if (form.github.trim() && !/^https:\/\/(www\.)?github\.com\/\S+$/.test(form.github.trim())) errors.github = 'Tautan harus diawali https://github.com/'
	return !Object.keys(errors).length
}

async function save() {
	saveError.value = ''
	if (!validate()) {
		saveError.value = 'Periksa kembali isian yang ditandai.'
		return
	}
	saving.value = true
	try {
		const data = await call('lms.lms.participant_dashboard.update_profile', { ...form, interests: JSON.stringify(form.interests) })
		profile.setData(data)
		load(data)
		saved.value = true
		await userResource.reload()
	} catch (error) {
		saveError.value = errorMessage(error, 'Profil belum dapat disimpan. Coba lagi.')
		console.error('Unable to save participant profile', error)
	} finally {
		saving.value = false
	}
}

function cancel() {
	load(profile.data)
	router.push({ name: 'ParticipantProfile' })
}
</script>

<style scoped>
.profile-edit{min-height:100%;padding:28px 32px 64px;background:#f5f7fb;color:#1c2140;box-sizing:border-box}
.edit-content{max-width:1130px;margin:0 auto}
.crumb{display:flex;gap:4px;font-size:13px;color:#6b7390}
.crumb a{color:#3d4ff0;text-decoration:none}.crumb a:hover{text-decoration:underline}
h1{margin:6px 0 4px;font-size:28px;font-weight:800;letter-spacing:-.01em;color:#1c2140}
.intro{margin:0;font-size:14px;color:#4a516b}.intro a{color:#3d4ff0;text-decoration:none}.intro a:hover{text-decoration:underline}
.req{color:#e5484d}
.load-error{margin-top:12px;font-size:13px;color:#c22f45}.load-error button{margin-left:6px;color:#3d4ff0;text-decoration:underline}
.edit-layout{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:24px;align-items:start;margin-top:20px}
.edit-main{display:grid;gap:18px;min-width:0}
.edit-side{position:sticky;top:20px}
.card{padding:18px 20px 20px;border:1px solid #e6e9f2;border-radius:16px;background:#fff}
.card h2{margin:0 0 12px;font-size:17px;font-weight:800;color:#1c2140}
.photo-card{display:flex;align-items:center;gap:14px;padding:14px 16px}
.photo-card h2{margin:0;font-size:15px}
.photo-card p{margin:6px 0 10px;font-size:12px;color:#6b7390}
.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 14px}
.field{display:block;min-width:0}
.field>span{display:block;margin-bottom:6px;font-size:13px;font-weight:700;color:#1c2140}
.field input,.field select{display:block;width:100%;height:44px;padding:0 13px;border:1px solid #d9deee;border-radius:10px;background:#fff;color:#1c2140;font:inherit;font-size:14px;box-sizing:border-box}
.field input::placeholder{color:#9aa1b6}
.field select{appearance:none;-webkit-appearance:none;padding-right:38px;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%231c2140' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 13px center;cursor:pointer}
.field input:focus,.field select:focus,.search:focus-within{outline:2px solid #b8c0ff;border-color:#5965f0}
.field input[aria-invalid="true"]{border-color:#e5484d}
.field small{display:block;margin-top:6px;font-size:12px;color:#6b7390}
.field small.invalid{color:#c22f45}
.section-head{display:flex;align-items:flex-start;justify-content:space-between;gap:14px}
.section-head h2{margin:0}
.section-head p{margin:2px 0 0;font-size:13px;color:#6b7390}
.chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:16px}
.chip{display:inline-flex;align-items:center;gap:8px;height:32px;padding:0 6px 0 12px;border-radius:999px;background:#eef1ff;color:#3546d6;font-size:13px;font-weight:700}
.chip button{display:grid;place-items:center;width:20px;height:20px;border-radius:50%;color:#3546d6}
.chip button:hover{background:#dde2ff}
.empty-note{margin:14px 0 0;font-size:13px;color:#7a829a}
.picker{margin-top:16px;padding:14px;border:1px solid #e3e7f4;border-radius:14px;background:#fafbff}
.picker-tools{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.search{display:flex;align-items:center;gap:8px;flex:1 1 220px;height:42px;padding:0 12px;border:1px solid #d9deee;border-radius:10px;background:#fff;color:#8a91a5}
.search input{flex:1;min-width:0;height:100%;border:0;background:transparent;font:inherit;font-size:14px;color:#1c2140;outline:none}
.filters{display:flex;flex-wrap:wrap;gap:6px}
.filters button{height:34px;padding:0 12px;border:1px solid #dfe3f1;border-radius:999px;background:#fff;color:#1c2140;font-size:12px;font-weight:700}
.filters button:hover{border-color:#a9b2ff}
.filters button.active{border-color:#3d4ff0;background:#3d4ff0;color:#fff}
.options{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:12px}
.option{display:flex;align-items:center;gap:10px;min-height:44px;padding:0 12px;border:1px solid #dfe3f1;border-radius:10px;background:#fff;font-size:13px;font-weight:700;cursor:pointer}
.option:hover{border-color:#a9b2ff}
.option.checked{border:1.5px solid #3d4ff0;background:#eef1ff}
.option input{width:17px;height:17px;flex:none;border-radius:4px;color:#3d4ff0;accent-color:#3d4ff0;cursor:pointer}
.picker-foot{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:14px;font-size:13px;color:#6b7390}
.picker-foot div,.save-bar div{display:flex;gap:8px}
.btn{display:inline-flex;align-items:center;justify-content:center;height:42px;padding:0 18px;border-radius:10px;font:inherit;font-size:14px;font-weight:800;cursor:pointer;white-space:nowrap}
.btn.small{height:38px;padding:0 16px;font-size:13px}
.btn.primary{border:0;background:linear-gradient(90deg,#3d4ff0,#6a4cf5);color:#fff}
.btn.primary:hover{background:linear-gradient(90deg,#2f40dc,#5b3de6)}
.btn.line{border:1.5px solid #3d4ff0;background:#f3f5ff;color:#3546d6;font-size:13px;height:38px}
.btn.ghost{border:1px solid #dfe3f1;background:#fff;color:#1c2140}
.btn.ghost:hover{background:#f4f6fb}
.btn:disabled{opacity:.55;cursor:not-allowed}
.save-bar{position:sticky;bottom:12px;z-index:5;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 16px;box-shadow:0 8px 24px rgba(28,33,64,.08)}
.save-bar p{margin:0;font-size:13px;color:#4a516b}
.save-bar p.error{color:#c22f45}.save-bar p.success{color:#1b8a44}
.profile-edit a:focus-visible,.profile-edit button:focus-visible,.option:focus-within{outline:2px solid #3d4ff0;outline-offset:2px}
:global(html[data-theme="dark"] .profile-edit){background:#101423;color:#e4e8f3}
:global(html[data-theme="dark"] .profile-edit h1),:global(html[data-theme="dark"] .profile-edit .card h2),:global(html[data-theme="dark"] .profile-edit .field>span){color:#e4e8f3}
:global(html[data-theme="dark"] .profile-edit .card){background:#192138;border-color:#303c60}
:global(html[data-theme="dark"] .profile-edit input),:global(html[data-theme="dark"] .profile-edit select),:global(html[data-theme="dark"] .profile-edit .search),:global(html[data-theme="dark"] .profile-edit .option),:global(html[data-theme="dark"] .profile-edit .filters button),:global(html[data-theme="dark"] .profile-edit .btn.ghost){background-color:#151d32;border-color:#3a476b;color:#e4e8f3}
:global(html[data-theme="dark"] .profile-edit .picker){background:#1d2740;border-color:#303c60}
@media(max-width:1100px){.edit-layout{grid-template-columns:1fr}.edit-side{position:static;order:-1}}
@media(max-width:760px){.profile-edit{padding:20px 14px 40px}.grid{grid-template-columns:1fr}.options{grid-template-columns:repeat(2,minmax(0,1fr))}.section-head{flex-direction:column}.photo-card{align-items:flex-start}}
@media(max-width:480px){.options{grid-template-columns:1fr}.save-bar,.picker-foot{flex-direction:column;align-items:stretch}.save-bar div .btn{flex:1}}
</style>
