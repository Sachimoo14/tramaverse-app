<template>
	<div class="text-lg-semibold mb-4 text-ink-gray-9">
		{{ __('My Notes') }}
	</div>
	<RichTextEditor
		:content="note"
		:placeholder="__('Make notes for quick revision. Press / for menu.')"
		@change="(val: string) => updateNoteText(val)"
		:editable="!readOnly"
		:uploadArgs="{
			private: true,
		}"
		editorClass="prose prose-sm min-h-[200px] max-w-none"
	/>
	<div class="note-actions"><button type="button" :disabled="saving || !dirty || readOnly" @click="saveNotes">{{ saving ? 'Menyimpan…' : 'Save' }}</button><span v-if="saveError" role="alert">{{ saveError }}</span><span v-else-if="saved && !dirty" role="status">Catatan tersimpan.</span></div>
</template>
<script setup lang="ts">
import { useDebounceFn } from '@vueuse/core'
import { inject, ref, onMounted, watch } from 'vue'
import type { Note, Notes } from '@/components/Notes/types'
import { blockQuotesClick } from '@/utils/'
import RichTextEditor from '@/components/RichTextEditor.vue'

const note = ref<string | null>(null)
const saving=ref(false),dirty=ref(false),saved=ref(false),saveError=ref('')
const readOnly=Boolean(window.read_only_mode)||new URLSearchParams(location.search).get('studentPreview')==='1'
const currentNoteName = ref<string | null>(null)
const user = inject<any>('$user')
const notes = defineModel<Notes>('notes')
const emit = defineEmits<{
	(e: 'updateNotes'): void
}>()

const props = defineProps<{
	lesson: string
}>()

onMounted(() => {
	updateCurrentNote()
})

watch(
	() => notes.value?.data,
	() => {
		updateCurrentNote()
		blockQuotesClick()
	}
)

const updateCurrentNote = () => {
	if(dirty.value || saving.value)return
	const currentNote = notes.value?.data?.filter((row: Note) => {
		return !row.highlighted_text && row.note !== ''
	})
	if (currentNote?.length === 0) {
		note.value = null
		currentNoteName.value = null
		return
	} else if (currentNote && currentNote.length > 0) {
		currentNoteName.value = currentNote[0].name
		note.value = currentNote[0].note || null
	}
}

const updateNoteText = (val: string) => {
	note.value = val
	dirty.value=true
	debouncedSave()
}

const debouncedSave = useDebounceFn(() => {
	saveNotes()
}, 2000)

const saveNotes = () => {
	if(saving.value || !dirty.value || readOnly)return
	if(!currentNoteName.value && !note.value?.replace(/<[^>]+>/g,'').trim())return
	saving.value=true;saveError.value=''
	if (currentNoteName.value) {
		updateNote()
	} else {
		createNote()
	}
}

const createNote = () => {
	const submitted=note.value
	notes.value?.insert.submit(
		{
			lesson: props.lesson,
			member: user?.data?.name,
			note: note.value,
			color: 'Yellow',
			name: '',
		},
		{
			onSuccess(data: Note) {
				currentNoteName.value = data.name || null
				saving.value=false;saved.value=true;dirty.value=note.value!==submitted
				if(dirty.value)debouncedSave()
				emit('updateNotes')
			},
			onError(err: any) {
				saving.value=false;saveError.value='Catatan belum tersimpan. Coba Save kembali.'
				console.error('Error creating note:', err)
			},
		}
	)
}

const updateNote = () => {
	if (!currentNoteName.value) return
	const submitted=note.value
	notes.value?.setValue.submit(
		{
			name: currentNoteName.value,
			lesson: props.lesson,
			member: user?.data?.name,
			note: note.value,
		},
		{
			onSuccess(data: Note) {
				saving.value=false;saved.value=true;dirty.value=note.value!==submitted
				if(dirty.value)debouncedSave()
				emit('updateNotes')
			},
			onError(err: any) {
				saving.value=false;saveError.value='Catatan belum tersimpan. Coba Save kembali.'
				console.error('Error updating note:', err)
			},
		}
	)
}
</script>
<style scoped>.note-actions{display:flex;align-items:center;flex-wrap:wrap;gap:12px;margin-top:16px;font-size:13px}.note-actions button{background:#355bfb;color:white;border-radius:9px;padding:10px 22px;min-height:42px}.note-actions button:disabled{opacity:.5}.note-actions [role=alert]{color:#ab243b}.note-actions [role=status]{color:#23764f}</style>
