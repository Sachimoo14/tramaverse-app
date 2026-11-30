<template>
	<div class="win-desktop">
		<div class="win-icons" aria-label="Ikon desktop">
			<button type="button" class="win-icon" @dblclick="noop" aria-label="Tempat Sampah">
				<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M9 9h14l-1.3 17.2a2 2 0 0 1-2 1.8h-7.4a2 2 0 0 1-2-1.8z" fill="#e7ebf5"/><path d="M7 7h18v3H7z" fill="#fff"/><path d="M13 5h6v2h-6z" fill="#fff"/></svg>
				<span>Tempat<br />Sampah</span>
			</button>
			<button v-for="file in files" :key="file.name" type="button" class="win-icon" @click="openFile(file)">
				<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M8 3h11l6 6v20H8z" fill="#fff"/><path d="M19 3v6h6" fill="#dfe5f3"/><path d="M11.5 15h9M11.5 19h9M11.5 23h6" :stroke="fileColor(file.name)" stroke-width="2.2" stroke-linecap="round"/></svg>
				<span>{{ file.name }}</span>
			</button>
		</div>

		<section
			v-show="cmdOpen && !cmdMin"
			class="win-window cmd"
			:class="{ max: cmdMax, front: front === 'cmd' }"
			aria-label="Command Prompt"
			@mousedown="front = 'cmd'"
		>
			<header>
				<span class="cmd-glyph" aria-hidden="true">&gt;_</span>
				<strong>Command Prompt</strong>
				<span class="win-ctl">
					<button type="button" aria-label="Minimalkan" @click="cmdMin = true">─</button>
					<button type="button" aria-label="Maksimalkan" @click="cmdMax = !cmdMax">☐</button>
					<button type="button" aria-label="Tutup Command Prompt" @click="cmdOpen = false">✕</button>
				</span>
			</header>
			<LabTerminal :key="session" ref="terminal" :shell="shell" variant="windows" :intro="intro" />
		</section>

		<section v-if="note" class="win-window notepad" :class="{ front: front === 'note' }" :aria-label="`${note.name} - Notepad`" @mousedown="front = 'note'">
			<header>
				<span class="note-glyph" aria-hidden="true"></span>
				<strong>{{ note.name }} - Notepad</strong>
				<span class="win-ctl"><button type="button" aria-label="Tutup Notepad" @click="note = null">✕</button></span>
			</header>
			<div class="note-menu"><span>File</span><span>Edit</span><span>Lihat</span></div>
			<pre>{{ note.content }}</pre>
		</section>

		<footer class="win-taskbar">
			<div class="tb-center">
				<span class="tb-btn start" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
				<span class="tb-search">⌕ Cari</span>
				<span class="tb-btn" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M3 7h7l2 2h9v10H3z" fill="#f6b73c"/><path d="M3 9h18v10H3z" fill="#ffcd4a"/></svg></span>
				<span class="tb-btn" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" fill="#3b82f6"/><circle cx="12" cy="12" r="4" fill="#bfdbfe"/></svg></span>
				<button type="button" class="tb-btn" :class="{ active: cmdOpen }" aria-label="Command Prompt" @click="openTerminal">
					<span class="tb-cmd">&gt;_</span>
				</button>
				<button type="button" class="tb-btn" :class="{ active: note }" aria-label="Notepad" @click="files[0] && openFile(files[0])">
					<svg viewBox="0 0 24 24"><path d="M6 3h12v18H6z" fill="#dbeafe"/><path d="M9 8h6M9 12h6M9 16h4" stroke="#2563eb" stroke-width="2" stroke-linecap="round"/></svg>
				</button>
			</div>
			<div class="tb-tray">
				<span>ID</span>
				<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 20h3v-4H3zM8 20h3v-8H8zM13 20h3V8h-3zM18 20h3V4h-3z" fill="#7cc4ff"/></svg>
				<span class="tb-clock"><b>{{ clock.time }}</b><small>{{ clock.date }}</small></span>
			</div>
		</footer>
	</div>
</template>

<script setup>
import { computed, nextTick, ref } from 'vue'
import LabTerminal from './LabTerminal.vue'
import { useLabClock } from './clock'

const props = defineProps({
	shell: { type: Object, required: true },
	session: { type: Number, default: 0 },
})

const clock = useLabClock()
const terminal = ref(null)
const cmdOpen = ref(true)
const cmdMin = ref(false)
const cmdMax = ref(false)
const note = ref(null)
const front = ref('cmd')
const desktop = props.shell.state.cwd
const files = computed(() => props.shell.files(desktop))
const intro = ['Microsoft Windows [Lab TramaVerse]', 'Ketik help untuk melihat perintah yang tersedia.', '']
const noop = () => {}

const fileColor = name => (/flag/i.test(name) ? '#f2b01e' : /\.log$/i.test(name) ? '#e5484d' : '#3b5bfd')

function openFile(file) {
	note.value = file
	front.value = 'note'
}

async function openTerminal() {
	cmdOpen.value = true
	cmdMin.value = false
	front.value = 'cmd'
	await nextTick()
	terminal.value?.focus()
}

async function run(text) {
	await openTerminal()
	terminal.value?.type(text)
}

defineExpose({ openTerminal, run })
</script>

<style scoped>
.win-desktop{position:relative;height:100%;overflow:hidden;background:radial-gradient(120% 90% at 70% 10%,#2d5bd8 0%,#1b3ea6 35%,#122a7a 70%,#0d1f5c 100%);font-family:'Segoe UI',Inter,Arial,sans-serif;color:#fff}
.win-icons{position:absolute;top:14px;left:10px;display:flex;flex-direction:column;gap:14px;z-index:1}
.win-icon{display:flex;flex-direction:column;align-items:center;gap:4px;width:78px;padding:6px 2px;border:1px solid transparent;border-radius:6px;background:transparent;color:#fff;font-size:11.5px;line-height:1.2;text-align:center;text-shadow:0 1px 2px rgba(0,0,0,.6);cursor:pointer}
.win-icon:hover,.win-icon:focus-visible{background:rgba(255,255,255,.14);border-color:rgba(255,255,255,.3);outline:none}
.win-icon svg{width:34px;height:34px;filter:drop-shadow(0 2px 3px rgba(0,0,0,.35))}
.win-window{position:absolute;display:flex;flex-direction:column;border-radius:8px;overflow:hidden;background:#fff;box-shadow:0 18px 40px rgba(0,0,0,.45);z-index:2}
.win-window.front{z-index:3}
.win-window.cmd{top:16px;left:102px;right:20px;bottom:64px}
.win-window.cmd.max{top:0;left:0;right:0;bottom:50px;border-radius:0}
.win-window header{display:flex;align-items:center;gap:10px;height:34px;padding:0 0 0 12px;background:#f3f4f8;color:#1b1f3b;font-size:12.5px;flex:none}
.win-window header strong{flex:1;font-weight:600}
.cmd-glyph{display:grid;place-items:center;width:18px;height:16px;border-radius:3px;background:#111;color:#fff;font:700 8px/1 monospace}
.note-glyph{width:14px;height:16px;border-radius:2px;background:#dbeafe;border:1px solid #93c5fd}
.win-ctl{display:flex;height:100%}
.win-ctl button{width:44px;height:100%;border:0;background:transparent;color:#30354f;font-size:12px;cursor:pointer}
.win-ctl button:hover{background:#e4e6ee}
.win-ctl button:last-child:hover{background:#e81123;color:#fff}
.win-window :deep(.lab-term){flex:1;min-height:0}
.win-window.notepad{top:70px;left:180px;width:min(460px,70%);height:min(300px,60%)}
.note-menu{display:flex;gap:16px;padding:5px 12px;border-bottom:1px solid #e5e7eb;color:#374151;font-size:12px}
.notepad pre{flex:1;margin:0;padding:10px 12px;overflow:auto;color:#111827;font:12.5px/1.55 Consolas,'JetBrains Mono',monospace;white-space:pre-wrap}
.win-taskbar{position:absolute;left:0;right:0;bottom:0;display:flex;align-items:center;justify-content:center;height:50px;background:rgba(16,22,52,.88);backdrop-filter:blur(10px);z-index:4}
.tb-center{display:flex;align-items:center;gap:6px}
.tb-btn{display:grid;place-items:center;position:relative;width:38px;height:38px;border:0;border-radius:7px;background:transparent;cursor:pointer}
.tb-btn:hover{background:rgba(255,255,255,.1)}
.tb-btn.active{background:rgba(255,255,255,.14)}
.tb-btn.active::after{content:'';position:absolute;bottom:2px;left:50%;width:14px;height:3px;margin-left:-7px;border-radius:2px;background:#60cdff}
.tb-btn svg{width:22px;height:22px}
.start{grid-template-columns:repeat(2,8px);grid-template-rows:repeat(2,8px);gap:2px;place-content:center}
.start i{display:block;width:8px;height:8px;border-radius:1px}
.start i:nth-child(1){background:#4cc2ff}.start i:nth-child(2){background:#7c8cff}.start i:nth-child(3){background:#7c8cff}.start i:nth-child(4){background:#4cc2ff}
.tb-search{display:flex;align-items:center;width:170px;height:32px;padding:0 12px;border-radius:16px;background:rgba(255,255,255,.12);color:#dfe5f7;font-size:12px}
.tb-cmd{display:grid;place-items:center;width:22px;height:18px;border-radius:3px;background:#0c0c0c;border:1px solid #6b7280;color:#fff;font:700 8px/1 monospace}
.tb-tray{position:absolute;right:12px;display:flex;align-items:center;gap:10px;font-size:11px;color:#fff}
.tb-tray svg{width:14px;height:14px}
.tb-clock{display:flex;flex-direction:column;align-items:flex-end;line-height:1.25}
.tb-clock b{font-weight:500}
.tb-clock small{font-size:11px}
@media(max-width:700px){.tb-search{display:none}.win-window.cmd{left:90px;right:8px}}
</style>
