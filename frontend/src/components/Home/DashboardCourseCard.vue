<template>
	<article class="participant-course-card" :data-course="course.name">
		<router-link :to="destination" class="participant-course-cover" :class="{ 'has-status': enrolled }" tabindex="-1" aria-hidden="true">
			<img v-if="course.image && failedImage !== course.image" :src="course.image" :alt="course.title" @error="failedImage = course.image" />
			<span v-else class="participant-cover-title">{{ course.title }}</span>
			<span v-if="enrolled" class="participant-course-status" :class="stateClass">{{ course.status_label }}</span>
		</router-link>
		<div class="participant-course-body">
			<div class="participant-course-category"><ShieldCheck :size="12" aria-hidden="true" />{{ course.category || 'Course' }}</div>
			<h3><router-link :to="destination" class="participant-course-title">{{ course.title }}</router-link></h3>
			<template v-if="enrolled">
				<div v-if="course.last_lesson_title || course.next_lesson_title" class="participant-lesson-summary"><p v-if="course.last_lesson_title">Terakhir: {{ course.last_lesson_title }}</p><p v-if="course.next_lesson_title">Berikutnya: {{ course.next_lesson_title }}</p><p>Akses aktif<span v-if="course.access_until"> hingga {{ course.access_until }}</span></p></div>
				<div class="participant-course-progress"><span>{{ course.chapter_count }} modul · {{ course.lesson_count }} lesson</span><span>{{ Math.round(course.progress) }}%</span></div>
				<progress :value="course.progress" max="100" :aria-label="`Progress ${course.title}`" />
			</template>
			<template v-else>
				<div class="participant-course-tags"><span><Layers :size="12" aria-hidden="true" />{{ course.chapter_count }} Modul</span><span><List :size="12" aria-hidden="true" />{{ course.lessons || 0 }} Lesson</span></div>
				<strong class="participant-course-price">{{ course.paid_course ? course.price : 'Gratis' }}</strong>
			</template>
			<router-link :to="destination" class="participant-course-button" :class="{ outlined: enrolled && course.progress >= 100 }">{{ enrolled ? (course.progress >= 100 ? 'Lihat Kelas' : course.progress ? 'Lanjutkan' : 'Mulai Belajar') : (course.paid_course ? 'Order' : 'Lihat Course') }}</router-link>
		</div>
	</article>
</template>
<script setup>
import { computed, ref } from 'vue'
import { ShieldCheck, Layers, List } from 'lucide-vue-next'
const props = defineProps({ course: { type: Object, required: true }, enrolled: Boolean, destination: { type: Object, required: true } })
const failedImage = ref(null)
const stateClass = computed(() => props.course.progress >= 100 ? 'complete' : props.course.progress ? 'ongoing' : 'not-started')
</script>
<style scoped>
.participant-course-card { display:flex; flex-direction:column; min-width:0; border:1px solid #e4eaf3; border-radius:18px; overflow:hidden; background:#fff; color:#0f1b33; }
.participant-lesson-summary{font-size:12px;line-height:1.6;color:#627692;overflow-wrap:anywhere}.participant-lesson-summary p{margin:3px 0}
.participant-course-cover { display:block; position:relative; height:118px; flex:none; background:linear-gradient(120deg,#36b9d5,#5144c5); }
.participant-course-cover img { display:block; width:100%; height:100%; object-fit:cover; }
.participant-cover-title { display:flex; align-items:center; justify-content:center; height:100%; padding:14px; color:white; font-weight:700; font-size:17px; line-height:1.4; text-align:center; overflow-wrap:anywhere; overflow:hidden; }
.participant-course-status { position:absolute; top:12px; right:12px; max-width:calc(100% - 24px); border-radius:99px; padding:4px 10px; font-size:11px; line-height:1.4; color:white; background:#64748b; }
.participant-course-status.ongoing { background:#00bcd9; }.participant-course-status.complete { background:#2ac653; }
.has-status .participant-cover-title { padding-top:40px; font-size:15px; }
.participant-course-body { display:flex; flex:1; flex-direction:column; gap:12px; padding:16px 16px 18px; }
.participant-course-category { display:flex; align-items:center; gap:6px; font-size:12px; line-height:1.5; color:#4535b5; overflow-wrap:anywhere; }
.participant-course-category svg { flex:none; }
.participant-course-title { color:inherit; text-decoration:none; }.participant-course-title:hover { color:#4535b5; }.participant-course-title:focus-visible { outline:2px solid #6848fa; outline-offset:2px; border-radius:4px; }
.participant-course-body h3 { margin:0 0 10px; min-height:46px; font-size:16px; font-weight:750; line-height:1.45; overflow-wrap:anywhere; }
.participant-course-progress { display:flex; justify-content:space-between; align-items:center; gap:12px; margin-top:auto; font-size:12px; line-height:1.6; color:#627692; }
.participant-course-progress span:last-child { white-space:nowrap; }
progress { appearance:none; display:block; width:100%; height:5px; border:0; border-radius:99px; overflow:hidden; background:#e5edf9; margin:10px 0 0; }
progress::-webkit-progress-bar { background:#e5edf9; }progress::-webkit-progress-value { background:#704cff; border-radius:99px; }progress::-moz-progress-bar { background:#704cff; }
.participant-course-tags { display:flex; flex-wrap:wrap; gap:6px; margin-top:auto; }.participant-course-tags span { display:inline-flex; align-items:center; gap:5px; padding:5px 8px; border-radius:9px; font-size:11px; line-height:1.5; color:#006bb5; background:#f2f7fd; }
.participant-course-price { font-size:19px; line-height:1.5; color:#245fa9; }
.participant-course-button { display:flex; align-items:center; justify-content:center; min-height:42px; padding:10px 14px; border:1px solid #6848fa; border-radius:12px; background:#6848fa; box-shadow:0 5px 8px #402fa324; color:#fff; font-size:12px; font-weight:650; text-align:center; line-height:1.5; transition:background-color .18s; }
.participant-course-button:hover { background:#8872f8; }.participant-course-button:focus-visible { outline:3px solid #31b4d7; outline-offset:-3px; }.participant-course-button.outlined { background:white; color:#245fa9; box-shadow:none; }.participant-course-button.outlined:hover { background:#f1efff; }
@media(max-width:700px) { .participant-course-cover { height:auto; aspect-ratio:342/118; min-height:118px; }.participant-course-cover img { position:absolute; inset:0; }.participant-cover-title { min-height:118px; } }
</style>
