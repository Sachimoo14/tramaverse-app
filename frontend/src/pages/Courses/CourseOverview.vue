<template>
	<SkeletonLoader v-if="!course.data" variant="course-page" />
	<EnrolledCourseOverview v-else-if="user?.data" :course="course" />
	<div v-else ref="overviewElement" class="course-overview">
		<div class="overview-inner">
			<nav class="overview-breadcrumb" aria-label="Breadcrumb course"><router-link :to="{name:'Courses',query:{catalog:'1'}}">Other Course</router-link><span aria-hidden="true">›</span><span>{{ course.data.title }}</span></nav>
			<div class="overview-hero">
				<div class="overview-heading"><h1>{{ course.data.title }}</h1><p v-if="course.data.short_introduction">{{ course.data.short_introduction }}</p><div class="overview-metadata"><span><img :src="asset('_8666689-file-text-icon-10.svg')" alt="" />{{ course.data.chapter_count ?? outline.data?.length ?? 0 }} Modul</span><span><img :src="asset('_8666759-layers-layer-icon-10.svg')" alt="" />{{ course.data.lesson_count ?? course.data.lessons ?? 0 }} Lessons</span><span><img :src="asset('group0.svg')" alt="" />{{ course.data.video_count ?? 0 }} Videos</span><span><img :src="asset('layer-150.svg')" alt="" />{{ durationLabel }}</span></div></div>
				<div class="overview-cover"><img v-if="course.data.image && failedImage !== course.data.image" :src="course.data.image" :alt="course.data.title" @error="failedImage = course.data.image" /><span v-else>{{ course.data.title }}</span></div>
			</div>
			<div class="overview-columns">
				<section class="overview-panel">
					<div class="overview-tabs" role="tablist" aria-label="Informasi course"><button v-for="tab in ['Ikhtisar','Course']" :id="`overview-tab-${tab}`" :key="tab" role="tab" :aria-selected="activeTab === tab" :aria-controls="`overview-panel-${tab}`" :tabindex="activeTab === tab ? 0 : -1" :class="{active:activeTab === tab}" @click="activeTab = tab" @keydown.left.prevent="selectTab(tab === 'Ikhtisar' ? 'Course' : 'Ikhtisar')" @keydown.right.prevent="selectTab(tab === 'Ikhtisar' ? 'Course' : 'Ikhtisar')">{{ tab }}</button></div>
					<div v-if="activeTab === 'Ikhtisar'" id="overview-panel-Ikhtisar" role="tabpanel" aria-labelledby="overview-tab-Ikhtisar" class="overview-tab-panel">
						<p v-if="course.data.short_introduction" class="overview-introduction">{{ course.data.short_introduction }}</p>
						<h2>Tentang pelajaran ini</h2><div v-if="course.data.description" class="overview-description" v-html="sanitizeRichHTML(course.data.description)" /><p v-else class="overview-description">Informasi pelajaran akan segera tersedia.</p>
						<template v-if="learningTopics.length"><h2>Yang akan kamu pelajari</h2><ul class="overview-learning"><li v-for="(topic,index) in learningTopics" :key="index"><span aria-hidden="true">✓</span>{{ topic }}</li></ul></template>
					</div>
					<div v-else id="overview-panel-Course" role="tabpanel" aria-labelledby="overview-tab-Course" class="overview-tab-panel"><p v-if="outline.loading" role="status">Memuat materi…</p><div v-else-if="outline.error" role="alert">Materi belum dapat dimuat. <button @click="outline.reload()">Coba lagi</button></div><CourseContentList v-else :chapters="outline.data || []" :courseName="course.data.name" /><CourseReviews :courseName="course.data.name" :avg_rating="course.data.rating" :membership="course.data.membership || null" /></div>
					<CourseCardOverlay :course="course" action-only />
				</section>
				<aside class="overview-benefits" aria-label="Informasi kelas"><div><img :src="asset('_352073-circle-fill-play-icon-10.svg')" alt="" /><span>Online Course</span></div><div><span class="overview-certificate-icon" aria-hidden="true"><img class="certificate-seal" :src="asset('group1.svg')" alt="" /><img class="certificate-sheet" :src="asset('vector0.svg')" alt="" /><img class="certificate-ribbon" :src="asset('vector1.svg')" alt="" /></span><span>Certificate<small v-if="!course.data.enable_certification && !course.data.paid_certificate">Belum tersedia</small></span></div><div><img :src="asset('_9035176-time-clock-icon-10.svg')" alt="" /><span>{{ durationLabel }}</span></div><div><img :src="asset('_9081131-infinity-icon-10.svg')" alt="" /><span>Lifetime Access</span></div></aside>
			</div>
			<section class="overview-recommendations"><div class="overview-recommendation-heading"><div><h2>Rekomendasi Course</h2><p>Rekomendasi kelas {{ course.data.category || 'pilihan' }} untuk melanjutkan pembelajaranmu.</p></div><router-link :to="{name:'Courses',query:{catalog:'1'}}">Lihat Semua</router-link></div><p v-if="recommendations.loading" role="status">Memuat rekomendasi…</p><div v-else-if="recommendations.error" role="alert">Rekomendasi belum dapat dimuat. <button @click="recommendations.reload()">Coba lagi</button></div><div v-else-if="recommendations.data?.length" class="overview-course-grid"><CatalogCourseCard v-for="item in recommendations.data" :key="item.name" :course="item" /></div><p v-else>Belum ada rekomendasi course lainnya.</p></section>
		</div>
		<HomeFaq />
		<DashboardFooter />
	</div>
</template>
<script setup>
import { computed, inject, nextTick, ref, watch } from 'vue'
import { createResource } from 'frappe-ui'
import { sanitizeRichHTML } from '@/utils/sanitizeRichHTML'
import CourseCardOverlay from '@/components/CourseCardOverlay.vue'
import CourseContentList from './CourseContentList.vue'
import CourseReviews from '@/components/CourseReviews.vue'
import SkeletonLoader from '@/components/SkeletonLoader.vue'
import CatalogCourseCard from '@/components/Home/CatalogCourseCard.vue'
import EnrolledCourseOverview from './EnrolledCourseOverview.vue'
import DashboardFooter from '@/components/Home/DashboardFooter.vue'
import HomeFaq from '@/components/Home/HomeFaq.vue'
const props = defineProps({course:{type:Object,required:true}})
const overviewElement = ref(null)
// The admin tab has its own scroller; reset every ancestor after the new
// course has rendered, rather than only resetting the outer layout.
watch(() => props.course.data?.name, async name => {
	if (!name) return
	await nextTick()
	let element = overviewElement.value
	while (element) {
		element.scrollTo({ top: 0, left: 0, behavior: 'instant' })
		element = element.parentElement
	}
	window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
}, { immediate: true, flush: 'post' })
const user = inject('$user')
const activeTab = ref('Ikhtisar'), failedImage = ref(null)
const asset = name => `/assets/lms/course-overview/${name}`
const outline = createResource({url:'lms.lms.utils.get_course_outline',makeParams:()=>({course:props.course.data?.name,progress:false})})
const recommendations = createResource({url:'lms.lms.utils.get_overview_recommendations',makeParams:()=>({course:props.course.data?.name})})
watch(()=>props.course.data?.name,name=>{if(name){activeTab.value='Ikhtisar';failedImage.value=null;outline.fetch();recommendations.fetch()}},{immediate:true})
const learningTopics = computed(() => (outline.data || []).flatMap(chapter=>(chapter.lessons || []).map(lesson=>lesson.title).filter(Boolean)))
const durationLabel = computed(() => {
	const minutes = Number(props.course.data?.duration_minutes) || 0
	if(!minutes) return 'Durasi fleksibel'
	const hours = Math.floor(minutes / 60), rest = minutes % 60
	return [hours ? `${hours} Jam` : '', rest ? `${rest} Menit` : ''].filter(Boolean).join(' ')
})
async function selectTab(tab){activeTab.value=tab;await nextTick();document.getElementById(`overview-tab-${tab}`)?.focus()}

</script>
<style scoped>
.course-overview{background:linear-gradient(180deg,#f4f0ff 0,#fff 420px);color:#16213a;width:100%;min-width:0}.overview-inner{max-width:1200px;margin:auto;padding:28px 40px 0}.overview-breadcrumb{display:flex;align-items:center;flex-wrap:wrap;gap:9px;font-size:12px;line-height:1.6;margin-bottom:24px}.overview-breadcrumb a{color:#283a63}.overview-breadcrumb>span:last-child{overflow-wrap:anywhere;min-width:0}.overview-hero,.overview-columns{display:grid;grid-template-columns:minmax(0,1.8fr) minmax(260px,1fr);gap:28px}.overview-hero{align-items:end;margin-bottom:18px}.overview-heading{min-width:0;padding-bottom:12px}.overview-heading h1{font-size:30px;line-height:1.35;font-weight:750;margin:0 0 16px;overflow-wrap:anywhere}.overview-heading>p{font-size:14px;line-height:1.7;max-width:620px;margin:0 0 16px}.overview-metadata{border-top:1px solid #9ea5b5;padding-top:12px;display:flex;flex-wrap:wrap;gap:14px;font-size:12px;line-height:1.5;max-width:620px}.overview-metadata span{display:inline-flex;align-items:center;gap:7px}.overview-metadata img{width:17px;height:17px;object-fit:contain;filter:grayscale(1)}.overview-cover{aspect-ratio:560/350;display:flex;align-items:center;justify-content:center;overflow:hidden;border-radius:32px 32px 0 0;background:linear-gradient(125deg,#2675af,#21139f);color:white}.overview-cover img{width:100%;height:100%;object-fit:cover}.overview-cover>span{padding:24px;text-align:center;font-size:20px;line-height:1.5;font-weight:700;overflow-wrap:anywhere}.overview-columns{align-items:start}.overview-panel{border:1px solid #e4eaf5;border-radius:18px;padding:24px;min-width:0;background:#ffffffd9}.overview-tabs{display:flex;gap:24px;border-bottom:1px solid #e4eaf5;margin-bottom:18px}.overview-tabs button{padding:8px 0 12px;font-size:14px;line-height:1.5;border-bottom:2px solid transparent;color:#353b49}.overview-tabs button.active{color:#355bfb;border-bottom-color:#355bfb;font-weight:600}.overview-tabs button:focus-visible{outline:3px solid #34c759;outline-offset:3px}.overview-tab-panel{font-size:13px;line-height:1.7;margin-bottom:20px}.overview-tab-panel h2{font-size:16px;font-weight:700;line-height:1.55;margin:22px 0 12px}.overview-introduction{margin:0 0 20px}.overview-description :deep(p){margin:0 0 12px}.overview-description :deep(img){max-width:100%;height:auto}.overview-description :deep(table){display:block;max-width:100%;overflow:auto}.overview-description{overflow-wrap:anywhere}.overview-description :deep(ul),.overview-description :deep(ol){padding-left:20px;list-style:revert}.overview-learning{padding:0;list-style:none;margin:0}.overview-learning li{display:flex;gap:6px;line-height:1.8;overflow-wrap:anywhere}.overview-learning li span{flex:none;color:#53716c}.overview-benefits{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px 16px;padding:22px 20px;border:1px solid #e3e9f5;border-radius:16px;background:#fcfcff;min-width:0}.overview-benefits>div{display:flex;gap:16px;align-items:center;min-width:0}.overview-benefits img{width:25px;height:25px;object-fit:contain;flex:none}.overview-benefits span{font-size:12px;line-height:1.6;font-weight:600;overflow-wrap:anywhere}.overview-benefits small{display:block;color:#788399;font-size:10px;font-weight:400}.overview-recommendations{margin-top:70px}.overview-recommendation-heading{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:20px}.overview-recommendation-heading h2{font-size:19px;font-weight:750;line-height:1.5;margin:0}.overview-recommendation-heading p{font-size:11px;line-height:1.6;margin:5px 0 0}.overview-recommendation-heading>a{flex:none;padding:9px 13px;background:#355bfb;color:white;border-radius:10px;font-size:11px}.overview-recommendation-heading>a:hover{background:#34c759}.overview-course-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}.overview-faq{max-width:950px;margin:90px auto 65px}.overview-faq h2{text-align:center;font-size:36px;font-weight:700;margin:0 0 35px}.overview-faq details{padding:18px 22px;background:#7b79de;color:white;border-radius:8px;margin-bottom:12px;font-size:14px;line-height:1.8}.overview-faq summary{display:flex;align-items:center;justify-content:space-between;gap:20px;cursor:pointer;list-style:none}.overview-faq summary::-webkit-details-marker{display:none}.overview-faq details[open] summary>span{transform:rotate(90deg)}.overview-faq p{margin:8px 0 0;color:#eeedff;font-size:13px;line-height:1.8}
@media(max-width:1150px){.overview-inner{padding:24px}.overview-hero,.overview-columns{grid-template-columns:minmax(0,1.55fr) minmax(240px,1fr);gap:20px}.overview-panel{padding:18px}.overview-course-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.overview-benefits{padding:18px 14px;gap:16px 10px}.overview-benefits>div{gap:9px}.overview-heading h1{font-size:27px}}
@media(max-width:800px){.overview-hero,.overview-columns{grid-template-columns:1fr}.overview-cover{max-width:560px;width:100%;justify-self:center}.overview-benefits{grid-row:1}.overview-inner{padding:24px 16px 0}.overview-heading h1{font-size:25px}.overview-metadata{gap:10px 16px}.overview-recommendations{margin-top:45px}.overview-recommendation-heading{align-items:flex-start;flex-wrap:wrap}.overview-faq{margin-top:60px}.overview-faq h2{font-size:30px}.overview-faq details{padding:16px}.overview-faq summary{font-size:13px}}
@media(max-width:480px){.overview-course-grid{grid-template-columns:1fr}}
</style>
<style scoped>
.overview-hero{align-items:start}.overview-heading{padding-top:18px}
.overview-recommendations{max-width:964px;margin-left:auto;margin-right:auto}
.overview-course-grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:28px}
@media(max-width:1000px){.overview-course-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:20px}}
@media(max-width:480px){.overview-course-grid{grid-template-columns:1fr}}
.overview-certificate-icon{position:relative;display:block;width:28px;height:28px;flex:none}
.overview-certificate-icon img{position:absolute;max-width:none}
.overview-certificate-icon .certificate-seal{width:31.25%;height:31.25%;left:46.88%;top:43.75%}
.overview-certificate-icon .certificate-sheet{width:87.5%;height:68.75%;left:6.25%;top:15.63%}
.overview-certificate-icon .certificate-ribbon{width:25%;height:22.81%;left:50%;top:77.19%}
@media(max-width:800px){.overview-heading{padding-top:0}}
</style>
