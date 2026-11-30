<template>
	<section class="mini-task" :class="{ inline }" aria-label="Mini Task">
		<!-- Two layouts share the question list: "panel" (reading left, answers right) and "inline" (below the material). -->
		<header v-if="!inline" class="mt-head">
			<h3>Mini Task</h3>
			<span v-if="state" class="mt-status" :class="status.tone">{{ status.label }}</span>
		</header>

		<p v-if="loading" class="mt-note" role="status">Memuat Mini Task…</p>
		<div v-else-if="loadError" class="mt-note error" role="alert">
			{{ loadError }} <button type="button" @click="load">Coba lagi</button>
		</div>

		<div v-else-if="state" :class="inline ? 'mt-inline' : 'mt-card'">
			<article v-if="!inline" class="mt-brief">
				<p class="mt-kicker">Penugasan: {{ state.title }}</p>
				<div ref="brief" class="mt-rich" v-html="instructions"></div>
			</article>

			<div class="mt-answers">
				<div class="mt-answers-head">
					<div v-if="inline" class="mt-inline-title">
						<span class="mt-icon" aria-hidden="true"><ListChecks :size="17" /></span>
						<div>
							<h3>Mini Task</h3>
							<small>{{ state.questions.length }} soal singkat dari materi di atas · jawaban langsung dicek</small>
						</div>
					</div>
					<div v-else>
						<strong>Jawaban</strong>
						<small>{{ state.questions.length }} pertanyaan · jawaban langsung dicek</small>
					</div>
					<div class="mt-score">
						<span class="mt-score-stack">
							<b>{{ correctCount }}/{{ state.questions.length }} benar</b>
							<span class="mt-bar" aria-hidden="true"><i :style="{ width: `${(correctCount / state.questions.length) * 100}%` }"></i></span>
						</span>
						<span v-if="inline" class="mt-status" :class="status.tone">{{ status.label }}</span>
					</div>
				</div>

				<ol class="mt-list">
					<li v-for="(item, index) in state.questions" :key="index" class="mt-question" :class="[rows[index].tone, { folded: folded[index] }]">
						<!-- Accordion header: the whole bar opens/closes the question. -->
						<h4 class="mt-q-head">
							<button
								type="button"
								class="mt-q-toggle"
								:aria-expanded="!folded[index]"
								:aria-controls="`mt-b-${uid}-${index}`"
								@click="folded[index] = !folded[index]"
							>
								<span class="mt-q-no">Soal {{ index + 1 }}</span>
								<span class="mt-q-state" :class="rows[index].tone" :title="rows[index].label">
									<Check v-if="item.answer" :size="13" :stroke-width="3.5" aria-hidden="true" />
								</span>
								<span class="mt-q-text">{{ item.title || item.q }}</span>
								<span class="mt-sr">— {{ rows[index].label }}</span>
								<span class="mt-q-chev" aria-hidden="true"><ChevronDown :size="22" :stroke-width="3" /></span>
							</button>
						</h4>

						<div v-show="!folded[index]" :id="`mt-b-${uid}-${index}`" class="mt-q-body">
							<div class="mt-question-divider">Jawab pertanyaan di bawah ini</div>
							<p :id="`mt-q-${uid}-${index}`" class="mt-question-prompt">{{ item.q }}</p>
							<form class="mt-input-row" @submit.prevent="check(index)">
								<input
									v-model="drafts[index]"
									:readonly="Boolean(item.answer)"
									:aria-labelledby="`mt-q-${uid}-${index}`"
									:aria-describedby="`mt-f-${uid}-${index}`"
									autocomplete="off"
									spellcheck="false"
									maxlength="300"
									:placeholder="pattern(item.words)"
									@input="wrong[index] = false"
								/>
								<button v-if="item.answer" type="button" class="mt-check ok" disabled>✓ Benar</button>
								<template v-else>
									<button type="submit" class="mt-check" :disabled="checking[index] || !drafts[index]?.trim()">{{ checking[index] ? 'Mengecek…' : inline ? 'Kirim' : 'Cek' }}</button>
									<span v-if="item.hints" class="mt-hint-wrap">
										<button
											type="button"
											class="mt-hint-btn"
											:disabled="hintBusy[index] || used(index) >= item.hints"
											:aria-describedby="`mt-tip-${uid}-${index}`"
											@click="nextHint(index)"
										>
											<Lightbulb :size="16" aria-hidden="true" />
											{{ used(index) >= item.hints ? 'Petunjuk terpakai' : 'Petunjuk' }}
										</button>
										<span :id="`mt-tip-${uid}-${index}`" role="tooltip" class="mt-tip">
											{{ used(index) >= item.hints ? 'Semua petunjuk sudah dipakai.' : used(index) ? 'Klik lagi: huruf depan & belakang dibuka.' : 'Bisa dipakai 2 kali: 1) arahan materi, 2) huruf depan & belakang.' }}
										</span>
									</span>
								</template>
							</form>
							<!-- One line of letter tiles: empty boxes = format; hints fill in K … and K … N. -->
							<div :id="`mt-f-${uid}-${index}`" class="mt-format-row">
								<span class="mt-format-label">{{ reveal[index] && !item.answer ? 'Hasil petunjuk' : 'Format jawaban' }}</span>
								<span class="mt-tiles" :aria-label="tileLabel(index, item)">
									<span v-for="(word, w) in tiles(index, item)" :key="w" class="mt-word" aria-hidden="true">
										<span v-for="(cell, c) in word" :key="c" class="mt-tile" :class="cell.kind">{{ cell.char }}</span>
									</span>
								</span>
							</div>
							<p v-if="notice[index] && !item.answer" class="mt-notice" role="status">💡 {{ notice[index] }}</p>
							<p v-if="notice[index] && item.answer" class="mt-feedback ok" role="status">{{ notice[index] }}</p>
							<p v-else-if="wrong[index]" class="mt-feedback bad" role="alert">{{ inline ? 'Belum tepat. Baca lagi materi di atas atau buka Petunjuk.' : 'Belum tepat. Baca lagi Data Dummy atau buka Petunjuk.' }}</p>
							<p v-else-if="checkError[index]" class="mt-feedback bad" role="alert">{{ checkError[index] }}</p>
						</div>
					</li>
				</ol>

				<p v-if="state.completed" class="mt-done" role="status">✓ Semua jawaban benar. Mini Task selesai otomatis.</p>
			</div>
		</div>
	</section>
</template>

<script setup>
import { computed, nextTick, reactive, ref, watch } from 'vue'
import { call } from 'frappe-ui'
import { Check, ChevronDown, Lightbulb, ListChecks } from 'lucide-vue-next'
import { sanitizeRichHTML } from '@/utils/sanitizeRichHTML'
import { renderVisuals } from '@/utils/visuals'

const props = defineProps({
	course: { type: String, required: true },
	blockId: { type: String, required: true },
})

const uid = Math.random().toString(36).slice(2, 8)
const state = ref(null)
const loading = ref(true)
const loadError = ref('')
const drafts = reactive({})
const wrong = reactive({})
const checking = reactive({})
const checkError = reactive({})
const folded = reactive({})
const hints = reactive({})
const hintBusy = reactive({})
const inline = computed(() => state.value?.layout === 'inline')

const instructions = computed(() => sanitizeRichHTML(state.value?.instructions || ''))
const brief = ref(null)
// Formulas and charts inside the reading text (panel layout).
watch(instructions, async () => { await nextTick(); renderVisuals(brief.value) })
const correctCount = computed(() => state.value?.questions.filter(item => item.answer).length || 0)

const status = computed(() => {
	if (state.value?.completed || (state.value && correctCount.value === state.value.questions.length)) return { label: 'Selesai', tone: 'green' }
	if (correctCount.value || Object.values(drafts).some(value => value?.trim())) return { label: 'Sedang dikerjakan', tone: 'amber' }
	return { label: 'Belum dimulai', tone: 'gray' }
})

// Each row: answered correctly, last check wrong, currently typing, or untouched.
const rows = computed(() =>
	(state.value?.questions || []).map((item, index) => {
		if (item.answer) return { label: 'Benar', tone: 'ok' }
		if (wrong[index]) return { label: 'Belum tepat', tone: 'bad' }
		if (drafts[index]?.trim()) return { label: 'Sedang diisi', tone: 'active' }
		return { label: 'Belum dijawab', tone: 'idle' }
	})
)

// "_ _ _ _" per letter, words separated by a wider gap (input placeholder).
const pattern = words => (words || []).map(n => Array(n).fill('_').join(' ')).join('     ')
const reveal = reactive({})
const notice = reactive({})
const used = index => hints[index] || 0
// Letter tiles stay visible while typing: each box shows the typed letter, otherwise the
// hint letter (purple), otherwise an empty underlined box.
const tiles = (index, item) => {
	const typed = String(drafts[index] || '').trim().toUpperCase().split(/\s+/)
	return (item.words || []).map((length, w) =>
		Array.from({ length }, (_, c) => {
			const own = typed[w]?.[c]
			const hint = reveal[index]?.[w]?.[c]
			if (own) return { char: own, kind: item.answer ? 'correct' : 'typed' }
			if (hint && hint !== '_') return { char: hint, kind: 'filled' }
			return { char: '', kind: '' }
		})
	)
}
const tileLabel = (index, item) => {
	const text = tiles(index, item).map(word => word.map(c => c.char || 'kosong').join(' ')).join(', spasi, ')
	return `${reveal[index] ? 'Hasil petunjuk' : 'Format jawaban'}: ${(item.words || []).length} kata. ${text}`
}

function apply(data) {
	state.value = data
	data.questions.forEach((item, index) => {
		drafts[index] = item.answer || drafts[index] || ''
		// Questions start closed except the first; the participant opens each one.
		if (folded[index] === undefined) folded[index] = index !== 0
	})
}

async function load() {
	loading.value = true
	loadError.value = ''
	try {
		apply(await call('lms.lms.participant_dashboard.get_mini_task', { course: props.course, block_id: props.blockId }))
	} catch (error) {
		loadError.value = error?.messages?.[0] || 'Mini Task belum dapat dimuat.'
	} finally {
		loading.value = false
	}
}

async function nextHint(index) {
	const item = state.value.questions[index]
	const level = used(index) + 1
	if (level > item.hints || hintBusy[index]) return
	hintBusy[index] = true
	try {
		const hint = await call('lms.lms.participant_dashboard.get_mini_task_hint', { course: props.course, block_id: props.blockId, index, level })
		hints[index] = level
		reveal[index] = hint.words
		notice[index] = hint.text
	} catch (error) {
		checkError[index] = error?.messages?.[0] || 'Petunjuk belum dapat dimuat.'
	} finally {
		hintBusy[index] = false
	}
}

async function check(index) {
	if (checking[index] || !drafts[index]?.trim()) return
	checking[index] = true
	checkError[index] = ''
	try {
		const result = await call('lms.lms.participant_dashboard.check_mini_task_answer', {
			course: props.course,
			block_id: props.blockId,
			index,
			answer: drafts[index],
		})
		wrong[index] = !result.correct
		if (result.correct) {
			state.value.questions[index].answer = drafts[index].trim()
		}
		if (result.completed) {
			state.value.completed = true
			window.dispatchEvent(new CustomEvent('tramaverse:learning-updated'))
		}
	} catch (error) {
		checkError[index] = error?.messages?.[0] || 'Jawaban belum dapat dicek. Coba lagi.'
	} finally {
		checking[index] = false
	}
}

load()
</script>

<style scoped>
.mini-task{margin:18px 0;color:#1c2140;font-family:inherit}
.mt-head{display:flex;align-items:center;gap:10px;margin-bottom:10px}
.mt-head h3{margin:0;font-size:20px;font-weight:800}
.mt-status{padding:3px 10px;border-radius:999px;font-size:12px;font-weight:700}
.mt-status.amber{background:#fff4d6;color:#94640b}.mt-status.green{background:#e3f6ea;color:#1b7a3d}.mt-status.gray{background:#eef0f5;color:#5d6580}
.mt-note{font-size:13px;color:#5d6580}.mt-note.error{color:#c22f45}.mt-note button{margin-left:6px;color:#3d4ff0;text-decoration:underline}
.mt-card{display:grid;grid-template-columns:minmax(0,42%) minmax(0,1fr);height:640px;border:1px solid #e3e7f1;border-radius:14px;background:#fff;overflow:hidden}
.mt-brief{padding:20px 20px 24px;border-right:1px solid #e3e7f1;overflow:auto}
.mini-task .mt-card .mt-brief .mt-kicker{margin:0 0 10px;font-size:14px;font-weight:800;color:#1c2140}
.mini-task .mt-card .mt-brief .mt-rich{font-size:13px;line-height:1.6;color:#3b4260}
.mini-task .mt-card .mt-brief .mt-rich :deep(p),.mini-task .mt-card .mt-brief .mt-rich :deep(li){font-size:13px}
.mini-task .mt-card .mt-brief .mt-rich :deep(h1),.mini-task .mt-card .mt-brief .mt-rich :deep(h2){margin:0 0 14px;font-size:21px;line-height:1.25;font-weight:800;color:#1f2a6b}
.mini-task .mt-card .mt-brief .mt-rich :deep(h3),.mini-task .mt-card .mt-brief .mt-rich :deep(h4){margin:18px 0 8px;font-size:17px;font-weight:800;color:#1f2a6b}
.mini-task .mt-card .mt-brief .mt-rich :deep(p){margin:0 0 10px}
.mini-task .mt-card .mt-brief .mt-rich :deep(ul),.mini-task .mt-card .mt-brief .mt-rich :deep(ol){margin:0 0 10px;padding-left:20px}
/* Same table look as lesson material: full grid lines, blue header. */
.mini-task .mt-card .mt-brief .mt-rich :deep(table){display:table;width:100%;table-layout:auto;border-collapse:collapse;margin:6px 0 12px;font-size:12px;line-height:1.35;border:1px solid #e8e7e7}
.mini-task .mt-card .mt-brief .mt-rich :deep(th){padding:8px 6px;text-align:center;font-weight:600;color:#fff;background:#355bfb;border:1px solid #e8e7e7;overflow-wrap:normal;word-break:normal}
.mini-task .mt-card .mt-brief .mt-rich :deep(td){padding:8px 6px;text-align:center;vertical-align:top;background:#fff;color:#3b4260;border:1px solid #e8e7e7;overflow-wrap:normal;word-break:normal;hyphens:none}
.mt-answers{display:flex;flex-direction:column;min-height:0}
.mt-answers-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:16px 18px 12px;border-bottom:1px solid #eef0f6}
.mt-answers-head strong{display:block;font-size:15px;font-weight:800}
.mt-answers-head small{display:block;margin-top:2px;font-size:12px;color:#5d6580}
.mt-score{display:flex;align-items:center;gap:8px;padding-top:4px}
.mt-score-stack{display:flex;align-items:center;gap:8px;flex-direction:row-reverse}
.mt-bar{display:block;width:110px;height:5px;border-radius:9px;background:#ece9ff;overflow:hidden}
.mt-bar i{display:block;height:100%;border-radius:inherit;background:#6a4cf5;transition:width .25s}
.mt-score b{font-size:13px;color:#3546d6;white-space:nowrap}
/* max-content rows: cards keep their full height inside the scrolling panel (no clipping). */
.mt-list{display:grid;grid-auto-rows:max-content;gap:12px;flex:1;min-height:0;margin:0;padding:14px 16px;overflow-y:auto;list-style:none;align-content:start}
.mt-question{padding:12px 14px;border:1px solid #e3e7f1;border-radius:12px;background:#fff}
.mt-question.ok{border-color:#cdebd8}
.mt-q-top{display:flex;align-items:flex-start;gap:10px}
.mt-fold{display:flex;align-items:center;gap:2px;flex:none;padding:0;border:0;background:transparent;color:#5d6580;cursor:pointer;border-radius:999px}
.mt-chev{transition:transform .15s}.mt-question.folded .mt-chev{transform:rotate(-90deg)}
.mt-num{display:grid;place-items:center;width:26px;height:26px;flex:none;border-radius:50%;background:#a3a9bd;color:#fff;font-size:13px;font-weight:800}
.mt-question.ok .mt-num{background:#16a34a}
.mt-question.active .mt-num,.mt-question.bad .mt-num{background:#3d4ff0}
.mini-task .mt-card .mt-q-top p,.mini-task .mt-inline .mt-q-top p{flex:1;margin:2px 0 0;font-size:14px;font-weight:700;line-height:1.45;color:#1c2140}
.mt-question.folded .mt-q-top p{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mt-badge{flex:none;padding:3px 9px;border-radius:999px;font-size:11px;font-weight:700}
.mt-badge.ok{background:#e3f6ea;color:#1b7a3d}.mt-badge.active{background:#e8edff;color:#3546d6}.mt-badge.bad{background:#fdecec;color:#c22f45}.mt-badge.idle{background:#eef0f5;color:#5d6580}
.mt-input-row{display:flex;gap:8px;margin-top:12px}
.mt-input-row input{flex:1;min-width:0;height:42px;padding:0 12px;border:1.5px solid #d9deee;border-radius:9px;background:#fff;color:#1c2140;font:15px/1 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}
.mt-input-row input::placeholder{color:#a3a9bd;letter-spacing:.04em}
.mt-input-row input:focus{outline:2px solid #b8c0ff;border-color:#5965f0}
.mt-question.ok .mt-input-row input{border-color:#22a654;background:#f6fcf8}
.mt-question.bad .mt-input-row input{border-color:#e5484d}
.mt-check{flex:none;min-width:96px;height:42px;padding:0 16px;border:0;border-radius:9px;background:#3d4ff0;color:#fff;font:inherit;font-size:14px;font-weight:800;cursor:pointer}
.mt-check:hover:not(:disabled){background:#2f40dc}
.mt-check:disabled{opacity:.55;cursor:not-allowed}
.mt-check.ok{background:#16a34a;opacity:1;cursor:default}
/* Hint: one row of letter tiles (format → K … → K … N), tooltip on hover, notice when used. */
.mt-hint-wrap{position:relative;display:inline-flex;flex:none}
.mt-hint-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-width:120px;height:42px;padding:0 14px;border:0;border-radius:9px;background:linear-gradient(135deg,#ffd76a,#ffb547);color:#5b3b00;font:inherit;font-size:14px;font-weight:800;cursor:pointer;box-shadow:0 3px 10px rgba(255,170,40,.35);transition:transform .12s,box-shadow .12s}
.mt-hint-btn:hover:not(:disabled){transform:translateY(-1px);box-shadow:0 6px 14px rgba(255,170,40,.45)}
.mt-hint-btn:disabled{background:#f1f2f6;color:#8a91a5;box-shadow:none;cursor:default}
.mt-tip{position:absolute;right:0;bottom:calc(100% + 8px);z-index:5;width:220px;padding:8px 10px;border-radius:8px;background:#1c2140;color:#fff;font-size:12px;line-height:1.45;opacity:0;visibility:hidden;transform:translateY(4px);transition:opacity .15s,transform .15s;pointer-events:none}
.mt-tip:after{position:absolute;right:22px;top:100%;border:6px solid transparent;border-top-color:#1c2140;content:''}
.mt-hint-wrap:hover .mt-tip,.mt-hint-wrap:focus-within .mt-tip{opacity:1;visibility:visible;transform:none}
.mt-format-row{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:10px}
.mt-format-label{font-size:12px;font-weight:700;color:#5d6580}
.mt-tiles{display:flex;flex-wrap:wrap;gap:12px}
.mt-word{display:inline-flex;gap:3px}
.mt-tile{display:inline-grid;place-items:center;width:22px;height:28px;border-bottom:3px solid #c3c8e0;border-radius:4px 4px 2px 2px;background:#f4f5fb;color:#1c2140;font:800 14px/1 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;text-transform:uppercase}
.mt-tile.filled{border-bottom-color:#6a4cf5;background:#ece8ff;color:#4b2fd6;animation:mt-pop .25s ease-out}
.mt-question.ok .mt-tile{border-bottom-color:#22a654;background:#eaf8ef}
@keyframes mt-pop{from{transform:scale(.6)}to{transform:scale(1)}}
.mini-task .mt-answers .mt-question p.mt-notice{display:inline-flex;align-items:center;gap:6px;margin:8px 0 0;padding:6px 10px;border-radius:999px;background:#fff6dc;color:#7a5200;font-size:12px;font-weight:600;animation:mt-fade .25s ease-out}
@keyframes mt-fade{from{opacity:0;transform:translateY(-3px)}to{opacity:1;transform:none}}
@media(prefers-reduced-motion:reduce){.mt-tile.filled,.mt-notice,.mt-hint-btn{animation:none;transition:none}}
/* Accordion questions (dark header bar, bold chevron, accent body). */
.mini-task .mt-question,.mini-task .mt-inline .mt-question{padding:0;border:0;border-radius:10px;overflow:hidden;background:#fff;box-shadow:0 1px 3px rgba(20,26,62,.12)}
.mini-task .mt-q-head{margin:0;font:inherit}
.mt-q-toggle{display:flex;align-items:center;gap:12px;width:100%;min-height:44px;padding:8px 12px 8px 14px;border:0;background:linear-gradient(90deg,#141a3e,#1b2058 70%,#262c7a);color:#fff;text-align:left;font:inherit;cursor:pointer;transition:filter .15s}
.mt-q-toggle:hover{filter:brightness(1.15)}
.mt-q-toggle:focus-visible{outline:3px solid #8b95f5;outline-offset:-3px}
.mt-q-no{flex:none;color:#7ad7f0;font-size:12px;font-weight:800;white-space:nowrap}
.mt-q-state{display:grid;place-items:center;flex:none;width:20px;height:20px;border:2px solid #8a94b8;border-radius:50%;color:#fff}
.mt-q-state.ok{border-color:#22c55e;background:#22c55e}.mt-q-state.active{border-color:#9aa6ff}.mt-q-state.bad{border-color:#ffc857}
.mt-q-text{flex:1;min-width:0;font-size:13px;font-weight:700;line-height:1.4}
.mt-q-chev{display:grid;place-items:center;flex:none;width:28px;height:28px;border-radius:7px;background:rgba(255,255,255,.14);color:#fff;transition:transform .2s,background .15s}
.mt-q-toggle[aria-expanded='true'] .mt-q-chev{transform:rotate(180deg)}
.mt-q-toggle:hover .mt-q-chev{background:rgba(255,255,255,.24)}
.mt-q-body{padding:14px 16px 16px;border:1px solid #e3e7f1;border-top:0;border-left:4px solid #3d5afe;border-radius:0 0 10px 10px}
.mt-question-divider{display:flex;align-items:center;gap:16px;margin:10px 0 20px;color:var(--text-color,#4355cf);font-size:14px}
.mt-question-divider::after{content:'';flex:1;height:1px;background:#dce0ed}
.mt-question-prompt{margin:0 0 18px;font-size:15px;line-height:1.65;color:inherit;font-weight:400}
.mt-question.ok .mt-q-body{border-left-color:#22c55e}
.mini-task .mt-q-body .mt-input-row{margin-top:0}
.mt-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap}
.mt-tile.typed{border-bottom-color:#1c2140;background:#fff;color:#1c2140}
.mt-tile.correct{border-bottom-color:#22a654;background:#eaf8ef;color:#178a3e}
@media(prefers-reduced-motion:reduce){.mt-q-chev,.mt-q-toggle{transition:none}}
/* Panel layout: answer box gets its own full row, buttons below. */
.mt-card .mt-input-row{flex-wrap:wrap}.mt-card .mt-input-row input{flex-basis:100%}.mt-card .mt-check,.mt-card .mt-hint-wrap{flex:1}.mt-card .mt-hint-btn{width:100%}
.mt-pattern{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;white-space:pre;letter-spacing:.04em}
.mt-done{margin:0 16px 14px;padding:10px 12px;border-radius:10px;background:#e3f6ea;color:#1b7a3d;font-size:13px;font-weight:700}
.mini-task .mt-answers .mt-question p.mt-feedback{margin:4px 0 0;font-size:13px;font-weight:700}
.mt-feedback.ok{color:#178a3e}.mt-feedback.bad{color:#c22f45}
.mini-task button:focus-visible{outline:2px solid #3d4ff0;outline-offset:2px}
/* Inline layout: one box under the lesson material. */
.mini-task.inline{margin:16px 0}
.mt-inline{border:1.5px solid #d7dafb;border-radius:14px;background:#fff;overflow:hidden}
.mt-inline .mt-answers-head{align-items:center;padding:12px 16px;background:#f4f3ff;border-bottom:1px solid #e3e2fb}
.mt-inline-title{display:flex;align-items:center;gap:10px}
.mt-icon{display:grid;place-items:center;width:32px;height:32px;flex:none;border-radius:9px;background:#5b4cf0;color:#fff}
.mini-task .mt-inline .mt-inline-title h3{margin:0;font-size:16px;font-weight:800;color:#1c2140}
.mini-task .mt-inline .mt-inline-title small{display:block;margin-top:1px;font-size:12px;color:#5d6580}
.mt-inline .mt-score{gap:12px;padding-top:0}
.mt-inline .mt-score-stack{flex-direction:column;align-items:flex-end;gap:4px}
.mt-inline .mt-bar{width:120px}
.mt-inline .mt-list{overflow:visible;padding:14px}
.mt-inline .mt-question{background:#fbfbfe}
:global(html[data-theme="dark"] .mini-task){color:#e4e8f3}
:global(html[data-theme="dark"] .mini-task .mt-card),:global(html[data-theme="dark"] .mini-task .mt-inline),:global(html[data-theme="dark"] .mini-task .mt-question){background:#192138;border-color:#303c60}
:global(html[data-theme="dark"] .mini-task .mt-q-top p),:global(html[data-theme="dark"] .mini-task .mt-kicker){color:#e4e8f3}
:global(html[data-theme="dark"] .mini-task .mt-input-row input){background:#151d32;border-color:#3a476b;color:#e4e8f3}
@media(max-width:900px){.mt-card{grid-template-columns:1fr;height:auto}.mt-brief{max-height:420px;border-right:0;border-bottom:1px solid #e3e7f1}.mt-list{overflow:visible}}
@media(max-width:480px){.mt-input-row{flex-wrap:wrap}.mt-input-row input{flex-basis:100%}.mt-check,.mt-hint-btn{flex:1}.mt-answers-head{flex-direction:column}}
</style>
