<template>
 <div class="support-ui support-composer" :class="{compact}">
  <div v-if="compact" class="inline-support-heading"><div><h3>Tanya admin tentang lesson ini</h3><p>Hanya Anda dan admin yang melihat. Lokasi lesson terisi otomatis.</p></div></div>
  <h3 v-else>Apa yang ingin Anda sampaikan?</h3>
  <div class="support-type-picker" :class="{compact}"><button v-for="type in types" :key="type.key" type="button" :class="{selected:kind===type.key}" :style="{'--kind':type.color,'--tint':type.tint}" :aria-pressed="kind===type.key" @click="kind=type.key"><component :is="icons[type.key]" :size="compact?15:21"/><strong>{{ compact?({material:'Tanya materi',error:'Laporkan error',feedback:'Beri masukan'}[type.key]):type.label }}</strong><span v-if="!compact">{{ type.description }}</span></button></div>
  <form class="support-form" @submit.prevent="submit">
   <div v-if="ctx?.lesson" class="support-context-tags"><span>{{ ctx.module_title }}</span><span>{{ ctx.lesson_title }}</span></div>
   <label v-if="!compact">Judul<input v-model="title" required maxlength="140" :placeholder="placeholders[kind]"/></label>
   <label v-if="!compact&&kind==='material'">Materi yang ditanyakan<select v-model="chosenLesson" required><option value="" disabled>Pilih kelas dan materi</option><option v-for="item in materials" :key="item.name" :value="item.name">{{ item.label }}</option></select></label>
   <div v-if="kind==='error'" class="support-field-row"><label>Bagian yang bermasalah<select v-model="area"><option v-for="item in ['Mesin lab','Video','Kuis','Materi','Pembayaran','Sertifikat','Akun','Lainnya']" :key="item">{{ item }}</option></select></label><label>Kapan terjadi<input v-model="happenedAt" type="datetime-local"/></label></div>
   <p v-if="kind==='error'" class="support-device"><Monitor :size="14"/> {{ device }} · terdeteksi otomatis</p>
   <div v-if="kind==='feedback'" class="support-field-row"><label>Masukan tentang<select v-model="feedbackArea"><option v-for="item in ['Materi atau video','Kuis dan latihan','Lab Practice','Fitur platform','Tampilan','Lainnya']" :key="item">{{ item }}</option></select></label><fieldset class="support-rating"><legend>Kepuasan Anda (opsional)</legend><button v-for="n in 5" :key="n" type="button" :class="{rated:rating>=n}" :aria-pressed="rating===n" @click="rating=rating===n?0:n">{{ n }}</button></fieldset></div>
   <label>{{ compact?'': 'Ceritakan detailnya' }}<textarea v-model="detail" required maxlength="6000" :rows="compact?3:6" :placeholder="details[kind]"/></label>
   <div class="support-attachment"><Image :size="18"/><span>{{ compact?'Lampiran PNG, JPG, PDF · maksimal 5 MB':'Lampirkan screenshot atau berkas · PNG, JPG, PDF, maksimal 5 MB' }}</span><label class="support-outline file-choice">Pilih berkas<input type="file" multiple accept="image/png,image/jpeg,application/pdf" @change="chooseFiles"/></label></div>
   <ul v-if="files.length" class="support-file-list"><li v-for="(file,i) in files" :key="i">{{ file.name }} <button type="button" :aria-label="`Hapus ${file.name}`" @click="files.splice(i,1)">×</button></li></ul>
   <p v-if="error" class="support-error" role="alert">{{ error }}</p>
   <p v-if="success" class="support-success" role="status">Pertanyaan terkirim. <router-link :to="{name:'Discussions',query:{thread:success}}">Lihat percakapan →</router-link></p>
   <footer><small>Hanya Anda dan admin yang dapat melihat percakapan ini.</small><button v-if="!compact" class="support-outline" type="button" @click="$emit('cancel')">Batal</button><button class="support-primary" :disabled="busy||!detail.trim()||(!compact&&!title.trim())">{{ busy?'Mengirim…':compact?'Kirim':'Kirim ke admin' }}</button></footer>
  </form>
 </div>
</template>
<script setup>
import {ref,watch,computed,onMounted} from 'vue'
import {BookOpen,TriangleAlert,MessageSquare,Image,Monitor} from 'lucide-vue-next'
import {types,supportCall,uploadAttachments,errorText} from '@/utils/supportDiscussions'
import '@/support-discussions.css'
const props=defineProps({compact:Boolean,lesson:{type:String,default:''},initialKind:{type:String,default:'material'}})
const emit=defineEmits(['sent','cancel','kind'])
const kind=ref(props.initialKind),title=ref(''),detail=ref(''),area=ref('Mesin lab'),feedbackArea=ref('Materi atau video'),rating=ref(0),happenedAt=ref(''),files=ref([]),busy=ref(false),error=ref(''),success=ref(''),materials=ref([]),chosenLesson=ref(props.lesson),ctx=ref(null)
const icons={material:BookOpen,error:TriangleAlert,feedback:MessageSquare}
const placeholders={material:'Contoh: Kapan jaringan perlu dipecah menjadi /26?',error:'Contoh: Mesin lab berhenti di 80% saat dinyalakan',feedback:'Contoh: Suara video Modul 3 terlalu kecil'}
const details={material:'Bagian mana yang membingungkan? Sebutkan juga yang sudah Anda pahami. Sebutkan menit video bila ada.',error:'Apa yang Anda lakukan, apa yang terjadi, dan apa yang Anda harapkan? Tempel pesan error bila ada.',feedback:'Apa yang perlu diperbaiki dan saran Anda. Sertakan lokasi materinya bila ada.'}
const device=computed(()=>{const ua=navigator.userAgent;const browser=ua.match(/(Edg|Chrome|Firefox|Version)\/([\d.]+)/);const os=/Windows/.test(ua)?'Windows':/Android/.test(ua)?'Android':/iPhone|iPad/.test(ua)?'iOS':/Mac OS/.test(ua)?'macOS':'Linux';return `${browser?browser[1].replace('Edg','Edge')+' '+browser[2]:navigator.userAgent.slice(0,120)} · ${os}`})
watch(kind,value=>emit('kind',value),{immediate:true})
watch(chosenLesson,async value=>{try{ctx.value=value?await supportCall('lesson_context',{lesson:value}):null}catch(e){ctx.value=null;error.value=errorText(e)}},{immediate:true})
onMounted(async()=>{if(!props.compact){try{materials.value=await supportCall('materials')}catch(e){error.value=errorText(e)}}})
function chooseFiles(event){const incoming=[...event.target.files];if(files.value.length+incoming.length>5){error.value='Maksimal 5 lampiran.';return}files.value.push(...incoming);event.target.value=''}
async function submit(){
 if(busy.value)return;busy.value=true;error.value='';success.value=''
 try{const uploaded=await uploadAttachments(files.value);const result=await supportCall('create',{kind:kind.value,title:props.compact?detail.value.trim().split('\n')[0].slice(0,140):title.value,detail:detail.value,lesson:chosenLesson.value||null,area:kind.value==='feedback'?feedbackArea.value:area.value,happened_at:happenedAt.value,rating:rating.value||null,device:kind.value==='error'?device.value:'',files:uploaded});success.value=result.name;detail.value='';files.value=[];emit('sent',result.name)}catch(e){error.value=errorText(e)}finally{busy.value=false}
}
</script>
