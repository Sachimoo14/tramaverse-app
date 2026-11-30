<template>
 <section class="lab-practice-launch" aria-label="Lab Practice">
  <p v-if="loading" role="status">Memuat Lab Practice…</p>
  <p v-else-if="error" role="alert">{{ error }} <button @click="load">Coba lagi</button></p>
  <template v-else-if="lab">
   <h3>Lab Practice</h3>
   <p class="launch-description">Praktikkan materi modul ini langsung di lab. Buka ruang praktik agar area kerja lebih lega; laporan dan progres tersimpan ke kursus ini.</p>
   <div class="launch-stage">
    <header><strong>{{ lab.module_title || 'Lab Practice' }}</strong><span>{{ lab.mode==='sim'?'Simulasi di browser':'Lab remote' }}</span></header>
    <div class="launch-cover"><img :src="cover" alt="Ilustrasi lingkungan lab" @error="coverFailed=true" /><b>{{ lab.os }}</b></div>
    <div class="launch-card"><h2>{{ lab.title }}</h2><p>{{ lab.intro }}</p><div class="launch-chips"><span>± {{ lab.duration_minutes }} menit</span><span>{{ lab.difficulty }}</span><span>{{ objectives.length }} langkah</span></div>
     <div class="launch-objectives"><h4>Yang akan Anda kerjakan</h4><ol><li v-for="(step,index) in objectives" :key="index"><i>{{ index+1 }}</i>{{ step }}</li></ol></div>
     <button class="launch-button" @click="open">▶ {{ started?'Lanjutkan':'Mulai' }} Lab Practice</button><small>{{ lab.mode==='sim'?'Simulasi mengikuti file dan perintah yang dibuat admin.':'Akses mesin mengikuti koneksi yang disiapkan admin.' }}</small>
    </div>
   </div>
  </template>
  <Teleport to="body"><section v-if="opened" class="lab-practice-workspace" role="dialog" aria-modal="true" :aria-label="lab.title" @keydown.esc="close"><header><div><strong>{{ lab.title }}</strong><small>{{ lab.os }} · {{ lab.mode==='sim'?'Simulasi':'Remote' }}</small></div><button ref="closeButton" @click="close">✕ Kembali ke materi</button></header><main><LessonLabTask :assignment="assignment" /><h2>Laporan praktik</h2><iframe :src="submissionUrl" title="Laporan Lab Practice" /></main></section></Teleport>
 </section>
</template>
<script setup>
import {ref,computed,onMounted,onBeforeUnmount,nextTick} from 'vue'
import {call} from 'frappe-ui'
import LessonLabTask from './LessonLabTask.vue'
import {getLmsRoute} from '@/utils/basePath'
import {useRouter} from 'vue-router'
const router=useRouter()
const props=defineProps({assignment:{type:String,required:true}})
const lab=ref(null),loading=ref(true),error=ref(''),opened=ref(false),started=ref(false),submission=ref('new'),coverFailed=ref(false),closeButton=ref(null)
let previousFocus
const cover=computed(()=>!coverFailed.value&&lab.value?.cover?lab.value.cover:'/assets/lms/lab-practice/'+(/windows/i.test(lab.value?.os)?'windows':'kali')+'.svg')
const objectives=computed(()=>lab.value?.objectives?.filter(s=>s.trim()).length?lab.value.objectives.filter(s=>s.trim()):['Buka ruang praktik lab','Pelajari berkas dan petunjuk yang disiapkan admin','Kerjakan investigasi sesuai instruksi','Kirim laporan hasil praktik'])
const submissionUrl=computed(()=>getLmsRoute(`assignment-submission/${encodeURIComponent(props.assignment)}/${encodeURIComponent(submission.value||'new')}?fromLesson=1`))
async function load(){loading.value=true;error.value='';try{lab.value=await call('lms.lms.learning_experience.get_lab',{assignment:props.assignment});if(!lab.value)error.value='Lab belum dihubungkan oleh admin.'}catch{error.value='Lab belum dapat dimuat atau tahap sebelumnya belum selesai.'}finally{loading.value=false}}
async function open(){if(lab.value?.room){router.push({name:'LabRoom',params:{assignment:props.assignment}});return}previousFocus=document.activeElement;try{submission.value=await call('lms.lms.api.get_own_assignment_submission',{assignment:props.assignment})||'new'}catch{submission.value='new'}opened.value=true;started.value=true;await nextTick();closeButton.value?.focus()}
function close(){opened.value=false;previousFocus?.focus();window.dispatchEvent(new Event('tramaverse:learning-updated'))}
onMounted(load)
onBeforeUnmount(()=>{opened.value=false})
</script>
<style scoped>
.lab-practice-launch{margin:12px 0;color:#1b1f3b;font-family:Inter,Arial,sans-serif}.lab-practice-launch>h3{font-size:14px;font-weight:750;margin:0 0 8px}.launch-description{font-size:13px;line-height:1.5;color:#606b7d;margin-bottom:10px}.launch-stage{border-radius:15px;overflow:hidden;background:#0b1026;padding-bottom:22px}.launch-stage>header{padding:14px 16px;display:flex;justify-content:space-between;gap:10px;background:#151b3b;color:white;font-size:12px}.launch-stage>header span{background:#203a43;color:#8ae7b8;border-radius:20px;padding:3px 10px;font-size:11px}.launch-cover{position:relative;aspect-ratio:3.2;overflow:hidden;background:#2948be}.launch-cover img{width:100%;height:100%;object-fit:cover}.launch-cover>b{position:absolute;top:12px;left:14px;border-radius:9px;background:#111a39;color:white;font-size:12px;padding:5px 10px}.launch-card{position:relative;margin:-26px auto 0;width:72%;padding:24px 22px 20px;background:white;border-radius:15px;text-align:center;color:#1b1f3b}.launch-card h2{font-size:21px;font-weight:750;line-height:1.3;margin-bottom:9px}.launch-card>p{font-size:13px;line-height:1.7;color:#616b7c}.launch-chips{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;margin:10px 0 14px}.launch-chips span{font-size:11px;font-weight:650;border-radius:20px;background:#eef0ff;color:#3546bb;padding:5px 8px}.launch-chips span:nth-child(2){background:#fff3dc;color:#855400}.launch-objectives{text-align:left;font-size:12px;line-height:1.6}.launch-objectives h4{font-weight:750;margin-bottom:5px}.launch-objectives ol{list-style:none;padding:0;margin:0}.launch-objectives li{display:flex;gap:8px;margin:5px 0;align-items:center}.launch-objectives i{font-style:normal;display:grid;place-items:center;border-radius:50%;width:21px;height:21px;flex:none;color:#3546bb;background:#eef0ff}.launch-button{background:#4656ff;color:white;font-weight:700;border-radius:8px;font-size:14px;padding:12px 20px;margin:18px auto 10px}.launch-button:hover{background:#3445df}.launch-card>small{display:block;font-size:11px;color:#737d90}.lab-practice-workspace{position:fixed;inset:0;background:#f5f7fc;color:#1b1f3b;z-index:11000;overflow:auto}.lab-practice-workspace>header{position:sticky;top:0;display:flex;justify-content:space-between;gap:20px;padding:16px 24px;background:#151b3b;color:white;z-index:1}.lab-practice-workspace header small{display:block;font-size:12px;margin-top:4px;color:#b7c5e7}.lab-practice-workspace header button{border:1px solid #8391bb;padding:8px;border-radius:8px;font-size:13px}.lab-practice-workspace>main{max-width:1200px;margin:auto;padding:24px}.lab-practice-workspace h2{font-size:18px;font-weight:700;margin:24px 0 12px}.lab-practice-workspace iframe{width:100%;height:570px;border:1px solid #dbe1ef;border-radius:12px;background:white}:global(html[data-theme=dark] .launch-card){background:#192138;color:#e1e6f3}:global(html[data-theme=dark] .launch-card>p),:global(html[data-theme=dark] .launch-card>small){color:#afb9cf}@media(max-width:600px){.launch-card{width:92%;padding:20px 14px}.launch-cover{aspect-ratio:2.5}.launch-stage>header{flex-wrap:wrap}.lab-practice-workspace>main{padding:12px}}
</style>
