<template>
	<div ref="body" class="lab-term" :class="variant" role="log" aria-live="polite" @click="focus">
		<template v-for="(entry, index) in output" :key="index">
			<template v-if="entry.cmd !== undefined">
				<template v-if="variant === 'kali'">
					<div class="k-top">┌──(<b>{{ shell.user }}㉿{{ shell.host }}</b>)-[<span>{{ entry.label }}</span>]</div>
					<div class="k-bottom">└─<b>$</b> <strong>{{ entry.cmd }}</strong></div>
				</template>
				<div v-else class="w-line"><span>{{ entry.label }}&gt;</span>{{ entry.cmd }}</div>
			</template>
			<div v-else class="out" :class="{ err: entry.err, intro: entry.intro }">{{ entry.t || ' ' }}</div>
		</template>
		<form class="prompt" @submit.prevent="submit">
			<template v-if="variant === 'kali'">
				<div class="k-top">┌──(<b>{{ shell.user }}㉿{{ shell.host }}</b>)-[<span>{{ shell.label() }}</span>]</div>
				<label class="k-bottom" :for="id">└─<b>$</b></label>
			</template>
			<label v-else class="w-prompt" :for="id">{{ shell.label() }}&gt;</label>
			<input
				:id="id"
				ref="input"
				v-model="command"
				autocomplete="off"
				autocapitalize="off"
				spellcheck="false"
				:aria-label="`Perintah terminal ${shell.windows ? 'Command Prompt' : 'Linux'}`"
				@keydown.up.prevent="recall(-1)"
				@keydown.down.prevent="recall(1)"
				@keydown.ctrl.l.prevent="output = []"
			/>
		</form>
	</div>
</template>

<script setup>
import { nextTick, onMounted, ref } from 'vue'

const props = defineProps({
	shell: { type: Object, required: true },
	variant: { type: String, default: 'kali' },
	intro: { type: Array, default: () => [] },
})

const id = 'lab-cmd-' + Math.random().toString(36).slice(2, 8)
const body = ref(null)
const input = ref(null)
const command = ref('')
const output = ref(props.intro.map(t => ({ t, intro: true })))
let cursor = -1

function focus() {
	if (!window.getSelection()?.toString()) input.value?.focus({ preventScroll: true })
}

async function scroll() {
	await nextTick()
	if (body.value) body.value.scrollTop = body.value.scrollHeight
}

function recall(step) {
	const history = props.shell.state.history
	if (!history.length) return
	cursor = cursor < 0 ? history.length : cursor
	cursor = Math.max(0, Math.min(history.length, cursor + step))
	command.value = history[cursor] || ''
}

async function submit() {
	const text = command.value
	command.value = ''
	cursor = -1
	const label = props.shell.label()
	const result = props.shell.run(text)
	if (result?.clear) {
		output.value = []
		return
	}
	output.value.push({ cmd: text, label })
	for (const line of result) output.value.push(typeof line === 'string' ? { t: line } : line)
	if (output.value.length > 400) output.value.splice(0, output.value.length - 400)
	await scroll()
}

// Lets task buttons type a command for the participant (e.g. "nmap 10.10.24.80").
async function type(text) {
	command.value = text
	await submit()
}

onMounted(() => {
	focus()
	scroll()
})

defineExpose({ focus, type })
</script>

<style scoped>
.lab-term{height:100%;overflow:auto;padding:14px 12px 18px;font:12.5px/1.65 'JetBrains Mono',ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;cursor:text;scrollbar-width:thin;scrollbar-color:#3a3f63 transparent}
.lab-term.kali{color:#d6d9e6;background:#0d0f1e}
.lab-term.windows{color:#cfd2da;background:#0c0c0c;font-size:12.5px}
.out{white-space:pre-wrap;overflow-wrap:anywhere}
.out.err{color:#ff8a8a}
.out.intro{color:#b9bdd0}
.k-top{color:#3b82f6;white-space:pre}
.k-top b{color:#6aa8ff;font-weight:600}
.k-top span{color:#e6e8f2}
.k-bottom{display:inline;color:#3b82f6;white-space:pre}
.k-bottom b{color:#e6e8f2;font-weight:700}
.k-bottom strong{color:#fff;font-weight:700}
div.k-bottom{display:block}
.w-line{white-space:pre-wrap;overflow-wrap:anywhere;margin-top:2px}
.w-line span,.w-prompt{color:#e5e7eb}
.prompt{display:flex;flex-wrap:wrap;align-items:baseline}
.prompt .k-top{flex-basis:100%}
.prompt input{flex:1;min-width:60px;margin-left:6px;padding:0;border:0;outline:0;background:transparent;color:#fff;font:inherit;font-weight:700;caret-color:#fff}
.lab-term.windows .prompt input{margin-left:0;font-weight:400}
</style>
