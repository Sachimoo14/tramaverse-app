<template>
	<div class="learning-space"><main><h2>Kelas Saya</h2><p>Pilih kelas untuk melihat ikhtisar dan melanjutkan pembelajaran.</p><p v-if="dashboard.loading" role="status">Memuat kelas…</p><div v-else-if="dashboard.error" role="alert">Kelas belum dapat dimuat. <button @click="dashboard.reload()">Coba lagi</button></div><template v-else><div class="learning-filters" v-if="dashboard.data?.courses?.length"><button v-for="status in statuses" :key="status" :class="{selected:filter===status}" @click="filter=status">{{ status }}</button></div><div v-if="courses.length" class="learning-cards"><DashboardCourseCard v-for="course in courses" :key="course.name" :course="course" enrolled :destination="{name:'CourseDetail',params:{courseName:course.name}}" /></div><div class="learning-empty" v-else><p>{{ dashboard.data?.courses?.length?'Belum ada kelas dengan status ini.':'Anda belum memiliki kelas. Pilih course untuk mulai belajar.' }}</p><router-link :to="{name:'Courses'}">Lihat Courses</router-link></div></template></main><DashboardFooter /></div>
</template>
<script setup>
import {computed,onMounted,ref} from 'vue'
import {createResource} from 'frappe-ui'

import DashboardCourseCard from '@/components/Home/DashboardCourseCard.vue'
import DashboardFooter from '@/components/Home/DashboardFooter.vue'
const statuses=['Semua','Belum mulai','Berlangsung','Selesai'],filter=ref('Semua')
const dashboard=createResource({url:'lms.lms.participant_dashboard.get_dashboard',auto:true})
const courses=computed(()=>(dashboard.data?.courses||[]).filter(c=>filter.value==='Semua'||c.status_label===filter.value))
onMounted(()=>document.querySelectorAll('.techverse-main,#scrollContainer').forEach(e=>e.scrollTo({top:0,behavior:'instant'})))
</script>
<style scoped>
.learning-space{background:#f8f9fb;color:#19233c;min-width:0}.learning-space h1{font-weight:600}.learning-space main{max-width:1200px;min-height:450px;margin:auto;padding:36px 28px 70px}.learning-space h2{font-size:24px;font-weight:700;margin-bottom:12px}.learning-space p{font-size:14px;line-height:1.8}.learning-filters{display:flex;gap:10px;flex-wrap:wrap;margin:28px 0}.learning-filters button{padding:9px 14px;border-radius:10px;background:#edf1fb;color:#53678c;font-size:13px}.learning-filters .selected{background:#355bfb;color:white}.learning-cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px}.learning-empty{margin-top:30px;padding:30px;border:1px dashed #d5dcee;border-radius:14px}.learning-empty a{display:inline-block;margin-top:14px;color:#355bfb}@media(max-width:1000px){.learning-cards{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:600px){.learning-cards{grid-template-columns:1fr}.learning-space main{padding:24px 16px 50px}}
</style>
