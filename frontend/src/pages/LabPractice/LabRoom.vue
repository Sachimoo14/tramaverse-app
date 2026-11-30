<template>
	<div class="lab-room" :class="{ running }">
		<p v-if="loading" class="lr-note" role="status">Memuat Lab Practice…</p>
		<div v-else-if="loadError" class="lr-note error" role="alert">
			<p>{{ loadError }}</p>
			<router-link :to="{ name: 'LearningSpace' }">← Kembali ke Ruang Belajar</router-link>
		</div>

		<template v-else-if="room">
			<!-- Header: cover, title, chips and room progress. -->
			<section class="lr-hero">
				<div class="lr-cover"><img :src="cover" alt="" @error="coverFailed = true" /></div>
				<div class="lr-head">
					<nav class="lr-crumb" aria-label="Breadcrumb">
						<router-link :to="{ name: 'Dashboard' }">Dasbor</router-link> /
						<router-link :to="{ name: 'CourseDetail', params: { courseName: room.course } }">{{ courseShort }}</router-link> /
						<router-link :to="lessonLink">Modul {{ room.module_number }}</router-link>
					</nav>
					<h1>{{ room.title }}</h1>
					<p>{{ subtitle }}</p>
					<div class="lr-chips">
						<span class="c-lab">Lab Practice</span>
						<span :class="`c-os ${room.desktop}`">{{ osLabel }}</span>
						<span class="c-level">{{ room.difficulty }}</span>
						<span>± {{ room.duration_minutes }} menit</span>
						<span>{{ room.tasks.length }} tugas · {{ questionCount }} soal</span>
					</div>
				</div>
				<div class="lr-progress">
					<div><span>Progres ruang</span><b>{{ percent }}%</b></div>
					<span class="lr-bar" role="progressbar" aria-label="Progres ruang" :aria-valuenow="percent" aria-valuemin="0" aria-valuemax="100"><i :style="{ width: percent + '%' }"></i></span>
					<small>{{ room.done }} dari {{ room.tasks.length }} soal benar · {{ room.points }} poin</small>
				</div>
				<img v-if="!running" class="lr-mascot" :src="mascot" alt="" />
			</section>

			<p v-if="notice" class="lr-banner" :class="notice.tone" role="status">{{ notice.text }}</p>

			<!-- Machine off: tasks with a start card, plus the task list and lab rules. -->
			<div v-if="!running" class="lr-grid">
				<main class="lr-main">
					<section class="lr-start">
						<span class="lr-start-icon" aria-hidden="true"><Monitor :size="26" /></span>
						<div>
							<h2>Mesin lab {{ machineName }}</h2>
							<p>{{ startText }}</p>
							<small>Status: {{ machineExpired ? 'waktu habis, mesin mati' : 'mati' }}</small>
						</div>
						<button type="button" :disabled="busy" @click="start()"><Play :size="16" fill="currentColor" aria-hidden="true" />{{ busy ? 'Menyalakan…' : 'Mulai mesin' }}</button>
					</section>
					<LabTaskList v-bind="taskProps" v-model:open="openTask" @action="act" @answered="answered" />
					<p v-if="room.completed" class="lr-banner ok" role="status">✓ Semua tugas selesai. Lab Task lulus otomatis dan tercatat di progres kursus.</p>
				</main>
				<aside class="lr-side" aria-label="Ringkasan lab">
					<section class="lr-card">
						<h2>Daftar tugas</h2>
						<ul class="lr-list">
							<li v-for="(task, index) in room.tasks" :key="index" :class="{ done: task.done }">
								<i aria-hidden="true"></i>
								<button type="button" @click="openTask = index">Tugas {{ index + 1 }} · {{ task.title }}</button>
								<small>{{ task.done ? '✓ Selesai' : '0/1 soal' }}</small>
							</li>
						</ul>
					</section>
					<section class="lr-card">
						<h2>Aturan lab</h2>
						<ul class="lr-rules">
							<li>Mesin hanya untuk latihan; jangan menyerang alamat lain.</li>
							<li>Sisa waktu bisa diperpanjang +1 jam (maks. {{ room.max_minutes / 60 }} jam).</li>
							<li>Progres jawaban tersimpan walau mesin dimatikan.</li>
							<li>Setiap soal benar memberi {{ room.points_per_task }} poin ke Peringkat.</li>
						</ul>
					</section>
					<section v-if="room.mini_task" class="lr-card soft">
						<h2>Belum paham dasarnya?</h2>
						<p>Kerjakan {{ room.mini_task.title }} dulu sebelum masuk lab.</p>
						<router-link :to="miniTaskLink">Buka Mini Task →</router-link>
					</section>
				</aside>
			</div>

			<!-- Machine on: tasks on the left, the machine on the right. -->
			<div v-else class="lr-split">
				<div class="lr-tasks-scroll">
					<LabTaskList v-bind="taskProps" v-model:open="openTask" @action="act" @answered="answered" />
					<p v-if="room.completed" class="lr-banner ok" role="status">✓ Semua tugas selesai. Lab Task lulus otomatis dan tercatat di progres kursus.</p>
				</div>
				<LabMachine
					ref="machineRef"
					:room="room"
					:remaining="remaining"
					:can-extend="Boolean(room.machine.can_extend)"
					:session="room.machine.session || 0"
					:busy="busy"
					@extend="control('extend')"
					@reset="control('reset')"
					@stop="control('stop')"
				/>
			</div>
		</template>
	</div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { call } from 'frappe-ui'
import { Monitor, Play } from 'lucide-vue-next'
import LabTaskList from '@/components/LabPractice/LabTaskList.vue'
import LabMachine from '@/components/LabPractice/LabMachine.vue'
import { createShell } from '@/utils/labShell'
import { useSidebar } from '@/stores/sidebar'

const mascot = '/assets/lms/rank/mascot.png'
const route = useRoute()
const sidebar = useSidebar()
const room = ref(null)
const loading = ref(true)
const loadError = ref('')
const busy = ref(false)
const notice = ref(null)
const openTask = ref(0)
const coverFailed = ref(false)
const machineRef = ref(null)
const now = ref(Date.now())
let expiresAt = 0
let ticker = null
let sidebarBefore = null

const running = computed(() => room.value?.machine?.status === 'on')
const machineExpired = computed(() => Boolean(room.value?.machine?.expired))
const remaining = computed(() => Math.max(0, Math.round((expiresAt - now.value) / 1000)))
const percent = computed(() => (room.value?.tasks.length ? Math.round((room.value.done / room.value.tasks.length) * 100) : 0))
const questionCount = computed(() => room.value?.tasks.filter(task => task.needs_answer).length || 0)
const courseShort = computed(() => (room.value?.course_title || '').split(' - ')[0])
const machineName = computed(() => ({ windows: 'Windows', linux: 'Linux', web: 'AttackBox Kali + target' })[room.value?.desktop])
const osLabel = computed(() => ({ windows: 'Windows', linux: 'Linux', web: 'Web · AttackBox Kali' })[room.value?.desktop] || room.value?.os)
const cover = computed(() => (!coverFailed.value && room.value?.cover) || `/assets/lms/lab-practice/${({ windows: 'windows', web: 'web' })[room.value?.desktop] || 'kali'}.svg`)
const subtitle = computed(() => {
	if (!running.value) return room.value.intro
	return {
		windows: 'Jalankan perintah di desktop Windows sebelah kanan, lalu jawab soal di sebelah kiri.',
		linux: 'Jalankan perintah di terminal Linux sebelah kanan, lalu jawab soal di sebelah kiri.',
		web: 'Gunakan Firefox atau Terminal di AttackBox Kali sebelah kanan, lalu jawab soal di sebelah kiri.',
	}[room.value.desktop]
})
const startText = computed(() => ({
	windows: 'Desktop Windows dijalankan di browser Anda — tidak perlu instal apa pun.',
	linux: 'Desktop Linux bergaya Kali dijalankan di browser Anda — tidak perlu instal apa pun.',
	web: 'AttackBox Kali dan server target dijalankan di browser Anda — tidak perlu instal apa pun.',
})[room.value?.desktop] + ` Waktu pakai ${room.value?.session_minutes / 60} jam dan bisa diperpanjang.`)
const lessonParams = computed(() => {
	const [chapterNumber, lessonNumber] = String(room.value?.lesson_number || '1-1').split('-')
	return { courseName: room.value?.course, chapterNumber, lessonNumber }
})
const lessonLink = computed(() => ({ name: 'Lesson', params: lessonParams.value, query: room.value?.block_id ? { activity: room.value.block_id } : {} }))
const miniTaskLink = computed(() => ({ name: 'Lesson', params: lessonParams.value, query: { activity: room.value?.mini_task?.block_id } }))
const desktopFiles = computed(() => (room.value ? createShell(room.value).files().map(file => file.name) : []))
const taskProps = computed(() => ({
	assignment: room.value.assignment,
	tasks: room.value.tasks,
	running: running.value,
	busy: busy.value,
	desktop: room.value.desktop,
	desktopFiles: desktopFiles.value,
	points: room.value.points_per_task,
}))

function setMachine(machine) {
	room.value.machine = machine
	expiresAt = machine.status === 'on' ? Date.now() + machine.remaining * 1000 : 0
	now.value = Date.now()
}

async function load() {
	loading.value = true
	loadError.value = ''
	try {
		room.value = await call('lms.lms.lab_practice.get_room', { assignment: route.params.assignment })
		setMachine(room.value.machine)
		const next = room.value.tasks.findIndex(task => !task.done)
		openTask.value = next < 0 ? 0 : next
		document.title = `${room.value.title} · Lab Practice`
	} catch (error) {
		loadError.value = error?.messages?.[0] || 'Lab Practice belum dapat dibuka.'
	} finally {
		loading.value = false
	}
}

async function control(action) {
	if (busy.value) return
	if (action === 'stop' && !window.confirm('Matikan mesin lab? Jawaban Anda tetap tersimpan.')) return
	if (action === 'reset' && !window.confirm('Reset mesin ke kondisi awal? Isi terminal akan dihapus, jawaban tetap tersimpan.')) return
	busy.value = true
	notice.value = null
	try {
		setMachine(await call('lms.lms.lab_practice.machine', { assignment: room.value.assignment, action }))
		if (action === 'extend') notice.value = { tone: 'ok', text: 'Waktu mesin ditambah 1 jam.' }
		if (action === 'stop') notice.value = { tone: 'info', text: 'Mesin dimatikan. Jawaban Anda tetap tersimpan.' }
	} catch (error) {
		notice.value = { tone: 'bad', text: error?.messages?.[0] || 'Mesin belum dapat dikendalikan. Coba lagi.' }
	} finally {
		busy.value = false
	}
}

async function start() {
	if (!running.value) await control('start')
	return running.value
}

async function act(action) {
	if (!(await start())) return
	await nextTick()
	if (action === 'terminal') machineRef.value?.openTerminal()
	if (action === 'browser') machineRef.value?.openBrowser()
}

function answered({ index, answer, result }) {
	const task = room.value.tasks[index]
	task.done = true
	task.answer = answer
	room.value.done = result.done
	room.value.points = result.points
	if (result.completed && !room.value.completed) {
		room.value.completed = true
		window.dispatchEvent(new CustomEvent('tramaverse:learning-updated'))
	}
	const next = room.value.tasks.findIndex((item, i) => i > index && !item.done)
	if (next >= 0) setTimeout(() => (openTask.value = next), 700)
}

// The machine gets the room: fold the sidebar while it runs, restore it afterwards.
watch(running, value => {
	if (value) {
		if (sidebarBefore === null) sidebarBefore = sidebar.isSidebarCollapsed
		sidebar.isSidebarCollapsed = true
	} else if (sidebarBefore !== null) {
		sidebar.isSidebarCollapsed = sidebarBefore
		sidebarBefore = null
	}
})

ticker = setInterval(() => {
	now.value = Date.now()
	if (running.value && remaining.value <= 0) {
		room.value.machine = { status: 'off', expired: true }
		notice.value = { tone: 'info', text: 'Waktu mesin habis. Jawaban Anda tetap tersimpan — nyalakan lagi untuk melanjutkan.' }
	}
}, 1000)

onBeforeUnmount(() => {
	clearInterval(ticker)
	if (sidebarBefore !== null) sidebar.isSidebarCollapsed = sidebarBefore
})

watch(() => route.params.assignment, value => value && load(), { immediate: true })
</script>

<style scoped>
.lab-room{box-sizing:border-box;width:100%;min-width:0;max-width:none;margin:0;padding:26px 32px 40px;color:#1b1f3b;font-family:Inter,Arial,sans-serif}
.lr-note{padding:40px;text-align:center;color:#5d6580}
.lr-note.error{color:#c22f45}
.lr-note a{color:#3d4ff0;font-weight:700}
/* Hero */
.lr-hero{position:relative;display:flex;align-items:center;gap:20px;min-height:132px;padding:20px 24px;border-radius:22px;overflow:hidden;color:#fff;background:linear-gradient(105deg,#121640 0%,#1f2470 42%,#3b3fc7 75%,#5b5cf0 100%)}
.lr-hero::before{content:'';position:absolute;inset:0;background-image:linear-gradient(rgba(255,255,255,.05) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.05) 1px,transparent 1px);background-size:22px 22px;pointer-events:none}
.lr-hero>*{position:relative}
.lr-cover{flex:none;width:180px;height:102px;border:3px solid rgba(255,255,255,.22);border-radius:14px;overflow:hidden;background:#2b3a9c;box-shadow:0 8px 18px rgba(0,0,0,.25)}
.running .lr-cover{width:116px;height:68px;border-radius:12px}
.lr-cover img{width:100%;height:100%;object-fit:cover}
.lr-head{flex:1;min-width:0}
.lr-crumb{margin-bottom:4px;color:#d4d8f5;font-size:12.5px}
.lr-crumb a{color:inherit}
.lr-crumb a:hover{color:#fff;text-decoration:underline}
.lr-head h1{margin:0;font-size:27px;font-weight:800;line-height:1.2;letter-spacing:-.01em}
.lr-head p{max-width:620px;margin:6px 0 10px;color:#e3e6fb;font-size:14px;line-height:1.5}
.lr-chips{display:flex;flex-wrap:wrap;gap:7px}
.lr-chips span{padding:3px 10px;border-radius:999px;background:rgba(255,255,255,.16);font-size:12px;font-weight:800}
.lr-chips .c-lab{background:#14706a}
.lr-chips .c-os.windows{background:#2f49d1}
.lr-chips .c-os.linux{background:#6d3fd6}
.lr-chips .c-os.web{background:#13795b}
.lr-chips .c-level{background:#fdf0c4;color:#7a4a00}
.lr-progress{flex:none;width:220px;display:flex;flex-direction:column;gap:8px;font-size:13px}
.lr-progress>div{display:flex;justify-content:space-between;color:#e3e6fb}
.lr-progress b{color:#fff;font-size:14px}
.lr-bar{display:block;height:7px;border-radius:9px;background:rgba(255,255,255,.22);overflow:hidden}
.lr-bar i{display:block;height:100%;border-radius:inherit;background:#5ee6e0;transition:width .3s}
.lr-progress small{color:#c9cef3;font-size:12px}
.lr-mascot{flex:none;align-self:flex-end;width:150px;margin:-14px -10px -22px 0}
.lr-banner{margin:14px 0 0;padding:10px 14px;border-radius:10px;font-size:13px;font-weight:700}
.lr-banner.ok{background:#e3f6ea;color:#1b7a3d}
.lr-banner.info{background:#eef1ff;color:#3341b3}
.lr-banner.bad{background:#fdecec;color:#c22f45}
/* Machine off */
.lr-grid{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:24px;margin-top:20px;align-items:start}
.lr-main{display:flex;flex-direction:column;gap:12px;min-width:0}
.lr-start{display:flex;align-items:center;gap:18px;padding:20px 20px;border:2px solid #2b3290;border-radius:14px;background:linear-gradient(100deg,#161a45,#1d2163);color:#fff}
.lr-start-icon{display:grid;place-items:center;flex:none;width:64px;height:64px;border-radius:14px;background:#252a64;color:#5ee6e0}
.lr-start div{flex:1;min-width:0}
.lr-start h2{margin:0 0 4px;font-size:18px;font-weight:800}
.lr-start p{margin:0;color:#d6daf5;font-size:13.5px;line-height:1.5}
.lr-start small{display:block;margin-top:4px;color:#9fb0ff;font-size:12px}
.lr-start button{display:inline-flex;align-items:center;gap:10px;flex:none;height:46px;padding:0 26px;border:0;border-radius:10px;background:#67e4f0;color:#0d1240;font-size:16px;font-weight:800;cursor:pointer}
.lr-start button:hover:not(:disabled){background:#86ecf5}
.lr-start button:disabled{opacity:.7;cursor:wait}
.lr-side{display:flex;flex-direction:column;gap:16px}
.lr-card{padding:18px 18px;border:1px solid #e6e9f4;border-radius:14px;background:#fff}
.lr-card h2{margin:0 0 14px;font-size:17px;font-weight:800}
.lr-list{display:flex;flex-direction:column;gap:12px;margin:0;padding:0;list-style:none}
.lr-list li{display:flex;align-items:center;gap:10px;font-size:13px}
.lr-list i{flex:none;width:9px;height:9px;border-radius:50%;background:#d4d8e6}
.lr-list li.done i{background:#22b14c}
.lr-list button{flex:1;min-width:0;padding:0;border:0;background:none;color:#1b1f3b;text-align:left;font:inherit;line-height:1.35;cursor:pointer}
.lr-list button:hover{color:#3d4ff0}
.lr-list small{flex:none;color:#6b7280;font-size:12px}
.lr-rules{margin:0;padding-left:16px;color:#4b5268;font-size:13px;line-height:1.55}
.lr-rules li{margin-bottom:8px}
.lr-rules li::marker{color:#3d4ff0}
.lr-card.soft{background:#f3f6ff;border-color:#dde4fb}
.lr-card.soft h2{margin-bottom:6px;font-size:14px}
.lr-card.soft p{margin:0 0 8px;color:#4b5268;font-size:13px;line-height:1.5}
.lr-card.soft a{color:#3d4ff0;font-size:13px;font-weight:800}
/* Machine on */
.lr-split{display:grid;grid-template-columns:minmax(340px,530px) minmax(0,1fr);gap:24px;margin-top:20px;height:max(620px,calc(100vh - 250px))}
.lr-tasks-scroll{min-height:0;overflow-y:auto;padding:0 6px 4px 0;scrollbar-width:thin}
.running .lr-hero{min-height:0;padding:16px 20px}
.running .lr-head h1{font-size:25px}
@media(max-width:1180px){.lr-grid{grid-template-columns:1fr}.lr-mascot{display:none}}
@media(max-width:1020px){.lr-split{grid-template-columns:1fr;height:auto}.lr-split .lab-machine{height:620px}.lr-tasks-scroll{overflow:visible}}
@media(max-width:760px){.lab-room{padding:16px 12px 32px}.lr-hero{flex-wrap:wrap;padding:16px}.lr-cover{width:116px;height:68px}.lr-progress{width:100%}.lr-head h1{font-size:21px}.lr-start{flex-wrap:wrap}.lr-start button{width:100%;justify-content:center}.lr-split .lab-machine{height:540px}}
:global(html[data-theme='dark'] .lab-room){color:#e6e9f5}
:global(html[data-theme='dark'] .lab-room .lr-card){background:#182038;border-color:#2c365a}
:global(html[data-theme='dark'] .lab-room .lr-card.soft){background:#1e2848}
:global(html[data-theme='dark'] .lab-room .lr-list button){color:#e6e9f5}
:global(html[data-theme='dark'] .lab-room .lr-rules),:global(html[data-theme='dark'] .lab-room .lr-card.soft p){color:#b9c1d8}
</style>
