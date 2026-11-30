<template>
	<div v-if="lesson.data" :class="{'participant-lesson':!embedded && !zenModeEnabled}" :style="{'--lesson-font-size': Math.min(24, Math.max(12, Number(courseDetails.data?.lesson_font_size) || 14)) + 'px'}">
		<header
			v-if="!embedded"
			class="sticky top-0 z-10 flex items-center justify-between border-b bg-surface-base px-3 py-2.5 sm:px-5"
		>
			<Breadcrumbs class="h-7" :items="breadcrumbs" />
			<div class="flex items-center gap-x-2">
				<Tooltip v-if="canGoZen() && isAdmin" :text="__('Zen Mode')">
					<Button @click="goFullScreen()">
						<template #icon>
							<span class="lucide-focus size-4" />
						</template>
					</Button>
				</Tooltip>
				<CertificationLinks :courseName="courseName" />
			</div>
		</header>
		<div
			class="lesson-layout"
			:class="
				embedded
					? 'grid grid-cols-1 h-full'
					: 'grid md:grid-cols-[70%,30%] h-[94vh]'
			"
		>
			<div v-if="lesson.data.no_preview" class="border-e">
				<div class="shadow rounded-md w-3/4 mt-10 mx-auto text-center p-4">
					<div class="flex items-center justify-center mt-4 gap-x-2">
						<span class="lucide-lock-keyhole size-4 text-ink-gray-5" />
						<div class="text-lg-semibold text-ink-gray-7">
						{{ lesson.data.sequence_locked ? 'Materi terkunci' : __('This lesson is locked') }}
						</div>
					</div>
					<div class="mt-1 mb-4 text-ink-gray-7">
						{{
							lesson.data.sequence_locked ? 'Selesaikan materi, tugas, dan kuis sebelumnya melalui panel Course.' : __(
								'This lesson is not available for preview. Please enroll in the course to access it.'
							)
						}}
					</div>
					<Button v-if="lesson.data.sequence_locked" @click="resumeLearning">Lanjutkan tahap sebelumnya</Button>
					<Button
						v-if="!lesson.data.sequence_locked && user.data && !lesson.data.disable_self_learning"
						@click="enrollStudent()"
						variant="solid"
					>
						{{ __('Start Learning') }}
					</Button>
					<Badge
						theme="blue"
						size="lg"
						v-else-if="lesson.data.disable_self_learning"
						class="mt-2"
					>
						{{ __('Contact the Administrator to enroll for this course.') }}
					</Badge>
					<Button v-else-if="!lesson.data.sequence_locked" @click="redirectToLogin()">
						<template #prefix>
							<span class="lucide-log-in size-4" />
						</template>
						{{ __('Login') }}
					</Button>
				</div>
			</div>
			<div
				v-else
				ref="lessonContainer"
				class="bg-surface-base lesson-main-panel"
				:class="{
					'overflow-y-auto': zenModeEnabled,
				}"
			>
				<div
					class="border-e pt-5 pb-10 h-full"
					:class="{
						'w-full md:w-3/5 mx-auto border-none !pt-10': zenModeEnabled,
					}"
				>
					<div class="px-5">
						<div
							class="flex flex-col space-y-3 md:space-y-0 md:flex-row md:items-center justify-between"
						>
							<div class="flex flex-col">
								<div class="text-4xl-semibold text-ink-gray-9">
									{{ selectedLab ? 'Lab Task: ' + (selectedLab.data.title || 'Lab Practice') : embedded ? lesson.data.title : chapterNumber + '.' + lessonNumber + ' ' + lesson.data.title }}
									<span v-if="!embedded" class="lesson-type-badge">{{ selectedLab ? 'Lab Task' : lesson.data.quiz_id ? 'Quiz' : 'Materi' }}</span><span v-if="!embedded && !selectedLab && (lesson.data.is_complete || completedLesson===lesson.data.name)" class="lesson-done-badge">&#10003; Selesai</span>
								</div>
								<p v-if="!embedded && !zenModeEnabled" class="lesson-context">{{ lesson.data.course_title }} · Modul {{ chapterNumber }}: {{ lesson.data.chapter_title }}</p>

								<div
									v-if="zenModeEnabled"
									class="relative flex items-center gap-x-2 text-sm text-ink-gray-7 group w-fit mt-2"
								>
									<span>
										{{ lesson.data.chapter_title }} -
										{{ lesson.data.course_title }}
									</span>
									<span class="lucide-info size-3" />
									<div
										class="hidden group-hover:block rounded bg-surface-gray-10 px-2 py-1 text-xs text-ink-base shadow-xl absolute start-0 top-full mt-2"
									>
										{{ Math.ceil(lesson.data.membership.progress) }}%
										{{ __('completed') }}
									</div>
								</div>
							</div>

							<div
								v-if="!zenModeEnabled"
								class="lesson-top-actions flex items-center gap-x-2 mt-2 md:mt-0"
							>
								<router-link
									v-if="isAdmin && !embedded"
									:to="{
										name: 'CourseDetail',
										params: { courseName: courseName },
										hash: '#course editor',
										query: {
											editLesson: `${chapterNumber}-${lessonNumber}`,
											lessonMode: 'edit',
										},
									}"
								>
									<Button>
										<template #prefix>
											<span class="lucide-pencil size-4" />
										</template>
										{{ __('Edit') }}
									</Button>
								</router-link>
								<Tooltip v-else-if="canGoZen()" :text="__('Zen Mode')">
									<Button @click="goFullScreen()">
										<template #icon>
											<span class="lucide-focus size-4" />
										</template>
									</Button>
								</Tooltip>
								<Button v-if="lesson.data.prev" @click="switchLesson('prev')">
									<template #prefix>
										<span class="lucide-chevron-left size-4" />
									</template>
									<span>{{ __('Previous') }}</span>
								</Button>
								<Button v-if="lesson.data.next" @click="switchLesson('next')">
									<template #suffix>
										<span class="lucide-chevron-right size-4" />
									</template>
									<span>{{ __('Next') }}</span>
								</Button>
								<router-link
									v-else
									:to="{
										name: 'CourseDetail',
										params: { courseName: courseName },
									}"
								>
									<Button>{{ __('Back to Course') }}</Button>
								</router-link>
							</div>

							<div
								v-if="zenModeEnabled"
								class="flex items-center gap-x-2 mt-2 md:mt-0"
							>
								<Button @click="showDiscussionsInZenMode()">
									<template #icon>
										<span class="lucide-message-circle-question size-4" />
									</template>
								</Button>
								<Button v-if="lesson.data.prev" @click="switchLesson('prev')">
									<template #prefix>
										<span class="lucide-chevron-left size-4" />
									</template>
									<span>
										{{ __('Previous') }}
									</span>
								</Button>

								<Button v-if="lesson.data.next" @click="switchLesson('next')">
									<template #suffix>
										<span class="lucide-chevron-right size-4" />
									</template>
									<span>
										{{ __('Next') }}
									</span>
								</Button>

								<router-link
									v-else
									:to="{
										name: 'CourseDetail',
										params: { courseName: courseName },
									}"
								>
									<Button>
										{{ __('Back to Course') }}
									</Button>
								</router-link>
							</div>
						</div>
						<div v-if="!selectedLab && !embedded && !zenModeEnabled && !lesson.data.youtube && courseDetails.data?.image" class="lesson-course-cover"><img :src="courseDetails.data.image" :alt="lesson.data.course_title" @error="$event.target.parentElement.hidden=true" /></div>
						<LessonYouTubeVideo v-if="!selectedLab" :url="lesson.data.youtube" :caption="lesson.data.youtube_caption" @ended="autoAdvance" />

						<div v-if="!zenModeEnabled" class="lesson-instructors flex items-center mt-4 md:mt-2">
							<span
								class="h-6 me-1"
								:class="{
									'avatar-group overlap': lesson.data.instructors?.length > 1,
								}"
							>
								<UserAvatar
									v-for="instructor in lesson.data.instructors"
									:user="instructor"
								/>
							</span>
							<CourseInstructors
								v-if="lesson.data?.instructors"
								:instructors="lesson.data.instructors"
							/>
						</div>

						<LabPracticeLaunch v-if="selectedLab" :key="selectedLab.id" :assignment="selectedLab.data.assignment" /><template v-else><template v-if="useLearningSections"><details v-for="(section,index) in lesson.data.learning_sections" :key="`${lesson.data.name}-${index}`" :open="index<2" class="lesson-material-section"><summary>{{ index===0?'Materi Pembelajaran':section.title }}<span class="reference-dropdown-icon" aria-hidden="true"></span></summary><div class="ProseMirror prose prose-sm max-w-none mt-5"><LessonContent :content="section.body" /></div></details></template>
						<component v-else :is="!embedded && !zenModeEnabled && !splitMaterial ? 'details' : 'div'" :open="true" :class="{'lesson-material-section':!embedded && !zenModeEnabled && !splitMaterial,'lesson-material-host':splitMaterial}">
						<summary v-if="!embedded && !zenModeEnabled && !splitMaterial">Materi Pembelajaran<span class="reference-dropdown-icon" aria-hidden="true"></span></summary>
						<div
							v-if="
								lesson.data.instructor_content &&
								JSON.parse(lesson.data.instructor_content)?.blocks?.length >
									1 &&
								allowInstructorContent()
							"
							class="bg-surface-gray-2 p-3 rounded-md mt-6"
						>
							<div class="text-ink-gray-5 font-medium">
								{{ __('Instructor Notes') }}
							</div>
							<div
								id="instructor-content"
								class="ProseMirror prose prose-table:table-fixed prose-td:p-2 prose-th:p-2 prose-td:border prose-th:border prose-td:border-outline-gray-2 prose-th:border-outline-gray-2 prose-td:relative prose-th:relative prose-th:bg-surface-gray-2 prose-sm max-w-none !whitespace-normal"
							></div>
						</div>
						<div
							v-else-if="lesson.data.instructor_notes"
							class="ProseMirror prose prose-table:table-fixed prose-td:p-2 prose-th:p-2 prose-td:border prose-th:border prose-td:border-outline-gray-2 prose-th:border-outline-gray-2 prose-td:relative prose-th:relative prose-th:bg-surface-gray-2 prose-sm max-w-none !whitespace-normal mt-8"
						>
							<LessonContent :content="lesson.data.instructor_notes" />
						</div>
						<div
							v-if="lesson.data.content"
							
							class="ProseMirror prose prose-table:table-fixed prose-td:p-2 prose-th:p-2 prose-td:border prose-th:border prose-td:border-outline-gray-2 prose-th:border-outline-gray-2 prose-td:relative prose-th:relative prose-th:bg-surface-gray-2 prose-sm max-w-none !whitespace-normal mt-8"
						>
							<div id="editor"></div>
						</div>
						<div
							v-else
							class="ProseMirror prose prose-table:table-fixed prose-td:p-2 prose-th:p-2 prose-td:border prose-th:border prose-td:border-outline-gray-2 prose-th:border-outline-gray-2 prose-td:relative prose-th:relative prose-th:bg-surface-gray-2 prose-sm max-w-none !whitespace-normal mt-8"
						>
							<LessonContent
								v-if="lesson.data?.body"
								:content="lesson.data.body"
								:quizId="lesson.data.quiz_id"
							/>
						</div>
						</component></template>
					</div>
		<div v-if="!embedded && !zenModeEnabled && !lesson.data.no_preview" class="lesson-bottom-nav"><Button variant="solid" :disabled="!lesson.data.prev" @click="switchLesson('prev')">← Sebelumnya</Button><router-link :to="{name:'CourseDetail',params:{courseName}}">Ikhtisar Kelas</router-link><Button v-if="lesson.data.next" variant="solid" @click="switchLesson('next')">Selanjutnya →</Button><Button v-else variant="solid" :loading="finishing" @click="finishLastLesson">Selesai &amp; kembali ke Ruang Belajar</Button></div>
					<div
						v-if="lesson.data && (allowDiscussions || tabs.length > 1)"
						class="lesson-discussion-area mt-10 pb-20 pt-5 border-t px-5"
						ref="discussionsContainer"
					>
						<TabButtons
							v-if="tabs.length > 1"
							:options="tabs"
							v-model="currentTab"
							class="w-fit mb-10"
						/>
						
						<LessonSupportDiscussion
							v-if="allowDiscussions"
							:lesson="lesson.data.name"
							:key="lesson.data.name"
						/>
					</div>
				</div>
				<LearningCommunity v-if="!embedded && !zenModeEnabled && !lesson.data.no_preview" />
			</div>
			<div v-if="!embedded" class="lesson-right-panel sticky top-10 h-[94vh]">
				<CourseLearningSidebar
					:courseName="courseName"
					:courseTitle="lesson.data.course_title"
					:chapterNumber="chapterNumber"
					:lessonNumber="lessonNumber"
					:progress="lessonProgress"
					:completedLesson="completedLesson"
					:readLesson="readLesson"
					:withProgress="lesson.data.membership ? true : false"
					:summary="lesson.data.learning_summary"
					:refreshKey="pathRefresh"
					:prev="lesson.data.prev"
					:next="lesson.data.next"
					@navigate="switchLesson"
				/>
			</div>
		</div>
	</div>
	<VideoStatistics
		v-if="isAdmin"
		v-model="showStatsDialog"
		:lessonName="lesson.data?.name"
		:lessonTitle="lesson.data?.title"
	/>
</template>
<script setup>
import {
	Badge,
	Breadcrumbs,
	Button,
	call,
	createListResource,
	createResource,
	TabButtons,
	Tooltip,
	usePageMeta,
	toast,
} from 'frappe-ui'
import {
	computed,
	watch,
	inject,
	ref,
	onMounted,
	onBeforeUnmount,
	nextTick,
} from 'vue'
import { useRouter, useRoute } from 'vue-router'
import {
	getEditorTools,
	enablePlyr,
	highlightText,
	sanitizeEditorJs,
} from '@/utils'
import { sessionStore } from '@/stores/session'
import { useSettings } from '@/stores/settings'
import {
	resolveDwellSeconds,
	isVideoComplete,
	shouldStartDwellTimer,
	shouldAttachVideoFallback,
} from '@/utils/lessonProgress'
import EditorJS from '@editorjs/editorjs'
import LessonContent from '@/components/LessonContent.vue'
import CourseInstructors from '@/components/CourseInstructors.vue'
import ProgressBar from '@/components/ProgressBar.vue'
import LessonSupportDiscussion from '@/components/LessonSupportDiscussion.vue'
import CertificationLinks from '@/components/CertificationLinks.vue'
import VideoStatistics from '@/components/Modals/VideoStatistics.vue'
import { hasVideoContent } from '@/utils/video'
import CourseOutline from '@/components/CourseOutline.vue'
import CourseLearningSidebar from '@/components/CourseLearningSidebar.vue'
import LearningCommunity from '@/components/Home/LearningCommunity.vue'
import LessonYouTubeVideo from '@/components/LessonYouTubeVideo.vue'
import LabPracticeLaunch from '@/components/LabPracticeLaunch.vue'
import { loadLearningPreferences, markAutoplay } from '@/utils/learningPreferences'
import UserAvatar from '@/components/UserAvatar.vue'
import Notes from '@/components/Notes/Notes.vue'

import { getLmsRoute } from '@/utils/basePath'

const user = inject('$user')
const socket = inject('$socket')
const router = useRouter()
const route = useRoute()
const allowDiscussions = ref(false)
const editor = ref(null)
const instructorEditor = ref(null)
const lessonProgress = ref(0)
const lessonContainer = ref(null)
const zenModeEnabled = ref(false)
const showStatsDialog = ref(false)
const hasQuiz = ref(false)
const discussionsContainer = ref(null)
const timer = ref(0)
const { brand } = sessionStore()
const plyrSources = ref([])
const showInlineMenu = ref(false)
const currentTab = ref(null)
const completedLesson = ref(null)
const readLesson = ref(null)
const pathRefresh = ref(0)
const settingsStore = useSettings()
let timerInterval = null

const tabs = ref([])

const props = defineProps({
	courseName: {
		type: String,
		required: true,
	},
	chapterNumber: {
		type: String,
		required: true,
	},
	lessonNumber: {
		type: String,
		required: true,
	},
	embedded: {
		type: Boolean,
		default: false,
	},
})

const emit = defineEmits([
	'select-lesson',
	'lesson-completed',
	'progress-updated',
])

// Exposed for the parent so the CourseEditor preview can render the same
// Prev / Next / Zen-mode controls as the student header but place them in
// the page-level LayoutHeader instead of inside the lesson body.
defineExpose({
	switchLesson: (direction) => switchLesson(direction),
	goFullScreen: () => goFullScreen(),
	canGoZen: () => canGoZen(),
	hasPrev: computed(() => Boolean(lesson.data?.prev)),
	hasNext: computed(() => Boolean(lesson.data?.next)),
	lessonHasVideo: () => lessonHasVideo.value,
	showVideoStats: () => showVideoStats(),
	lessonName: () => lesson.data?.name,
	lessonTitle: () => lesson.data?.title,
})

onMounted(() => {
	startTimer()
	document.addEventListener('fullscreenchange', attachFullscreenEvent)
	window.addEventListener('message',learningUpdated)
	window.addEventListener('tramaverse:learning-updated',learningUpdated)
	socket.on('update_lesson_progress', (data) => {
		if (data.course === props.courseName) {
			lessonProgress.value = data.progress
			emit('progress-updated', data.progress)
		}
	})
})

const attachFullscreenEvent = () => {
	if (document.fullscreenElement) {
		zenModeEnabled.value = true
		allowDiscussions.value = false
	} else {
		zenModeEnabled.value = false
		if (!hasQuiz.value) {
			allowDiscussions.value = true
		}
	}
}

onBeforeUnmount(() => {
	document.removeEventListener('fullscreenchange', attachFullscreenEvent)
	window.removeEventListener('message',learningUpdated)
	window.removeEventListener('tramaverse:learning-updated',learningUpdated)
	trackVideoWatchDuration()
})

const lesson = createResource({
	url: 'lms.lms.utils.get_lesson',
	makeParams(values) {
		return {
			course: props.courseName,
			chapter: values ? values.chapter : props.chapterNumber,
			lesson: values ? values.lesson : props.lessonNumber,
		}
	},
	auto: true,
})

const courseDetails = createResource({
	url: 'lms.lms.utils.get_course_details',
	makeParams: () => ({ course: props.courseName }),
	auto: !props.embedded,
})
const useLearningSections = computed(() => !props.embedded && Boolean(lesson.data?.learning_sections?.length))
// Lessons with Mini Tasks: each material part gets its own collapsible panel and the
// Mini Task stays directly beneath it, in the order saved in the course editor.
const splitMaterial = computed(() => {
 if (props.embedded || zenModeEnabled.value || !lesson.data?.content) return false
 try { return JSON.parse(lesson.data.content).blocks?.some(block => block.type === 'assignment' && block.data?.task_type !== 'Lab Task') || false } catch { return false }
})
const groupMaterialSections = (holder, blocks) => {
 const root = document.getElementById(holder)?.querySelector('.codex-editor__redactor')
 if (!root) return
 const types = Object.fromEntries((blocks || []).map(block => [block.id, block.type]))
 // A panel holds one material part plus the Mini Task(s) right after it, so hiding
 // the panel hides its Mini Task too. The next material after a task opens a new panel.
 let panel = null, count = 0, afterTask = false
 for (const node of [...root.children]) {
  if (!node.classList.contains('ce-block')) continue
  if (types[node.dataset.id] === 'assignment') {
   if (panel) { node.classList.add('lesson-material-split-task'); panel.append(node) }
   afterTask = true
   continue
  }
  if (!panel || afterTask) {
   afterTask = false
   panel = document.createElement('details')
   panel.className = 'lesson-material-split'
   panel.open = true
   const summary = document.createElement('summary')
   const label = document.createElement('span')
   const heading = count ? node.querySelector('h1,h2,h3') : null
   label.textContent = heading?.textContent?.trim() || 'Materi Pembelajaran'
   if (heading) heading.classList.add('lesson-material-split-title')
   const icon = document.createElement('span')
   icon.className = 'reference-dropdown-icon lesson-material-split-icon'
   icon.setAttribute('aria-hidden', 'true')
   summary.append(label, icon)
   panel.append(summary)
   root.insertBefore(panel, node)
   count += 1
  }
  panel.append(node)
 }
}
const selectedLab = computed(() => {
 if(props.embedded || !route.query.activity || !lesson.data?.content)return null
 try{return JSON.parse(lesson.data.content).blocks?.find(block=>block.id===route.query.activity && block.type==='assignment' && block.data?.task_type==='Lab Task') || null}catch{return null}
})
watch(selectedLab,async (current,previous)=>{
 if(Boolean(current)===Boolean(previous))return
 try{await editor.value?.isReady;editor.value?.destroy()}catch{}
 editor.value=null
 await nextTick()
 if(!current && lesson.data?.content && !useLearningSections.value)editor.value=renderEditor('editor',lesson.data.content)
 document.querySelectorAll('.techverse-main,#scrollContainer').forEach(el=>el.scrollTo({top:0,behavior:'instant'}))
})
watch(() => [lesson.data?.name, route.query.activity], async () => {
 if (!route.query.activity || props.embedded) return
 await nextTick()
 try { await editor.value?.isReady } catch {}
 const block = document.querySelector('.participant-lesson .ce-block[data-id="' + CSS.escape(String(route.query.activity)) + '"]')
 if (!block) return
 for (let parent = block.parentElement; parent; parent = parent.parentElement) if (parent.tagName === 'DETAILS') parent.open = true
 block.scrollIntoView({behavior:'smooth', block:'center'})
}, {flush:'post'})

watch(() => props.courseName, () => { if (!props.embedded) courseDetails.reload() })

const setupLesson = (data) => {
	if (Object.keys(data).length === 0) {
		router.push({
			name: 'CourseDetail',
			params: { courseName: props.courseName },
		})
		return
	}
	if (data.is_scorm_package) {
		router.push({
			name: 'SCORMChapter',
			params: {
				courseName: props.courseName,
				chapterName: data.chapter_name,
			},
		})
	}
	lessonProgress.value = data.membership?.progress
	if (data.content && !useLearningSections.value && !selectedLab.value) editor.value = renderEditor('editor', data.content)
	if (
		data.instructor_content &&
		JSON.parse(data.instructor_content)?.blocks?.length > 1
	)
		instructorEditor.value = renderEditor(
			'instructor-content',
			data.instructor_content
		)
	editor.value?.isReady.then(() => {
		checkIfDiscussionsAllowed()
	})
	checkQuiz()
	checkIfDiscussionsAllowed()
}

const checkQuiz = () => {
	if (!editor.value && lesson.body) {
		const quizRegex = /\{\{ Quiz\(".*"\) \}\}/
		hasQuiz.value = quizRegex.test(lesson.body)
		if (!hasQuiz.value && !zenModeEnabled) {
			allowDiscussions.value = true
		} else {
			allowDiscussions.value = false
		}
	}
}

const renderEditor = (holder, content) => {
	if (document.getElementById(holder))
		document.getElementById(holder).innerHTML = ''
	const documentData=JSON.parse(content)
	documentData.blocks=documentData.blocks?.filter(b=>!(b.type==='paragraph' && /(?:&#128274;|🔒)\s*Tahap ini terkunci\./.test(String(b.data?.text||''))))
	// Retire the old demo introduction for the removed two-column task form.
	if(documentData.blocks?.some(b=>String(b.data?.text||'').includes('Kirim Mini Task dan laporan Lab Task pada kolom masing-masing.'))){
		documentData.blocks=documentData.blocks.filter(b=>!String(b.data?.text||'').includes('Kirim Mini Task dan laporan Lab Task pada kolom masing-masing.') && !(b.type==='header' && b.data?.text==='Persiapan'))
	}
	const data = sanitizeEditorJs(documentData)
	const instance = new EditorJS({
		holder: holder,
		tools: getEditorTools(),
		data,
		readOnly: true,
		defaultBlock: 'embed',
		i18n: {
			direction: document.documentElement.dir === 'rtl' ? 'rtl' : 'ltr',
		},
	})
	if (holder === 'editor' && splitMaterial.value) instance.isReady.then(() => groupMaterialSections(holder, data.blocks)).catch(() => {})
	return instance
}

// Video-ended fires markProgress + trackVideoWatchDuration in parallel,
// and trackVideoWatchDuration's getPlyrSourceDetails calls markProgress
// again. Without an in-flight guard the two save_progress requests race
// and the second one fails with TimestampMismatchError on LMS Enrollment.
let progressSubmitting = false
const markProgress = () => {
	if (progressSubmitting) return
	// Only enrolled students record progress; a moderator previewing has no
	// membership row so save_progress would no-op server-side but still
	// flip the in-memory `completedLesson` and show a green tick that
	// vanishes on refresh.
	if (
		!user.data ||
		!lesson.data ||
		!lesson.data.membership ||
		lesson.data.progress
	)
		return
	progressSubmitting = true
	progress.submit(
		{},
		{
			onSuccess() {
				progressSubmitting = false
			},
			onError(err) {
				progressSubmitting = false
				console.error(err)
			},
		}
	)
}

const progress = createResource({
	url: 'lms.lms.doctype.course_lesson.course_lesson.save_progress',
	makeParams() {
		return {
			lesson: lesson.data.name,
			course: props.courseName,
		}
	},
	onSuccess(data) {
		lessonProgress.value = data
		const name = lesson.data?.name
		completedLesson.value = name
		// Tell the parent (CourseEditor preview) so it can flip the
		// sidebar's green tick and update the percentage without waiting
		// for a refresh of the course resource.
		if (name) emit('lesson-completed', name)
		emit('progress-updated', data)
	},
})

const notes = createListResource({
	doctype: 'LMS Lesson Note',
	filters: {
		lesson: lesson.data?.name,
		member: user.data?.name,
	},
	fields: ['name', 'color', 'highlighted_text', 'note'],
	cache: ['notes', lesson.data?.name, user.data?.name],
	onSuccess(data) {
		data.forEach((note) => {
			setTimeout(() => {
				highlightText(note)
			}, 500)
		})
	},
})

const breadcrumbs = computed(() => {
	let crumbs = [{ label: 'Ruang Belajar', route: { name: 'LearningSpace' } }]
	crumbs.push({
		label: lesson?.data?.course_title,
		route: { name: 'CourseDetail', params: { courseName: props.courseName } },
	})
	crumbs.push({
		label: lesson?.data?.title,
		route: {
			name: 'Lesson',
			params: {
				courseName: props.courseName,
				chapterNumber: props.chapterNumber,
				lessonNumber: props.lessonNumber,
			},
		},
	})
	return crumbs
})

// Last lesson has no "Selanjutnya": finishing it records progress the same way.
const finishing = ref(false)
const finishLastLesson = async () => {
 if(finishing.value)return
 finishing.value=true
 try {
  if(user.data && lesson.data?.membership && !props.embedded && route.query.studentPreview!=='1') {
   await call('lms.lms.utils.mark_lesson_read',{lesson:lesson.data.name})
   readLesson.value=lesson.data.name
   const step=await call('lms.lms.learning_path.next_step',{course:props.courseName,lesson:lesson.data.name,block_id:String(route.query.activity||'')})
   if(step){await goToStep(step);return}
  }
  await router.push({name:'LearningSpace'})
 }catch(error){toast.error(error.messages?.[0]||'Selesaikan tahap sebelumnya terlebih dahulu.')}finally{finishing.value=false}
}
async function goToStep(step){
 const [chapterNumber,lessonNumber]=step.number.split('-')
 const same=String(chapterNumber)===String(props.chapterNumber)&&String(lessonNumber)===String(props.lessonNumber)
 if(same){
  const locked=lesson.data?.content&&JSON.parse(lesson.data.content).blocks?.some(b=>b.id===step.block_id&&b.type==='paragraph')
  if(locked||lesson.data?.no_preview)await lesson.reload()
  pathRefresh.value++
 }
 await router.push({name:'Lesson',params:{courseName:props.courseName,chapterNumber,lessonNumber},query:step.block_id?{activity:step.block_id}:{}})
}
async function resumeLearning(){try{const step=await call('lms.lms.learning_path.next_step',{course:props.courseName});if(step)await goToStep(step)}catch(e){toast.error(e.messages?.[0]||'Tahap belajar belum dapat dimuat.')}}
async function learningUpdated(event){
 if(event.type==='message'&&(event.origin!==location.origin||event.data?.type!=='tramaverse:learning-updated'))return
 if(!lesson.data?.membership||props.embedded)return
 pathRefresh.value++
	// Refresh persisted completion for both embedded and native assessments.
	{
  const current=await call('lms.lms.utils.get_lesson',{course:props.courseName,chapter:props.chapterNumber,lesson:props.lessonNumber})
  if(current.content!==lesson.data.content)await lesson.reload()
 }
}

// "Putar video berikutnya otomatis": after a video ends, move on to the next lesson.
const learningPrefs = loadLearningPreferences()
let autoAdvanceTimer = null
function autoAdvance() {
	if (learningPrefs.data?.autoplay_next === false || !lesson.data?.next || props.embedded || autoAdvanceTimer) return
	autoAdvanceTimer = setTimeout(async () => {
		autoAdvanceTimer = null
		markAutoplay()
		await switchLesson('next')
	}, 1500)
}
onBeforeUnmount(() => clearTimeout(autoAdvanceTimer))

let navigatingLesson = false
const switchLesson = async (direction) => {
	if (navigatingLesson || !lesson.data?.[direction]) return
	navigatingLesson = true
	try {
		if (direction === 'next' && user.data && lesson.data.membership && !lesson.data.no_preview && !props.embedded && route.query.studentPreview !== '1') {
			await call('lms.lms.utils.mark_lesson_read', {lesson:lesson.data.name})
			readLesson.value = lesson.data.name
			const step = await call('lms.lms.learning_path.next_step', {course:props.courseName,lesson:lesson.data.name,block_id:String(route.query.activity||'')})
			if(step){await goToStep(step);return}
		}
	trackVideoWatchDuration()
	let lessonIndex =
		direction === 'prev'
			? lesson.data.prev.split('.')
			: lesson.data.next.split('.')

	const [chapterNumber, lessonNumber] = lessonIndex
	// In the embedded editor preview, navigate the parent's selection so the
	// pane swaps in place instead of routing away to /lesson/...
	if (props.embedded) {
		emit('select-lesson', { chapterNumber, lessonNumber })
		return
	}

	await router.push({
		name: 'Lesson',
		params: {
			courseName: props.courseName,
			chapterNumber,
			lessonNumber,
		},
	})
	} catch (error) {
		toast.error(error.messages?.[0] || 'Status baca belum berhasil disimpan. Silakan coba lagi.')
	} finally { navigatingLesson = false }
}

watch(
	[() => route.params.chapterNumber, () => route.params.lessonNumber],
	async (
		[newChapterNumber, newLessonNumber],
		[oldChapterNumber, oldLessonNumber]
	) => {
		if (newChapterNumber || newLessonNumber) {
			plyrSources.value = []
			await nextTick()
			resetLessonState(newChapterNumber, newLessonNumber)
			updateNotes()
			checkIfDiscussionsAllowed()
			checkQuiz()
			document.querySelectorAll('.techverse-main,#scrollContainer').forEach(element => element.scrollTo({top:0,behavior:'instant'}))
		}
	}
)

const resetLessonState = (newChapterNumber, newLessonNumber) => {
	editor.value = null
	instructorEditor.value = null
	allowDiscussions.value = false
	lesson.submit({
		chapter: newChapterNumber,
		lesson: newLessonNumber,
	})
	videoFallbackArmed = false
	fallbackGeneration++
	clearInterval(timerInterval)
	timer.value = 0
}

const trackVideoWatchDuration = () => {
	if (!lesson.data?.membership) return
	let videoDetails = getVideoDetails()
	videoDetails = videoDetails.concat(getPlyrSourceDetails())
	call('lms.lms.api.track_video_watch_duration', {
		lesson: lesson.data.name,
		videos: videoDetails,
	})
}

const getVideoDetails = () => {
	let details = []
	const videos = document.querySelectorAll('video')
	if (videos.length > 0) {
		videos.forEach((video) => {
			if (isVideoComplete(video.currentTime, video.duration)) markProgress()
			details.push({
				source: video.src,
				watch_time: video.currentTime,
			})
		})
	}
	return details
}

const getPlyrSourceDetails = () => {
	let details = []
	plyrSources.value.forEach((source) => {
		if (isVideoComplete(source.currentTime, source.duration)) markProgress()
		let src = cleanYouTubeUrl(source.source)
		details.push({
			source: src,
			watch_time: source.currentTime,
		})
	})
	return details
}

const cleanYouTubeUrl = (url) => {
	if (!url) return url
	const urlObj = new URL(url)
	urlObj.searchParams.delete('t')
	return urlObj.toString()
}

watch(
	() => lesson.data,
	async (data) => {
		await nextTick()
		setupLesson(data)
		// Settings drive dwell + enforcement; if they haven't resolved yet
		// the timer reads undefined and falls back to 30s. Await the
		// resource so the admin-configured dwell time wins from the first
		// lesson load.
		if (settingsStore.settings?.promise) {
			try {
				await settingsStore.settings.promise
			} catch {}
		}
		startTimer()
		await getPlyrSource()
		updateNotes()
		const hasVideoListener =
			plyrSources.value.length > 0 || !!document.querySelector('video')
		const enforceVideo = Number(
			settingsStore.settings?.data?.enforce_video_completion ?? 0
		)
		// When the lesson has video AND enforcement is on, suppress dwell so
		// completion is gated on play-to-end. When enforcement is off, dwell
		// runs for every lesson type — including YouTube/Plyr — so admins can
		// set a short dwell to mark video lessons complete without a full
		// playthrough.
		if (!shouldStartDwellTimer({ hasVideo: hasVideoListener, enforceVideo })) {
			clearInterval(timerInterval)
		}
		if (
			shouldAttachVideoFallback({ hasVideo: hasVideoListener, enforceVideo })
		) {
			document.querySelectorAll('video').forEach((video) => {
				if (video._lmsErrorAttached) return
				video._lmsErrorAttached = true
				const gen = fallbackGeneration
				video.addEventListener(
					'error',
					() => {
						if (gen !== fallbackGeneration) return
						fallbackToDwellTimer('html5-video-error')
					},
					{ once: true }
				)
			})
		}
	}
)

const getPlyrSource = async () => {
	await nextTick()
	if (plyrSources.value.length == 0) {
		plyrSources.value = await enablePlyr()
		const enforceVideo = Number(
			settingsStore.settings?.data?.enforce_video_completion ?? 0
		)
		if (
			shouldAttachVideoFallback({
				hasVideo: plyrSources.value.length > 0,
				enforceVideo,
			})
		) {
			plyrSources.value.forEach((player) => {
				let readyFired = false
				const gen = fallbackGeneration
				player.on('ready', () => {
					readyFired = true
				})
				player.on('error', (event) => {
					if (gen !== fallbackGeneration) return
					fallbackToDwellTimer(
						'plyr-error: ' + (event?.detail?.message || 'unknown')
					)
				})
				setTimeout(() => {
					if (!readyFired && gen === fallbackGeneration) {
						fallbackToDwellTimer('plyr-no-ready-15s')
					}
				}, 15000)
			})
		}
	}
	updateVideoWatchDuration()
}

const updateVideoWatchDuration = () => {
	if (lesson.data.videos && lesson.data.videos.length > 0) {
		lesson.data.videos.forEach((video) => {
			if (video.source.includes('youtube') || video.source.includes('vimeo')) {
				updatePlyrVideoTime(video)
			} else {
				updateVideoTime(video)
			}
		})
	}
	attachVideoEndedListeners()
}

const attachVideoEndedListeners = () => {
	const onVideoEnded = () => {
		markProgress()
		trackVideoWatchDuration()
		autoAdvance()
	}

	document.querySelectorAll('video').forEach((video) => {
		if (!video._lmsEndedAttached) {
			video.addEventListener('ended', onVideoEnded)
			video._lmsEndedAttached = true
		}
	})

	plyrSources.value.forEach((plyrSource) => {
		if (!plyrSource._lmsEndedAttached) {
			plyrSource.on('ended', onVideoEnded)
			plyrSource.on('statechange', (event) => {
				if (event.detail?.code === 0) onVideoEnded()
			})
			plyrSource._lmsEndedAttached = true
		}
	})
}

const updatePlyrVideoTime = (video) => {
	plyrSources.value.forEach((plyrSource) => {
		let lastWatchedTime = 0
		let isSeeking = false

		plyrSource.on('ready', () => {
			if (plyrSource.source === video.source) {
				plyrSource.embed.seekTo(video.watch_time, true)
				plyrSource.play()
				plyrSource.pause()
			}
		})
	})
}

const updateVideoTime = (video) => {
	const videos = document.querySelectorAll('video')
	if (videos.length > 0) {
		videos.forEach((vid) => {
			if (vid.src === video.source) {
				let watch_time = video.watch_time < vid.duration ? video.watch_time : 0
				if (vid.readyState >= 1) {
					vid.currentTime = watch_time
				} else {
					vid.addEventListener('loadedmetadata', () => {
						vid.currentTime = watch_time
					})
				}
			}
		})
	}
}

let videoFallbackArmed = false
let fallbackGeneration = 0
const fallbackToDwellTimer = (reason) => {
	// The dwell fallback only matters for an enrolled student tracking progress.
	// Don't surface the "mark as viewed" toast in the course editor preview or to
	// non-enrolled viewers (admins/instructors reviewing the lesson).
	if (props.embedded || !lesson.data?.membership) return
	if (videoFallbackArmed) return
	videoFallbackArmed = true
	console.warn('[Lesson] video fallback engaged:', reason)
	toast.warning(
		__(
			'Video failed to load — this lesson will still be marked complete after you spend some time on it.'
		)
	)
	clearInterval(timerInterval)
	timer.value = 0
	startTimer()
}

const startTimer = () => {
	if (!lesson.data?.membership) return
	const dwell = resolveDwellSeconds(
		settingsStore.settings?.data?.lesson_dwell_time
	)
	if (dwell === null) return
	timerInterval = setInterval(() => {
		timer.value++
		if (timer.value >= dwell) {
			clearInterval(timerInterval)
			markProgress()
		}
	}, 1000)
}

onBeforeUnmount(() => {
	clearInterval(timerInterval)
})

const checkIfDiscussionsAllowed = () => {
	hasQuiz.value = false
	if (lesson.data?.content) {
		try {
			JSON.parse(lesson.data.content)?.blocks?.forEach((block) => {
				if (block.type === 'quiz') {
					hasQuiz.value = true
				}
			})
		} catch {
			// legacy markdown lessons
		}
	}

	if (
		!hasQuiz.value &&
		!zenModeEnabled.value &&
		(lesson.data?.membership ||
			user.data?.is_moderator ||
			user.data?.is_instructor)
	) {
		allowDiscussions.value = true
	} else {
		allowDiscussions.value = false
	}
}

const isAdmin = computed(() => {
	let isInstructor = lesson.data?.instructors?.includes(user.data?.name)
	return user.data?.is_moderator || isInstructor
})

// The video-statistics button only makes sense when the lesson actually has a
// video; showing it for text-only lessons opened an empty modal and logged a
// console error.
const lessonHasVideo = computed(() => hasVideoContent(lesson.data))

const allowInstructorContent = () => {
	if (window.read_only_mode) return false
	return isAdmin.value
}

const enrollment = createResource({
	url: 'frappe.client.insert',
	makeParams() {
		return {
			doc: {
				doctype: 'LMS Enrollment',
				course: props.courseName,
				member: user.data?.name,
			},
		}
	},
})

const enrollStudent = () => {
	enrollment.submit(
		{},
		{
			onSuccess() {
				window.location.reload()
			},
			onError(err) {
				toast.error(__(err.messages?.[0] || err))
				console.error(err)
			},
		}
	)
}

const showVideoStats = () => {
	showStatsDialog.value = true
}

const canGoZen = () => {
	if (
		user.data?.is_moderator ||
		user.data?.is_instructor ||
		user.data?.is_evaluator
	)
		return true
	if (lesson.data?.membership) return true
	return false
}

const goFullScreen = () => {
	if (lessonContainer.value.requestFullscreen) {
		lessonContainer.value.requestFullscreen()
	} else if (lessonContainer.value.mozRequestFullScreen) {
		lessonContainer.value.mozRequestFullScreen()
	} else if (lessonContainer.value.webkitRequestFullscreen) {
		lessonContainer.value.webkitRequestFullscreen()
	} else if (lessonContainer.value.msRequestFullscreen) {
		lessonContainer.value.msRequestFullscreen()
	}
}

const showDiscussionsInZenMode = () => {
	if (allowDiscussions.value) {
		allowDiscussions.value = false
	} else {
		allowDiscussions.value = true
		currentTab.value = 'Community'
		scrollDiscussionsIntoView()
	}
}

const scrollDiscussionsIntoView = () => {
	nextTick(() => {
		discussionsContainer.value?.scrollIntoView({
			behavior: 'smooth',
			block: 'center',
			inline: 'nearest',
		})
	})
}

const updateNotes = () => {
	if (!user.data) return
	notes.update({
		filters: {
			lesson: lesson.data?.name,
			member: user.data?.name,
		},
	})
	notes.reload()
}

watch(allowDiscussions, () => {
	 tabs.value = allowDiscussions.value ? [{label: __('Diskusi'), value: 'Community'}] : []
	 currentTab.value = allowDiscussions.value ? 'Community' : null
}, { immediate: true })

const redirectToLogin = () => {
	window.location.href = `/login?redirect-to=${getLmsRoute(
		`courses/${props.courseName}`
	)}`
}

usePageMeta(() => {
	return {
		title: lesson?.data?.title,
		icon: brand.favicon,
	}
})
</script>
<style>
/* Collapsible material parts built at runtime for lessons with Mini Tasks (see groupMaterialSections). */
.participant-lesson .lesson-material-split{margin:16px 0 40px;border-radius:5px}
.participant-lesson .lesson-material-split:last-child{margin-bottom:16px}
.participant-lesson .lesson-material-split>.lesson-material-split-task{margin-top:24px}
.participant-lesson .lesson-material-split>summary{display:flex;align-items:center;justify-content:space-between;gap:20px;cursor:pointer;list-style:none;min-height:50px;padding:12px 22px;background:linear-gradient(90deg,#355bfb 0%,#66a6ff 67.8%,#74c7ff 100%);color:#fff;border-radius:5px;font-size:14px;font-weight:600;line-height:1.6;margin-bottom:20px}
.participant-lesson .lesson-material-split>summary::-webkit-details-marker{display:none}
.participant-lesson .lesson-material-split>summary .lesson-material-split-icon{display:block;width:24px;height:24px;flex:none;background:url('/assets/lms/course-overview/lesson/icon-dropdown0.svg') center/contain no-repeat}
.participant-lesson .lesson-material-split:not([open])>summary{margin-bottom:0}
.participant-lesson .lesson-material-split:not([open])>summary .lesson-material-split-icon{transform:rotate(180deg)}
.participant-lesson .lesson-material-split .lesson-material-split-title{display:none}
.participant-lesson .lesson-material-host .ProseMirror{font-size:12px;line-height:1.8;color:#171717}
.participant-lesson .lesson-material-split table{display:table;width:100%;table-layout:fixed;border-collapse:collapse;border:1px solid #e8e7e7;border-radius:8px;font-size:12px}
.participant-lesson .lesson-material-split th{background:#355bfb;color:#fff;font-weight:600;text-align:center;border:1px solid #e8e7e7;padding:9px 6px}
.participant-lesson .lesson-material-split td{background:#fff;border:1px solid #e8e7e7;padding:9px 6px;text-align:center;overflow-wrap:anywhere}
.participant-lesson .lesson-material-split pre{background:#262a33;color:#edf0f7;padding:14px;border-radius:0;overflow:auto;font-size:12px}
@media(max-width:950px){.participant-lesson .lesson-material-split>summary{padding:12px 16px}}
.avatar-group {
	display: inline-flex;
	align-items: center;
}

.avatar-group .avatar {
	transition: margin 0.1s ease-in-out;
}

.lesson-content p {
	margin-bottom: 1rem;
	line-height: 1.7;
}

.lesson-content li {
	line-height: 1.7;
}

.lesson-content ol {
	list-style: auto;
	margin: revert;
	padding: 1rem;
}

.lesson-content ul {
	list-style: auto;
	padding: 1rem;
	margin: revert;
}

.lesson-content img {
	border: 1px solid theme('colors.gray.200');
	border-radius: 0.5rem;
}

.lesson-content code {
	display: block;
	overflow-x: auto;
	padding: 1rem 1.25rem;
	background: #011627;
	color: #d6deeb;
	border-radius: 0.5rem;
	margin: 1rem 0;
}

.lesson-content a {
	color: theme('colors.gray.900');
	text-decoration: underline;
	font-weight: 500;
}

.embed-tool__caption,
.cdx-simple-image__caption {
	display: none;
}

.ce-block__content {
	max-width: unset;
}

.codex-editor__redactor {
	padding-bottom: 0px !important;
}

.codeBoxHolder {
	display: flex;
	flex-direction: column;
	justify-content: flex-start;
	align-items: flex-start;
}

.codeBoxTextArea {
	width: 100%;
	min-height: 30px;
	padding: 10px;
	border-radius: 2px 2px 2px 0;
	border: none !important;
	outline: none !important;
	font: 14px monospace;
}

.codeBoxSelectDiv {
	display: flex;
	flex-direction: column;
	justify-content: flex-start;
	align-items: flex-start;
	position: relative;
}

.codeBoxSelectInput {
	border-radius: 0 0 20px 2px;
	padding: 2px 26px;
	padding-top: 0;
	padding-inline-end: 0;
	text-align: start;
	cursor: pointer;
	border: none !important;
	outline: none !important;
}

.codeBoxSelectDropIcon {
	position: absolute !important;
	inset-inline-start: 10px !important;
	bottom: 0 !important;
	width: unset !important;
	height: unset !important;
	font-size: 16px !important;
}

.codeBoxSelectPreview {
	display: none;
	flex-direction: column;
	justify-content: flex-start;
	align-items: flex-start;
	border-radius: 2px;
	box-shadow: 0 3px 15px -3px rgba(13, 20, 33, 0.13);
	position: absolute;
	top: 100%;
	margin: 5px 0;
	max-height: 30vh;
	overflow-x: hidden;
	overflow-y: auto;
	z-index: 10000;
}

.codeBoxSelectItem {
	width: 100%;
	padding: 5px 20px;
	margin: 0;
	cursor: pointer;
}

.codeBoxSelectItem:hover {
	opacity: 0.7;
}

.codeBoxSelectedItem {
	background-color: lightblue !important;
}

.codeBoxShow {
	display: flex !important;
}

.dark {
	color: #abb2bf;
	background-color: #282c34;
}

.light {
	color: #383a42;
	background-color: #fafafa;
}

.codeBoxTextArea {
	line-height: 1.7;
}

.tc-table {
	border-inline-start: 1px solid #e8e8eb;
}

.plyr__volume input[type='range'] {
	display: none;
}

.plyr__control--overlaid {
	background: radial-gradient(
		circle,
		rgba(0, 0, 0, 0.4) 0%,
		rgba(0, 0, 0, 0.5) 50%
	);
}

.plyr__control:hover {
	background: none;
}

.plyr--video {
	border: 1px solid theme('colors.gray.200');
	border-radius: 8px;
}

:root {
	--plyr-range-fill-background: white;
	--plyr-video-control-background-hover: transparent;
}
</style>

<style scoped>
.participant-lesson{background:#f8f9fb;min-width:0;width:100%;color:#1b2540}
.participant-lesson>header{position:relative;background:#fcfcff;border-color:#e3e7f6;min-height:55px}
.participant-lesson .lesson-layout{height:auto;min-height:calc(100vh - 100px);max-width:1280px;margin:0 auto;grid-template-columns:minmax(0,1.8fr) minmax(280px,1fr);gap:18px;padding:24px 28px 0;align-items:start}
.participant-lesson .lesson-main-panel{min-width:0;border:1px solid #e1e5f4;border-radius:16px;overflow:hidden;background:#fff}
.participant-lesson .lesson-main-panel>div{border:0;padding-top:20px;height:auto}
.participant-lesson .lesson-main-panel .text-4xl-semibold{font-size:22px;line-height:1.5;font-weight:700;overflow-wrap:anywhere}
.participant-lesson .lesson-course-cover{aspect-ratio:2/1;border-radius:14px;overflow:hidden;background:#eef2fa;margin:20px 0}
.participant-lesson .lesson-course-cover img{width:100%;height:100%;object-fit:cover}
.participant-lesson .lesson-material-section{background:#fff;border:1px solid #aaa;box-shadow:0 2px 4px #0002;border-radius:5px;padding:16px;margin-top:22px;min-width:0}
.participant-lesson .lesson-material-section>summary{display:flex;align-items:center;justify-content:space-between;gap:20px;cursor:pointer;list-style:none;font-size:15px;font-weight:600;color:#355bfb}
.participant-lesson .lesson-material-section>summary::-webkit-details-marker{display:none}
.participant-lesson .lesson-material-section:not([open])>summary span{transform:rotate(180deg)}
.participant-lesson .lesson-material-section :deep(.ProseMirror){font-size:13px;line-height:1.9;overflow-wrap:anywhere;max-width:100%}
.participant-lesson .lesson-material-section :deep(img),.participant-lesson .lesson-material-section :deep(video),.participant-lesson .lesson-material-section :deep(iframe){max-width:100%}
.participant-lesson .lesson-material-section :deep(table){display:block;max-width:100%;overflow-x:auto;table-layout:auto}
.participant-lesson .lesson-right-panel{position:sticky;top:20px;height:auto;min-width:0}
.participant-lesson .lesson-bottom-nav{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:14px;max-width:1280px;margin:0 auto;padding:24px 28px 60px;font-size:13px}
.participant-lesson .lesson-bottom-nav>a{color:#355bfb}.participant-lesson .lesson-bottom-nav :deep(button){padding:10px 16px;border-radius:10px;min-height:40px}
@media(max-width:950px){.participant-lesson .lesson-layout{grid-template-columns:1fr;padding:20px 16px 0}.participant-lesson .lesson-right-panel{position:relative;top:auto}.participant-lesson .lesson-bottom-nav{padding:24px 16px 40px}}
</style>

<style scoped>
.participant-lesson .lesson-layout{max-width:1182px;grid-template-columns:minmax(0,771fr) minmax(260px,339fr);gap:14px}
.participant-lesson .lesson-main-panel{background:#fdfdfe;border-color:#dee0f1}
.participant-lesson .lesson-course-cover{aspect-ratio:731/302;margin:16px 0}
.participant-lesson .lesson-main-panel .text-4xl-semibold{font-size:20px;line-height:1.55}
.participant-lesson .lesson-material-section{padding:0;border:0;border-radius:5px;margin-top:16px;box-shadow:none;background:transparent}
.participant-lesson .lesson-material-section>summary{min-height:50px;padding:12px 22px;background:linear-gradient(90deg,#355bfb 0%,#66a6ff 67.8%,#74c7ff 100%);color:white;border-radius:5px;font-size:14px;font-weight:600;line-height:1.6}
.participant-lesson .lesson-material-section>summary span{display:block;width:24px;height:24px;font-size:24px;font-weight:400;line-height:24px;flex:none}
.participant-lesson .lesson-material-section:not([open]){padding:0;border:0;box-shadow:none}
.participant-lesson .lesson-material-section:not([open])>summary{border-radius:5px}
.participant-lesson .lesson-material-section :deep(.ProseMirror){font-size:12px;line-height:1.8;color:#171717}
.participant-lesson .lesson-material-section :deep(table){display:table;width:100%;table-layout:fixed;border-collapse:collapse;border:1px solid #e8e7e7;border-radius:8px;font-size:12px}
.participant-lesson .lesson-material-section :deep(th){background:#355bfb;color:#fff;font-weight:600;text-align:center;border:1px solid #e8e7e7;padding:9px 6px}
.participant-lesson .lesson-material-section :deep(td){background:#fff;border:1px solid #e8e7e7;padding:9px 6px;text-align:center;overflow-wrap:anywhere}
.participant-lesson .lesson-material-section :deep(pre){background:#262a33;color:#edf0f7;padding:14px;border-radius:0;overflow:auto;font-size:12px}
@media(max-width:950px){.participant-lesson .lesson-layout{grid-template-columns:1fr}.participant-lesson .lesson-material-section>summary{padding:12px 16px}}
</style><style scoped>
.participant-lesson .reference-dropdown-icon{background:url('/assets/lms/course-overview/lesson/icon-dropdown0.svg') center/contain no-repeat}
.participant-lesson .lesson-top-actions,.participant-lesson .lesson-instructors{display:none}
</style>
<style scoped>
.participant-lesson .lesson-discussion-area{margin-top:28px;padding:0 20px 24px;border-top:0}
</style>
<style scoped>
.participant-lesson .lesson-material-section :deep(.ProseMirror){font-size:var(--lesson-font-size,14px);line-height:1.8}
.participant-lesson .lesson-material-section :deep(table),.participant-lesson .lesson-material-section :deep(pre){font-size:var(--lesson-font-size,14px)}
</style>

<style scoped>
.participant-lesson{background:#f6f7fc;color:#1b1f3b}
.participant-lesson>header{min-height:40px;background:#f6f7fc}
.participant-lesson .lesson-layout{max-width:1232px;grid-template-columns:minmax(0,820fr) minmax(270px,300fr);gap:16px;padding:16px 22px 30px;min-height:0}
.participant-lesson .lesson-main-panel{background:white;border:1px solid #e7eaf3;border-radius:16px}
.participant-lesson .lesson-main-panel>div{padding-top:14px;padding-bottom:0}
.participant-lesson .lesson-main-panel>div>.px-5{padding-left:16px;padding-right:16px}
.participant-lesson .lesson-main-panel .text-4xl-semibold{font-size:18px;line-height:1.5}
.lesson-type-badge,.lesson-done-badge{display:inline-block;vertical-align:middle;margin-left:7px;padding:2px 7px;font-size:11px;line-height:17px;border-radius:99px;background:#eef0ff;color:#3f46b8;font-weight:600}
.lesson-done-badge{background:#e6f5ec;color:#188755}
.lesson-context{font:12px/1.6 Arial,sans-serif;color:#727b8d;margin-top:2px}
.participant-lesson .lesson-material-section{margin-top:10px}
.participant-lesson .lesson-material-section>summary{min-height:40px;padding:10px 14px;font-size:12px;line-height:20px;background:linear-gradient(90deg,#4656ff,#7baaf7);border-radius:6px}
.participant-lesson .lesson-material-section>summary span{width:15px;height:15px}
.participant-lesson .lesson-material-section :deep(.ProseMirror){margin-top:10px;line-height:1.8}
.participant-lesson .lesson-bottom-nav{display:flex;justify-content:space-between;align-items:center;gap:10px;max-width:none;margin:14px 16px 0;padding:12px 0;border-top:1px solid #e8ecf5;border-bottom:1px solid #e8ecf5;font-size:12px}
.participant-lesson .lesson-bottom-nav :deep(button){padding:8px 12px;min-height:34px;border-radius:8px;font-size:12px}
.participant-lesson .lesson-bottom-nav button{background:#355bfb!important;background-image:none!important;color:#fff!important;opacity:1!important}
.participant-lesson .lesson-bottom-nav button:not(:disabled):hover{background:#2449dc!important}
.participant-lesson .lesson-bottom-nav button:disabled{cursor:not-allowed;box-shadow:none}
.participant-lesson .lesson-discussion-area{padding:0 16px 0;margin-top:12px}
.participant-lesson .lesson-discussion-area :deep(.mb-10){margin-bottom:12px}
.participant-lesson .lesson-discussion-area :deep([contenteditable=true]){min-height:80px}
.participant-lesson .lesson-right-panel{position:sticky;top:12px;height:auto;min-width:0}
@media(max-width:1000px){.participant-lesson .lesson-layout{grid-template-columns:minmax(0,1fr) minmax(250px,.55fr);padding:14px}}
@media(max-width:800px){.participant-lesson .lesson-layout{grid-template-columns:1fr;padding:12px}.participant-lesson .lesson-right-panel{position:static}.participant-lesson .lesson-bottom-nav{flex-wrap:wrap}.participant-lesson .lesson-main-panel .text-4xl-semibold{font-size:17px}}
</style>

<style scoped>
.participant-lesson{width:100%;max-width:none;margin:0;align-self:stretch}
.participant-lesson .lesson-layout{width:100%;max-width:none;margin:0;grid-template-columns:minmax(0,1fr) 300px;gap:16px;padding:16px 48px 30px}
.participant-lesson .lesson-material-section :deep(.ProseMirror p){margin-top:0;margin-bottom:8px}
.participant-lesson .lesson-material-section :deep(.ProseMirror ul),.participant-lesson .lesson-material-section :deep(.ProseMirror ol){margin:6px 0;padding-left:20px}
@media(min-width:1650px){.participant-lesson .lesson-layout{grid-template-columns:minmax(0,1fr) 320px}}
@media(max-width:1000px){.participant-lesson .lesson-layout{grid-template-columns:minmax(0,1fr) 260px;padding:14px}}
@media(max-width:800px){.participant-lesson .lesson-layout{grid-template-columns:1fr;padding:12px}}
</style>

<style>
.participant-lesson .lesson-material-section>summary,.participant-lesson .lesson-material-split>summary{min-height:56px;padding:15px 22px;font-size:16px;line-height:24px}
</style>
