<template>
 <div v-if="!overlay" class="public-nav-space" aria-hidden="true"></div>
 <header class="tramaverse-topnav" :style="{'--cms-primary':navigation.data?.primary_color||'#6848fa','--cms-button':navigation.data?.button_color||'#6848fa'}">
  <a class="tramaverse-topnav-brand" :href="homePath" aria-label="TRAMAVERSE Home"><img :src="navigation.data?.logo || defaultLogo" alt="TRAMAVERSE" /></a>
  <button type="button" class="tramaverse-menu-toggle" :aria-expanded="menuOpen" aria-controls="tramaverse-public-menu" aria-label="Buka menu navigasi" @click="menuOpen=!menuOpen"><span :class="menuOpen?'lucide-x':'lucide-menu'" /></button>
  <div id="tramaverse-public-menu" class="tramaverse-topnav-content" :class="{'is-open':menuOpen}">
   <nav class="tramaverse-topnav-links" aria-label="Menu utama"><a v-for="(item,index) in menuItems" :key="item.key+index" :href="item.url" :aria-current="activePage===item.key?'page':undefined" @click="closeMenu">{{ item.label }}</a></nav>
   <nav v-if="loggedIn" class="tramaverse-topnav-actions" aria-label="Akses akun"><a class="tramaverse-nav-button" :href="getLmsRoute('dashboard')">Dashboard</a><button type="button" class="tramaverse-nav-button" :disabled="session.logout.loading" @click="session.logout.submit()">{{ session.logout.loading ? 'Keluar…' : 'Log Out' }}</button></nav>
   <nav v-else class="tramaverse-topnav-actions" aria-label="Akses akun"><a class="tramaverse-nav-button" :href="authLink('login')" @click.prevent="openAuth('login')">{{ navigation.data?.login_label || 'Login' }}</a><a class="tramaverse-nav-button" :href="authLink('signup')" @click.prevent="openAuth('signup')">{{ navigation.data?.signup_label || 'Sign Up' }}</a></nav>
  </div>
 </header>
 <ParticipantSignupModal v-if="authMode" :mode="authMode" @close="authMode=''" @switch-mode="authMode=$event" />
</template>
<script setup>
import { computed, ref } from 'vue'
import { createResource } from 'frappe-ui'
import { useRoute } from 'vue-router'
import { getLmsRoute } from '@/utils/basePath'
import ParticipantSignupModal from './ParticipantSignupModal.vue'
import { sessionStore } from '@/stores/session'
const props=defineProps({catalog:Boolean,overlay:Boolean,active:String})
// Logged-in participants see their own entry points instead of Login / Sign Up (except in CMS preview).
const session=sessionStore(),currentRoute=useRoute()
const loggedIn=computed(()=>session.isLoggedIn&&currentRoute.query.cmsPreview!=='1')
const activePage=computed(()=>props.active || (props.catalog?'courses':'home'))
const homePath=getLmsRoute('courses'),catalogPath=homePath+'?catalog=1'
const defaultLogo='/assets/lms/landing/catalog-header/logo.png'
const navigation=createResource({url:'lms.lms.admin_content.get_public_navigation',params:{preview:useRoute().query.cmsPreview==='1'?1:0},auto:true,cache:'public-navigation'})
const menuItems=computed(()=>navigation.data?.navigation || [{key:'home',label:'Home',url:homePath},{key:'courses',label:'Other Courses',url:catalogPath},{key:'roadmap',label:'Roadmap',url:getLmsRoute('roadmap')},{key:'articles',label:'Blog',url:getLmsRoute('news-events')}])
const authLink=mode=>mode==='login'?'/masuk':'/daftar'
const authMode=ref('')
const openAuth=mode=>{authMode.value=mode;menuOpen.value=false}
const menuOpen=ref(false),closeMenu=()=>{menuOpen.value=false}
</script>
<style scoped>.tramaverse-topnav-actions .tramaverse-nav-button{background:var(--cms-button)}.tramaverse-topnav-links a[aria-current=page]{color:var(--cms-primary)}</style>
<style scoped>
@font-face{font-family:PublicNavPoppins;src:url('/assets/lms/course-card/fonts/Poppins-SemiBold.ttf') format('truetype');font-weight:600;font-display:swap}
.tramaverse-topnav{box-sizing:border-box;position:relative;z-index:40;display:flex;align-items:center;flex:none;width:73.75%;max-width:1416px;min-height:60px;height:clamp(60px,4.167vw,80px);margin:clamp(12px,1.406vw,27px) auto 24px;padding:0 clamp(24px,4.27vw,82px);gap:clamp(24px,4vw,76px);border-radius:100px;background:#fff;box-shadow:0 4px 5px #0002;font-family:PublicNavPoppins,Arial,sans-serif}
.tramaverse-topnav-brand{display:flex;flex:none;align-items:center}.tramaverse-topnav-brand img{width:clamp(110px,8.33vw,160px);height:auto;object-fit:contain}
.tramaverse-topnav-content{display:flex;align-items:center;flex:1;min-width:0;gap:clamp(24px,4vw,76px)}.tramaverse-topnav-links{display:flex;flex:1;align-items:center;justify-content:space-between;gap:20px}.tramaverse-topnav-links a{font-size:clamp(12px,.834vw,16px);font-weight:600;white-space:nowrap;color:#24274f;transition:color .16s}.tramaverse-topnav-links a:hover,.tramaverse-topnav-links a[aria-current=page]{color:#6848fa}.tramaverse-topnav-actions{display:flex;gap:10px;flex:none}.tramaverse-nav-button{display:flex;align-items:center;justify-content:center;min-width:clamp(86px,6.927vw,133px);height:clamp(34px,2.292vw,44px);border-radius:40px;background:#6848fa;color:white;font:400 clamp(12px,.834vw,16px)/1.3 PublicNavPoppins,Arial,sans-serif;transition:background-color .16s}.tramaverse-nav-button:hover,.tramaverse-nav-button:focus-visible{background:#b9c1f8}.tramaverse-topnav a:focus-visible,.tramaverse-menu-toggle:focus-visible{outline:3px solid #27b8e5;outline-offset:4px}.tramaverse-menu-toggle{display:none}
@media(max-width:1200px){.tramaverse-topnav{width:calc(100% - 40px);padding:0 28px;gap:30px}.tramaverse-topnav-content{gap:30px}}
@media(max-width:760px){.tramaverse-topnav{height:auto;min-height:64px;padding:12px 20px;flex-wrap:wrap;border-radius:30px;gap:12px}.tramaverse-menu-toggle{display:grid;place-items:center;margin-left:auto;width:36px;height:36px;color:#24274f}.tramaverse-topnav-content{display:none;flex:0 0 100%;width:100%}.tramaverse-topnav-content.is-open{display:grid;gap:18px}.tramaverse-topnav-links{display:grid;gap:0}.tramaverse-topnav-links a{padding:12px 4px;font-size:14px}.tramaverse-topnav-actions{display:grid;grid-template-columns:1fr 1fr}.tramaverse-nav-button{font-size:14px;height:40px}}
</style>

<style scoped>
.public-nav-space{height:104px;flex:none}
.tramaverse-topnav{position:fixed;top:16px;left:50%;transform:translateX(-50%);width:calc(100% - 40px);max-width:1120px;height:64px;min-height:64px;margin:0;padding:0 30px;gap:40px;background:#fffffff2;backdrop-filter:blur(14px);border-radius:100px;z-index:50}
.tramaverse-topnav-brand img{width:132px;height:auto}.tramaverse-topnav-content{gap:32px}.tramaverse-topnav-links{justify-content:center;gap:34px}.tramaverse-topnav-links a{font-size:14px;line-height:1.4}.tramaverse-topnav-actions{gap:12px}.tramaverse-nav-button{min-width:96px;height:38px;font-size:14px}
@media(max-width:1050px) and (min-width:761px){.tramaverse-topnav{padding:0 24px;gap:24px}.tramaverse-topnav-content{gap:22px}.tramaverse-topnav-links{gap:22px}.tramaverse-topnav-links a{font-size:13px}.tramaverse-topnav-brand img{width:116px}.tramaverse-nav-button{min-width:82px;font-size:13px}}
@media(max-width:760px){.tramaverse-topnav{top:12px;height:auto;min-height:60px;padding:12px 20px;gap:12px;border-radius:28px}.tramaverse-topnav-content{gap:18px;max-height:calc(100dvh - 110px);overflow-y:auto}.tramaverse-topnav-links{display:grid;justify-content:stretch;gap:0}.tramaverse-topnav-links a{font-size:14px}.tramaverse-topnav-actions{display:grid;gap:12px}.tramaverse-nav-button{height:40px;font-size:14px}.public-nav-space{height:96px}}
</style>
<style scoped>
/* Restore the translucent menu surface without changing spacing or fixed behavior. */
.tramaverse-topnav{background:rgba(255,255,255,.65)}
</style>
