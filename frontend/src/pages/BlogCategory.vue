<template>
 <div ref="root" class="blog-category" :style="{'--accent':theme.accent,'--tint':theme.tint}">
  <HomeTopNav v-if="isPublicView" active="articles" />
  <header class="category-header"><div class="category-wrap"><nav aria-label="Breadcrumb"><router-link :to="{name:'NewsEvents'}">Blog</router-link><span>/</span><span>{{ category }}</span></nav><div class="category-title"><div class="category-icon"><component :is="theme.icon" :size="30" /></div><div><h1>{{ category }}</h1><p>{{ theme.description }}</p></div></div></div></header>
  <main class="category-wrap category-main">
   <p v-if="feed.loading&&!feed.data" role="status">Memuat konten...</p>
   <div v-else-if="feed.error" role="alert">Konten belum dapat dimuat. <button @click="fetchPosts">Coba lagi</button></div>
   <template v-else>
    <section v-if="feed.data?.featured" aria-label="Postingan terbaru"><p class="category-eyebrow">POSTINGAN TERBARU</p><PromoCard v-if="category==='Promo'" :item="feed.data.featured" featured class="category-promo-latest" /><article v-else class="category-featured"><router-link :to="blogDestination(feed.data.featured)" :aria-label="feed.data.featured.title"><BlogCover :item="feed.data.featured" featured /></router-link><div class="featured-copy"><div class="category-badges"><span class="new-badge">Terbaru</span><span v-if="feed.data.featured.course_category">{{ feed.data.featured.course_category }}</span></div><h2>{{ feed.data.featured.title }}</h2><p>{{ feed.data.featured.summary }}</p><small>{{ metadata(feed.data.featured) }}</small><router-link :to="blogDestination(feed.data.featured)" class="category-cta">{{ theme.cta }}</router-link></div></article></section>
    <section class="all-posts" aria-labelledby="all-posts-heading"><h2 id="all-posts-heading">Semua {{ category }}</h2><p>Menampilkan {{ feed.data?.total||0 }} postingan &middot; {{ category==='Promo' ? promoPeriodLabel : topic||'Semua Topik' }}</p>
     <div class="category-controls"><label v-if="category==='Promo'" class="topic-filter" for="promo-month-filter">Promo<input id="promo-month-filter" type="month" :value="promoMonth" @change="pickPromoMonth($event.target.value)" /><button v-if="promoMonth" type="button" class="clear-promo-period" @click="pickPromoMonth('')">Semua Bulan</button></label><label v-else class="topic-filter" for="blog-topic-filter">Topik Course<select id="blog-topic-filter" :value="topic" @change="pickTopic($event.target.value)"><option value="">Semua Topik</option><option v-for="item in feed.data?.topics||[]" :key="item" :value="item">{{ item }}</option></select></label><form @submit.prevent="searchPosts"><label for="blog-search">Cari</label><input id="blog-search" v-model="searchInput" placeholder="Cari judul..." type="search" /></form></div>
     <p v-if="feed.loading" role="status">Memuat postingan...</p>
     <div v-else-if="feed.data?.items?.length" class="category-grid"><PromoCard v-if="category==='Promo'" v-for="item in feed.data.items" :key="item.name" :item="item" /><router-link v-else v-for="item in feed.data.items" :key="item.name" :to="blogDestination(item)" class="category-card"><BlogCover :item="item" /><div><span class="topic-badge">{{ item.course_category || item.category }}</span><h3>{{ item.title }}</h3><small>{{ metadata(item) }}</small></div></router-link></div>
     <p v-else class="category-empty">Belum ada postingan yang sesuai. Coba topik atau kata pencarian lain.</p>
     <nav v-if="pageCount>1" class="category-pagination" aria-label="Halaman postingan"><button :disabled="page===1" aria-label="Halaman sebelumnya" @click="setPage(page-1)">&#8592;</button><button v-for="n in pageCount" :key="n" :aria-current="page===n?'page':undefined" :class="{active:page===n}" @click="setPage(n)">{{ n }}</button><button :disabled="page===pageCount" aria-label="Halaman berikutnya" @click="setPage(page+1)">&#8594;</button></nav>
    </section>
   </template>
   <router-link :to="{name:'NewsEvents'}" class="category-back">&#8592; Kembali ke Blog</router-link>
  </main>
  <DashboardFooter />
 </div>
</template>
<script setup>
import { computed,ref,watch,nextTick } from 'vue'
import { useRoute,useRouter } from 'vue-router'
import { createResource } from 'frappe-ui'
import { sessionStore } from '@/stores/session'
import { blogThemes,blogDestination,blogDate } from '@/utils/blog'
import PromoCard from '@/components/Home/PromoCard.vue'
import BlogCover from '@/components/Home/BlogCover.vue'
import HomeTopNav from '@/components/Home/HomeTopNav.vue'
import DashboardFooter from '@/components/Home/DashboardFooter.vue'
const route=useRoute(),router=useRouter(),session=sessionStore(),root=ref(null)
const isPublicView=computed(()=>!session.isLoggedIn || route.query.website==='1' || (route.query.learner!=='1' && route.query.studentPreview!=='1'))
const category=computed(()=>String(route.params.category)),theme=computed(()=>blogThemes[category.value]||blogThemes.Artikel)
const topic=computed(()=>String(route.query.topic||'')),page=computed(()=>Math.max(1,parseInt(route.query.page)||1)),searchInput=ref(String(route.query.search||''))
const promoMonth=computed(()=>String(route.query.month||''))
const promoPeriodLabel=computed(()=>promoMonth.value&&/^[0-9]{4}-(0[1-9]|1[0-2])$/.test(promoMonth.value)?new Intl.DateTimeFormat('id-ID',{month:'long',year:'numeric'}).format(new Date(promoMonth.value+'-01T12:00:00')):'Semua Bulan')
const feed=createResource({url:'lms.lms.news.get_blog_category'})
const pageCount=computed(()=>Math.ceil((feed.data?.total||0)/8))
function fetchPosts(){return feed.fetch({category:category.value,topic:category.value==='Promo'?'':topic.value,month:category.value==='Promo'?promoMonth.value:'',search:String(route.query.search||''),start:(page.value-1)*8})}
function update(query){router.push({name:'BlogCategory',params:{category:category.value},query})}
function pickTopic(value){update({...route.query,topic:value||undefined,page:undefined})}
function pickPromoMonth(value){update({...route.query,month:value||undefined,topic:undefined,page:undefined})}
function searchPosts(){update({...route.query,search:searchInput.value.trim()||undefined,page:undefined})}
function setPage(value){update({...route.query,page:value===1?undefined:value})}
function metadata(item){
 if(item.category==='Event'&&item.event_start)return new Intl.DateTimeFormat('id-ID',{dateStyle:'medium',timeStyle:'short'}).format(new Date(item.event_start.replace(' ','T')))+(item.event_location?' · '+item.event_location:'')
 return blogDate(item)+(item.category==='Artikel'?' · '+(item.reading_minutes||1)+' menit baca':'')
}
watch(()=>route.fullPath,async()=>{searchInput.value=String(route.query.search||'');await fetchPosts();await nextTick();root.value?.closest('.techverse-main, #scrollContainer')?.scrollTo({top:0});window.scrollTo({top:0})},{immediate:true})
</script>
<style scoped>
.category-promo-latest{max-width:600px}.category-card{display:flex;flex-direction:column;height:100%}.category-card :deep(.blog-cover){width:100%;flex:none}.category-card>div:last-child{display:grid;grid-template-rows:24px 78px minmax(22px,auto);gap:12px;flex:1;align-content:start}.category-card .topic-badge{align-self:start;justify-self:start;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.category-card h3{margin:0!important;line-height:26px!important;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}.category-card small{display:block;align-self:start;line-height:22px}

.topic-filter{display:flex;align-items:center;gap:12px;font-size:14px}.topic-filter select{min-height:44px;min-width:210px;border:1px solid #dee0f1;border-radius:12px;padding:9px 36px 9px 14px;color:#1f2853;background:white;font-size:14px}.category-grid{grid-auto-rows:1fr}
@media(max-width:600px){.topic-filter{width:100%;flex-wrap:wrap}.topic-filter select{width:100%;min-width:0}}

@font-face{font-family:BlogInter;src:url('/assets/lms/landing/articles/hero-inter.woff2') format('woff2');font-weight:100 900;font-display:swap}
.blog-category{background:#fff;color:#1f2853;font-family:BlogInter,Arial,sans-serif;min-width:0}.category-wrap{max-width:1160px;margin:auto;padding-left:24px;padding-right:24px}.category-header{padding:32px 0 40px}.category-header nav{display:flex;gap:10px;font-size:14px;margin-bottom:24px}.category-header nav a{color:#3658ff;font-weight:600}.category-title{display:flex;gap:20px;align-items:center}.category-icon{display:grid;place-items:center;flex:none;width:64px;height:64px;border-radius:18px;background:var(--accent);color:white}.category-title h1{margin:0 0 6px;font-size:44px;line-height:1.1;font-weight:800}.category-title p{font-size:17px;color:#5a5d77;margin:0;line-height:1.5}.category-main{padding-top:32px;padding-bottom:96px}.category-eyebrow{font-size:13px;letter-spacing:.08em;font-weight:700;margin:0 0 16px;color:#5a5d77}.category-featured{display:grid;grid-template-columns:1.3fr 1fr;background:white;border:1px solid #dee0f1;border-radius:22px;overflow:hidden}.category-featured>a{display:flex;min-width:0}.category-featured :deep(.blog-cover){width:100%;height:100%;min-height:340px;aspect-ratio:auto}.featured-copy{padding:36px;display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:16px;min-width:0}.featured-copy h2{font-size:28px;font-weight:800;line-height:1.25;margin:0;overflow-wrap:anywhere}.featured-copy p{font-size:15px;line-height:1.6;color:#5a5d77;margin:0}.category-badges{display:flex;gap:8px;flex-wrap:wrap}.category-badges span,.topic-badge{padding:4px 11px;background:var(--tint);color:var(--accent);font-size:12px;font-weight:600;border-radius:99px}.category-badges .new-badge{background:var(--accent);color:white}.category-cta{display:inline-flex;align-items:center;justify-content:center;min-height:44px;background:var(--accent);color:white;padding:0 22px;border-radius:99px;font-size:14px;font-weight:700}.all-posts{margin-top:44px;padding-top:0}.all-posts>h2{font-size:22px;font-weight:800;margin:0 0 5px}.all-posts>p{font-size:14px;color:#5a5d77;margin:0}.category-controls{display:flex;align-items:flex-start;flex-wrap:wrap;gap:20px;justify-content:space-between;margin:28px 0}.category-controls nav{display:flex;flex-wrap:wrap;gap:10px;flex:1 1 100%}.category-controls button{min-height:40px;padding:0 16px;border:1px solid #dee0f1;border-radius:99px;background:white;font-size:14px}.category-controls .active,.category-pagination .active{background:var(--accent);border-color:var(--accent);color:white;font-weight:700}.category-controls form{display:flex;align-items:center;gap:12px;margin-left:auto}.category-controls label{font-size:14px;color:#5a5d77}.category-controls input{width:220px;max-width:100%;min-height:44px;border:1px solid #dee0f1;border-radius:99px;padding:0 16px;background:white;font-size:14px}.category-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:24px}.category-card{border:1px solid #dee0f1;border-radius:16px;background:white;overflow:hidden;min-width:0;transition:box-shadow .2s}.category-card>div:last-child{padding:24px}.category-card h3{font-size:18px;line-height:1.5;font-weight:700;margin:12px 0;overflow-wrap:anywhere}.category-card small,.featured-copy small{font-size:13px;color:#5a5d77;line-height:1.6}.category-card:hover{box-shadow:0 8px 24px #1f285314}.category-pagination{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin:44px 0 0}.category-pagination button{width:44px;height:44px;background:white;border:1px solid #dee0f1;border-radius:12px;font-weight:600}.category-pagination button:disabled{opacity:.4;cursor:default}.category-back{display:block;text-align:center;margin-top:30px;color:#3658ff;font-size:14px;font-weight:600}.category-empty{padding:36px 0}.blog-category a:focus-visible,.blog-category button:focus-visible{outline:3px solid var(--accent);outline-offset:3px}
@media(max-width:900px){.category-featured{grid-template-columns:1fr}.category-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.category-controls{flex-direction:column;align-items:flex-start}.category-featured :deep(.blog-cover){min-height:280px}}
@media(max-width:600px){.category-wrap{padding-left:20px;padding-right:20px}.category-title{align-items:flex-start;gap:14px}.category-title h1{font-size:34px}.category-title p{font-size:15px}.category-grid{grid-template-columns:1fr}.featured-copy{padding:24px}.featured-copy h2{font-size:24px}.category-controls form{width:100%}.category-controls input{flex:1;width:0}.category-featured :deep(.blog-cover){min-height:220px}.category-card h3{font-size:18px}}
</style>
