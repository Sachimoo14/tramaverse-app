<template>
 <HomeTopNav v-if="isPublicView" active="articles" />
	<div ref="pageRoot" class="news-detail-page"><main class="news-detail-content">
		<router-link :to="{name:'NewsEvents'}" class="news-back">← Blog</router-link>
		<p v-if="article.loading" role="status">Memuat konten…</p>
		<div v-else-if="article.error" role="alert">Konten tidak ditemukan atau belum dapat dimuat. <button @click="article.reload()">Coba lagi</button></div>
		<article v-else-if="article.data"><span class="news-detail-category">{{ article.data.category }}</span><h1>{{ article.data.title }}</h1><p class="news-detail-date">{{ article.data.display_date || article.data.published_on }}</p><p v-if="article.data.author_name" class="news-detail-date">Oleh {{ article.data.author_name }}</p><p v-if="article.data.event_start" class="news-detail-date">{{ formatDateTime(article.data.event_start) }}<span v-if="article.data.event_end"> – {{ formatDateTime(article.data.event_end) }}</span><span v-if="article.data.event_location"> · {{ article.data.event_location }}</span></p><p v-if="route.query.contentPreview === '1' && !article.data.published" class="news-detail-date">Pratinjau draf — belum ditampilkan kepada peserta.</p><img v-if="article.data.category !== 'Video' && article.data.image && !imageFailed" :src="article.data.image" :alt="article.data.title" class="news-detail-image" @error="imageFailed = true" /><LessonYouTubeVideo v-if="article.data.category==='Video'" :url="article.data.external_url" /><div v-if="safeContent" class="news-detail-body" v-html="safeContent" /><p v-else class="news-detail-body">{{ article.data.summary }}</p><a v-if="article.data.external_url" :href="article.data.external_url" target="_blank" rel="noopener noreferrer" class="news-related">{{ article.data.category === 'Video' ? 'Tonton video' : article.data.category === 'Event' ? 'Informasi / Pendaftaran Event' : 'Lihat informasi selengkapnya' }} ↗</a></article>
	</main><DashboardFooter /></div>
</template>
<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { createResource } from 'frappe-ui'
import DOMPurify from 'dompurify'
import {getYouTubeId} from '@/utils/video'
import LessonYouTubeVideo from '@/components/LessonYouTubeVideo.vue'
import DashboardFooter from '@/components/Home/DashboardFooter.vue'
import HomeTopNav from '@/components/Home/HomeTopNav.vue'
import { sessionStore } from '@/stores/session'
const session=sessionStore()
const route = useRoute(), imageFailed = ref(false)
const isPublicView=computed(()=>!session.isLoggedIn || route.query.website==='1' || (route.query.learner!=='1' && route.query.studentPreview!=='1'))
const pageRoot = ref(null)
const formatDateTime = value => new Intl.DateTimeFormat('id-ID',{dateStyle:'long',timeStyle:'short'}).format(new Date(value.replace(' ','T')))
onMounted(() => pageRoot.value?.closest('.techverse-main, #scrollContainer')?.scrollTo({top:0}))
const article = createResource({url:'lms.lms.news.get_news_detail',params:{name:route.params.newsName,preview:route.query.contentPreview==='1'},auto:true})
watch(() => article.data, data => {
 if (!data) return
 document.title=data.seo_title||data.title
 for (const [name,value] of [['description',data.seo_description||data.summary],['og:title',data.seo_title||data.title],['og:description',data.seo_description||data.summary],['og:image',data.image||'']]) {
  const attribute=name.startsWith('og:')?'property':'name'
  let meta=document.head.querySelector(`meta[${attribute}="${name}"]`)
  if(!meta){meta=document.createElement('meta');meta.setAttribute(attribute,name);document.head.append(meta)}
  meta.content=value||''
 }
})
const safeContent = computed(() => {
 const wrapper=document.createElement('div')
 wrapper.innerHTML=DOMPurify.sanitize(article.data?.content||'',{FORBID_TAGS:['iframe','form','input','button','style'],FORBID_ATTR:['srcdoc']})
 wrapper.querySelectorAll('a[data-blog-video]').forEach(link=>{
  const id=getYouTubeId(link.getAttribute('href'));if(!id)return
  const frame=document.createElement('iframe');frame.src='https://www.youtube.com/embed/'+id+'?controls=1&playsinline=1&rel=0';frame.title='Video YouTube';frame.allow='accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';frame.allowFullscreen=true;frame.loading='lazy';frame.referrerPolicy='strict-origin-when-cross-origin';frame.className='blog-inline-video'
  const holder=document.createElement('div');holder.className='blog-inline-player';holder.append(frame);link.parentNode.insertBefore(holder,link)
 })
 return wrapper.innerHTML
})
watch(() => [route.params.newsName,route.query.contentPreview], ([name]) => { if (name) { imageFailed.value = false; article.fetch({name,preview:route.query.contentPreview==='1'}) } })
</script>
<style scoped>
.news-detail-body :deep(.blog-inline-player){display:block;width:100%;aspect-ratio:16/9;margin:18px 0;border-radius:14px;overflow:hidden;background:#10131a}.news-detail-body :deep(.blog-inline-video){display:block;width:100%;height:100%;border:0}.news-detail-body :deep(video){display:block;max-width:100%;height:auto}.news-detail-body :deep(table){display:block;max-width:100%;overflow:auto}

.news-detail-page{width:100%;min-width:0;background:white;color:#17233c}.news-detail-content{max-width:960px;margin:auto;min-height:65vh;padding:50px 40px 80px}.news-back{display:inline-block;color:#5040bb;font-size:14px;margin-bottom:30px}.news-detail-category{display:inline-block;background:#efecff;color:#4535a1;border-radius:99px;padding:6px 14px;font-size:12px}.news-detail-content h1{font-size:32px;line-height:1.4;font-weight:750;margin:18px 0 10px;overflow-wrap:anywhere}.news-detail-date{font-size:13px;color:#627692}.news-detail-image{display:block;width:100%;max-height:440px;object-fit:cover;border-radius:18px;margin:24px 0}.news-detail-body{font-size:15px;line-height:1.9;overflow-wrap:anywhere;margin:24px 0}.news-detail-body :deep(img){max-width:100%;height:auto}.news-detail-body :deep(a){color:#5040bb;text-decoration:underline}.news-related{display:inline-block;padding:12px 18px;background:#6848fa;color:white;border-radius:12px;font-size:13px}.news-related:hover{background:#8872ef}.news-related:focus-visible{outline:3px solid #28afd2;outline-offset:3px}@media(max-width:650px){.news-detail-content{padding:28px 16px 50px}.news-detail-content h1{font-size:25px}}
</style>
