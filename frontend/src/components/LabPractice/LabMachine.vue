<template>
	<section class="lab-machine" aria-label="Mesin lab">
		<header class="lm-bar">
			<span class="lm-live"><i aria-hidden="true"></i>Aktif · {{ label }}</span>
			<span class="lm-ip">IP <code>{{ room.ip }}</code><button type="button" @click="copy">{{ copied ? 'Tersalin' : 'Salin' }}</button></span>
			<span class="lm-spacer"></span>
			<span class="lm-timer" :class="{ low: remaining < 300 }" role="timer" :aria-label="`Sisa waktu mesin ${clock}`">⏱ {{ clock }}</span>
			<button type="button" class="lm-btn" :disabled="busy || !canExtend" :title="canExtend ? 'Tambah waktu 1 jam' : `Maksimal ${room.max_minutes / 60} jam`" @click="$emit('extend')">+1jam</button>
			<button type="button" class="lm-btn" :disabled="busy" title="Nyalakan ulang mesin dari awal. Jawaban tetap tersimpan." @click="$emit('reset')">Reset</button>
			<button type="button" class="lm-btn stop" :disabled="busy" @click="$emit('stop')">Matikan</button>
		</header>
		<div class="lm-screen">
			<iframe v-if="room.url" :src="room.url" :title="`Mesin lab ${room.os}`" allow="clipboard-read; clipboard-write; fullscreen" />
			<WindowsDesktop v-else-if="room.desktop === 'windows'" ref="desktop" :key="session" :shell="shell" />
			<KaliDesktop
				v-else
				ref="desktop"
				:key="session"
				:shell="shell"
				:web="room.desktop === 'web'"
				:ip="room.ip"
				:host="room.target_host || 'target.lab'"
				:site-name="room.target_name || 'Bank Trama'"
				:motd="room.motd"
			/>
		</div>
	</section>
</template>

<script setup>
import { computed, ref } from 'vue'
import { createShell } from '@/utils/labShell'
import WindowsDesktop from './WindowsDesktop.vue'
import KaliDesktop from './KaliDesktop.vue'

const props = defineProps({
	room: { type: Object, required: true },
	remaining: { type: Number, default: 0 },
	canExtend: { type: Boolean, default: false },
	session: { type: Number, default: 0 },
	busy: { type: Boolean, default: false },
})
defineEmits(['extend', 'reset', 'stop'])

const desktop = ref(null)
const copied = ref(false)
const label = computed(() => ({ windows: 'Windows', linux: 'Linux', web: 'Kali + Target' })[props.room.desktop] || props.room.os)
// A fresh simulated filesystem for every machine session (Reset starts clean).
const shell = computed(() => props.session >= 0 && createShell(props.room))
const clock = computed(() => {
	const s = Math.max(0, props.remaining)
	const pad = n => String(n).padStart(2, '0')
	return s >= 3600 ? `${Math.floor(s / 3600)}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}` : `${pad(Math.floor(s / 60))}:${pad(s % 60)}`
})

async function copy() {
	try {
		await navigator.clipboard.writeText(props.room.ip)
		copied.value = true
		setTimeout(() => (copied.value = false), 1500)
	} catch {
		copied.value = false
	}
}

defineExpose({
	openTerminal: () => desktop.value?.openTerminal?.(),
	openBrowser: () => desktop.value?.openBrowser?.(),
	run: text => desktop.value?.run?.(text),
})
</script>

<style scoped>
.lab-machine{display:flex;flex-direction:column;height:100%;padding:10px;border-radius:18px;background:linear-gradient(160deg,#1d1f55 0%,#191a45 60%,#2a1f6b 100%);box-shadow:0 18px 40px rgba(24,22,80,.28)}
.lm-bar{display:flex;align-items:center;flex-wrap:wrap;gap:8px;padding:2px 2px 10px;color:#fff;font-size:12px}
.lm-live{display:inline-flex;align-items:center;gap:6px;color:#4ade80;font-weight:800}
.lm-live i{width:9px;height:9px;border-radius:50%;background:#22c55e;box-shadow:0 0 0 3px rgba(34,197,94,.25)}
.lm-ip{display:inline-flex;align-items:center;gap:6px;height:28px;padding:0 4px 0 10px;border-radius:8px;background:#2a2c63;font-weight:600}
.lm-ip code{font:600 12px/1 'JetBrains Mono',ui-monospace,monospace}
.lm-ip button{height:22px;padding:0 8px;border:0;border-radius:6px;background:#474a86;color:#fff;font-size:11px;font-weight:700;cursor:pointer}
.lm-spacer{flex:1}
.lm-timer{display:inline-flex;align-items:center;height:30px;padding:0 10px;border:1px solid #3d4080;border-radius:8px;background:#22245a;font:700 12px/1 'JetBrains Mono',ui-monospace,monospace}
.lm-timer.low{border-color:#f59e0b;color:#fcd34d}
.lm-btn{height:30px;padding:0 10px;border:1.5px solid #d9dcf5;border-radius:9px;background:transparent;color:#fff;font-size:12px;font-weight:800;cursor:pointer}
.lm-btn:hover:not(:disabled){background:rgba(255,255,255,.1)}
.lm-btn:disabled{opacity:.45;cursor:not-allowed}
.lm-btn.stop{border-color:#e5484d;background:#e5484d}
.lm-btn.stop:hover:not(:disabled){background:#cf3a3f}
.lm-screen{flex:1;min-height:0;border-radius:10px;overflow:hidden;background:#0d0f1e}
.lm-screen iframe{width:100%;height:100%;border:0;background:#fff}
</style>
