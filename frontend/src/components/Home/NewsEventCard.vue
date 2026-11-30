<template>
	<PromoCard v-if="item.category==='Promo'" :item="item" /><router-link v-else :to="{ name: 'NewsEventDetail', params: { newsName: item.name } }" class="news-card" :data-news="item.name">
		<div class="news-card-cover">
			<img v-if="item.image && failedImage !== item.image" :src="item.image" :alt="item.title" @error="failedImage = item.image" />
			<span v-else class="news-cover-title">{{ item.title }}</span>
			<span class="news-badge" :class="{ promo: item.category === 'Promo' }">{{ item.category }}</span>
			<component :is="categoryIcon" class="news-cover-icon" :size="29" aria-hidden="true" />
		</div>
		<div class="news-card-body">
			<div class="news-date"><CalendarDays :size="12" aria-hidden="true" />{{ dateLabel }}</div>
			<h3>{{ item.title }}</h3>
			<p>{{ item.summary }}</p>
		</div>
	</router-link>
</template>
<script setup>
import PromoCard from './PromoCard.vue'
import { computed, ref } from 'vue'
import { CalendarDays, Tag, PlayCircle, Newspaper } from 'lucide-vue-next'
const props = defineProps({ item: { type: Object, required: true } })
const failedImage = ref(null)
const categoryIcon = computed(() => ({ Promo: Tag, Event: CalendarDays, Video: PlayCircle }[props.item.category] || Newspaper))
const dateLabel = computed(() => props.item.display_date || new Date(`${props.item.published_on}T00:00:00`).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }))
</script>
<style scoped>
.news-card{display:flex;flex-direction:column;min-width:0;overflow:hidden;border:1px solid #e2e9f4;border-radius:18px;background:white;color:#112039;text-decoration:none;transition:box-shadow .18s,border-color .18s}.news-card:hover{border-color:#b7b1eb;box-shadow:0 5px 16px #22357012}.news-card:focus-visible{outline:3px solid #6848fa;outline-offset:3px}.news-card-cover{position:relative;aspect-ratio:342/141;overflow:hidden;flex:none;background:linear-gradient(125deg,#2f6ba9,#4539a6)}.news-card-cover img{display:block;width:100%;height:100%;object-fit:cover}.news-cover-title{display:flex;align-items:center;justify-content:center;height:100%;padding:40px 18px;color:#fff;text-align:center;font-size:17px;line-height:1.4;font-weight:700;overflow:hidden;overflow-wrap:anywhere}.news-badge{position:absolute;left:12px;top:12px;max-width:calc(100% - 24px);border-radius:99px;background:white;color:#392ca3;font-size:11px;line-height:1.5;padding:3px 11px;overflow-wrap:anywhere}.news-badge.promo{background:#fff000;color:#b63705}.news-cover-icon{position:absolute;left:16px;bottom:14px;color:white;filter:drop-shadow(0 1px 2px #0004)}.news-card-body{padding:16px;min-height:155px;display:flex;flex-direction:column;gap:12px}.news-date{display:flex;align-items:center;gap:5px;font-size:12px;line-height:1.5;color:#627692}.news-date svg{flex:none}.news-card-body h3{font-size:16px;line-height:1.5;font-weight:750;margin:0;overflow-wrap:anywhere}.news-card-body p{font-size:13px;line-height:1.6;margin:0;color:#20242c;overflow-wrap:anywhere}
</style>
