<template>
	<section v-if="category==='Semua' || feed.data?.items?.length" id="updates" class="news-updates">
		<div class="news-section-heading"><div><h2>Update: Blog</h2><p>Promo, event, video, dan berita terbaru dari TRAMAVERSE.</p></div><router-link v-if="showAll" :to="{ name: 'NewsEvents' }" class="news-view-all">Lihat Semua</router-link></div>
		<p v-if="feed.loading" role="status">Memuat Blog…</p>
		<div v-else-if="feed.error" role="alert">Konten belum dapat dimuat. <button @click="feed.reload()">Coba lagi</button></div>
		<div v-else-if="feed.data?.items.length" class="news-grid"><NewsEventCard v-for="item in feed.data.items" :key="item.name" :item="item" /></div>
		<p v-else>Belum ada Blog yang dipublikasikan.</p>
	</section>
</template>
<script setup>
import { watch } from 'vue'
import { createResource } from 'frappe-ui'
import NewsEventCard from './NewsEventCard.vue'
const props=defineProps({category:{type:String,default:'Semua'},showAll:{type:Boolean,default:true},allKinds:Boolean})
const feed = createResource({ url:props.allKinds?'lms.lms.news.get_dashboard_updates':'lms.lms.news.get_blog_highlights', params:props.allKinds?{}:{category:props.category}, auto:true })
watch(()=>props.category,category=>feed.fetch({category}))
</script>
<style scoped>
.news-updates{margin-top:86px;scroll-margin-top:24px}.news-section-heading{display:flex;justify-content:space-between;align-items:center;gap:20px;margin-bottom:22px}.news-section-heading h2{margin:0;font-size:22px;line-height:1.4;font-weight:750}.news-section-heading p{margin:10px 0 0;font-size:14px;line-height:1.7}.news-view-all{flex:none;border-radius:12px;background:#3b56ff;color:white;padding:10px 16px;font-size:12px;font-weight:650}.news-view-all:hover{background:#7463ee}.news-view-all:focus-visible{outline:3px solid #2caed0;outline-offset:3px}.news-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px}@media(max-width:700px){.news-updates{margin-top:50px}.news-section-heading{align-items:flex-start;flex-wrap:wrap}.news-grid{grid-template-columns:1fr}.news-section-heading h2{font-size:20px}}
</style>
