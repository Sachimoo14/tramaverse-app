<template>
	<ol class="lab-tasks" aria-label="Tugas lab">
		<li v-for="(task, index) in tasks" :key="index" class="lt-item" :class="{ open: open === index, done: task.done }">
			<h3 class="lt-head">
				<button type="button" class="lt-toggle" :aria-expanded="open === index" :aria-controls="`lt-${uid}-${index}`" @click="$emit('update:open', open === index ? -1 : index)">
					<span class="lt-no">Tugas {{ index + 1 }}</span>
					<span class="lt-state" :aria-label="task.done ? 'Selesai' : 'Belum selesai'"><Check v-if="task.done" :size="12" :stroke-width="4" aria-hidden="true" /></span>
					<span class="lt-title">{{ task.title }}</span>
					<AppWindow class="lt-win" :size="19" aria-hidden="true" />
					<ChevronDown class="lt-chev" :size="18" :stroke-width="3" aria-hidden="true" />
				</button>
			</h3>

			<div v-if="open === index" :id="`lt-${uid}-${index}`" class="lt-body">
				<template v-for="(part, p) in segments[index]" :key="p">
					<div v-if="part.html" class="lt-rich" v-html="part.html"></div>
					<button v-else-if="part.token === 'mulai-mesin'" type="button" class="lt-action" :disabled="running || busy" @click="$emit('action', 'start')">
						{{ running ? '✓ Mesin menyala' : '▶ Mulai mesin' }}
					</button>
					<button v-else-if="part.token === 'buka-terminal'" type="button" class="lt-action" @click="$emit('action', 'terminal')">&gt;_ Buka Terminal</button>
					<button v-else-if="part.token === 'buka-firefox'" type="button" class="lt-action" @click="$emit('action', 'browser')">🦊 Buka Firefox</button>
					<span v-else-if="part.token === 'ikon-terminal'" class="lt-tile term" aria-label="Ikon Terminal">&gt;_</span>
					<span v-else-if="part.token === 'ikon-cmd'" class="lt-tile cmd" aria-label="Ikon Command Prompt">C:\&gt;_</span>
					<div v-else-if="part.token === 'desktop'" class="lt-desktop" :class="desktop" aria-label="Contoh tampilan desktop lab">
						<span v-for="file in desktopFiles" :key="file" class="lt-file">
							<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M8 3h11l6 6v20H8z" fill="#fff"/><path d="M11.5 15h9M11.5 19h9M11.5 23h6" :stroke="/flag/i.test(file) ? '#f2b01e' : /\.log$/i.test(file) ? '#e5484d' : '#3b5bfd'" stroke-width="2.2" stroke-linecap="round"/></svg>
							{{ file }}
						</span>
						<i class="lt-desk-bar" aria-hidden="true"><b></b><b></b><b></b><b></b></i>
					</div>
				</template>
				<button v-if="task.action && !hasToken(index)" type="button" class="lt-action" :disabled="task.action === 'start' && (running || busy)" @click="$emit('action', task.action)">
					{{ actionLabel(task.action) }}
				</button>

				<div class="lt-divider">Jawab pertanyaan di bawah</div>
				<p :id="`lt-q-${uid}-${index}`" class="lt-question">{{ task.question || (task.needs_answer ? 'Tulis jawaban Anda.' : 'Tandai selesai setelah langkah di atas dikerjakan.') }}</p>
				<form class="lt-form" @submit.prevent="submit(index)">
					<template v-if="task.needs_answer">
						<input
							v-model="drafts[index]"
							:readonly="task.done"
							:class="{ ok: task.done, bad: wrong[index] }"
							:aria-labelledby="`lt-q-${uid}-${index}`"
							:placeholder="mask(task.words)"
							autocomplete="off"
							spellcheck="false"
							data-gramm="false"
							data-lt-active="false"
							maxlength="300"
							@input="wrong[index] = false"
						/>
						<button v-if="task.done" type="button" class="lt-send ok" disabled>✓ Benar</button>
						<template v-else>
							<button type="submit" class="lt-send" :disabled="checking[index] || !drafts[index]?.trim()">{{ checking[index] ? 'Mengecek…' : 'Kirim' }}</button>
							<button type="button" class="lab-task-hint-button" :disabled="hintBusy[index]" :aria-label="`Petunjuk tugas ${index + 1}`" title="Petunjuk" @click="hint(index)">
								<Lightbulb :size="18" aria-hidden="true" />
							</button>
						</template>
					</template>
					<template v-else>
						<input class="lt-none" value="" :placeholder="task.done ? 'Sudah ditandai selesai' : 'Tidak perlu jawaban'" disabled :aria-labelledby="`lt-q-${uid}-${index}`" />
						<button type="submit" class="lt-done" :class="{ ok: task.done }" :disabled="task.done || checking[index]">{{ task.done ? '✓ Selesai' : 'Selesai' }}</button>
					</template>
				</form>
				<p v-if="hints[index]" class="lt-notice" role="status">💡 {{ hints[index].text }} <span v-if="hints[index].shape">Pola: <code>{{ hints[index].shape }}</code></span></p>
				<p v-if="wrong[index]" class="lt-feedback bad" role="alert">Belum tepat. Periksa lagi output di mesin lab, atau buka petunjuk.</p>
				<p v-else-if="errors[index]" class="lt-feedback bad" role="alert">{{ errors[index] }}</p>
				<p v-else-if="task.done && task.needs_answer" class="lt-feedback ok" role="status">✓ Benar · +{{ points }} poin</p>
			</div>
		</li>
	</ol>
</template>

<script setup>
import { computed, reactive, watch } from 'vue'
import { call } from 'frappe-ui'
import { AppWindow, Check, ChevronDown, Lightbulb } from 'lucide-vue-next'
import { labBodySegments } from '@/utils/labBody'

const props = defineProps({
	assignment: { type: String, required: true },
	tasks: { type: Array, required: true },
	open: { type: Number, default: 0 },
	running: { type: Boolean, default: false },
	busy: { type: Boolean, default: false },
	desktop: { type: String, default: 'linux' },
	desktopFiles: { type: Array, default: () => [] },
	points: { type: Number, default: 20 },
})
const emit = defineEmits(['update:open', 'action', 'answered'])

const uid = Math.random().toString(36).slice(2, 7)
const drafts = reactive({})
const wrong = reactive({})
const checking = reactive({})
const errors = reactive({})
const hints = reactive({})
const hintBusy = reactive({})

const segments = computed(() => props.tasks.map(task => labBodySegments(task.body)))
const hasToken = index => segments.value[index].some(part => ['mulai-mesin', 'buka-terminal', 'buka-firefox'].includes(part.token))
const actionLabel = action => ({ start: props.running ? '✓ Mesin menyala' : '▶ Mulai mesin', terminal: '>_ Buka Terminal', browser: '🦊 Buka Firefox' })[action]
// One underscore per character; spaces retain the answer's word boundaries.
const mask = words => (words || []).map(n => '_'.repeat(n)).join(' ')

watch(() => props.tasks, tasks => {
	tasks.forEach((task,index) => {
		if (task.done || drafts[index] === undefined) drafts[index] = task.answer || ''
	})
}, { immediate: true, deep: true })

async function hint(index) {
	if (hintBusy[index]) return
	hintBusy[index] = true
	errors[index] = ''
	try {
		hints[index] = await call('lms.lms.lab_practice.get_hint', { assignment: props.assignment, index })
	} catch (error) {
		errors[index] = error?.messages?.[0] || 'Petunjuk belum dapat dimuat.'
	} finally {
		hintBusy[index] = false
	}
}

async function submit(index) {
	const task = props.tasks[index]
	if (checking[index] || task.done || (task.needs_answer && !drafts[index]?.trim())) return
	checking[index] = true
	errors[index] = ''
	try {
		const result = await call('lms.lms.lab_practice.submit_answer', { assignment: props.assignment, index, answer: drafts[index] || '' })
		wrong[index] = !result.correct
		if (result.correct) emit('answered', { index, answer: (drafts[index] || '').trim(), result })
	} catch (error) {
		errors[index] = error?.messages?.[0] || 'Jawaban belum dapat dikirim. Coba lagi.'
	} finally {
		checking[index] = false
	}
}
</script>

<style scoped>
.lab-tasks{display:flex;flex-direction:column;gap:12px;margin:0;padding:0;list-style:none}
.lt-item{border-radius:10px;overflow:hidden;background:#fff;box-shadow:0 1px 3px rgba(20,26,62,.12)}
.lt-head{margin:0;font:inherit}
.lt-toggle{display:flex;align-items:center;gap:10px;width:100%;min-height:48px;padding:10px 14px;border:0;background:#161a45;color:#fff;text-align:left;font:inherit;cursor:pointer}
.lt-toggle:hover{background:#1c2156}
.lt-toggle:focus-visible{outline:3px solid #8b95f5;outline-offset:-3px}
.lt-no{flex:none;color:#ff6f91;font-size:14px;font-weight:800}
.lt-state{display:grid;place-items:center;flex:none;width:18px;height:18px;border:2px solid #e6e8f5;border-radius:50%;color:#fff}
.lt-item.done .lt-state{border-color:#22c55e;background:#22c55e}
.lt-title{flex:1;min-width:0;font-size:14.5px;font-weight:800}
.lt-win{flex:none;color:#bef264}
.lt-chev{flex:none;transition:transform .2s}
.lt-toggle[aria-expanded='true'] .lt-chev{transform:rotate(180deg)}
.lt-body{padding:18px 20px 20px;border-left:4px solid #ff5a7a;color:#4b5268}
.lt-item.done .lt-body{border-left-color:#22c55e}
.lt-rich{font-size:14px;line-height:1.65}
.lt-rich :deep(h3),.lt-rich :deep(h2),.lt-rich :deep(h4){margin:4px 0 8px;color:#1b1f3b;font-size:19px;font-weight:800;line-height:1.3}
.lt-rich :deep(p){margin:0 0 10px}
.lt-rich :deep(ul),.lt-rich :deep(ol){margin:0 0 10px;padding-left:20px}
.lt-rich :deep(ul){list-style:disc}.lt-rich :deep(ol){list-style:decimal}
.lt-rich :deep(li){margin:3px 0}
.lt-rich :deep(code){white-space:nowrap;padding:1px 6px;border-radius:5px;background:#161a45;color:#fff;font:700 11.5px/1.6 'JetBrains Mono',ui-monospace,monospace}
.lt-rich :deep(pre){margin:4px 0 14px;padding:14px 16px;border-radius:10px;background:#161a45;overflow:auto}
.lt-rich :deep(pre code){padding:0;background:none;font-size:12.5px;white-space:pre}
.lt-rich :deep(strong){color:#1b1f3b}
.lt-action{display:inline-flex;align-items:center;gap:6px;margin:2px 0 14px;padding:0 16px;height:36px;border:0;border-radius:6px;background:#1f9d47;color:#fff;font-size:14px;font-weight:800;cursor:pointer}
.lt-action:hover:not(:disabled){background:#178a3c}
.lt-action:disabled{background:#7cc596;cursor:default}
.lt-tile{display:grid;place-items:center;width:50px;height:46px;margin:2px 0 12px;border-radius:8px;font:800 15px/1 'JetBrains Mono',ui-monospace,monospace}
.lt-tile.term{background:#161a45;color:#fff;box-shadow:inset 0 0 0 2px #3a3f78}
.lt-tile.cmd{width:52px;background:#fff;color:#111;font-size:11px;box-shadow:0 0 0 1.5px #cfd3e0,0 2px 4px rgba(0,0,0,.15)}
.lt-desktop{position:relative;display:flex;justify-content:space-around;gap:10px;max-width:420px;margin:4px 0 14px;padding:22px 18px 46px;border-radius:12px;background:linear-gradient(160deg,#1b3ea6,#122a7a)}
.lt-desktop.linux,.lt-desktop.web{background:linear-gradient(160deg,#141a44,#1a1145)}
.lt-file{display:flex;flex-direction:column;align-items:center;gap:6px;color:#fff;font-size:12px}
.lt-file svg{width:32px;height:32px}
.lt-desk-bar{position:absolute;left:0;right:0;bottom:0;display:grid;place-items:center;height:28px;background:#0b1030}
.lt-desk-bar{grid-template-columns:repeat(2,6px);grid-template-rows:repeat(2,6px);gap:2px;place-content:center}
.lt-desk-bar b{display:block;width:6px;height:6px;background:#60a5fa}
.lt-desk-bar b:nth-child(2),.lt-desk-bar b:nth-child(3){background:#a78bfa}
.lt-divider{display:flex;align-items:center;gap:14px;margin:12px 0 12px;color:#e0436c;font-size:13.5px}
.lt-divider::after{content:'';flex:1;height:1px;background:#dfe2ec}
.lt-question{margin:0 0 12px;color:#1b1f3b;font-size:14.5px;line-height:1.5}
.lt-form{display:flex;gap:8px}
.lt-form input{flex:1;min-width:0;height:38px;padding:0 12px;border:1.5px solid #dfe2ec;border-radius:7px;background:#fff;color:#1b1f3b;font:13px/1 'JetBrains Mono',ui-monospace,monospace}
.lt-form input::placeholder{color:#9aa0b4;letter-spacing:.08em}
.lt-form input:focus{outline:2px solid #c6ccff;border-color:#5965f0}
.lt-form input.ok{border-color:#22a654;background:#f4fbf6}
.lt-form input.bad{border-color:#e5484d}
.lt-form input.lt-none{background:#f2f4f9;border-color:#eef0f6;font-family:Inter,Arial,sans-serif;letter-spacing:0}
.lt-form input.lt-none::placeholder{letter-spacing:0;color:#8a90a6}
.lt-send{flex:none;min-width:68px;height:38px;padding:0 14px;border:1.5px solid #3d4ff0;border-radius:7px;background:#fff;color:#3d4ff0;font-size:14px;font-weight:800;cursor:pointer}
.lt-send:hover:not(:disabled){background:#eef0ff}
.lt-send:disabled{opacity:.55;cursor:not-allowed}
.lt-send.ok,.lt-done.ok{border-color:#16a34a;background:#16a34a;color:#fff;opacity:1}
.lab-task-hint-button{position:static;display:grid;place-items:center;flex:0 0 40px;width:40px;height:38px;padding:0;border:1.5px solid #e9a400;border-radius:7px;background:#fffbea;color:#b37800;box-shadow:none;cursor:pointer}
.lab-task-hint-button:hover:not(:disabled){background:#fff3c4}
@media(max-width:480px){.lt-form{flex-wrap:wrap}.lt-form input{flex-basis:100%}}
.lt-done{flex:none;min-width:80px;height:38px;padding:0 16px;border:0;border-radius:7px;background:#3d4ff0;color:#fff;font-size:14px;font-weight:800;cursor:pointer}
.lt-done:hover:not(:disabled){background:#2f40dc}
.lt-notice{display:block;margin:10px 0 0;padding:8px 12px;border-radius:8px;background:#fff6dc;color:#7a5200;font-size:12.5px;line-height:1.5}
.lt-notice code{font:700 12px 'JetBrains Mono',monospace;letter-spacing:.1em}
.lt-feedback{margin:8px 0 0;font-size:13px;font-weight:700}
.lt-feedback.bad{color:#c22f45}.lt-feedback.ok{color:#178a3e}
:global(html[data-theme='dark'] .lab-tasks .lt-item){background:#192138}
:global(html[data-theme='dark'] .lab-tasks .lt-body){color:#b9c1d8}
:global(html[data-theme='dark'] .lab-tasks .lt-rich h3),:global(html[data-theme='dark'] .lab-tasks .lt-question),:global(html[data-theme='dark'] .lab-tasks .lt-rich strong){color:#e6e9f5}
:global(html[data-theme='dark'] .lab-tasks .lt-form input){background:#141b30;border-color:#34405f;color:#e6e9f5}
</style>
