<template>
	<section class="checklist-card">
		<header><h2>Kelengkapan profil</h2><strong>{{ percent }}%</strong></header>
		<span class="bar" role="progressbar" :aria-valuenow="percent" aria-valuemin="0" aria-valuemax="100" aria-label="Kelengkapan profil"><i :style="{ width: `${percent}%` }"></i></span>
		<ul>
			<li v-for="item in items" :key="item.key" :class="{ done: item.done }">
				<span class="dot" aria-hidden="true"><Check v-if="item.done" :size="12" :stroke-width="3" /></span>
				{{ item.label }}<span class="sr-only">{{ item.done ? ' — sudah' : ' — belum' }}</span>
			</li>
		</ul>
		<router-link v-if="action && percent < 100" :to="action" class="complete-button">Lengkapi sekarang</router-link>
	</section>
</template>

<script setup>
import { computed } from 'vue'
import { Check } from 'lucide-vue-next'
import { profileChecklist } from '@/utils/profile'

const props = defineProps({
	person: { type: Object, default: () => ({}) },
	action: { type: [Object, String], default: null },
})
const items = computed(() => profileChecklist(props.person))
const percent = computed(() => Math.round((items.value.filter(item => item.done).length / items.value.length) * 100))
</script>

<style scoped>
.checklist-card{padding:16px 16px 18px;border:1px solid #e6e9f2;border-radius:16px;background:#fff}
header{display:flex;align-items:center;justify-content:space-between;gap:10px}
h2{margin:0;font-size:16px;font-weight:800;color:#1c2140}
header strong{font-size:14px;color:#3d4ff0}
.bar{display:block;height:7px;margin:10px 0 12px;border-radius:9px;background:#e8ebff;overflow:hidden}
.bar i{display:block;height:100%;border-radius:inherit;background:#3d4ff0}
ul{display:grid;gap:9px;margin:0;padding:0;list-style:none}
li{display:flex;align-items:center;gap:9px;font-size:13px;color:#8a91a5}
li.done{color:#2b3150}
.dot{display:grid;place-items:center;width:17px;height:17px;flex:none;border-radius:50%;background:#e4e7f3;color:#fff}
li.done .dot{background:#1fa34a}
.complete-button{display:flex;align-items:center;justify-content:center;height:40px;margin-top:18px;border-radius:9px;background:#3d4ff0;color:#fff;font-size:14px;font-weight:700;text-decoration:none}
.complete-button:hover{background:#2f40dc}
.complete-button:focus-visible{outline:2px solid #3d4ff0;outline-offset:3px}
.sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)}
:global(html[data-theme="dark"] .checklist-card){background:#192138;border-color:#303c60}
:global(html[data-theme="dark"] .checklist-card h2),:global(html[data-theme="dark"] .checklist-card li.done){color:#e4e8f3}
</style>
