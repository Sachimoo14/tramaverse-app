<template>
	<form v-if="inlineComposer" class="lesson-discussion-composer" @submit.prevent="submitInlineQuestion">
		<h2>DISKUSI</h2>
		<label class="sr-only" :for="`question-${docname}`">Pertanyaan diskusi</label>
		<textarea :id="`question-${docname}`" v-model="question" placeholder="Tulis pertanyaan atau diskusi tentang materi ini…" :disabled="submitting || readOnlyMode || !user.data" maxlength="3000" required />
		<p v-if="submitError" role="alert">{{ submitError }}</p>
		<p v-if="submitSuccess" role="status">Pertanyaan berhasil dikirim.</p>
		<button type="submit" :disabled="submitting || readOnlyMode || !user.data || !question.trim()">{{ submitting ? 'Mengirim…' : 'Kirim' }}</button>
	</form>
	<div v-else>
		<Button
			v-if="!singleThread && !readOnlyMode"
			class="float-end"
			@click="openTopicModal()"
		>
			<template #prefix>
				<span class="lucide-plus size-4" />
			</template>
			{{ __('New {0}').format(singularize(title)) }}
		</Button>
		<div class="text-2xl-semibold text-ink-gray-9">
			{{ __(title) }}
		</div>
	</div>
	<div
		v-if="topics.data?.length && !singleThread"
		class="mt-2 md:flex md:gap-5"
	>
		<!-- Master: topic list (always visible at md+; hidden on mobile while a
		     topic thread is open) -->
		<div
			class="md:w-2/5 md:shrink-0 md:max-h-[60vh] md:overflow-y-auto md:border-e md:pe-5"
			:class="{ 'hidden md:block': currentTopic }"
		>
			<div
				v-for="(topic, index) in topics.data"
				:key="topic.name"
				data-testid="topic-row"
				@click="showReplies(topic)"
				class="flex items-center cursor-pointer py-4 px-2 rounded-md w-full"
				:class="[
					{ 'border-b': index + 1 != topics.data.length },
					currentTopic?.name === topic.name ? 'bg-surface-gray-2' : '',
				]"
			>
				<UserAvatar :user="topic.user" size="xl" class="me-3" />
				<div class="min-w-0">
					<div class="text-base-semibold mb-1 text-ink-gray-7 truncate">
						{{ topic.title }}
					</div>
					<div class="flex items-center text-ink-gray-5">
						<span class="text-sm">
							{{ timeAgo(topic.creation) }}
						</span>
						<span class="flex items-center gap-1 text-sm ms-3">
							<span class="lucide-message-square size-3.5" />
							{{
								(topic.reply_count === 1
									? __('{0} reply')
									: __('{0} replies')
								).format(topic.reply_count || 0)
							}}
						</span>
					</div>
				</div>
			</div>
		</div>
		<!-- Detail: selected topic's thread -->
		<div class="flex-1 min-w-0">
			<DiscussionReplies
				v-if="currentTopic"
				:key="currentTopic.name"
				:topic="currentTopic"
				v-model:showTopics="showTopics"
			/>
			<div
				v-else
				class="hidden md:flex h-full items-center justify-center py-10 text-ink-gray-4"
			>
				{{ __('Select a question to view the thread') }}
			</div>
		</div>
	</div>
	<div v-else-if="singleThread && topics.data">
		<DiscussionReplies :topic="topics.data" :singleThread="singleThread" />
	</div>
	<div
		v-else-if="!inlineComposer"
		class="flex flex-col items-center justify-center border-2 border-dashed mt-5 py-8 rounded-md"
	>
		<span class="lucide-message-square-text size-7 text-ink-gray-4 me-2" />
		<div class="mt-2">
			<div v-if="emptyStateTitle" class="font-medium mb-2">
				{{ __(emptyStateTitle) }}
			</div>
			<div class="text-ink-gray-5">
				{{ __(emptyStateText) }}
			</div>
		</div>
	</div>
	<DiscussionModal
		v-model="showTopicModal"
		:title="__('New {0}').format(title)"
		:doctype="props.doctype"
		:docname="props.docname"
		v-model:reloadTopics="topics"
		@created="openCreatedTopic"
	/>
</template>
<script setup>
import { call, createResource, Button } from 'frappe-ui'
import UserAvatar from '@/components/UserAvatar.vue'
import { singularize, timeAgo } from '@/utils'
import { ref, watch, onMounted, inject, onUnmounted } from 'vue'
import DiscussionReplies from '@/components/DiscussionReplies.vue'
import DiscussionModal from '@/components/Modals/DiscussionModal.vue'
import { getScrollContainer } from '@/utils/scrollContainer'

const showTopics = ref(true)
const currentTopic = ref(null)
const socket = inject('$socket')
const user = inject('$user')
const showTopicModal = ref(false)
const readOnlyMode = window.read_only_mode
const question = ref(''), submitting = ref(false), submitError = ref(''), submitSuccess = ref(false)
async function submitInlineQuestion() {
	if (submitting.value || readOnlyMode || !user.data || !question.value.trim()) return
	submitting.value = true; submitError.value = ''; submitSuccess.value = false
	try {
		const result = await call('lms.lms.utils.post_lesson_discussion', {lesson:props.docname,question:question.value.trim()})
		question.value = ''; submitSuccess.value = true
		await topics.reload()
		openCreatedTopic(result.name)
	} catch (error) { submitError.value = error.messages?.[0] || 'Pertanyaan belum berhasil dikirim. Silakan coba lagi.' }
	finally { submitting.value = false }
}

const props = defineProps({
	inlineComposer: {type:Boolean,default:false},
	title: {
		type: String,
		required: true,
	},
	doctype: {
		type: String,
		required: true,
	},
	docname: {
		type: String,
		required: true,
	},
	emptyStateTitle: {
		type: String,
		default: '',
	},
	emptyStateText: {
		type: String,
		default: 'Start a Discussion',
	},
	singleThread: {
		type: Boolean,
		default: false,
	},
	scrollToBottom: {
		type: Boolean,
		default: false,
	},
})

onMounted(() => {
	if (user.data) topics.reload()

	socket.on('new_discussion_topic', (data) => {
		topics.refresh()
	})

	if (props.scrollToBottom) {
		setTimeout(() => {
			scrollToEnd()
		}, 100)
	}
})

const scrollToEnd = () => {
	let scrollContainer = getScrollContainer()
	scrollContainer.scrollTop = scrollContainer.scrollHeight
}

const topics = createResource({
	url: 'lms.lms.utils.get_discussion_topics',
	cache: ['topics', props.doctype, props.docname],
	makeParams() {
		return {
			doctype: props.doctype,
			docname: props.docname,
			single_thread: props.singleThread,
		}
	},
})

const showReplies = (topic) => {
	showTopics.value = false
	currentTopic.value = topic
}

// DiscussionReplies' back button (shown only on mobile) sets showTopics = true;
// treat that as "deselect" so the master list returns on small screens.
watch(showTopics, (visible) => {
	if (visible) currentTopic.value = null
})

const openTopicModal = () => {
	showTopicModal.value = true
}

// After a new question is posted, jump straight into its thread instead of
// leaving the user on the list.
const openCreatedTopic = (topicName) => {
	const topic = topics.data?.find((t) => t.name === topicName)
	if (topic) showReplies(topic)
}

onUnmounted(() => {
	socket.off('new_discussion_topic')
})
</script>
<style scoped>
.lesson-discussion-composer{margin-top:0;min-width:0}.lesson-discussion-composer h2{font-size:14px;line-height:1.6;font-weight:600;color:#355bfb;border-bottom:1px solid #dee0f1;padding-bottom:12px;margin:0 0 16px;position:relative}.lesson-discussion-composer h2:after{content:'';position:absolute;bottom:-1px;left:0;width:57px;height:2px;background:#355bfb}.lesson-discussion-composer textarea{display:block;box-sizing:border-box;resize:vertical;width:100%;min-height:90px;background:#fdfdfe;border:1px solid #dee0f1;border-radius:12px;padding:16px 12px;color:#171717;font-size:14px;line-height:1.7}.lesson-discussion-composer textarea::placeholder{color:#171717;opacity:1}.lesson-discussion-composer button{display:inline-flex;align-items:center;justify-content:center;margin-top:24px;padding:10px 18px;min-height:42px;background:#355bfb;color:#fff;border:1px solid #dee0f1;border-radius:10px;font-size:14px;font-weight:600}.lesson-discussion-composer button:disabled{opacity:.6;cursor:default}.lesson-discussion-composer textarea:focus-visible,.lesson-discussion-composer button:focus-visible{outline:2px solid #355bfb;outline-offset:2px}.lesson-discussion-composer p{font-size:13px;margin-top:10px;color:#355bfb}
</style>