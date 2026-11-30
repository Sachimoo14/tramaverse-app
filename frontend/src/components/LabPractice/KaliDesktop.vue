<template>
	<div class="kali-desktop" :class="{ web }">
		<header class="k-panel">
			<span class="k-menu" aria-hidden="true">≡</span>
			<span class="k-ico" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M3 7h7l2 2h9v10H3z" fill="#f6b73c"/></svg></span>
			<template v-if="web">
				<button type="button" class="k-tab" :class="{ on: view === 'terminal' }" @click="openTerminal">&gt;_ Terminal</button>
				<button type="button" class="k-tab" :class="{ on: view === 'browser' }" @click="openBrowser">🦊 Firefox</button>
				<span class="k-brand">AttackBox · Kali Linux</span>
			</template>
			<template v-else>
				<button type="button" class="k-ico k-term" aria-label="Buka terminal" @click="openTerminal">&gt;_</button>
				<span class="k-ico" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" fill="#3b82f6"/><path d="M4 12h16M12 4c3 3 3 13 0 16M12 4c-3 3-3 13 0 16" stroke="#bfdbfe" stroke-width="1.4" fill="none"/></svg></span>
				<span class="k-ws" aria-hidden="true"><i class="on">1</i><i>2</i><i>3</i><i>4</i></span>
			</template>
			<span class="k-right">
				<span v-if="web" class="k-target">🎯 {{ ip }}</span>
				<span aria-hidden="true">🔈</span>
				<span v-if="!web" class="k-battery" aria-hidden="true"></span>
				<b>{{ clock.time }}</b>
				<span class="k-power" aria-hidden="true"></span>
			</span>
		</header>

		<div class="k-stage">
			<div v-if="!web" class="k-icons" aria-label="Ikon desktop">
				<button type="button" class="k-icon" @click="openTerminal">
					<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M3 8h10l3 3h13v15H3z" fill="#3b82f6"/><path d="M3 12h26v14H3z" fill="#60a5fa"/></svg>
					<span>Home</span>
				</button>
				<button v-for="file in files" :key="file.name" type="button" class="k-icon" @click="note = file">
					<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M8 3h11l6 6v20H8z" fill="#f4f6fb"/><path d="M19 3v6h6" fill="#cfd6e6"/></svg>
					<span>{{ file.name.replace(/\.txt$/, '') }}</span>
				</button>
				<span class="k-icon">
					<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M9 9h14l-1.3 17.2a2 2 0 0 1-2 1.8h-7.4a2 2 0 0 1-2-1.8z" fill="#cbd2e1"/><path d="M7 6h18v3H7z" fill="#e7ebf5"/></svg>
					<span>Sampah</span>
				</span>
			</div>

			<section v-show="view === 'terminal' && termOpen" class="k-window term" :aria-label="`Terminal ${shell.user}@${shell.host}`">
				<header>
					<strong>{{ shell.user }}@{{ shell.host }}: {{ shell.label() }}</strong>
					<span class="dots">
						<button type="button" class="d1" aria-label="Minimalkan terminal" @click="termOpen = false"></button>
						<i class="d2"></i>
						<button type="button" class="d3" aria-label="Tutup terminal" @click="termOpen = false"></button>
					</span>
				</header>
				<LabTerminal ref="terminal" :shell="shell" variant="kali" :intro="intro" />
			</section>

			<section v-if="web && view === 'browser'" class="k-window browser" aria-label="Firefox">
				<div class="ff-tabs">
					<span class="ff-tab">🦊 {{ siteName }} (Lab) — {{ page.title }} · Firefox <i aria-hidden="true">✕</i></span>
					<span class="ff-new" aria-hidden="true">+</span>
				</div>
				<div class="ff-bar">
					<span aria-hidden="true">←</span><span aria-hidden="true">→</span><button type="button" aria-label="Muat ulang halaman" @click="reload">⟳</button>
					<span class="ff-url"><b>⚠ Tidak aman</b> <span>http://{{ host }}{{ page.path }}</span></span>
				</div>
				<BankTarget :key="reloads" :name="siteName" @page="page = $event" />
			</section>

			<section v-if="note" class="k-window viewer" :aria-label="note.name">
				<header>
					<strong>{{ note.name }} — Mousepad</strong>
					<span class="dots"><i class="d1"></i><i class="d2"></i><button type="button" class="d3" aria-label="Tutup berkas" @click="note = null"></button></span>
				</header>
				<pre>{{ note.content }}</pre>
			</section>
		</div>
	</div>
</template>

<script setup>
import { computed, nextTick, ref } from 'vue'
import LabTerminal from './LabTerminal.vue'
import BankTarget from './BankTarget.vue'
import { useLabClock } from './clock'

const props = defineProps({
	shell: { type: Object, required: true },
	web: { type: Boolean, default: false },
	ip: { type: String, default: '' },
	host: { type: String, default: '' },
	siteName: { type: String, default: 'Bank Trama' },
	motd: { type: String, default: '' },
})

const clock = useLabClock()
const terminal = ref(null)
const view = ref('terminal')
const termOpen = ref(true)
const note = ref(null)
const reloads = ref(0)
const page = ref({ title: 'Masuk', path: '/login' })
const files = computed(() => props.shell.files())
const intro = computed(() => [props.motd || (props.web
	? `AttackBox Kali siap. Target bank: ${props.ip} (${props.host}). Ketik help.`
	: 'Selamat datang di mesin penyerang TramaVerse. Ketik help.')])

async function openTerminal() {
	view.value = 'terminal'
	termOpen.value = true
	await nextTick()
	terminal.value?.focus()
}

function openBrowser() {
	if (props.web) view.value = 'browser'
}

function reload() {
	reloads.value++
}

async function run(text) {
	await openTerminal()
	terminal.value?.type(text)
}

defineExpose({ openTerminal, openBrowser, run })
</script>

<style scoped>
.kali-desktop{display:flex;flex-direction:column;height:100%;overflow:hidden;background:#11163a;color:#e6e8f2;font-family:Inter,Arial,sans-serif}
.k-panel{display:flex;align-items:center;gap:8px;flex:none;height:32px;padding:0 10px;background:#06071a;font-size:12px}
.k-menu{display:grid;place-items:center;width:20px;height:20px;border-radius:4px;background:#5b5bf0;color:#fff;font-size:13px}
.k-ico{display:grid;place-items:center;width:22px;height:22px;padding:0;border:0;border-radius:4px;background:transparent;color:#fff;cursor:default}
.k-ico svg{width:17px;height:17px}
.k-term{width:26px;border:1px solid #3a3f63;font:700 9px/1 'JetBrains Mono',monospace;cursor:pointer}
.k-tab{height:24px;padding:0 9px;border:0;border-radius:4px;background:transparent;color:#e6e8f2;font:600 11.5px/1 'JetBrains Mono',ui-monospace,monospace;cursor:pointer}
.k-tab.on{background:#2a2e46}
.k-tab:hover{background:#22263c}
.k-brand{margin-left:6px;color:#67d4ff;font-weight:600}
.k-ws{display:flex;gap:3px;margin-left:8px}
.k-ws i{display:grid;place-items:center;width:18px;height:16px;border-radius:3px;background:#252a44;color:#cdd2e6;font:700 10px/1 Inter,sans-serif;font-style:normal}
.k-ws i.on{background:#3b5bfd;color:#fff}
.k-right{display:flex;align-items:center;gap:12px;margin-left:auto}
.k-right b{font-size:12.5px}
.k-target{font-weight:600}
.k-battery{width:8px;height:14px;border-radius:2px;background:#22c55e}
.k-power{width:10px;height:12px;border:1.5px solid #e6e8f2;border-radius:2px}
.k-stage{position:relative;flex:1;min-height:0;background:radial-gradient(80% 60% at 30% 100%,rgba(120,80,255,.18),transparent 60%),linear-gradient(160deg,#141a44 0%,#0e1233 55%,#1a1145 100%)}
.k-stage::before{content:'';position:absolute;inset:0;background:repeating-radial-gradient(circle at 0% 100%,transparent 0 120px,rgba(110,130,255,.07) 121px 122px);pointer-events:none}
.kali-desktop.web .k-stage{background:#0e1124}
.k-icons{position:absolute;top:18px;right:12px;display:flex;flex-direction:column;gap:12px;z-index:1}
.k-icon{display:flex;flex-direction:column;align-items:center;gap:4px;width:72px;padding:6px 2px;border:0;border-radius:6px;background:transparent;color:#fff;font-size:11.5px;cursor:pointer}
.k-icon:hover,.k-icon:focus-visible{background:rgba(255,255,255,.1);outline:none}
.k-icon svg{width:30px;height:30px}
.k-window{position:absolute;display:flex;flex-direction:column;border:1px solid #2b3050;border-radius:9px;overflow:hidden;background:#0d0f1e;box-shadow:0 18px 40px rgba(0,0,0,.45);z-index:2}
.k-window.term{top:16px;left:20px;right:106px;bottom:20px}
.kali-desktop.web .k-window.term{right:20px}
.k-window header{display:flex;align-items:center;justify-content:space-between;height:34px;padding:0 12px;background:#1b1e30;font-size:12px;flex:none}
.k-window header strong{font:600 12px/1 'JetBrains Mono',ui-monospace,monospace;color:#e6e8f2}
.dots{display:flex;gap:7px}
.dots i,.dots button{display:block;width:12px;height:12px;padding:0;border:0;border-radius:50%}
.dots button{cursor:pointer}
.d1{background:#f59e0b}.d2{background:#22c55e}.d3{background:#ef4444}
.k-window :deep(.lab-term){flex:1;min-height:0}
.k-window.browser{top:14px;left:14px;right:14px;bottom:14px;background:#fff;border-color:#c9cfe0}
.ff-tabs{display:flex;align-items:flex-end;gap:6px;height:36px;padding:0 8px;background:#e7e9f2;flex:none}
.ff-tab{display:flex;align-items:center;gap:8px;max-width:280px;height:30px;padding:0 12px;border-radius:7px 7px 0 0;background:#fff;color:#1b1f3b;font-size:12px;white-space:nowrap;overflow:hidden}
.ff-tab i{font-style:normal;color:#6b7280}
.ff-new{padding:0 8px 8px;color:#4b5563}
.ff-bar{display:flex;align-items:center;gap:12px;height:38px;padding:0 12px;background:#fff;border-bottom:1px solid #e5e7eb;color:#374151;font-size:13px;flex:none}
.ff-bar button{padding:0;border:0;background:transparent;color:inherit;font-size:14px;cursor:pointer}
.ff-url{display:flex;align-items:center;gap:8px;flex:1;height:28px;padding:0 12px;border-radius:14px;background:#f1f3f8;font:12px/1 'JetBrains Mono',ui-monospace,monospace;color:#1f2937;white-space:nowrap;overflow:hidden}
.ff-url b{font:700 12px/1 Inter,sans-serif;color:#c2262d}
.k-window.viewer{top:70px;left:120px;width:min(440px,60%);height:min(280px,55%);background:#f8f9fc}
.viewer pre{flex:1;margin:0;padding:12px;overflow:auto;color:#111827;font:12.5px/1.55 'JetBrains Mono',monospace;white-space:pre-wrap}
@media(max-width:700px){.k-window.term{right:20px}.k-icons{display:none}.k-brand{display:none}}
</style>
