<template><header class="learner-header"><div><button data-notifications-trigger :aria-expanded="panelVisible" @click="toggleNotifications" aria-label="Notifikasi" class="notification-trigger"><Bell :size="16" /> <span>Notifikasi</span><b v-if="count">{{ count>99?'99+':count }}</b></button></div></header></template>
<script setup>
import {computed} from 'vue'
import {createResource} from 'frappe-ui'
import {Bell} from 'lucide-vue-next'
import {toggleNotifications,panelVisible} from '@/stores/notifications'
const unread=createResource({url:'frappe.client.get_count',cache:'Unread Notifications Count',params:{doctype:'Notification Log',filters:{for_user:window.session_user,read:0}},auto:Boolean(window.session_user&&window.session_user!=='Guest')})
const count=computed(()=>Number(unread.data)||0)
</script>
<style scoped>
.learner-header{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:10px 24px;min-height:59px;box-sizing:border-box;border-bottom:1px solid #e8eaf5;background:#f6f7fc;position:sticky;top:0;z-index:30;color:#24305c;font-size:13px}.learner-header div{display:flex;align-items:center;gap:20px}.learner-header button{display:flex;align-items:center;gap:8px;background:#f0f2fa;padding:9px 12px;border-radius:10px}.learner-header button:hover{background:#e9e8ff}.learner-header .notification-trigger{background:#fff;border:1px solid #e3e7f4;border-radius:9px}.notification-trigger[aria-expanded=true]{border-color:#4957ff;background:#eff0ff}.notification-trigger b{display:grid;place-items:center;background:#eb3348;color:#fff;border-radius:20px;min-width:18px;height:18px;padding:0 4px;font-size:11px}:global([data-theme=dark] .learner-header){background:#101525;color:#e2e7f5;border-color:#2c3758}:global([data-theme=dark] .learner-header button){background:#192138;color:#dce3f5;border-color:#303b5c}
@media(max-width:600px){.learner-header{padding:10px 14px}}
</style>
<style scoped>
.learner-header{justify-content:flex-end}
</style>
