<template>
  <aside class="learning-lesson-sidebar">
    <section class="learning-progress"><h2>Progres Kamu</h2><img :src="'/assets/lms/course-overview/mascots/study-6.png'" alt="Trami membaca materi" /><p>{{ completedItems }} / {{ totalItems }} item selesai · <strong>{{ percentage }}%</strong></p><progress :value="percentage" max="100" aria-label="Progres kelas" /></section>
    <section class="learning-outline">
      <h2>Course</h2><p>Modul {{ chapterNumber }}: {{ currentChapter?.title || courseTitle }} · {{ chapterDone(currentChapter) }}/{{ chapterTotal(currentChapter) }}</p>
      <progress :value="chapterPercentage" max="100" aria-label="Progres modul" />
      <div class="outline-legend"><span><FileText/>Materi</span><span><Terminal/>Lab Task</span><span><CircleHelp/>Quiz</span></div>
      <div class="outline-filters" aria-label="Filter materi"><button v-for="option in filters" :key="option.value" :class="{on:filter===option.value}" :aria-pressed="filter===option.value" @click="filter=option.value">{{ option.label }}</button></div>
      <p v-if="outline.loading" role="status">Memuat materi...</p>
      <div v-else-if="outline.error" role="alert">Materi belum dapat dimuat. <button @click="outline.reload()">Coba lagi</button></div>
      <div v-else class="outline-modules">
        <router-link class="module-information" :to="{name:'CourseDetail',params:{courseName}}"><span class="info-tick"><Check/></span>INFORMASI MODULE</router-link>
        <section v-for="chapter in visibleChapters" :key="chapter.name" class="outline-module">
          <button class="module-toggle" :aria-expanded="Boolean(expanded[chapter.idx])" :aria-controls="'module-lessons-'+chapter.idx" @click="toggleChapter(chapter)"><span>Modul {{ chapter.idx }}: {{ chapter.title }}<small v-if="chapter.sequence_locked" class="module-lock-message">Terkunci - selesaikan modul sebelumnya</small><small v-else>{{ chapterDone(chapter) }}/{{ chapterTotal(chapter) }} selesai</small></span><ChevronDown :class="{closed:!expanded[chapter.idx]}"/></button>
          <div v-show="expanded[chapter.idx]" :id="'module-lessons-'+chapter.idx" class="chapter-lesson-list">
            <component :is="item.locked ? 'div' : RouterLink" v-for="item in items(chapter).filter(matches)" :key="item.key" :to="item.locked ? undefined : destination(item.lesson,item)" class="outline-step" :class="{selected:isSelected(item),complete:item.complete,locked:item.locked,'activity-step':item.kind==='task'||item.kind==='lab'}" :aria-disabled="item.locked || undefined" :title="item.locked ? 'Selesaikan tahap sebelumnya terlebih dahulu' : undefined">
              <span class="kind-icon" :class="item.kind"><component :is="icons[item.kind]"/></span><span class="outline-item-title">{{ stepTitle(item) }}<small v-if="!item.complete && item.status==='Not Graded'">Menunggu penilaian</small></span>
              <span v-if="isSelected(item)&&!item.locked" class="item-playing" aria-label="Sedang dipelajari"><Play/></span><span v-else-if="item.complete" class="item-done" aria-label="Selesai"><Check/></span><span v-else-if="item.locked" class="item-lock" aria-label="Terkunci"><LockKeyhole/></span><span v-else class="item-unread" aria-label="Belum selesai"/>
            </component>
            <router-link v-if="chapter.is_scorm_package && !chapter.sequence_locked" :to="{name:'SCORMChapter',params:{courseName,chapterName:chapter.name}}">{{ chapter.title }}</router-link>
          </div>
        </section>
        <p v-if="!visibleChapters.length" class="module-empty">Tidak ada item yang sesuai filter.</p>
      </div>
    </section>
  </aside>
</template>
<script setup>
import {computed,watch,ref} from 'vue'
import {createResource} from 'frappe-ui'
import {FileText,Pencil,Terminal,CircleHelp,Check,ChevronDown,Play,LockKeyhole} from 'lucide-vue-next'
import {RouterLink,useRoute} from 'vue-router'
const route=useRoute()
const props=defineProps({courseName:String,courseTitle:String,chapterNumber:String,lessonNumber:String,progress:Number,withProgress:Boolean,completedLesson:String,readLesson:String,summary:Object,prev:String,next:String,refreshKey:Number})
defineEmits(['navigate'])
const icons={material:FileText,quiz:CircleHelp,task:Pencil,lab:Terminal}
const filter=ref('all'),filters=[{value:'all',label:'Semua'},{value:'unfinished',label:'Belum selesai'},{value:'activities',label:'Tugas & quiz'}]
const outline=createResource({url:'lms.lms.utils.get_course_outline',makeParams:()=>({course:props.courseName,progress:props.withProgress})})
watch(()=>props.courseName,()=>{filter.value='all';outline.fetch()},{immediate:true})
watch(()=>[props.completedLesson,props.progress,props.refreshKey],()=>outline.reload())
const currentChapter=computed(()=>(outline.data||[]).find(c=>String(c.idx)===String(props.chapterNumber)))
const expanded=ref({})
watch(()=>[props.courseName,props.chapterNumber],([course,chapter],previous=[])=>{expanded.value={...(course===previous[0]?expanded.value:{}),[chapter]:true}},{immediate:true})
function toggleChapter(chapter){expanded.value={...expanded.value,[chapter.idx]:!expanded.value[chapter.idx]}}
watch(()=>props.readLesson,name=>{if(name)for(const chapter of outline.data||[])for(const lesson of chapter.lessons||[])if(lesson.name===name)lesson.is_read=true})
function isRead(lesson){return Boolean(lesson.is_read||lesson.is_complete||lesson.name===props.completedLesson||lesson.name===props.readLesson)}
// Mini Tasks have no own row, so their lesson row stays selected while one is open.
function isSelected(item){if(item.lesson.number!==`${props.chapterNumber}-${props.lessonNumber}`)return false;const act=route.query.activity,labAct=Boolean(act)&&(outline.data||[]).some(c=>(c.learning_steps||[]).some(s=>s.kind==='lab'&&s.block_id===act));if(item.kind==='lab')return labAct&&item.block_id===act;return !labAct&&(item.kind==='material'||item.kind==='quiz')}
// Mini Tasks live inside their lesson: no separate row; the lesson is complete only when its Mini Tasks are.
function items(chapter){const steps=chapter?.learning_steps||[];const tasksDone=lesson=>steps.filter(s=>s.kind==='task'&&s.lesson===lesson).every(s=>s.complete);return steps.filter(step=>step.kind!=='task').map(step=>{const complete=step.kind==='material'?step.complete&&tasksDone(step.lesson):step.complete;return {...step,complete,key:step.kind+'-'+step.reference,lesson:(chapter.lessons||[]).find(l=>l.name===step.lesson),is_complete:complete}}).filter(item=>item.lesson)}
function stepTitle(item){if(item.kind==='material'||item.kind==='quiz')return item.number.replace('-','.')+' '+item.lesson_title;const label=item.kind==='lab'?'Lab Task':'Mini Task';const rest=item.title.replace(/^(Mini Task|Lab Task)\s*[-:·]?\s*/i,'').replace(/^Modul\s+\d+\s*:\s*/i,'').trim();return label+' · '+(rest||item.lesson_title||'Tugas')}
function matches(item){return filter.value==='all'||filter.value==='unfinished'&&!item.complete||filter.value==='activities'&&item.kind!=='material'}
function materialItems(chapter){return items(chapter).filter(i=>i.primary&&matches(i))}
function chapterActivities(chapter){return items(chapter).filter(i=>!i.primary&&matches(i))}
function chapterTotal(chapter){return items(chapter).length}
function chapterDone(chapter){return items(chapter).filter(i=>i.complete).length}
const allItems=computed(()=>(outline.data||[]).flatMap(items))
const totalItems=computed(()=>allItems.value.length)
const completedItems=computed(()=>allItems.value.filter(i=>i.complete).length)
const percentage=computed(()=>totalItems.value?Math.round(completedItems.value/totalItems.value*100):0)
const chapterPercentage=computed(()=>chapterTotal(currentChapter.value)?Math.round(chapterDone(currentChapter.value)/chapterTotal(currentChapter.value)*100):0)
const visibleChapters=computed(()=>(outline.data||[]).filter(c=>filter.value==='all'||items(c).some(matches)))
function destination(lesson,activity){const [chapterNumber,lessonNumber]=lesson.number.split('-');return {name:'Lesson',params:{courseName:props.courseName,chapterNumber,lessonNumber},...(activity?.block_id?{query:{activity:activity.block_id}}:{})}}
</script>
<style scoped>
.learning-lesson-sidebar{display:flex;flex-direction:column;gap:12px;min-width:0;color:#1b1f3b;font-family:Arial,sans-serif}.learning-progress,.learning-outline{border:1px solid #e6e9f2;border-radius:16px;padding:14px;background:#fff;min-width:0}.learning-progress h2,.learning-outline h2{font-size:14px;font-weight:700;line-height:20px;margin:0 0 8px}.learning-progress img{display:block;width:100%;height:126px;object-fit:contain;margin:0 0 8px}.learning-progress p,.learning-outline>p{font-size:11px;line-height:17px;margin:0 0 7px;color:#606a7c;overflow-wrap:anywhere}.learning-progress strong{color:#4656ff}.learning-lesson-sidebar progress{display:block;width:100%;height:5px;border:0;border-radius:9px;overflow:hidden;background:#e7e8ff;appearance:none}.learning-lesson-sidebar progress::-webkit-progress-bar{background:#e7e8ff}.learning-lesson-sidebar progress::-webkit-progress-value{background:#4656ff}.learning-lesson-sidebar progress::-moz-progress-bar{background:#4656ff}.outline-legend{display:flex;gap:7px;flex-wrap:wrap;margin:9px 0;color:#687082;font-size:10px}.outline-legend>span{display:flex;align-items:center;gap:4px}.outline-legend svg{width:15px;height:15px;padding:2px;background:#f0f1ff;color:#4656ff;border-radius:3px}.outline-legend>span:nth-child(2) svg{color:#713ad7;background:#f3edff}.outline-legend>span:nth-child(3) svg{color:#228466;background:#eaf8f0}.outline-legend>span:nth-child(4) svg{color:#9c6809;background:#fff6df}.outline-filters{display:flex;gap:4px;flex-wrap:wrap;margin-bottom:10px}.outline-filters button{padding:5px 8px;border:1px solid #dce2f6;border-radius:99px;font-size:10px;font-weight:600;color:#606a7c;background:white}.outline-filters button.on{background:#4656ff;border-color:#4656ff;color:white}.outline-modules{margin-top:8px;max-height:70vh;overflow-y:auto;scrollbar-width:thin;padding-right:2px}.module-information{display:flex;align-items:center;gap:8px;font-size:11px;color:#1b1f3b;margin:10px 0}.info-tick,.item-done,.item-playing{display:grid;place-items:center;flex:none;border-radius:50%;width:18px;height:18px}.info-tick{background:#4656ff;color:white}.info-tick svg,.item-done svg{width:12px;height:12px}.outline-module{border-top:1px dashed #dce2f6;padding:6px 0}.module-toggle{display:flex;justify-content:space-between;align-items:center;gap:8px;width:100%;text-align:left;min-height:36px;font-size:11px;font-weight:700;color:#1b1f3b}.module-toggle small{display:block;color:#4656ff;font-size:10px;margin-top:2px;font-weight:500}.module-toggle svg{width:15px;height:15px;color:#4656ff;flex:none;transition:transform .15s}.module-toggle svg.closed{transform:rotate(-90deg)}.chapter-lesson-list{display:flex;flex-direction:column;gap:3px}.chapter-lesson-list>a{display:flex;gap:8px;align-items:center;min-height:36px;padding:7px 6px;border-radius:7px;font-size:11px;line-height:16px;color:#687082;text-decoration:none;overflow-wrap:anywhere}.chapter-lesson-list a.selected{background:#eef0ff;color:#4656ff;font-weight:600}.chapter-lesson-list a.complete{color:#1b1f3b}.chapter-lesson-list a.selected.complete{color:#4656ff}.chapter-lesson-list a:hover{background:#f3f5ff;color:#4656ff}.outline-item-title{flex:1;min-width:0}.outline-item-title small{display:block;font-size:10px;color:#4656ff}.kind-icon{display:grid;place-items:center;width:22px;height:24px;flex:none;border-radius:5px;color:#4656ff;background:#f0f1ff}.kind-icon svg{width:13px;height:13px}.kind-icon.task{color:#713ad7;background:#f3edff}.kind-icon.lab{color:#228466;background:#eaf8f0}.kind-icon.quiz{color:#9c6809;background:#fff6df}.item-done{background:#1a9c68;color:white}.item-playing{background:#edf0ff;color:#4656ff}.item-playing svg{width:10px;height:10px;fill:currentColor}.item-unread{width:8px;height:8px;border-radius:50%;background:#dce1ee;flex:none;margin:0 5px}.module-activities{padding-left:16px}.module-empty{font-size:12px;color:#73778c;margin:10px 0}.module-toggle:focus-visible,.chapter-lesson-list a:focus-visible,.outline-filters button:focus-visible{outline:2px solid #4656ff;outline-offset:2px}
</style>

<style scoped>
.chapter-lesson-list .outline-step{display:flex;gap:8px;align-items:center;min-height:36px;padding:7px 6px;border-radius:7px;font-size:11px;line-height:16px;color:#606a7c;text-decoration:none;overflow-wrap:anywhere}
.chapter-lesson-list .outline-step.selected{background:#eef0ff;color:#4656ff;font-weight:600}.chapter-lesson-list .outline-step.complete{color:#1b1f3b}.chapter-lesson-list .outline-step.selected.complete{color:#4656ff}
.chapter-lesson-list .outline-step.locked{color:#778093;background:#f7f8fb;cursor:not-allowed}.outline-step.locked .kind-icon{background:#eef0f5;color:#8992a5}.outline-step.locked .outline-item-title{color:#778093}.item-lock{display:grid;place-items:center;width:18px;height:18px;flex:none;border-radius:50%;background:#e8ebf1;color:#798296}.item-lock svg{width:11px;height:11px}.outline-step.activity-step{margin-left:12px}.module-toggle .module-lock-message{color:#727c8e}.outline-step .item-playing{color:white;background:#4656ff}.outline-step:not(.locked):hover{background:#f1f3ff}.outline-step:focus-visible{outline:2px solid #4656ff;outline-offset:2px}
</style>
