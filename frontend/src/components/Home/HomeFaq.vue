<template>
	<section class="tramaverse-faq" aria-labelledby="tramaverse-faq-title">
		<div class="tramaverse-faq-heading">
			<span class="tramaverse-faq-kicker">Pusat Bantuan</span>
			<h2 id="tramaverse-faq-title">FAQ's</h2>
			<p>
				Punya pertanyaan tentang Trama Verse? Tenang, kami sudah merangkum
				jawaban dari pertanyaan yang paling sering ditanyakan.
			</p>
		</div>

		<div class="tramaverse-faq-list">
			<div
				v-for="(item, index) in faqItems"
				:key="item.question"
				class="tramaverse-faq-item"
				:class="{ 'is-open': isOpen(index) }"
			>
				<button
					type="button"
					class="tramaverse-faq-question"
					:aria-expanded="isOpen(index)"
					:aria-controls="`faq-answer-${index}`"
					@click="toggleItem(index)"
				>
					<span>{{ item.question }}</span>
					<span class="tramaverse-faq-icon" aria-hidden="true">
						<span :class="isOpen(index) ? 'lucide-minus' : 'lucide-plus'" />
					</span>
				</button>
				<div
					v-show="isOpen(index)"
					:id="`faq-answer-${index}`"
					class="tramaverse-faq-answer"
				>
					{{ item.answer }}
				</div>
			</div>
		</div>

		<button type="button" class="tramaverse-faq-all" @click="toggleAll">
			{{ allOpen ? 'Tutup Semua FAQ' : 'Lihat Semua FAQ' }}
		</button>
	</section>
</template>

<script setup>
import { computed, ref } from 'vue'

const openItems = ref(new Set())

const faqItems = [
	{
		question: 'Apa itu Trama Verse?',
		answer:
			'Trama Verse adalah ruang belajar digital untuk mengembangkan keterampilan, mengeksplorasi teknologi, dan tumbuh bersama komunitas melalui materi yang terstruktur.',
	},
	{
		question: 'Siapa saja yang cocok belajar di Trama Verse?',
		answer:
			'Program Trama Verse cocok untuk pelajar, mahasiswa, profesional, maupun siapa pun yang ingin meningkatkan keterampilan digital dari tingkat dasar hingga lanjutan.',
	},
	{
		question: 'Apa saja materi yang didapatkan?',
		answer:
			'Peserta mendapatkan modul pembelajaran, video, latihan, kuis, materi pendukung, serta pemantauan progres sesuai course yang diikuti.',
	},
	{
		question: 'Apakah course bisa diakses selamanya?',
		answer:
			'Masa akses mengikuti ketentuan masing-masing course. Informasi durasi akses akan ditampilkan pada halaman detail sebelum peserta mendaftar.',
	},
]

const allOpen = computed(() => openItems.value.size === faqItems.length)

const isOpen = (index) => openItems.value.has(index)

const toggleItem = (index) => {
	const updated = new Set(openItems.value)
	if (updated.has(index)) {
		updated.delete(index)
	} else {
		updated.add(index)
	}
	openItems.value = updated
}

const toggleAll = () => {
	openItems.value = allOpen.value
		? new Set()
		: new Set(faqItems.map((_, index) => index))
}
</script>

<style scoped>
.tramaverse-faq {
	position: relative;
	flex-shrink: 0;
	margin-top: 72px;
	padding: clamp(42px, 6vw, 72px) clamp(20px, 4vw, 48px);
	overflow: hidden;
	border: 1px solid rgba(255, 255, 255, 0.24);
	border-radius: 24px;
	color: #ffffff;
	background:
		radial-gradient(circle at 12% 15%, rgba(125, 187, 255, 0.34), transparent 26rem),
		linear-gradient(115deg, #5e91ed 0%, #4779da 52%, #3768c9 100%);
	box-shadow: 0 24px 52px rgba(49, 87, 220, 0.2);
}

.tramaverse-faq::before {
	position: absolute;
	inset: 0;
	pointer-events: none;
	content: '';
	background:
		linear-gradient(120deg, rgba(255, 255, 255, 0.09), transparent 42%),
		radial-gradient(circle at 90% 10%, rgba(255, 255, 255, 0.08), transparent 20rem);
}

.tramaverse-faq-heading {
	position: relative;
	max-width: 760px;
	margin: 0 auto 38px;
	text-align: center;
}

.tramaverse-faq-kicker {
	display: block;
	margin-bottom: 8px;
	color: #dce9ff;
	font-size: 12px;
	font-weight: 800;
	letter-spacing: 0.12em;
	text-transform: uppercase;
}

.tramaverse-faq-heading h2 {
	margin: 0;
	font-size: clamp(36px, 5vw, 54px);
	font-weight: 900;
	line-height: 1;
}

.tramaverse-faq-heading p {
	margin: 16px auto 0;
	color: rgba(255, 255, 255, 0.9);
	font-size: 16px;
	font-weight: 600;
	line-height: 1.7;
}

.tramaverse-faq-list {
	position: relative;
	display: grid;
	gap: 10px;
}

.tramaverse-faq-item {
	overflow: hidden;
	border: 1px solid rgba(255, 255, 255, 0.18);
	border-radius: 14px;
	background: rgba(255, 255, 255, 0.1);
	transition:
		background 180ms ease,
		border-color 180ms ease;
}

.tramaverse-faq-item:hover,
.tramaverse-faq-item.is-open {
	border-color: rgba(255, 255, 255, 0.34);
	background: rgba(255, 255, 255, 0.16);
}

.tramaverse-faq-question {
	display: flex;
	width: 100%;
	min-height: 64px;
	align-items: center;
	justify-content: space-between;
	gap: 18px;
	padding: 15px 18px;
	color: #ffffff;
	text-align: left;
	font-size: 16px;
	font-weight: 800;
}

.tramaverse-faq-icon {
	display: grid;
	width: 34px;
	height: 34px;
	flex: 0 0 34px;
	place-items: center;
	border: 1px solid rgba(255, 255, 255, 0.55);
	border-radius: 999px;
}

.tramaverse-faq-icon > span {
	width: 17px;
	height: 17px;
}

.tramaverse-faq-answer {
	padding: 0 70px 20px 18px;
	color: rgba(255, 255, 255, 0.9);
	font-size: 14px;
	line-height: 1.75;
}

.tramaverse-faq-all {
	position: relative;
	display: flex;
	min-height: 44px;
	align-items: center;
	justify-content: center;
	margin: 26px auto 0;
	padding: 10px 20px;
	border: 1px solid rgba(255, 255, 255, 0.55);
	border-radius: 999px;
	color: #ffffff;
	background: rgba(255, 255, 255, 0.08);
	font-size: 13px;
	font-weight: 800;
	transition:
		transform 180ms ease,
		background 180ms ease;
}

.tramaverse-faq-all:hover {
	transform: translateY(-2px);
	background: rgba(255, 255, 255, 0.18);
}

@media (max-width: 640px) {
	.tramaverse-faq {
		margin-top: 48px;
		padding: 36px 16px;
		border-radius: 20px;
	}

	.tramaverse-faq-heading {
		margin-bottom: 28px;
	}

	.tramaverse-faq-heading p {
		font-size: 14px;
	}

	.tramaverse-faq-question {
		min-height: 58px;
		font-size: 14px;
	}

	.tramaverse-faq-answer {
		padding-right: 18px;
	}
}
</style>
