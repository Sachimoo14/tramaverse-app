<template>
 <div ref="pageRoot" class="editorial-page">
  <HomeTopNav v-if="isPublicView" overlay active="articles" />
  <section class="digital-hero" :class="{'digital-hero-member':!isPublicView}" aria-labelledby="digital-hero-title">
   <div class="digital-wrap"><div class="digital-copy">
    <h1 id="digital-hero-title">Jangan Sampai Ketinggalan Dunia Digital</h1>
    <p>Semua yang perlu kamu tahu soal IT dan karir digital, kumpul di satu tempat. Sekali buka, langsung update.</p>
    <div class="digital-tags" aria-label="Jelajahi kategori"><button v-for="category in defaults" :key="category" @click="chooseCategory(category)">{{ category }}</button></div>
    <div class="digital-actions"><router-link :to="session.isLoggedIn?'/courses?catalog=1':'/courses?signup=1&redirect-to=%2Flms%2Fcourses%3Fcatalog%3D1'">Daftar Kursus <span aria-hidden="true">&#8594;</span></router-link><router-link to="/courses?catalog=1" class="digital-primary">Cek Pilihan Kelas <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18"/></svg></router-link></div>
   </div><img class="digital-art" :src="'/assets/lms/landing/articles/tramaverse-ilustrasi.gif'" alt="Ilustrasi belajar dan ide digital" /></div>
  </section>
  <BlogSections ref="blogSections" />
  <DashboardFooter />
 </div>
</template>
<script setup>
import { computed,onMounted,ref } from 'vue'
import { useRoute } from 'vue-router'
import { sessionStore } from '@/stores/session'
import { blogThemes } from '@/utils/blog'
import BlogSections from '@/components/Home/BlogSections.vue'
import HomeTopNav from '@/components/Home/HomeTopNav.vue'
import DashboardFooter from '@/components/Home/DashboardFooter.vue'
import { useCmsPresentation } from '@/utils/cmsPresentation'
const session=sessionStore(),pageRoot=ref(null),blogSections=ref(null),defaults=Object.keys(blogThemes)
const route=useRoute()
const isPublicView=computed(()=>!session.isLoggedIn || route.query.website==='1' || (route.query.learner!=='1' && route.query.studentPreview!=='1'))
useCmsPresentation('blog',pageRoot,{hero:'.digital-hero',posts:'.blog-sections',footer:'.dashboard-footer'})
function chooseCategory(category){blogSections.value?.selectCategory(category);blogSections.value?.$el.scrollIntoView({block:'start',behavior:'smooth'})}
onMounted(()=>pageRoot.value?.closest('.techverse-main, #scrollContainer')?.scrollTo({top:0}))
</script>
<style scoped>
.editorial-content>.news-updates{margin-top:0;margin-bottom:72px}
@font-face{font-family:EditorialInter;src:url('/assets/lms/landing/articles/hero-inter.woff2') format('woff2');font-weight:100 900;font-display:swap}
.digital-hero{background:#fff;padding:128px 24px 64px;overflow:hidden;font-family:EditorialInter,Arial,sans-serif}.digital-hero-member{padding-top:64px}.digital-wrap{max-width:1180px;margin:auto;display:grid;grid-template-columns:1fr 1.1fr;gap:40px;align-items:center}.digital-copy{display:flex;flex-direction:column;gap:20px;min-width:0}.digital-copy h1{font-size:54px;font-weight:800;line-height:1.08;letter-spacing:-.02em;margin:0;background:linear-gradient(120deg,#684df6,#355bfb);background-clip:text;-webkit-background-clip:text;color:transparent}.digital-copy>p{font-size:20px;line-height:1.45;max-width:480px;color:#1f2853;margin:0}.digital-tags{display:flex;flex-wrap:wrap;gap:8px}.digital-tags button{background:#eef0fb;color:#2c4ca3;border-radius:999px;padding:6px 14px;font-size:13px;font-weight:500}.digital-tags button:hover{background:#dedfff}.digital-actions{display:flex;flex-wrap:wrap;gap:16px;margin-top:12px}.digital-actions a{display:flex;align-items:center;justify-content:center;gap:12px;min-height:44px;padding:0 18px;border:1.5px solid #3658ff;border-radius:999px;color:#3658ff;font-size:14px;font-weight:700}.digital-actions a.digital-primary{background:#3658ff;color:white}.digital-actions a:hover{box-shadow:0 4px 14px #3658ff26}.digital-actions span{font-size:23px}.digital-art{width:100%;max-width:640px;aspect-ratio:920/600;object-fit:contain;mix-blend-mode:multiply}.editorial-filters{scroll-margin-top:110px}
@media(max-width:820px){.digital-wrap{grid-template-columns:1fr;gap:25px}.digital-copy h1{font-size:40px;max-width:600px}.digital-copy>p{font-size:18px;max-width:560px}.digital-art{max-width:520px;justify-self:center}.digital-hero{padding:110px 24px 40px}.digital-hero-member{padding-top:40px}}
@media(max-width:420px){.digital-copy h1{font-size:34px}.digital-actions{gap:10px}.digital-actions a{font-size:13px;padding:0 14px}}

.editorial-page{background:#fff;color:#1f2853;font-family:EditorialInter,Arial,sans-serif;min-width:0}.editorial-page :deep(.blog-sections){scroll-margin-top:110px}
</style>
