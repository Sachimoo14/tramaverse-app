<template>
 <div class="blog-sections">
  <div class="blog-category-filter"><label for="blog-category-filter">Kategori<select id="blog-category-filter" v-model="selected"><option value="Semua">Semua Kategori</option><option v-for="name in Object.keys(blogThemes)" :key="name" :value="name">{{ name }}</option></select></label></div>
  <p v-if="feed.loading" role="status">Memuat Blog...</p><p v-else-if="feed.error" role="alert">Konten belum dapat dimuat. <button @click="feed.reload()">Coba lagi</button></p>
  <section v-for="section in sections" :key="section.category" class="blog-type-section" :style="{'--accent':blogThemes[section.category].accent}">
   <header><div><span class="type-icon"><component :is="blogThemes[section.category].icon" :size="22" /></span><h2>{{ section.category==='Promo'?'Promo':section.category+' Terbaru' }}</h2></div><router-link :to="blogCategoryRoute(section.category)">Lihat Semua <ArrowRightCircle :size="20" /></router-link></header>
   <p v-if="!section.items.length" class="section-empty">Belum ada {{ section.category }} yang dipublikasikan.</p>
   <div v-else-if="section.category==='Promo'" class="promo-image-grid"><PromoCard featured v-for="item in section.items.slice(0,2)" :key="item.name" :item="item" /></div>
   <template v-else>
    <div class="blog-feature-layout" :class="{compact:['Event','Video'].includes(section.category),'media-event':section.category==='Event','media-video':section.category==='Video'}"><router-link :to="blogDestination(section.items[0])" class="blog-feature"><BlogCover :item="section.items[0]" featured /><div><span>Terbaru <template v-if="section.items[0].course_category">&middot; {{ section.items[0].course_category }}</template></span><h3>{{ section.items[0].title }}</h3><small>{{ blogDate(section.items[0]) }}</small></div></router-link><div class="blog-side-list"><router-link v-for="item in section.items.slice(1,section.category==='Event'?5:section.category==='Video'?4:3)" :key="item.name" :to="blogDestination(item)" class="blog-side-card" :title="item.title"><BlogCover :item="item" /><div><span class="small-topic">{{ item.course_category||section.category }}</span><h3>{{ item.title }}</h3><small>{{ blogDate(item) }}</small></div></router-link></div></div>
    <div v-if="['Artikel','News'].includes(section.category)" class="blog-bottom-grid"><router-link v-for="item in section.items.slice(3,6)" :key="item.name" :to="blogDestination(item)"><BlogCover :item="item" /><small>{{ blogDate(item) }}</small><h3>{{ item.title }}</h3><span class="small-topic">{{ item.course_category||section.category }}</span></router-link></div>
   </template>
  </section>
 </div>
</template>
<script setup>
import { computed,ref } from 'vue'
import { createResource } from 'frappe-ui'
import { ArrowRightCircle,Tag } from 'lucide-vue-next'
import PromoCard from './PromoCard.vue'
import BlogCover from './BlogCover.vue'
import { blogThemes,blogCategoryRoute,blogDestination,blogDate } from '@/utils/blog'
const selected=ref('Semua'),feed=createResource({url:'lms.lms.news.get_blog_home',auto:true})
defineExpose({selectCategory:category=>{selected.value=category}})
const sections=computed(()=>(feed.data?.sections||[]).filter(s=>selected.value==='Semua'||selected.value===s.category))
</script>
<style scoped>
.blog-bottom-grid>a{display:flex;flex-direction:column;min-width:0;height:100%}.blog-bottom-grid>a h3{min-height:72px;line-height:24px;margin:12px 0;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}.blog-bottom-grid>a small{display:block;min-height:20px;line-height:20px}.blog-side-card>div:last-child{display:grid;grid-template-rows:20px minmax(72px,auto) 20px;gap:10px;align-content:center}.blog-side-card>div:last-child h3{margin:0;line-height:24px;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}.blog-side-card small{display:block;line-height:20px}

.promo-image-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px}@media(max-width:700px){.promo-image-grid{grid-template-columns:1fr}}

.blog-sections{max-width:1160px;margin:0 auto;padding:24px 24px 96px;display:flex;flex-direction:column;gap:80px}.blog-category-filter label{display:flex;align-items:center;gap:12px;font-size:14px}.blog-category-filter select{min-width:210px;min-height:44px;border:1px solid #dee0f1;border-radius:12px;padding:9px 36px 9px 14px;background:white;color:#1f2853;font-size:14px}.blog-type-section>header{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:20px;margin-bottom:32px}.blog-type-section>header>div{display:flex;align-items:center;gap:14px}.type-icon{display:grid;place-items:center;width:40px;height:40px;background:var(--accent);color:white;border-radius:12px;flex:none}.blog-type-section h2{font-size:32px;text-transform:uppercase;font-weight:700;line-height:1.2;margin:0}.blog-type-section header>a{display:flex;gap:8px;align-items:center;white-space:nowrap;font-size:15px;font-weight:600;color:var(--accent)}.blog-feature-layout{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:32px}.blog-feature{position:relative;border-radius:18px;overflow:hidden;min-width:0;display:flex;min-height:440px;background:var(--accent);color:white}.blog-feature :deep(.blog-cover){width:100%;height:100%;position:absolute;inset:0;aspect-ratio:auto}.blog-feature>div:last-child{position:relative;align-self:flex-end;padding:80px 36px 32px;width:100%;background:linear-gradient(transparent,#141834eb)}.blog-feature>div>span{font-size:12px;font-weight:700;border-radius:99px;padding:5px 12px;background:var(--accent);display:inline-block}.blog-feature h3{font-size:26px;font-weight:800;line-height:1.3;margin:12px 0}.blog-feature small{font-size:12px}.blog-side-list{display:grid;grid-auto-rows:1fr;gap:24px;min-width:0}.blog-side-card{display:grid;grid-template-columns:minmax(0,.9fr) minmax(0,1.1fr);gap:24px;align-items:center;min-width:0;min-height:180px}.blog-side-card :deep(.blog-cover){border-radius:18px;width:100%;height:100%;aspect-ratio:auto;min-height:0;max-height:none}.blog-side-card>div{min-width:0}.blog-side-card h3,.blog-bottom-grid h3{font-size:17px;line-height:1.4;font-weight:700;margin:10px 0;overflow-wrap:anywhere}.blog-side-card small,.blog-bottom-grid small{font-size:12px;color:#5a5d77}.small-topic{font-size:12px;color:var(--accent);font-weight:600}.blog-bottom-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:40px;margin-top:32px}.blog-bottom-grid :deep(.blog-cover){border-radius:16px;margin-bottom:18px}.compact{grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:32px}.compact .blog-side-list{gap:16px}.compact .blog-side-card{grid-template-columns:minmax(0,140px) minmax(0,1fr);gap:20px;min-height:96px}.compact .blog-side-card :deep(.blog-cover){width:100%;height:100%;aspect-ratio:auto;min-height:0;max-height:none}.compact .blog-side-card h3{font-size:16px}.blog-promos{display:grid;grid-template-columns:1fr 1fr;gap:20px}.blog-promos article{display:flex;gap:20px;align-items:center;padding:24px;background:#fff6db;border:1px dashed #e0a400;border-radius:20px;min-width:0}.promo-cover{width:144px;min-width:0;flex:none;border-radius:12px}.promo-icon{display:grid;place-items:center;width:104px;height:104px;border-radius:50%;background:#ffb800;flex:none}.blog-promos h3{font-size:19px;line-height:1.3;font-weight:800;margin:8px 0}.blog-promos p{font-size:14px;line-height:1.5;color:#5a5d77;margin:0 0 12px}.blog-promos a{display:inline-flex;min-height:44px;align-items:center;background:#1f2853;color:white;border-radius:99px;padding:0 20px;font-size:14px;font-weight:700}.blog-sections a:hover h3{text-decoration:underline}.blog-sections a:focus-visible{outline:3px solid #3658ff;outline-offset:4px}.section-empty{padding:25px 0;color:#5a5d77}
@media(max-width:900px){.blog-feature-layout,.compact{grid-template-columns:1fr}.blog-bottom-grid{gap:24px}.blog-promos{grid-template-columns:1fr}.blog-feature{min-height:360px}.blog-type-section h2{font-size:26px}}
@media(max-width:600px){.blog-sections{padding:24px 20px 70px;gap:55px}.blog-type-section>header{align-items:flex-start;gap:12px}.blog-type-section h2{font-size:20px}.blog-type-section header>a{font-size:13px}.blog-feature>div:last-child{padding:70px 24px 24px}.blog-feature h3{font-size:23px}.blog-bottom-grid{grid-template-columns:1fr}.blog-side-card{gap:16px;min-height:140px}.compact .blog-side-card{grid-template-columns:minmax(0,110px) minmax(0,1fr);gap:16px}.blog-promos article{gap:14px;padding:20px}.promo-icon{width:64px;height:64px}.promo-cover{width:100px}.blog-side-card h3{font-size:16px}.blog-category-filter label{flex-wrap:wrap}.blog-category-filter select{width:100%;min-width:0}}

/* Blog-only media proportions; keep category pages and dashboard unchanged. */
.promo-image-grid :deep(.promo-featured){aspect-ratio:1954/805;min-height:0;height:auto}
.promo-image-grid :deep(.promo-card-body){padding:42px 22px 16px;gap:6px}
.promo-image-grid :deep(.promo-card-body h3){font-size:20px;line-height:26px;min-height:52px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.promo-image-grid :deep(.promo-latest){font-size:11px;line-height:16px;padding:3px 10px}
.promo-image-grid :deep(.promo-card-body time){font-size:11px;line-height:18px}
.promo-image-grid :deep(.promo-button){min-height:32px;font-size:12px;padding:0 16px}
.media-event,.media-video{align-items:start}
.media-event .blog-feature{min-height:0;aspect-ratio:846/575;align-self:start}
.media-video .blog-feature{min-height:0;aspect-ratio:16/9;align-self:start}
.media-event .blog-feature>div:last-child,.media-video .blog-feature>div:last-child{padding:64px 24px 24px}
.media-event .blog-feature h3,.media-video .blog-feature h3{font-size:23px;line-height:28px;min-height:56px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.media-event .blog-side-list,.media-video .blog-side-list{gap:12px;width:100%}
.media-event .blog-side-card,.media-video .blog-side-card{min-height:90px;grid-template-columns:minmax(0,140px) minmax(0,1fr);gap:18px}
.media-event .blog-side-card>div:last-child,.media-video .blog-side-card>div:last-child{grid-template-rows:16px 44px 18px;gap:6px}
.media-event .blog-side-card>div:last-child h3,.media-video .blog-side-card>div:last-child h3{font-size:15px;line-height:22px;-webkit-line-clamp:2}
.media-event .blog-side-card small,.media-video .blog-side-card small{font-size:11px;line-height:18px}
.media-event .blog-side-card :deep(.blog-cover),.media-video .blog-side-card :deep(.blog-cover){height:auto;aspect-ratio:16/9;width:100%}
.media-event .blog-side-card :deep(img){object-fit:contain}
@media(max-width:600px){
 .promo-image-grid :deep(.promo-featured){aspect-ratio:2/1}
 .promo-image-grid :deep(.promo-card-body){padding:12px 16px;gap:4px}
 .promo-image-grid :deep(.promo-card-body h3){font-size:18px;line-height:24px;min-height:48px}
 .promo-image-grid :deep(.promo-button){min-height:30px}
 .media-event .blog-feature>div:last-child,.media-video .blog-feature>div:last-child{padding:40px 20px 18px}
 .media-event .blog-feature h3,.media-video .blog-feature h3{font-size:20px;line-height:25px;min-height:50px}
 .media-event .blog-side-card,.media-video .blog-side-card{grid-template-columns:minmax(0,110px) minmax(0,1fr);gap:16px}
}



.media-event .blog-side-card{min-height:82px}.media-event .blog-side-card>div:last-child{grid-template-rows:14px 40px 16px;gap:4px}.media-event .blog-side-card>div:last-child h3{line-height:20px}.media-event .blog-side-card .small-topic{line-height:14px}.media-event .blog-side-card small{line-height:16px}

.media-event .blog-side-card{grid-template-columns:122px minmax(0,1fr)}.media-event .blog-side-card :deep(.blog-cover){aspect-ratio:846/575}@media(max-width:600px){.media-event .blog-side-card{grid-template-columns:110px minmax(0,1fr)}}
</style>
