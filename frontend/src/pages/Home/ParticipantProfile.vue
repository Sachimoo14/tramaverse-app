<template>
	<main class="participant-profile">
		<div class="profile-content">
			<ProfileHero
				:avatar="person.user_image || ''"
				crumb="Profil saya"
				:title="person.full_name || 'Peserta TramaVerse'"
				:subtitle="subtitle"
				:completeness="completeness"
			>
				<router-link :to="{ name: 'ParticipantProfileEdit' }" class="hero-button"><Pencil :size="16" /> Edit profil</router-link>
			</ProfileHero>

			<div v-if="profile.error" class="load-error" role="alert">
				Profil belum dapat dimuat.
				<button type="button" @click="profile.reload()">Coba lagi</button>
			</div>

			<div class="profile-layout">
				<div class="profile-main">
					<section class="stat-row" aria-label="Ringkasan belajar">
						<article v-for="stat in stats" :key="stat.label" class="card stat-card">
							<small>{{ stat.label }}</small><strong>{{ stat.value }}</strong>
						</article>
					</section>

					<section class="card">
						<h2>Minat belajar</h2>
						<div class="chips">
							<span v-for="interest in person.interests || []" :key="interest" class="chip">{{ interest }}</span>
							<router-link :to="{ name: 'ParticipantProfileEdit', query: { minat: '1' } }" class="chip add">+ Tambah minat</router-link>
						</div>
					</section>

					<section class="card">
						<h2>Kelas yang diikuti</h2>
						<p v-if="dashboard.loading && !courses.length" class="muted" role="status">Memuat kelas…</p>
						<p v-else-if="dashboard.error" class="muted" role="alert">Daftar kelas belum dapat dimuat.</p>
						<p v-else-if="!courses.length" class="muted">Belum ada kelas yang diikuti. <router-link :to="{ name: 'Courses' }">Jelajahi kelas →</router-link></p>
						<ul v-else class="course-list">
							<li v-for="course in courses" :key="course.name">
								<router-link :to="courseLink(course)" class="course-row">
									<span class="thumb"><img v-if="course.image" :src="course.image" alt="" /><BookOpen v-else :size="20" /></span>
									<span class="course-body">
										<span class="course-top"><strong>{{ course.title }}</strong><b>{{ Math.round(course.progress || 0) }}%</b></span>
										<span class="bar" aria-hidden="true"><i :style="{ width: `${course.progress || 0}%` }"></i></span>
										<small>{{ courseStatus(course) }}</small>
									</span>
								</router-link>
							</li>
						</ul>
					</section>

					<section class="card">
						<h2>Pencapaian</h2>
						<div class="achievements">
							<article v-for="badge in achievements" :key="badge.key" class="badge" :class="{ locked: !badge.unlocked }">
								<span class="badge-icon"><component :is="badge.icon" :size="20" /></span>
								<strong>{{ badge.title }}</strong>
								<small>{{ badge.description }}</small>
							</article>
						</div>
					</section>
				</div>

				<aside class="profile-side">
					<ProfileChecklist :person="person" :action="{ name: 'ParticipantProfileEdit' }" />
					<section class="card contact">
						<h2>Informasi kontak</h2>
						<dl>
							<dt>Email</dt><dd>{{ person.email || '—' }}</dd>
							<dt>WhatsApp</dt><dd>{{ person.mobile_no || 'Belum ditambahkan' }}</dd>
							<dt>LinkedIn</dt><dd><a v-if="person.linkedin" :href="person.linkedin" target="_blank" rel="noopener">{{ shortLink(person.linkedin) }}</a><template v-else>Belum ditambahkan</template></dd>
							<dt>GitHub</dt><dd><a v-if="person.github" :href="person.github" target="_blank" rel="noopener">{{ shortLink(person.github) }}</a><template v-else>Belum ditambahkan</template></dd>
						</dl>
						<router-link :to="{ name: 'ParticipantSettings', query: { tab: 'privacy' } }" class="privacy-link">Atur privasi profil di Pengaturan →</router-link>
					</section>
				</aside>
			</div>
		</div>
	</main>
</template>

<script setup>
import { computed } from 'vue'
import { createResource } from 'frappe-ui'
import { Award, BookOpen, CircleHelp, Flame, Pencil } from 'lucide-vue-next'
import ProfileHero from '@/components/Profile/ProfileHero.vue'
import ProfileChecklist from '@/components/Profile/ProfileChecklist.vue'
import { usersStore } from '@/stores/user'
import { joinedLabel, profileCompleteness } from '@/utils/profile'

const { userResource } = usersStore()
const profile = createResource({ url: 'lms.lms.participant_dashboard.get_profile', auto: true })
const dashboard = createResource({ url: 'lms.lms.participant_dashboard.get_dashboard', auto: true })

// Fall back to the session user while the profile request is in flight.
const person = computed(() => profile.data || userResource.data || {})
const completeness = computed(() => profileCompleteness(person.value))
const courses = computed(() => dashboard.data?.courses || [])
const progress = computed(() => profile.data?.achievements || {})

const subtitle = computed(() => {
	const p = person.value
	return [p.username && `@${p.username}`, p.profession, p.city, joinedLabel(p.creation)].filter(Boolean).join(' · ')
})

const stats = computed(() => [
	{ label: 'Kelas diikuti', value: dashboard.data?.stats?.classes ?? 0 },
	{ label: 'Lesson selesai', value: progress.value.lessons_completed ?? 0 },
	{ label: 'Kuis lulus', value: progress.value.quizzes_passed ?? 0 },
	{ label: 'Sertifikat', value: progress.value.certificates ?? 0 },
])

const achievements = computed(() => {
	const a = progress.value
	const days = a.study_days_this_week || 0
	return [
		{ key: 'lesson', icon: BookOpen, unlocked: a.lessons_completed > 0, title: 'Lesson pertama', description: a.lessons_completed > 0 ? 'Menyelesaikan lesson pertama' : 'Belum terbuka · selesaikan satu lesson' },
		days >= 2
			? { key: 'streak', icon: Flame, unlocked: true, title: `Rajin ${days} hari`, description: `Belajar ${days} hari minggu ini` }
			: { key: 'streak', icon: Flame, unlocked: false, title: 'Rajin belajar', description: 'Belum terbuka · belajar 2 hari minggu ini' },
		{ key: 'quiz', icon: CircleHelp, unlocked: a.quizzes_passed > 0, title: 'Kuis pertama', description: a.quizzes_passed > 0 ? 'Lulus kuis pertama' : 'Belum terbuka · lulus kuis pertama' },
		{ key: 'certificate', icon: Award, unlocked: a.certificates > 0, title: 'Sertifikat pertama', description: a.certificates > 0 ? 'Mendapat sertifikat pertama' : 'Belum terbuka · menyelesaikan satu kelas' },
	]
})

function courseStatus(course) {
	const value = course.progress || 0
	if (value >= 100) return 'Selesai'
	if (value <= 0) return 'Belum dimulai'
	return course.next_lesson_title ? `Berlangsung · berikutnya ${course.next_lesson_title}` : 'Berlangsung'
}

function courseLink(course) {
	if (course.route) return { name: 'Lesson', params: { courseName: course.name, ...course.route } }
	return { name: 'CourseDetail', params: { courseName: course.name } }
}

function shortLink(url) {
	return url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')
}
</script>

<style scoped>
.participant-profile{min-height:100%;padding:30px 32px 64px;background:#f5f7fb;color:#1c2140;box-sizing:border-box}
.profile-content{max-width:1130px;margin:0 auto}
.hero-button{display:inline-flex;align-items:center;gap:8px;height:44px;padding:0 20px;border-radius:11px;background:#fff;color:#1f2a6b;font-size:14px;font-weight:800;text-decoration:none;box-shadow:0 4px 14px rgba(10,14,50,.2)}
.hero-button:hover{background:#eef1ff}
.load-error{margin-top:14px;font-size:13px;color:#c22f45}.load-error button{margin-left:6px;color:#3d4ff0;text-decoration:underline}
.profile-layout{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:24px;align-items:start;margin-top:18px}
.profile-main,.profile-side{display:grid;gap:18px}
.card{padding:18px 20px 20px;border:1px solid #e6e9f2;border-radius:16px;background:#fff}
.card h2{margin:0 0 12px;font-size:17px;font-weight:800;color:#1c2140}
.stat-row{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
.stat-card{padding:16px 16px 14px}
.stat-card small{display:block;font-size:12px;color:#7a829a}
.stat-card strong{display:block;margin-top:4px;font-size:22px;font-weight:800;color:#1c2140}
.chips{display:flex;flex-wrap:wrap;gap:8px}
.chip{display:inline-flex;align-items:center;height:30px;padding:0 12px;border-radius:999px;background:#eef1ff;color:#3546d6;font-size:13px;font-weight:700}
.chip.add{border:1.5px dashed #6d7cf5;background:#fff;text-decoration:none}
.chip.add:hover{background:#f3f5ff}
.muted{margin:0;font-size:13px;color:#7a829a}.muted a{color:#3d4ff0;font-weight:700}
.course-list{display:grid;gap:4px;margin:0;padding:0;list-style:none}
.course-row{display:flex;align-items:center;gap:12px;padding:6px 0;color:inherit;text-decoration:none;border-radius:10px}
.course-row:hover strong{color:#3d4ff0}
.thumb{display:grid;place-items:center;width:72px;height:48px;flex:none;overflow:hidden;border-radius:9px;background:#e7edff;color:#3d4ff0}
.thumb img{width:100%;height:100%;object-fit:cover}
.course-body{min-width:0;flex:1}
.course-top{display:flex;justify-content:space-between;gap:10px}
.course-top strong{font-size:14px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.course-top b{font-size:13px}
.bar{display:block;height:5px;margin:5px 0;border-radius:9px;background:#e8eaff;overflow:hidden}
.bar i{display:block;height:100%;border-radius:inherit;background:#4b46e5}
.course-body small{display:block;font-size:12px;color:#7a829a}
.achievements{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
.badge{display:flex;flex-direction:column;align-items:center;gap:4px;padding:16px 10px;border-radius:12px;background:#eef2ff;text-align:center}
.badge-icon{display:grid;place-items:center;width:38px;height:38px;margin-bottom:6px;border-radius:50%;background:#fff;color:#3d4ff0}
.badge strong{font-size:13px;font-weight:800;color:#1c2140}
.badge small{font-size:11px;line-height:1.4;color:#5d6580}
.badge.locked{background:#f3f4f8}
.badge.locked .badge-icon{color:#a2a8ba}
.badge.locked strong{color:#5d6580}.badge.locked small{color:#959bb0}
.contact dl{display:grid;gap:10px;margin:0}
.contact dt{font-size:13px;color:#7a829a}
.contact dd{margin:-8px 0 0;font-size:14px;font-weight:700;color:#1c2140;overflow-wrap:anywhere}
.contact dd a{color:#3546d6}
.privacy-link{display:inline-block;margin-top:14px;font-size:13px;font-weight:700;color:#3d4ff0;text-decoration:none}
.privacy-link:hover{text-decoration:underline}
.participant-profile a:focus-visible,.participant-profile button:focus-visible{outline:2px solid #3d4ff0;outline-offset:3px}
:global(html[data-theme="dark"] .participant-profile){background:#101423;color:#e4e8f3}
:global(html[data-theme="dark"] .participant-profile .card){background:#192138;border-color:#303c60}
:global(html[data-theme="dark"] .participant-profile .card h2),:global(html[data-theme="dark"] .participant-profile .stat-card strong),:global(html[data-theme="dark"] .participant-profile .badge strong),:global(html[data-theme="dark"] .participant-profile .contact dd){color:#e4e8f3}
:global(html[data-theme="dark"] .participant-profile .badge){background:#232e4d}
:global(html[data-theme="dark"] .participant-profile .chip.add){background:transparent}
@media(max-width:1100px){.profile-layout{grid-template-columns:1fr}}
@media(max-width:760px){.participant-profile{padding:20px 14px 40px}.stat-row,.achievements{grid-template-columns:repeat(2,minmax(0,1fr))}}
</style>
