<template>
	<div class="course-content-list">
		<h2>Course content</h2>
		<div class="content-modules" v-if="chapters.length">
			<details v-for="(chapter,index) in chapters" :key="chapter.name" :open="index===0">
				<summary :title="chapter.title"><span>MODUL {{ chapter.idx || index+1 }}</span><span class="module-chevron" aria-hidden="true"></span></summary>
				<div class="module-content">
					<div class="module-information" :title="chapter.title"><strong>INFORMASI MODUL</strong></div>
					<router-link v-if="chapter.is_scorm_package" :to="{name:'SCORMChapter',params:{courseName,chapterName:chapter.name}}">{{ chapter.title }}</router-link>
					<template v-else><router-link v-for="(lesson,lessonIndex) in chapter.lessons" :key="lesson.name" :to="lessonRoute(lesson)"><span>{{ lesson.icon==='icon-quiz'?'QUIZ':`LESSON ${lessonIndex+1}` }} - {{ lesson.title }}</span><span v-if="lesson.is_complete" class="lesson-complete" aria-label="Selesai">✓</span></router-link><p v-if="!chapter.lessons?.length">Materi modul akan segera tersedia.</p></template>
				</div>
			</details>
		</div>
		<p v-else>Materi course akan segera tersedia.</p>
	</div>
</template>
<script setup>
const props=defineProps({chapters:{type:Array,default:()=>[]},courseName:{type:String,required:true}})
function lessonRoute(lesson){const [chapterNumber,lessonNumber]=lesson.number.split('-');return {name:'Lesson',params:{courseName:props.courseName,chapterNumber,lessonNumber}}}
</script>
<style scoped>
.course-content-list{min-width:0;color:#1b202b}
.course-content-list h2{font-size:16px;font-weight:700;line-height:24.8px;margin:24px 0 16px}
.content-modules{display:flex;flex-direction:column;gap:16px}
.content-modules details{min-width:0;border:1px solid #aaa;border-radius:8px;background:#fff;padding:15px}
.content-modules details[open]{border-radius:4px;box-shadow:0 2px 4px #00000026}
.content-modules summary{display:flex;align-items:center;justify-content:space-between;gap:16px;cursor:pointer;list-style:none;color:#355bfb;font-size:16px;font-weight:600;line-height:1.6}
.content-modules summary::-webkit-details-marker{display:none}
.module-chevron{width:9px;height:9px;flex:none;border-right:2px solid #171717;border-bottom:2px solid #171717;transform:rotate(45deg);margin:0 5px 5px;transition:transform .15s}
.content-modules details[open] .module-chevron{transform:rotate(225deg);border-color:#355bfb;margin-bottom:-3px}
.module-content{display:flex;flex-direction:column;gap:10px;padding-top:22px;font-size:12px;line-height:1.8}
.module-information strong{font-weight:400}
.module-content a{display:flex;justify-content:space-between;gap:12px;overflow-wrap:anywhere;color:#111;text-decoration:none;padding:0}
.module-content a:hover{color:#355bfb}
.module-content a:focus-visible,.content-modules summary:focus-visible{outline:2px solid #355bfb;outline-offset:4px}
.lesson-complete{color:#16a34a;flex:none}
@media(prefers-reduced-motion:reduce){.module-chevron{transition:none}}
</style>