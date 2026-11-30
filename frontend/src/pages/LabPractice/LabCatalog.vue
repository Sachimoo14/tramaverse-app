<template>
	<div class="lab-catalog">
		<section class="lc-hero">
			<div>
				<h1>Lab Practice</h1>
				<p>Praktikkan materi kursus langsung di mesin lab: jalankan perintah, temukan jawabannya, dan kumpulkan poin ke Peringkat.</p>
			</div>
			<img :src="mascot" alt="" />
		</section>

		<p v-if="loading" class="lc-note" role="status">Memuat daftar lab…</p>
		<p v-else-if="error" class="lc-note error" role="alert">{{ error }} <button type="button" @click="load">Coba lagi</button></p>
		<div v-else-if="!labs.length" class="lc-empty">
			<h2>Belum ada lab</h2>
			<p>Lab Practice muncul di sini setelah Anda terdaftar di kursus yang memiliki Lab Task.</p>
			<router-link :to="{ name: 'LearningSpace' }">Buka Ruang Belajar →</router-link>
		</div>

		<div v-else class="lc-grid">
			<article v-for="lab in labs" :key="lab.assignment" class="lc-card" :class="{ locked: lab.locked }">
				<div class="lc-cover">
					<img :src="lab.cover || `/assets/lms/lab-practice/${({ windows: 'windows', web: 'web' })[lab.desktop] || 'kali'}.svg`" alt="" />
					<span :class="`lc-os ${lab.desktop}`">{{ ({ windows: 'Windows', linux: 'Linux', web: 'Web · AttackBox Kali' })[lab.desktop] }}</span>
					<span v-if="lab.running" class="lc-live">● Mesin menyala</span>
				</div>
				<div class="lc-body">
					<small>{{ lab.course_title.split(' - ')[0] }} · {{ lab.module_title }}</small>
					<h2>{{ lab.title }}</h2>
					<p>{{ lab.intro }}</p>
					<div class="lc-chips"><span class="lvl">{{ lab.difficulty }}</span><span>± {{ lab.duration_minutes }} menit</span><span v-if="lab.room">{{ lab.tasks }} tugas</span></div>
					<div v-if="lab.room" class="lc-progress">
						<span class="lc-bar" aria-hidden="true"><i :style="{ width: (lab.tasks ? (lab.done / lab.tasks) * 100 : 0) + '%' }"></i></span>
						<small>{{ lab.done }}/{{ lab.tasks }} selesai</small>
					</div>
					<span v-if="lab.locked" class="lc-btn off">🔒 Selesaikan tahap sebelumnya</span>
					<router-link v-else-if="lab.room" class="lc-btn" :to="{ name: 'LabRoom', params: { assignment: lab.assignment } }">
						{{ lab.done === lab.tasks && lab.tasks ? 'Lihat hasil' : lab.done || lab.running ? 'Lanjutkan lab' : 'Mulai lab' }}
					</router-link>
					<router-link v-else class="lc-btn" :to="lessonLink(lab)">Buka di materi</router-link>
				</div>
			</article>
		</div>
	</div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { call } from 'frappe-ui'

const mascot = '/assets/lms/rank/mascot.png'
const labs = ref([])
const loading = ref(true)
const error = ref('')

const lessonLink = lab => {
	const [chapterNumber, lessonNumber] = String(lab.lesson_number || '1-1').split('-')
	return { name: 'Lesson', params: { courseName: lab.course, chapterNumber, lessonNumber }, query: { activity: lab.block_id } }
}

async function load() {
	loading.value = true
	error.value = ''
	try {
		labs.value = await call('lms.lms.lab_practice.list_labs')
	} catch (e) {
		error.value = e?.messages?.[0] || 'Daftar lab belum dapat dimuat.'
	} finally {
		loading.value = false
	}
}

onMounted(() => {
	document.title = 'Lab Practice'
	load()
})
</script>

<style scoped>
.lab-catalog{max-width:1200px;margin:0 auto;padding:26px 32px 48px;color:#1b1f3b;font-family:Inter,Arial,sans-serif}
.lc-hero{position:relative;display:flex;align-items:center;justify-content:space-between;gap:20px;min-height:130px;padding:24px 28px;border-radius:22px;overflow:hidden;color:#fff;background:linear-gradient(105deg,#121640 0%,#1f2470 42%,#3b3fc7 75%,#5b5cf0 100%)}
.lc-hero h1{margin:0 0 6px;font-size:28px;font-weight:800}
.lc-hero p{max-width:560px;margin:0;color:#e3e6fb;font-size:14px;line-height:1.55}
.lc-hero img{width:140px;margin:-24px -8px -30px 0;align-self:flex-end}
.lc-note{padding:30px;text-align:center;color:#5d6580}
.lc-note.error{color:#c22f45}
.lc-note button{color:#3d4ff0;text-decoration:underline}
.lc-empty{margin-top:22px;padding:28px;border:1px dashed #cfd6f0;border-radius:14px;text-align:center}
.lc-empty h2{margin:0 0 6px;font-size:18px;font-weight:800}
.lc-empty p{margin:0 0 10px;color:#5d6580;font-size:14px}
.lc-empty a{color:#3d4ff0;font-weight:800}
.lc-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:20px;margin-top:22px}
.lc-card{display:flex;flex-direction:column;border:1px solid #e6e9f4;border-radius:16px;overflow:hidden;background:#fff;box-shadow:0 2px 8px rgba(20,26,62,.05)}
.lc-card.locked{opacity:.7}
.lc-cover{position:relative;aspect-ratio:16/7;background:#1b2264}
.lc-cover img{width:100%;height:100%;object-fit:cover}
.lc-os{position:absolute;left:12px;top:12px;padding:3px 10px;border-radius:999px;background:#2f49d1;color:#fff;font-size:11.5px;font-weight:800}
.lc-os.linux{background:#6d3fd6}.lc-os.web{background:#13795b}
.lc-live{position:absolute;right:12px;top:12px;padding:3px 10px;border-radius:999px;background:rgba(11,16,38,.85);color:#86efac;font-size:11.5px;font-weight:800}
.lc-body{display:flex;flex-direction:column;gap:8px;flex:1;padding:16px 18px 18px}
.lc-body>small{color:#6b7280;font-size:12px}
.lc-body h2{margin:0;font-size:17px;font-weight:800;line-height:1.3}
.lc-body p{margin:0;color:#4b5268;font-size:13px;line-height:1.55;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.lc-chips{display:flex;flex-wrap:wrap;gap:6px}
.lc-chips span{padding:3px 9px;border-radius:999px;background:#eef1ff;color:#3341b3;font-size:11.5px;font-weight:700}
.lc-chips .lvl{background:#fff3dc;color:#7a4a00}
.lc-progress{display:flex;align-items:center;gap:10px}
.lc-bar{flex:1;height:6px;border-radius:9px;background:#e8ebff;overflow:hidden}
.lc-bar i{display:block;height:100%;background:#3d5afe}
.lc-progress small{color:#4b5268;font-size:12px;font-weight:700}
.lc-btn{display:flex;align-items:center;justify-content:center;margin-top:auto;height:40px;border-radius:9px;background:#3d5afe;color:#fff;font-size:14px;font-weight:800}
.lc-btn:hover{background:#2f49e0;text-decoration:none}
.lc-btn.off{background:#eef0f5;color:#5d6580}
@media(max-width:700px){.lab-catalog{padding:16px 12px 32px}.lc-hero img{display:none}}
:global(html[data-theme='dark'] .lab-catalog){color:#e6e9f5}
:global(html[data-theme='dark'] .lab-catalog .lc-card){background:#182038;border-color:#2c365a}
:global(html[data-theme='dark'] .lab-catalog .lc-body p){color:#b9c1d8}
</style>
