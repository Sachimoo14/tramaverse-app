<template>
 <HomeTopNav overlay />
	<iframe
		ref="frame"
		:src="landingSource"
		title="TRAMAVERSE — Home"
		class="public-landing-frame"
		:style="{ height: `${height}px` }"
		@load="sync"
	/>
	<ParticipantSignupModal v-if="showAuth" :mode="authMode" :redirect-to="String(route.query['redirect-to'] || '')" @close="closeAuth" @switch-mode="switchAuth" />
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { getLmsRoute } from '@/utils/basePath'
import { useRoute, useRouter } from 'vue-router'
import ParticipantSignupModal from './ParticipantSignupModal.vue'
import HomeTopNav from './HomeTopNav.vue'

const props = defineProps({ courses: { type: Array, default: () => [] } })
// Landing HTML is served as a static asset with a long browser cache lifetime.
// Refresh the document on each visit; its versioned styles/scripts stay cached.
const landingSource = `/assets/lms/landing/index.html?externalNav=1&v=20261119-cms&cmsPreview=${new URLSearchParams(location.search).get('cmsPreview')==='1'?'1':'0'}&visit=${Date.now()}`
const frame = ref(null)
const route = useRoute()
const router = useRouter()
onMounted(async()=>{
 try{
  const cms=await import(/* @vite-ignore */ new URL('/assets/lms/cms/public.js?v=3',location.origin).href)
  const preview=route.query.cmsPreview==='1'
  const [page,global]=await Promise.all([cms.getPage('home',preview),cms.getPage('global',preview)])
  cms.applySeo({seo:{...cms.fields(global,'seo'),...Object.fromEntries(Object.entries(page.seo||{}).filter(([,v])=>v!==''))}})
 }catch{}
})
const authMode = ref(route.query.login === '1' ? 'login' : 'signup')
const showAuth = ref(route.query.signup === '1' || route.query.login === '1')
const closeAuth = () => {
	showAuth.value = false
	if (route.query.signup || route.query.login) {
		const query = { ...route.query }
		delete query.signup
		delete query.login
		router.replace({ query })
	}
	frame.value?.contentWindow?.postMessage({ type: 'tramaverse:auth-closed', mode: authMode.value }, window.location.origin)
}
const switchAuth = (mode) => {
	authMode.value = mode
	showAuth.value = true
	if (route.query.signup || route.query.login) {
		const query = { ...route.query }
		delete query.signup
		delete query.login
		query[mode] = '1'
		router.replace({ query })
	}
}
let scroller
const height = ref(11017 * window.innerWidth / 1920)
const sync = () => {
	frame.value?.contentWindow?.postMessage({
	type: 'tramaverse:courses',
	courses: JSON.parse(JSON.stringify(props.courses)),
	base: getLmsRoute('courses'),
}, window.location.origin)
	publishViewport()
	if (['#benefits', '#features', '#community'].includes(route.hash)) {
		frame.value?.contentDocument?.querySelector(`a[href="${route.hash}"]`)?.click()
	}
}
const publishViewport = () => {
	if (!frame.value || !scroller) return
	const top = Math.max(0, scroller.getBoundingClientRect().top - frame.value.getBoundingClientRect().top)
	frame.value.contentWindow?.postMessage({ type: 'tramaverse:viewport', top, bottom: top + scroller.clientHeight }, window.location.origin)
}
const receive = (event) => {
	if (event.origin !== window.location.origin || event.source !== frame.value?.contentWindow) return
	if (event.data?.type === 'tramaverse:signup') switchAuth('signup')
	if (event.data?.type === 'tramaverse:login') switchAuth('login')
	if (event.data?.type === 'tramaverse:height' && Number.isFinite(event.data.height)) {
		height.value = Math.max(1, Math.min(event.data.height, 20000))
		requestAnimationFrame(publishViewport)
	}
	if (event.data?.type === 'tramaverse:scroll' && Number.isFinite(event.data.top)) {
		const scroller = frame.value.closest('.techverse-main, #scrollContainer')
		if (!scroller) return
		const top = Math.max(0, Math.min(event.data.top, height.value))
		scroller.scrollTo({ top: frame.value.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop + top, behavior: 'smooth' })
	}
}
watch(() => props.courses, sync, { deep: true })
watch(() => [route.query.signup, route.query.login], ([signup, login]) => {
	if (signup === '1' || login === '1') { authMode.value = login === '1' ? 'login' : 'signup'; showAuth.value = true }
})
onMounted(() => {
	window.addEventListener('message', receive)
	scroller = frame.value.closest('.techverse-main, #scrollContainer')
	scroller?.addEventListener('scroll', publishViewport, { passive: true })
	window.addEventListener('resize', publishViewport)
})
onBeforeUnmount(() => {
	window.removeEventListener('message', receive)
	scroller?.removeEventListener('scroll', publishViewport)
	window.removeEventListener('resize', publishViewport)
})
</script>

<style scoped>
.public-landing-frame {
	display: block;
	width: 100%;
	margin: 0 auto;
	align-self: center;
	border-radius: 0;
	flex: none;
	border: 0;
	background: white;
}
@media (max-width: 640px) {
	.public-landing-frame { width: 100%; margin: 0; border-radius: 0; }
}
</style>
