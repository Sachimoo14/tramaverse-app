<template>
 <section class="dashboard-profile" aria-label="Profil peserta">
  <router-link :to="profile" class="avatar" aria-label="Profil saya"><img v-if="person.user_image" :src="person.user_image" alt="" /><img v-else :src="defaultAvatar" alt="" class="mascot" /></router-link>
  <strong>{{ person.full_name || 'Peserta' }}</strong><small>{{ person.email || person.name }}</small>
  <div class="profile-actions"><router-link :to="{name:'ParticipantSettings'}" aria-label="Pengaturan"><Settings :size="16" /></router-link><router-link :to="profile" aria-label="Profil saya"><UserRound :size="16" /></router-link><button @click="toggleTheme" :aria-label="theme==='dark'?'Gunakan mode terang':'Gunakan mode gelap'" :title="theme==='dark'?'Mode terang':'Mode gelap'"><Sun v-if="theme==='dark'" :size="16" /><Moon v-else :size="16" /></button><button :disabled="session.logout.loading" @click="session.logout.submit()" aria-label="Keluar"><LogOut :size="16" /></button></div>
  <router-link :to="{name:'ParticipantProfileEdit'}" class="profile-completion"><span>Lengkapi profil <b>{{ completeness }}%</b></span><progress :value="completeness" max="100" /></router-link>
 </section>
</template>
<script setup>
import {computed} from 'vue'
import {toggleTheme,theme} from '@/utils/theme'
import {Settings,UserRound,LogOut,Moon,Sun} from 'lucide-vue-next'
import {usersStore} from '@/stores/user'
import {sessionStore} from '@/stores/session'
import {defaultAvatar,profileCompleteness} from '@/utils/profile'
const {userResource}=usersStore(),session=sessionStore()
const person=computed(()=>userResource.data||{})
const profile={name:'ParticipantProfile'}

const completeness=computed(()=>profileCompleteness(person.value))
</script>
<style scoped>
.dashboard-profile{margin:4px 12px 0;padding:12px 10px 10px;border:1px solid #dce3f7;border-radius:15px;text-align:center;background:#ffffffaa;color:#1d2342}.avatar{display:grid;place-items:center;width:68px;height:68px;border:3px solid white;outline:2px solid #c4cfff;border-radius:50%;background:linear-gradient(140deg,#3e63ff,#5a49ff 55%,#7c3df2);color:#fff;font-size:22px;font-weight:750;margin:0 auto 10px;overflow:hidden}.avatar img{width:100%;height:100%;object-fit:cover}.avatar .mascot{object-position:50% 20%;transform:scale(1.18) translateY(6%)}.dashboard-profile>strong{display:block;font-size:14px}.dashboard-profile>small{display:block;font-size:11px;color:#6a7287;margin-top:4px;overflow-wrap:anywhere}.profile-actions{display:flex;justify-content:center;gap:6px;margin:10px 0}.profile-actions a,.profile-actions button{display:grid;place-items:center;width:32px;height:32px;border:1px solid #dae0fa;border-radius:9px;color:#5356ff;background:#fff}.profile-actions button{color:#e95d66}.profile-actions a:hover,.profile-actions button:hover{background:#eceeff}.profile-completion{display:block;text-align:left;border:1px solid #e2e7f5;padding:8px;border-radius:10px;background:#fff;font-size:11px;color:#67728a}.profile-completion span{display:flex;justify-content:space-between}.profile-completion b{color:#515aff}progress{appearance:none;display:block;width:100%;height:5px;border:0;border-radius:10px;overflow:hidden;margin-top:5px;background:#e7ebff}progress::-webkit-progress-bar{background:#e7ebff}progress::-webkit-progress-value{background:#555aff}
</style>
<style scoped>
.dashboard-profile{padding:8px 10px;margin-top:0}.avatar{width:46px;height:46px;font-size:18px;margin-bottom:7px}.profile-actions{margin:7px 0}.profile-actions a,.profile-actions button{width:28px;height:28px}.profile-completion{padding:6px 8px}
</style>
<style scoped>
.profile-actions button:not([aria-label="Keluar"]){color:#5356ff}
</style>
