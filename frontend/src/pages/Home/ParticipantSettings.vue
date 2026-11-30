<template>
	<main class="participant-settings">
		<div class="settings-content">
			<ProfileHero
				:avatar="currentUser.user_image || ''"
				crumb="Pengaturan"
				title="Pengaturan akun"
				:subtitle="[currentUser.full_name || 'Peserta TramaVerse', currentUser.email].filter(Boolean).join(' · ')"
				:completeness="completeness"
				:progress-link="{ name: 'ParticipantProfileEdit' }"
				editable
				@edit-photo="photoOpen = true"
			>
				<div v-for="stat in stats" :key="stat.label" class="hero-stat">
					<strong>{{ stat.value }}</strong><small>{{ stat.label }}</small>
				</div>
			</ProfileHero>

			<div class="settings-layout">
				<nav class="card settings-nav" aria-label="Kategori pengaturan" role="tablist">
					<button
						v-for="item in tabs"
						:id="`tab-${item.id}`"
						:key="item.id"
						type="button"
						role="tab"
						aria-controls="settings-panel"
						:aria-selected="activeTab === item.id"
						:class="[item.tone, { selected: activeTab === item.id }]"
						@click="selectTab(item.id)"
					>
						<span class="nav-icon"><component :is="item.icon" :size="17" /></span>
						<span class="nav-text"><strong>{{ item.label }}</strong><small>{{ item.description }}</small></span>
					</button>
				</nav>

				<div id="settings-panel" class="settings-panel" role="tabpanel" :aria-labelledby="`tab-${activeTab}`">
					<template v-if="activeTab === 'account'">
						<section class="card photo-card">
							<ProfileAvatar :src="currentUser.user_image || ''" :size="104" :alt="`Foto profil ${currentUser.full_name || 'peserta'}`" />
							<div>
								<h2>Foto profil</h2>
								<p>Pilih karakter bawaan TramaVerse atau unggah foto Anda sendiri. Foto tampil di sidebar, peringkat kuis, dan sertifikat digital.</p>
								<div class="actions-left">
									<button type="button" class="btn primary" @click="photoOpen = true">Ganti foto profil</button>
									<router-link :to="{ name: 'ParticipantProfileEdit' }" class="btn line">Edit data profil</router-link>
								</div>
							</div>
						</section>

						<form class="card" @submit.prevent="saveAccount">
							<div class="card-head">
								<span class="head-icon blue"><Mail :size="17" /></span>
								<div><h2>Data akun</h2><p>Email login, kontak, bahasa, dan zona waktu.</p></div>
							</div>
							<div class="grid">
								<label class="field">
									<span>Email login</span>
									<span class="readonly">
										<input :value="currentUser.email" type="email" readonly aria-describedby="email-status" />
										<b v-if="currentUser.enabled" id="email-status" class="verified">Terverifikasi</b>
									</span>
								</label>
								<label class="field">
									<span>Nomor WhatsApp</span>
									<input v-model.trim="accountForm.mobile_no" type="tel" autocomplete="tel" maxlength="30" placeholder="+62 812-0000-0000" />
								</label>
								<label class="field">
									<span>Bahasa</span>
									<select v-model="accountForm.language">
										<option v-for="item in languages" :key="item.value" :value="item.value">{{ item.label }}</option>
									</select>
								</label>
								<label class="field">
									<span>Zona waktu</span>
									<select v-model="accountForm.time_zone">
										<option v-for="item in timeZones" :key="item.value" :value="item.value">{{ item.label }}</option>
									</select>
								</label>
							</div>
							<p v-if="accountError" class="message error" role="alert">{{ accountError }}</p>
							<p v-else-if="accountSaved" class="message success" role="status">Data akun berhasil disimpan.</p>
							<button type="submit" class="btn primary submit" :disabled="savingAccount">{{ savingAccount ? 'Menyimpan…' : 'Simpan perubahan' }}</button>
						</form>
					</template>

					<form v-else-if="activeTab === 'security'" class="card" @submit.prevent="changePassword">
						<div class="card-head">
							<span class="head-icon red"><LockKeyhole :size="17" /></span>
							<div><h2>Keamanan</h2><p>Gunakan kata sandi yang kuat untuk menjaga akun Anda.</p></div>
						</div>
						<div class="grid single">
							<label class="field">
								<span>Kata sandi saat ini</span>
								<input v-model="passwordForm.current" type="password" autocomplete="current-password" required />
							</label>
							<label class="field">
								<span>Kata sandi baru</span>
								<input v-model="passwordForm.next" type="password" autocomplete="new-password" minlength="8" required />
								<small>Gunakan sedikitnya 8 karakter.</small>
							</label>
							<label class="field">
								<span>Ulangi kata sandi baru</span>
								<input v-model="passwordForm.confirm" type="password" autocomplete="new-password" minlength="8" required />
							</label>
						</div>
						<p v-if="securityError" class="message error" role="alert">{{ securityError }}</p>
						<p v-else-if="securitySaved" class="message success" role="status">Kata sandi berhasil diperbarui.</p>
						<button type="submit" class="btn primary submit" :disabled="savingPassword">{{ savingPassword ? 'Memperbarui…' : 'Perbarui kata sandi' }}</button>
					</form>

					<section v-else-if="activeTab === 'notifications'" class="card">
						<div class="card-head">
							<span class="head-icon yellow"><Bell :size="17" /></span>
							<div><h2>Notifikasi</h2><p>Pilih kategori yang ingin Anda terima.</p></div>
						</div>
						<p v-if="notificationResource.loading && !notificationSettings" class="message" role="status">Memuat pengaturan notifikasi…</p>
						<div v-else-if="notificationResource.error && !notificationSettings" class="message error" role="alert">
							Pengaturan notifikasi belum dapat dimuat.
							<button type="button" class="link" @click="notificationResource.reload()">Coba lagi</button>
						</div>
						<template v-else-if="notificationSettings">
							<div class="category-list">
								<label v-for="category in notificationCategories" :key="category.key" class="category-row" :class="{ locked: category.locked }">
									<i class="category-bar" :style="{ background: category.color }" aria-hidden="true"></i>
									<span class="category-text">
										<strong>{{ category.label }}<em v-if="category.locked"> · Wajib</em></strong>
										<small>{{ category.description }}</small>
									</span>
									<input
										v-if="category.locked"
										type="checkbox"
										class="switch"
										checked
										disabled
										:aria-label="`${category.label} (wajib, selalu aktif)`"
									/>
									<input
										v-else
										v-model="notificationSettings.categories[category.key]"
										type="checkbox"
										class="switch"
										:aria-label="category.label"
										@change="saveNotifications"
									/>
								</label>
							</div>

							<h3 class="channel-title">Kirim lewat</h3>
							<div class="channels" role="group" aria-label="Saluran notifikasi">
								<button type="button" class="channel" :class="{ on: notificationSettings.email }" :aria-pressed="notificationSettings.email" @click="toggleChannel('email')">
									<template v-if="notificationSettings.email">✓ </template>Email
								</button>
								<button type="button" class="channel" aria-pressed="false" aria-describedby="whatsapp-note" @click="whatsappNote = true">WhatsApp</button>
								<button type="button" class="channel" :class="{ on: notificationSettings.browser }" :aria-pressed="notificationSettings.browser" @click="toggleChannel('browser')">
									<template v-if="notificationSettings.browser">✓ </template>Notifikasi browser
								</button>
							</div>
							<p v-if="whatsappNote" id="whatsapp-note" class="message" role="status">Saluran WhatsApp belum tersedia. Kami akan memberi kabar saat sudah bisa diaktifkan.</p>

							<div class="quiet-hours">
								<strong>Jam tenang</strong>
								<span id="quiet-label">WhatsApp &amp; push tidak dikirim pukul</span>
								<select v-model="notificationSettings.quiet_start" aria-label="Mulai jam tenang" @change="saveNotifications">
									<option v-for="hour in hours" :key="hour.value" :value="hour.value">{{ hour.label }}</option>
								</select>
								<span aria-hidden="true">–</span>
								<select v-model="notificationSettings.quiet_end" aria-label="Akhir jam tenang" @change="saveNotifications">
									<option v-for="hour in hours" :key="hour.value" :value="hour.value">{{ hour.label }}</option>
								</select>
							</div>

							<p v-if="notificationError" class="message error" role="alert">{{ notificationError }}</p>
							<p v-else class="message autosave" role="status">{{ savingNotifications ? 'Menyimpan…' : notificationSaved ? 'Perubahan tersimpan otomatis.' : '' }}</p>
						</template>
					</section>

					<section v-else-if="activeTab === 'learning'" class="card">
						<div class="card-head">
							<span class="head-icon purple"><BookOpen :size="17" /></span>
							<div><h2>Preferensi belajar</h2><p>Dipakai untuk Target minggu ini, pengingat, video, dan kuis.</p></div>
						</div>
						<p v-if="!learningForm && learningPreferences.loading" class="message" role="status">Memuat preferensi belajar…</p>
						<div v-else-if="!learningForm" class="message error" role="alert">
							Preferensi belajar belum dapat dimuat.
							<button type="button" class="link" @click="learningPreferences.reload()">Coba lagi</button>
						</div>
						<form v-else @submit.prevent="saveLearning">
							<div class="goal-box">
								<div>
									<strong>Target lesson per minggu</strong>
									<small>Tampil di kartu Target minggu ini di dashboard.</small>
								</div>
								<div class="stepper">
									<button type="button" aria-label="Kurangi target" :disabled="learningForm.weekly_goal <= 1" @click="learningForm.weekly_goal--"><Minus :size="16" /></button>
									<output aria-live="polite"><b>{{ learningForm.weekly_goal }}</b><span>lesson</span></output>
									<button type="button" aria-label="Tambah target" :disabled="learningForm.weekly_goal >= 20" @click="learningForm.weekly_goal++"><Plus :size="16" /></button>
								</div>
							</div>

							<h3 class="channel-title">Pengingat belajar</h3>
							<div class="day-row" role="group" aria-label="Hari pengingat">
								<button v-for="day in reminderDays" :key="day.value" type="button" class="day" :class="{ on: learningForm.reminder_days.includes(day.value) }" :aria-pressed="learningForm.reminder_days.includes(day.value)" @click="toggleDay(day.value)">{{ day.label }}</button>
								<select v-model="learningForm.reminder_time" class="time-select" aria-label="Jam pengingat">
									<option v-for="hour in hours" :key="hour.value" :value="hour.value">{{ hour.label }}</option>
								</select>
							</div>
							<p class="reminder-note">{{ reminderSummary }}</p>

							<div class="category-list prefs">
								<label class="category-row">
									<span class="category-text"><strong>Putar video berikutnya otomatis</strong><small>Lanjut ke video berikutnya setelah satu video selesai.</small></span>
									<input v-model="learningForm.autoplay_next" type="checkbox" class="switch" aria-label="Putar video berikutnya otomatis" />
								</label>
								<label class="category-row">
									<span class="category-text"><strong>Suara kuis aktif</strong><small>Musik dan efek suara saat bermain kuis.</small></span>
									<input v-model="learningForm.quiz_sound" type="checkbox" class="switch" aria-label="Suara kuis aktif" />
								</label>
							</div>

							<p v-if="learningError" class="message error" role="alert">{{ learningError }}</p>
							<p v-else-if="learningSaved" class="message success" role="status">Preferensi belajar berhasil disimpan.</p>
							<button type="submit" class="btn primary submit" :disabled="savingLearning">{{ savingLearning ? 'Menyimpan…' : 'Simpan preferensi' }}</button>
						</form>
					</section>

					<section v-else-if="activeTab === 'privacy'" class="card">
						<div class="card-head">
							<span class="head-icon green"><ShieldCheck :size="17" /></span>
							<div><h2>Privasi</h2><p>Atur informasi yang dapat dilihat peserta lain.</p></div>
						</div>
						<label class="toggle-row">
							<span><strong>Tampilkan profil kepada peserta lain</strong><small>Nama dan foto profil dapat dilihat di ruang belajar dan peringkat kuis.</small></span>
							<input v-model="privacySettings.profileVisible" type="checkbox" />
							<i aria-hidden="true"></i>
						</label>
						<label class="toggle-row">
							<span><strong>Bagikan progres belajar</strong><small>Izinkan progres dan sertifikat Anda ditampilkan pada aktivitas kelas.</small></span>
							<input v-model="privacySettings.shareProgress" type="checkbox" />
							<i aria-hidden="true"></i>
						</label>
						<p class="note">Preferensi ini disimpan di browser yang sedang Anda gunakan.</p>
						<p v-if="privacyError" class="message error" role="alert">{{ privacyError }}</p>
						<p v-else-if="privacySaved" class="message success" role="status">Preferensi privasi tersimpan di browser ini.</p>
						<button type="button" class="btn primary submit" @click="saveBrowserSettings('privacy')">Simpan preferensi</button>
					</section>

					<section v-else class="card">
						<div class="card-head">
							<span class="head-icon orange"><CreditCard :size="17" /></span>
							<div class="head-grow"><h2>Akses kelas &amp; pembayaran</h2><p>Sekali beli, kelas bisa diakses selamanya.</p></div>
							<router-link :to="{ name: 'PurchaseHistory' }" class="btn line pill">Riwayat pembelian →</router-link>
						</div>
						<p v-if="courseAccess.loading && !courseAccess.data" class="message" role="status">Memuat akses kelas…</p>
						<div v-else-if="courseAccess.error" class="message error" role="alert">
							Akses kelas belum dapat dimuat.
							<button type="button" class="link" @click="courseAccess.reload()">Coba lagi</button>
						</div>
						<p v-else-if="!courseAccess.data?.length" class="message">Belum ada kelas. <router-link :to="{ name: 'Courses' }" class="link">Jelajahi kelas →</router-link></p>
						<ul v-else class="access-list">
							<li v-for="item in courseAccess.data" :key="item.course">
								<router-link :to="{ name: 'CourseDetail', params: { courseName: item.course } }" class="access-row">
									<span class="access-thumb"><img v-if="item.image" :src="item.image" alt="" /><BookOpen v-else :size="20" /></span>
									<span class="access-text">
										<strong>{{ item.title }}</strong>
										<small>{{ item.verb }} {{ formatDay(item.date) }} · {{ item.note }}</small>
									</span>
									<span class="access-badge" :class="item.access.tone">{{ item.access.label }}</span>
								</router-link>
							</li>
						</ul>
					</section>
				</div>
			</div>
		</div>

		<PhotoPickerDialog
			ref="photoPicker"
			v-model="photoOpen"
			:current="currentUser.user_image || ''"
			:saving="photoSaving"
			@select="selectPhoto"
		/>
	</main>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { call, createResource } from 'frappe-ui'
import { Bell, BookOpen, CreditCard, LockKeyhole, Mail, Minus, Plus, ShieldCheck, UserRound } from 'lucide-vue-next'
import { loadLearningPreferences, reminderDays } from '@/utils/learningPreferences'
import ProfileHero from '@/components/Profile/ProfileHero.vue'
import ProfileAvatar from '@/components/Profile/ProfileAvatar.vue'
import PhotoPickerDialog from '@/components/Profile/PhotoPickerDialog.vue'
import { usePhotoChange } from '@/components/Profile/usePhotoChange'
import { usersStore } from '@/stores/user'
import { errorMessage, languages, profileCompleteness, timeZones } from '@/utils/profile'

const route = useRoute()
const router = useRouter()
const { userResource } = usersStore()
const currentUser = computed(() => userResource.data || {})
const completeness = computed(() => profileCompleteness(currentUser.value))

const tabs = [
	{ id: 'account', label: 'Akun', description: 'Foto profil & data akun', icon: UserRound, tone: 'blue' },
	{ id: 'security', label: 'Keamanan', description: 'Password & perangkat', icon: LockKeyhole, tone: 'red' },
	{ id: 'notifications', label: 'Notifikasi', description: 'Kategori & saluran', icon: Bell, tone: 'yellow' },
	{ id: 'learning', label: 'Preferensi belajar', description: 'Target & pengingat', icon: BookOpen, tone: 'purple' },
	{ id: 'privacy', label: 'Privasi', description: 'Peringkat & sertifikat', icon: ShieldCheck, tone: 'green' },
	{ id: 'access', label: 'Akses & pembayaran', description: 'Status kelas', icon: CreditCard, tone: 'orange' },
]
const tabIds = tabs.map(tab => tab.id)
const activeTab = ref(tabIds.includes(route.query.tab) ? route.query.tab : 'account')
watch(() => route.query.tab, tab => tabIds.includes(tab) && (activeTab.value = tab))

function selectTab(id) {
	activeTab.value = id
	router.replace({ query: { ...route.query, tab: id === 'account' ? undefined : id } })
}

const dashboard = createResource({ url: 'lms.lms.participant_dashboard.get_dashboard', auto: true })
const stats = computed(() => [
	{ label: 'Kelas aktif', value: dashboard.data?.stats?.classes ?? 0 },
	{ label: 'Lesson selesai', value: dashboard.data?.stats?.lessons_completed ?? 0 },
	{ label: 'Sertifikat', value: dashboard.data?.achievements?.certificates ?? 0 },
])

const { open: photoOpen, saving: photoSaving, picker: photoPicker, select: selectPhoto } = usePhotoChange()

// Browser-only privacy preferences; declared first because the immediate user watcher restores them.
const privacySettings = reactive({ profileVisible: true, shareProgress: false })
const privacyError = ref('')
const privacySaved = ref(false)
const localKey = suffix => `participant-settings:${currentUser.value.name || 'guest'}:${suffix}`

// Account
const accountForm = reactive({ mobile_no: '', language: 'id', time_zone: 'Asia/Jakarta' })
const savingAccount = ref(false)
const accountError = ref('')
const accountSaved = ref(false)

watch(
	() => userResource.data,
	user => {
		if (!user) return
		accountForm.mobile_no = user.mobile_no || ''
		accountForm.language = languages.some(item => item.value === user.language) ? user.language : 'id'
		accountForm.time_zone = timeZones.some(item => item.value === user.time_zone) ? user.time_zone : 'Asia/Jakarta'
		restorePrivacySettings()
	},
	{ immediate: true }
)

async function saveAccount() {
	accountError.value = ''
	accountSaved.value = false
	savingAccount.value = true
	try {
		await call('lms.lms.participant_dashboard.update_account', { ...accountForm })
		await userResource.reload()
		accountSaved.value = true
	} catch (error) {
		accountError.value = errorMessage(error, 'Data akun belum dapat disimpan. Coba lagi.')
		console.error('Unable to save participant account settings', error)
	} finally {
		savingAccount.value = false
	}
}

// Security
const passwordForm = reactive({ current: '', next: '', confirm: '' })
const savingPassword = ref(false)
const securityError = ref('')
const securitySaved = ref(false)

async function changePassword() {
	securityError.value = ''
	securitySaved.value = false
	if (passwordForm.next.length < 8) return (securityError.value = 'Kata sandi baru harus terdiri dari sedikitnya 8 karakter.')
	if (passwordForm.next !== passwordForm.confirm) return (securityError.value = 'Konfirmasi kata sandi baru tidak cocok.')
	savingPassword.value = true
	try {
		await call('frappe.core.doctype.user.user.update_password', { old_password: passwordForm.current, new_password: passwordForm.next })
		Object.assign(passwordForm, { current: '', next: '', confirm: '' })
		securitySaved.value = true
	} catch (error) {
		securityError.value = errorMessage(error, 'Kata sandi belum dapat diperbarui. Periksa kata sandi saat ini.')
		console.error('Unable to update participant password', error)
	} finally {
		savingPassword.value = false
	}
}

// Notifications
const notificationSettings = ref(null)
const savingNotifications = ref(false)
const notificationError = ref('')
const notificationSaved = ref(false)
const notificationResource = createResource({
	url: 'lms.lms.participant_notifications.get_preferences',
	auto: true,
	onSuccess(data) {
		notificationSettings.value = JSON.parse(JSON.stringify(data))
	},
})
const notificationSave = createResource({ url: 'lms.lms.participant_notifications.save_preferences' })
const notificationCategories = [
	{ key: 'Info', label: 'Informasi & Update', description: 'Pengumuman platform, berita, artikel, dan video edukasi.', color: '#3d5afe' },
	{ key: 'Learning', label: 'Pembelajaran', description: 'Course, lesson, quiz, mini task, task lab, progres belajar, dan sertifikat.', color: '#8b5cf6' },
	{ key: 'Promotion', label: 'Promo & Event', description: 'Diskon course, voucher, bundle, webinar, workshop, dan event terbaru.', color: '#f97316' },
	{ key: 'Success', label: 'Berhasil', description: 'Pembayaran berhasil, course selesai, dan sertifikat diterbitkan.', color: '#16a34a' },
	{ key: 'Reminder', label: 'Pengingat & Peringatan', description: 'Deadline tugas, pengingat belajar, pembayaran tertunda, dan masa akses hampir habis.', color: '#f59e0b' },
	{ key: 'Security', label: 'Keamanan & Masalah', description: 'Login mencurigakan, perubahan password, dan masalah penting pada akun.', color: '#dc2626', locked: true },
]
const hours = Array.from({ length: 24 }, (_, hour) => {
	const value = `${String(hour).padStart(2, '0')}:00`
	return { value, label: value.replace(':', '.') }
})
const whatsappNote = ref(false)

async function toggleChannel(channel) {
	const next = !notificationSettings.value[channel]
	// Browser alerts need the visitor's permission before they are useful.
	if (channel === 'browser' && next && 'Notification' in window && Notification.permission === 'default') {
		await Notification.requestPermission().catch(() => null)
	}
	notificationSettings.value[channel] = next
	saveNotifications()
}

// Changes save as they happen; a change made mid-save is sent right after.
let lastSavedNotifications = null
let notificationSavePending = false
async function saveNotifications() {
	if (savingNotifications.value) {
		notificationSavePending = true
		return
	}
	notificationError.value = ''
	notificationSaved.value = false
	savingNotifications.value = true
	const sent = JSON.parse(JSON.stringify(notificationSettings.value))
	lastSavedNotifications ||= JSON.parse(JSON.stringify(notificationResource.data))
	try {
		const saved = await notificationSave.submit({ preferences: sent })
		lastSavedNotifications = saved
		if (!notificationSavePending) notificationSettings.value = JSON.parse(JSON.stringify(saved))
		notificationSaved.value = true
	} catch (error) {
		notificationSettings.value = JSON.parse(JSON.stringify(lastSavedNotifications))
		notificationSavePending = false
		notificationError.value = errorMessage(error, 'Pengaturan notifikasi belum dapat disimpan.')
		console.error('Unable to save participant notification preferences', error)
	} finally {
		savingNotifications.value = false
		if (notificationSavePending) {
			notificationSavePending = false
			saveNotifications()
		}
	}
}

// Privacy preferences stay in this browser (state declared above the account watcher).
function restorePrivacySettings() {
	try {
		const saved = window.localStorage.getItem(localKey('privacy'))
		if (!saved) return
		const parsed = JSON.parse(saved)
		if (typeof parsed.profileVisible === 'boolean') privacySettings.profileVisible = parsed.profileVisible
		if (typeof parsed.shareProgress === 'boolean') privacySettings.shareProgress = parsed.shareProgress
	} catch (error) {
		privacyError.value = 'Preferensi lokal tidak dapat dibaca.'
		console.error('Unable to read participant settings from browser storage', error)
	}
}

function saveBrowserSettings() {
	privacyError.value = ''
	privacySaved.value = false
	try {
		window.localStorage.setItem(localKey('privacy'), JSON.stringify(privacySettings))
		privacySaved.value = true
	} catch (exception) {
		privacyError.value = 'Preferensi tidak dapat disimpan di browser ini.'
		console.error('Unable to save participant settings to browser storage', exception)
	}
}

// Learning preferences are stored on the server so the dashboard, quiz and player use them.
const learningPreferences = loadLearningPreferences()
const learningForm = ref(null)
const savingLearning = ref(false)
const learningError = ref('')
const learningSaved = ref(false)
watch(() => learningPreferences.data, data => data && (learningForm.value = JSON.parse(JSON.stringify(data))), { immediate: true })

const reminderSummary = computed(() => {
	const form = learningForm.value
	if (!form?.reminder_days.length) return 'Pengingat belajar nonaktif. Pilih minimal satu hari untuk mengaktifkan.'
	const days = reminderDays.filter(day => form.reminder_days.includes(day.value)).map(day => day.label).join(', ')
	const zone = (timeZones.find(item => item.value === currentUser.value.time_zone)?.label || 'WIB').split(' ')[0]
	return `Pengingat dikirim setiap ${days} pukul ${form.reminder_time.replace(':', '.')} ${zone}.`
})

function toggleDay(day) {
	const days = learningForm.value.reminder_days
	learningForm.value.reminder_days = days.includes(day) ? days.filter(item => item !== day) : [...days, day]
}

async function saveLearning() {
	learningError.value = ''
	learningSaved.value = false
	savingLearning.value = true
	try {
		const form = learningForm.value
		const saved = await call('lms.lms.participant_dashboard.save_learning_preferences', { ...form, reminder_days: JSON.stringify(form.reminder_days) })
		learningPreferences.setData(saved)
		learningSaved.value = true
	} catch (error) {
		learningError.value = errorMessage(error, 'Preferensi belajar belum dapat disimpan. Coba lagi.')
		console.error('Unable to save learning preferences', error)
	} finally {
		savingLearning.value = false
	}
}

// Course access
const courseAccess = createResource({ url: 'lms.lms.participant_dashboard.get_course_access', auto: true })
function formatDay(value) {
	const date = new Date(String(value || '').replace(' ', 'T'))
	return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
}
</script>

<style scoped>
.participant-settings{min-height:100%;padding:26px 32px 64px;background:#f5f7fb;color:#1c2140;box-sizing:border-box}
.settings-content{max-width:1130px;margin:0 auto}
.hero-stat{display:flex;flex-direction:column;justify-content:center;width:112px;height:60px;padding:0 12px;border:1px solid rgba(255,255,255,.22);border-radius:12px;background:rgba(255,255,255,.1);box-sizing:border-box}
.hero-stat strong{font-size:22px;line-height:1.1;font-weight:800;color:#fff}
.hero-stat small{margin-top:2px;font-size:12px;color:rgba(255,255,255,.75);white-space:nowrap}
.settings-layout{display:grid;grid-template-columns:282px minmax(0,1fr);gap:24px;align-items:start;margin-top:20px}
.card{padding:20px 22px 22px;border:1px solid #e6e9f2;border-radius:16px;background:#fff}
.settings-panel{display:grid;gap:18px;min-width:0}
.settings-nav{display:grid;gap:4px;padding:10px}
.settings-nav button{display:flex;align-items:center;gap:12px;width:100%;min-height:52px;padding:6px 10px;border:0;border-radius:11px;background:transparent;color:#1c2140;text-align:left;font:inherit;cursor:pointer}
.settings-nav button:hover{background:#f4f6fd}
.nav-icon{display:grid;place-items:center;width:34px;height:34px;flex:none;border-radius:9px}
.nav-text{display:flex;flex-direction:column;min-width:0}
.nav-text strong{font-size:14px;font-weight:700}
.nav-text small{margin-top:1px;font-size:11px;color:#6b7390}
.blue .nav-icon,.head-icon.blue{background:#eaf0ff;color:#3d4ff0}
.red .nav-icon,.head-icon.red{background:#fdecec;color:#d93a42}
.yellow .nav-icon,.head-icon.yellow{background:#fff5d9;color:#c08a12}
.purple .nav-icon,.head-icon.purple{background:#f0ebff;color:#7046e8}
.green .nav-icon,.head-icon.green{background:#e3f6ea;color:#1b8a44}
.orange .nav-icon,.head-icon.orange{background:#fff0e3;color:#e0782a}
.settings-nav button.selected{background:linear-gradient(90deg,#3d4ff0,#7a4cf5);color:#fff;box-shadow:0 6px 16px rgba(61,79,240,.28)}
.settings-nav button.selected .nav-icon{background:rgba(255,255,255,.2);color:#fff}
.settings-nav button.selected small{color:rgba(255,255,255,.85)}
.photo-card{display:flex;align-items:center;gap:16px;padding:18px}
.photo-card h2,.card-head h2{margin:0;font-size:18px;font-weight:800;color:#1c2140}
.photo-card p{margin:6px 0 12px;font-size:13px;line-height:1.45;color:#4a516b}
.actions-left{display:flex;flex-wrap:wrap;gap:10px}
.card-head{display:flex;align-items:flex-start;gap:12px;margin-bottom:16px}
.card-head p{margin:2px 0 0;font-size:13px;color:#6b7390}
.head-icon{display:grid;place-items:center;width:36px;height:36px;flex:none;border-radius:10px}
.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
.grid.single{grid-template-columns:minmax(0,1fr);max-width:480px}
.field{display:block;min-width:0}
.field.narrow{max-width:340px;margin-bottom:6px}
.field>span:first-child{display:block;margin-bottom:6px;font-size:13px;font-weight:700;color:#1c2140}
.field input,.field select{display:block;width:100%;height:44px;padding:0 13px;border:1px solid #d9deee;border-radius:10px;background:#fff;color:#1c2140;font:inherit;font-size:14px;box-sizing:border-box}
.field select{appearance:none;-webkit-appearance:none;padding-right:38px;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%231c2140' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 13px center;cursor:pointer}
.field input:focus,.field select:focus{outline:2px solid #b8c0ff;border-color:#5965f0}
.field small{display:block;margin-top:6px;font-size:12px;color:#6b7390}
.readonly{position:relative;display:block}
.readonly input{padding-right:110px;background:#f7f8fc}
.verified{position:absolute;top:50%;right:10px;transform:translateY(-50%);padding:3px 8px;border-radius:6px;background:#e3f6ea;color:#1b8a44;font-size:11px;font-weight:700}
.btn{display:inline-flex;align-items:center;justify-content:center;height:44px;padding:0 18px;border-radius:10px;font:inherit;font-size:14px;font-weight:800;text-decoration:none;cursor:pointer;white-space:nowrap}
.btn.primary{border:0;background:linear-gradient(90deg,#3d4ff0,#7a4cf5);color:#fff}
.btn.primary:hover{background:linear-gradient(90deg,#2f40dc,#6a3de6)}
.btn.line{border:1.5px solid #d4d9ee;background:#fff;color:#3546d6}
.btn.line:hover{border-color:#a9b2ff;background:#f6f7ff}
.btn:disabled{opacity:.55;cursor:wait}
.submit{margin-top:18px}
.message{margin:14px 0 0;font-size:13px;color:#6b7390}.message.error{color:#c22f45}.message.success{color:#1b8a44}
.link{margin-left:6px;color:#3d4ff0;text-decoration:underline}
h3{margin:18px 0 4px;font-size:13px;font-weight:800;color:#4a516b}
.card-head+h3{margin-top:0}
.toggle-row{position:relative;display:flex;align-items:center;gap:12px;min-height:56px;padding:8px 0;border-top:1px solid #eef0f6;cursor:pointer}
.toggle-row>span{display:flex;flex:1;flex-direction:column;gap:2px}
.toggle-row strong{font-size:14px;color:#1c2140}
.toggle-row small{font-size:12px;color:#6b7390}
.toggle-row input{position:absolute;right:0;width:40px;height:22px;margin:0;opacity:0;cursor:pointer}
.toggle-row i{position:relative;width:38px;height:22px;flex:none;border-radius:20px;background:#d9deea;transition:background .15s}
.toggle-row i:after{position:absolute;top:3px;left:3px;width:16px;height:16px;border-radius:50%;background:#fff;content:"";transition:transform .15s}
.toggle-row input:checked+i{background:#3d4ff0}
.toggle-row input:checked+i:after{transform:translateX(16px)}
.toggle-row input:focus-visible+i{outline:2px solid #3d4ff0;outline-offset:2px}
.toggle-row input:disabled+i{opacity:.6}
.toggle-row.disabled{cursor:not-allowed;opacity:.6}
.note{margin:12px 0 0;font-size:12px;color:#8a91a5}
.category-list{display:grid;gap:12px}
.category-row{display:flex;align-items:center;gap:14px;min-height:62px;padding:10px 12px;border:1px solid #e3e7f1;border-radius:12px;background:#fff;cursor:pointer;box-sizing:border-box}
.category-row:hover{border-color:#c9cff0}
.category-row.locked{cursor:default}
.category-bar{width:6px;height:36px;flex:none;border-radius:4px}
.category-text{display:flex;flex:1;flex-direction:column;gap:2px;min-width:0}
.category-text strong{font-size:14px;font-weight:700;color:#1c2140}
.category-text em{font-style:normal;font-size:11px;font-weight:700;color:#6b7390}
.category-text small{font-size:12px;color:#5d6580}
.switch{position:relative;width:48px;height:28px;flex:none;margin:0;border:0;border-radius:999px;background:#dfe2ea;appearance:none;-webkit-appearance:none;cursor:pointer;transition:background .15s}
.switch:after{position:absolute;top:3px;left:3px;width:22px;height:22px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(20,26,62,.25);content:"";transition:transform .15s}
.switch:checked{background:#3d5afe}
.switch:checked:after{transform:translateX(20px)}
.switch:disabled{background:#9eaaf6;cursor:not-allowed}
.switch:focus-visible{outline:2px solid #3d4ff0;outline-offset:2px}
.channel-title{margin:22px 0 10px;font-size:14px;color:#1c2140}
.channels{display:flex;flex-wrap:wrap;gap:10px}
.channel{height:40px;padding:0 17px;border:1px solid #dfe3f1;border-radius:999px;background:#fff;color:#1c2140;font:inherit;font-size:14px;font-weight:700;cursor:pointer}
.channel:hover{border-color:#a9b2ff}
.channel.on{border-color:#3d5afe;background:#3d5afe;color:#fff}
.channel.on:hover{background:#2f48e0}
.quiet-hours{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin-top:14px;padding:12px 12px;border-radius:12px;background:#f6f7fb;font-size:14px;color:#5d6580}
.quiet-hours strong{color:#1c2140}
.quiet-hours select{height:36px;padding:0 32px 0 12px;border:1px solid #dfe3f1;border-radius:9px;background:#fff url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%231c2140' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E") no-repeat right 10px center;appearance:none;-webkit-appearance:none;color:#1c2140;font:inherit;font-size:14px;cursor:pointer}
.quiet-hours select:focus{outline:2px solid #b8c0ff;border-color:#5965f0}
.message.autosave{min-height:18px;margin-top:10px;font-size:12px}
.goal-box{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:14px 16px;border-radius:12px;background:#eef0fe}
.goal-box strong{display:block;font-size:15px;font-weight:800;color:#1c2140}
.goal-box small{display:block;margin-top:2px;font-size:12px;color:#4a516b}
.stepper{display:flex;align-items:center;gap:8px}
.stepper button{display:grid;place-items:center;width:42px;height:42px;border:1px solid #d4d9ee;border-radius:10px;background:#fff;color:#3d4ff0;cursor:pointer}
.stepper button:hover:not(:disabled){border-color:#a9b2ff;background:#f6f7ff}
.stepper button:disabled{opacity:.45;cursor:not-allowed}
.stepper output{display:flex;flex-direction:column;align-items:center;min-width:60px;line-height:1.1}
.stepper output b{font-size:26px;font-weight:800;color:#3d4ff0}
.stepper output span{font-size:12px;color:#4a516b}
.day-row{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.day{min-width:50px;height:42px;padding:0 12px;border:1px solid #dfe3f1;border-radius:10px;background:#fff;color:#1c2140;font:inherit;font-size:14px;font-weight:700;cursor:pointer}
.day:hover{border-color:#a9b2ff}
.day.on{border-color:#3d5afe;background:#3d5afe;color:#fff}
.time-select{height:42px;padding:0 34px 0 12px;border:1px solid #dfe3f1;border-radius:10px;background:#fff url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%231c2140' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E") no-repeat right 10px center;appearance:none;-webkit-appearance:none;color:#1c2140;font:inherit;font-size:14px;cursor:pointer}
.time-select:focus{outline:2px solid #b8c0ff;border-color:#5965f0}
.reminder-note{margin:8px 0 0;font-size:12px;color:#4a516b}
.category-list.prefs{margin-top:16px}
.head-grow{flex:1;min-width:0}
.btn.pill{height:40px;border-radius:999px;font-size:13px;border-color:#3d4ff0;flex:none}
.access-list{display:grid;gap:12px;margin:0;padding:0;list-style:none}
.access-row{display:flex;align-items:center;gap:12px;padding:10px 12px;border:1px solid #e3e7f1;border-radius:12px;color:inherit;text-decoration:none}
.access-row:hover{border-color:#c4caf8;background:#fafbff}
.access-thumb{display:grid;place-items:center;width:66px;height:44px;flex:none;overflow:hidden;border-radius:8px;background:#e7edff;color:#3d4ff0}
.access-thumb img{width:100%;height:100%;object-fit:cover}
.access-text{display:flex;flex:1;flex-direction:column;gap:2px;min-width:0}
.access-text strong{font-size:14px;font-weight:700;color:#1c2140;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.access-text small{font-size:12px;color:#5d6580}
.access-badge{flex:none;padding:4px 10px;border-radius:999px;font-size:12px;font-weight:700}
.access-badge.green{background:#e3f6ea;color:#1b7a3d}
.access-badge.amber{background:#fff4d6;color:#94640b}
.access-badge.red{background:#fdecec;color:#c22f45}
:global(html[data-theme="dark"] .participant-settings .goal-box){background:#1d2740}
:global(html[data-theme="dark"] .participant-settings .goal-box strong),:global(html[data-theme="dark"] .participant-settings .access-text strong){color:#e4e8f3}
:global(html[data-theme="dark"] .participant-settings .day:not(.on)),:global(html[data-theme="dark"] .participant-settings .stepper button){background-color:#151d32;border-color:#3a476b;color:#e4e8f3}
:global(html[data-theme="dark"] .participant-settings .access-row){border-color:#303c60}
@media(max-width:560px){.goal-box{flex-direction:column;align-items:flex-start}.access-row{flex-wrap:wrap}.access-badge{margin-left:78px}}
:global(html[data-theme="dark"] .participant-settings .category-row){background:#1d2740;border-color:#303c60}
:global(html[data-theme="dark"] .participant-settings .category-text strong),:global(html[data-theme="dark"] .participant-settings .quiet-hours strong),:global(html[data-theme="dark"] .participant-settings .channel-title){color:#e4e8f3}
:global(html[data-theme="dark"] .participant-settings .channel:not(.on)){background:#151d32;border-color:#3a476b;color:#e4e8f3}
:global(html[data-theme="dark"] .participant-settings .quiet-hours){background:#1d2740}
.quick-links{display:grid;gap:10px}
.quick-links a{display:flex;align-items:center;gap:12px;padding:14px;border:1px solid #e6e9f2;border-radius:12px;color:inherit;text-decoration:none}
.quick-links a:hover{border-color:#c4caf8;background:#fafbff}
.quick-links a>span:nth-child(2){display:flex;flex:1;flex-direction:column;gap:2px}
.quick-links strong{font-size:14px;color:#1c2140}.quick-links small{font-size:12px;color:#6b7390}
.participant-settings a:focus-visible,.participant-settings button:focus-visible{outline:2px solid #3d4ff0;outline-offset:2px}
:global(html[data-theme="dark"] .participant-settings){background:#101423;color:#e4e8f3}
:global(html[data-theme="dark"] .participant-settings .card),:global(html[data-theme="dark"] .participant-settings .quick-links a){background:#192138;border-color:#303c60}
:global(html[data-theme="dark"] .participant-settings .settings-nav button:not(.selected)),:global(html[data-theme="dark"] .participant-settings h2),:global(html[data-theme="dark"] .participant-settings .field>span:first-child),:global(html[data-theme="dark"] .participant-settings .toggle-row strong),:global(html[data-theme="dark"] .participant-settings .quick-links strong){color:#e4e8f3}
:global(html[data-theme="dark"] .participant-settings input:not([type="checkbox"])),:global(html[data-theme="dark"] .participant-settings select),:global(html[data-theme="dark"] .participant-settings .btn.line){background-color:#151d32;border-color:#3a476b;color:#e4e8f3}
:global(html[data-theme="dark"] .participant-settings .toggle-row){border-color:#303c60}
@media(max-width:1100px){.settings-layout{grid-template-columns:240px minmax(0,1fr);gap:16px}}
@media(max-width:820px){.participant-settings{padding:20px 14px 40px}.settings-layout{grid-template-columns:1fr}.settings-nav{grid-template-columns:repeat(2,minmax(0,1fr))}.grid{grid-template-columns:1fr}.photo-card{align-items:flex-start}.hero-stat{width:auto;flex:1 1 90px}}
@media(max-width:480px){.settings-nav{grid-template-columns:1fr}.photo-card{flex-direction:column}}
</style>
