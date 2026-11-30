<template>
 <Teleport to="body">
  <div v-if="panelVisible && expanded" class="notification-backdrop" @click.self="closeNotifications" />
  <section v-if="panelVisible" ref="panelRef" class="notification-popup" :class="{expanded}" role="dialog" aria-label="Notifikasi" @keydown.esc="closeNotifications" tabindex="-1">
   <header><h2>{{ expanded?'Semua notifikasi':'Notifikasi' }}</h2><button v-if="unreadCount" :disabled="markAllAsRead.loading" @click="readAll">Tandai semua dibaca</button><button v-if="expanded" class="close-button" @click="closeNotifications" aria-label="Tutup notifikasi">×</button></header>
   <nav aria-label="Filter notifikasi"><button :class="{active:!unreadOnly}" @click="unreadOnly=false">Semua</button><button :class="{active:unreadOnly}" @click="unreadOnly=true">Belum dibaca ({{ unreadCount }})</button></nav>
   <div class="notification-scroll">
    <p v-if="notifications.list.loading" class="notification-message" role="status">Memuat notifikasi…</p>
    <p v-else-if="notifications.list.error" class="notification-message" role="alert">Notifikasi belum dapat dimuat. <button @click="notifications.reload()">Coba lagi</button></p>
    <template v-else><article v-for="n in filtered" :key="n.name" class="notification-row" :class="{unread:!n.read}"><button class="notification-select" @click="onSelect(n)"><span class="notification-icon" :class="kind(n).key"><component :is="kind(n).icon" :size="16" /></span><span class="notification-copy"><strong>{{ plain(n.subject) }}</strong><span><b class="notification-chip" :class="kind(n).key">{{ kind(n).label }}</b><small>{{ dayjs(n.creation).fromNow() }}</small></span><span v-if="expanded && n.email_content" class="notification-description">{{ plain(n.email_content) }}</span></span><i v-if="!n.read" class="unread-dot" :class="kind(n).key" /></button><div v-if="selected===n.name && n.email_content" class="notification-detail" v-html="sanitizeHTML(n.email_content)" /></article><p v-if="!filtered.length" class="notification-message">{{ unreadOnly?'Semua notifikasi sudah dibaca.':'Belum ada notifikasi.' }}</p></template>
   </div>
   <footer><button v-if="!expanded" @click="viewAll">Lihat semua notifikasi →</button><template v-else><button v-if="hasMore" :disabled="more.loading" @click="loadMore">{{ more.loading?'Memuat…':'Muat notifikasi berikutnya' }}</button><p v-if="more.error" role="alert">Notifikasi berikutnya belum dapat dimuat. Coba lagi.</p><button @click="expanded=false">Kembali ke ringkasan</button></template></footer>
  </section>
 </Teleport>
</template>
<script setup>
import {computed,inject,ref,watch,nextTick,onMounted,onBeforeUnmount} from 'vue'
import {createResource,getCachedResource} from 'frappe-ui'
import {useRouter} from 'vue-router'
import {onClickOutside} from '@vueuse/core'
import {notificationKind} from '@/utils/notificationCategories'
import {sanitizeHTML} from '@/utils'
import {getLmsBasePath} from '@/utils/basePath'
import {panelVisible,closeNotifications,notifications,markAsRead,markAllAsRead} from '@/stores/notifications'
const dayjs=inject('$dayjs'),router=useRouter(),panelRef=ref(null),expanded=ref(false),unreadOnly=ref(false),selected=ref(null)
const extra=ref([]),hasMore=ref(false)
const allRows=computed(()=>[...new Map([...(notifications.data||[]),...extra.value].map(n=>[n.name,n])).values()])
const unreadCount=computed(()=>getCachedResource('Unread Notifications Count')?.data ?? allRows.value.filter(n=>!n.read).length)
const filtered=computed(()=>allRows.value.filter(n=>!unreadOnly.value||!n.read))
const more=createResource({url:'lms.lms.api.get_notifications'})
const loadMore=async()=>{const rows=await more.fetch({start:allRows.value.length,limit:50});extra.value.push(...(rows||[]));hasMore.value=rows?.length===50}
watch(()=>notifications.data,rows=>{if(!extra.value.length)hasMore.value=rows?.length===50})
const plain=value=>new DOMParser().parseFromString(value||'','text/html').body.textContent||''
const kind=n=>{const value=notificationKind(n.category);return {...value,key:value.key.toLowerCase(),label:value.key}}
onClickOutside(panelRef,()=>closeNotifications(),{ignore:['[data-notifications-trigger]']})
const escape=e=>{if(e.key==='Escape')closeNotifications()}
onMounted(()=>document.addEventListener('keydown',escape));onBeforeUnmount(()=>document.removeEventListener('keydown',escape))
watch(panelVisible,async open=>{if(open){expanded.value=false;unreadOnly.value=false;selected.value=null;extra.value=[];await notifications.reload();await nextTick();panelRef.value?.focus()}else{document.querySelector('[data-notifications-trigger]')?.focus()}})
const readAll=async()=>{await markAllAsRead.submit();allRows.value.forEach(n=>{n.read=1})}
const viewAll=()=>{closeNotifications();router.push({name:'ParticipantNotifications'})}
const onSelect=n=>{if(!n.read)markAsRead.submit({name:n.name}).then(()=>{n.read=1});if(n.link){navigateToPage(n);closeNotifications()}else selected.value=selected.value===n.name?null:n.name}
const navigateToPage = (log) => {
	if (!log.link) return
	const destination = new URL(log.link, window.location.origin)
	if (destination.pathname.endsWith('/sertifikat')) {
		router.push({ name: 'ParticipantCertificates', query: Object.fromEntries(destination.searchParams) })
		return
	}
	const base = `/${getLmsBasePath()}`
	if (destination.origin===window.location.origin && destination.pathname.startsWith(base+'/')) {
		router.push(destination.pathname.slice(base.length)+destination.search+destination.hash)
		return
	}
	let link = log.link.split('/')
	if (link[2] == 'courses') {
		router.push({ name: 'CourseDetail', params: { courseName: link[3] } })
	} else if (link.includes('batches')) {
		router.push({ name: 'BatchDetail', params: { batchName: link.pop() } })
	} else if (link.includes('assignment-submission')) {
		router.push({
			name: 'AssignmentSubmission',
			params: { submissionName: link[4], assignmentID: link[3] },
		})
	}
}

</script>
<style scoped>
.notification-popup{position:fixed;top:58px;right:28px;width:342px;max-width:calc(100vw - 24px);z-index:70;border:1px solid #dfe5f5;border-radius:15px;background:#fff;color:#1b2142;box-shadow:0 16px 40px #18274726;overflow:hidden;font-family:inherit;outline:none}.notification-popup header{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 14px 8px}.notification-popup h2{font-size:14px;font-weight:750;margin:0}.notification-popup header button{font-size:11px;color:#4857ff}.notification-popup nav{display:flex;gap:6px;padding:0 14px 8px}.notification-popup nav button{border:1px solid #d8dff5;border-radius:20px;padding:6px 12px;font-size:12px}.notification-popup nav .active{background:#4856ff;color:#fff;border-color:#4856ff}.notification-scroll{max-height:min(330px,calc(100dvh - 210px));overflow:auto;overscroll-behavior:contain}.notification-row{border-top:1px solid #edf0f8}.notification-row.unread{background:#f6f8ff}.notification-select{display:flex;align-items:flex-start;gap:10px;width:100%;text-align:left;padding:11px 14px}.notification-select:hover{background:#edefFF}.notification-icon{display:grid;place-items:center;width:31px;height:31px;flex:none;border-radius:10px}.notification-copy{flex:1;min-width:0}.notification-copy strong{display:block;font-size:12px;line-height:1.45;font-weight:650;overflow-wrap:anywhere}.notification-copy>span{display:flex;align-items:center;gap:6px;margin-top:3px}.notification-copy small{font-size:11px;color:#778096}.notification-chip{border-radius:12px;padding:2px 8px;font-size:10px;line-height:1.2}.info{color:#3478ff;background:#eaf2ff}.learning{color:#8751ff;background:#f2ebff}.promotion{color:#f66b00;background:#fff0e6}.success{color:#16975b;background:#e6f7ee}.unread-dot{margin-top:8px;flex:none;width:7px;height:7px;border-radius:50%;background:currentColor}.notification-detail{font-size:13px;line-height:1.6;padding:0 14px 14px;overflow-wrap:anywhere}.notification-message{padding:26px 18px;text-align:center;color:#758095;font-size:13px}.notification-popup footer{background:#f6f8ff;border-top:1px solid #edf0f8;padding:12px;text-align:center}.notification-popup footer button{font-size:12px;color:#4857ff;font-weight:700}.notification-backdrop{position:fixed;inset:0;background:#111a3e55;z-index:69}.notification-popup.expanded{top:8vh;right:50%;transform:translateX(50%);width:680px}.expanded .notification-scroll{max-height:65vh}.expanded .notification-description{font-size:12px;line-height:1.6;color:#657086}.close-button{font-size:24px!important}.notification-select:focus-visible,.notification-popup button:focus-visible{outline:2px solid #535dff;outline-offset:-2px}
:global([data-theme=dark] .notification-popup){background:#192138;color:#e5e9f5;border-color:#303c60}:global([data-theme=dark] .notification-row.unread),:global([data-theme=dark] .notification-popup footer){background:#202b45}:global([data-theme=dark] .notification-select:hover){background:#2d3757}:global([data-theme=dark] .notification-row){border-color:#303c60}
@media(max-width:600px){.notification-popup{right:12px;top:55px}.notification-popup.expanded{right:12px;transform:none;top:65px;width:calc(100vw - 24px)}}
</style>
<style scoped>
.reminder{color:#d58a00;background:#fff5de}.security{color:#e92c3e;background:#ffedef}
</style>
