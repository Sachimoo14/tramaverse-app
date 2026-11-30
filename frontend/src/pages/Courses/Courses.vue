<template>
	<PublicLanding v-if="isPublicLanding" :courses="courses.data || []" />
	<template v-else>
	<HomeTopNav v-if="isGuestView" catalog overlay />

	<div
		id="home"
		ref="catalogRoot"
		class="techverse-page flex min-w-0 flex-none flex-col p-5 pb-10"
		:class="{ 'is-public-landing': isPublicLanding, 'guest-catalog': true }"
	>
  <section id="catalog-top" ref="catalogHeroElement" class="catalog-reference-hero" :style="{ '--catalog-scale': catalogHeroScale, height: catalogHeroWidth > 800 ? (870 * catalogHeroScale) + 'px' : undefined }"><div class="catalog-hero-design">
   <div class="catalog-reference-copy"><h1>Mau Naik Level? Pilih Kelas dan Upgrade Skill Kamu!</h1><p class="catalog-reference-subtitle">Mau mulai dari nol atau upgrade kemampuan yang sudah kamu punya?</p><p class="catalog-reference-description">Jelajahi berbagai kelas teknologi di <strong>TRAMAVERSE</strong> dengan materi yang mengikuti perkembangan industri dan relevan dengan kebutuhan dunia kerja. Pilih kelas sesuai minatmu dan belajar dengan ritmemu sendiri!</p><div class="catalog-reference-actions"><a :href="getLmsRoute('courses')+'?signup=1'">Mulai Belajar Gratis</a><a href="#program">Jelajahi Kursus</a></div></div>
   <div class="catalog-reference-art"><div class="catalog-reference-glass"></div><img class="catalog-reference-mascot" :src="'/assets/lms/landing/catalog-header/trami-laptop.png'" alt="Trami belajar dengan laptop" /><img class="catalog-reference-tip catalog-tip-start" :src="'/assets/lms/landing/catalog-header/belajar-dari-nol.png'" alt="Belajar dari Nol ? Ramah untuk Pemula" /><img class="catalog-reference-tip catalog-tip-upgrade" :src="'/assets/lms/landing/catalog-header/upgrade-skill.png'" alt="Upgrade Skill ? Belajar Sesuai Targetmu" /><img class="catalog-reference-tip catalog-tip-flexible" :src="'/assets/lms/landing/catalog-header/belajar-fleksibel.png'" alt="Belajar Fleksibel ? Kapan Aja, Di Mana Aja" /></div>
  </div></section>

  <section data-cms-section="filters">
  <div class="catalog-reference-introduction"><h2>Temukan Course yang Cocok untuk Mulai<br>Belajar di TRAMAVERSE</h2><p>Tingkatkan skill Anda melalui course praktis yang mudah dipelajari dan relevan untuk dunia kerja.</p></div>
		<div
			id="program"
            :style="{ width: catalogHeroWidth > 800 ? Math.min(catalogHeroWidth - 40, 1120) + 'px' : '100%' }"
			class="techverse-course-toolbar mb-5 flex flex-col justify-between space-y-4 lg:flex-row lg:items-center lg:space-y-0"
		>
			<div class="text-lg-semibold text-ink-gray-9">
				{{ __('All Courses') }}
			</div>
			<div
				class="flex flex-col space-y-4 lg:flex-row lg:items-center lg:gap-x-4 lg:space-y-0"
			>
    <label class="catalog-filter-field"><span>Kategori Kelas</span><select v-model="currentCategory" aria-label="Kategori Kelas" @change="updateCourses()"><option :value="null">Semua</option><option v-for="category in categories.data?.filter(c=>c.value) || []" :key="category.value" :value="category.value">{{ category.label }}</option></select></label>
    <label class="catalog-filter-field"><span>Jenis Harga</span><select v-model="priceType" aria-label="Jenis Harga" @change="updateCourses()"><option value="all">Semua</option><option value="free">Gratis</option><option value="paid">Berbayar</option></select></label>
			</div>
		</div>
		</section>
		<section data-cms-section="courses">
		<SkeletonLoader
			v-if="courses.list.loading && !courses.data"
			variant="cards"
			:count="8"
		/>
		<div
			v-else-if="courses.data?.length"
			class="catalog-reference-grid grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3"
		>
			<CatalogCourseCard
				v-for="course in courses.data"
				:key="course.name"
				:course="course"
			/>
		</div>
		<div v-else-if="!courses.list.loading" class="flex-1">
			<EmptyStateLayout name="Courses" icon="lucide-book-open" />
		</div>
		<div
			v-if="!courses.list.loading && courses.hasNextPage"
			class="flex justify-center mt-5"
		>
			<Button @click="courses.next()">
				{{ __('Load More') }}
			</Button>
		</div>
		</section>
		<HomeFaq id="faq" class="catalog-course-faq" />
	</div>
	<HomeFooter />

	<CourseImportModal
		v-if="showCourseImportModal"
		v-model="showCourseImportModal"
	/>
	</template>
</template>
<script setup>
import { getLmsRoute } from '@/utils/basePath'
import {
	Breadcrumbs,
	Button,
	call,
	createListResource,
	Dropdown,
	FormControl,
	usePageMeta,
} from 'frappe-ui'
import { computed, inject, nextTick, onMounted, onBeforeUnmount, ref, watch } from 'vue'
import { sessionStore } from '@/stores/session'
// Authoring lives in Admin Studio, never in the participant catalogue.
const canCreateCourse = () => false
import CatalogCourseCard from '@/components/Home/CatalogCourseCard.vue'
import SkeletonLoader from '@/components/SkeletonLoader.vue'
import EmptyStateLayout from '@/components/Layouts/EmptyStateLayout.vue'
import LayoutHeader from '@/components/Layouts/LayoutHeader.vue'
import { useRouter } from 'vue-router'
import CourseImportModal from '@/pages/Courses/CourseImportModal.vue'
import TechverseHero from '@/assets/techverse/techverse-hero-bg.webp'
import TramaverseLogo from '@/assets/techverse/tramaverse-logo.png'
import HomeFaq from '@/components/Home/HomeFaq.vue'
import { useCmsPresentation } from '@/utils/cmsPresentation'
import HomeFooter from '@/components/Home/HomeFooter.vue'
import PublicLanding from '@/components/Home/PublicLanding.vue'
import HomeTopNav from '@/components/Home/HomeTopNav.vue'
import { useRoute } from 'vue-router'

const user = inject('$user')
const dayjs = inject('$dayjs')
const start = ref(0)
const catalogRoot=ref(null)
useCmsPresentation('courses',catalogRoot,{hero:'.catalog-reference-hero',faq:'.home-shared-faq',footer:'.dashboard-footer'})
const pageLength = ref(30)
const catalogHeroElement=ref(null),catalogHeroWidth=ref(1920)
const catalogHeroScale=computed(()=>catalogHeroWidth.value/1920)
let catalogHeroObserver
watch(catalogHeroElement,node=>{
 catalogHeroObserver?.disconnect()
 if(!node)return
 const measure=()=>{catalogHeroWidth.value=node.clientWidth}
 measure();catalogHeroObserver=new ResizeObserver(measure);catalogHeroObserver.observe(node)
},{flush:'post'})
onBeforeUnmount(()=>catalogHeroObserver?.disconnect())
const currentCategory = ref(null)
const priceType = ref('all')
const title = ref('')
const certification = ref(false)
const filters = ref({})
const currentTab = ref('live')
const session = sessionStore()
const { brand } = session
const courseCount = ref(0)
const router = useRouter()
const showCourseImportModal = ref(false)
const route = useRoute()
const isGuestView = computed(()=>!session.isLoggedIn || route.query.cmsPreview==='1' || route.query.website==='1')
const isPublicLanding = computed(() => route.query.cmsPreview==='1'?route.query.cmsPage==='home'||route.query.cmsPage==='global':route.query.catalog!=='1')
const visibleCourseCount = computed(() => Math.max(courses.data?.length || 0, 3))

const openAdminEditor = () => {
	const target='/admin-studio?section=editor'
	window.location.assign(user.data?.is_system_manager ? target : `/admin-login?next=${encodeURIComponent(target)}`)
}

onMounted(() => {
	if (route.hash === '#catalog-top') nextTick(() => requestAnimationFrame(() => {
		window.scrollContainer?.scrollTo({ top: 0, behavior: 'instant' })
		document.querySelectorAll('#scrollContainer, .techverse-main').forEach(el => el.scrollTo({ top: 0, behavior: 'instant' }))
		window.scrollTo({ top: 0, behavior: 'instant' })
	}))
	setFiltersFromQuery()
	updateCourses()
	getCourseCount()
})

const setFiltersFromQuery = () => {
	let queries = new URLSearchParams(location.search)
	title.value = queries.get('title') || ''
	currentCategory.value = queries.get('category') || null
	priceType.value = ['free','paid'].includes(queries.get('price')) ? queries.get('price') : 'all'
	certification.value = queries.get('certification') || false
	const tab = queries.get('tab')
	if (tab) currentTab.value = tab
	if (queries.get('newCourse') == '1') {
		if (canCreateCourse()) openAdminEditor()
	}
}

const courses = createListResource({
	doctype: 'LMS Course',
	url: 'lms.lms.utils.get_courses',
	cache: ['courses', user.data?.name],
	pageLength: pageLength.value,
	start: start.value,
})

const categories = createListResource({
	doctype: 'LMS Category',
	url: 'lms.lms.utils.get_course_categories',
	cache: ['course_categories'],
	auto: true,
})

const getCourseCount = () => {
	if (!user.data) return
	if (!user.data.is_moderator) return
	call('frappe.client.get_count', {
		doctype: 'LMS Course',
	}).then((data) => {
		courseCount.value = data
	})
}

const updateCourses = () => {
	updateFilters()
	courses.update({
		filters: filters.value,
	})
	courses.reload()
}

const updateFilters = () => {
	updateCategoryFilter()
	if(priceType.value === 'all') delete filters.value.price_type
	else filters.value.price_type = priceType.value
	updateTitleFilter()
	updateCertificationFilter()
	updateTabFilter()
	updateStudentFilter()
	setQueryParams()
}

const updateCategoryFilter = () => {
	if (currentCategory.value) {
		filters.value['category'] = currentCategory.value
	} else {
		delete filters.value['category']
	}
}

const updateTitleFilter = () => {
	if (title.value) {
		filters.value['title'] = ['like', `%${title.value}%`]
	} else {
		delete filters.value['title']
	}
}

const updateCertificationFilter = () => {
	if (certification.value) {
		filters.value['certification'] = 1
	} else {
		delete filters.value['certification']
	}
}

const updateTabFilter = () => {
	delete filters.value['live']
	delete filters.value['created']
	delete filters.value['published_on']
	delete filters.value['upcoming']

	if (currentTab.value == 'enrolled' && user.data?.is_student) {
		filters.value['enrolled'] = 1
		delete filters.value['published']
	} else {
		delete filters.value['published']
		delete filters.value['enrolled']

		if (currentTab.value == 'live') {
			filters.value['published'] = 1
			filters.value['upcoming'] = 0
			filters.value['live'] = 1
		} else if (currentTab.value == 'upcoming') {
			filters.value['upcoming'] = 1
		} else if (currentTab.value == 'new') {
			filters.value['published'] = 1
			filters.value['published_on'] = [
				'>=',
				dayjs().add(-3, 'month').format('YYYY-MM-DD'),
			]
		} else if (currentTab.value == 'created') {
			filters.value['created'] = 1
		} else if (currentTab.value == 'unpublished') {
			filters.value['published'] = 0
		}
	}
}

const updateStudentFilter = () => {
	if (!user.data || (user.data?.is_student && currentTab.value != 'enrolled')) {
		filters.value['published'] = 1
	}
}

const setQueryParams = () => {
	let queries = new URLSearchParams(location.search)
	let filterKeys = {
		title: title.value,
		category: currentCategory.value,
		price: priceType.value === 'all' ? null : priceType.value,
		certification: certification.value,
	}

	Object.keys(filterKeys).forEach((key) => {
		if (filterKeys[key]) {
			queries.set(key, filterKeys[key])
		} else {
			queries.delete(key)
		}
	})

	let queryString = ''
	if (queries.toString()) {
		queryString = `?${queries.toString()}`
	}

	history.replaceState({}, '', `${location.pathname}${queryString}`)
}

watch(currentTab, () => {
	updateCourses()
})

const courseTabs = computed(() => {
	let tabs = [
		{
			label: __('Published'),
			value: 'live',
		},
		{
			label: __('Upcoming'),
			value: 'upcoming',
		},
	]
	if (
		user.data?.is_moderator ||
		user.data?.is_instructor ||
		user.data?.is_evaluator
	) {
		tabs.push({ label: __('Created'), value: 'created' })
		tabs.push({ label: __('Unpublished'), value: 'unpublished' })
	} else if (user.data) {
		tabs.push({ label: __('Enrolled'), value: 'enrolled' })
	}
	return tabs
})

const courseMenu = computed(() => {
	return [
		{
			label: __('New Course'),
			icon: 'lucide-book-open',
			onClick() {
				openAdminEditor()
			},
		},
		{
			label: __('Import via Data Import Tool'),
			icon: 'lucide-upload',
			onClick() {
				router.push({
					name: 'NewDataImport',
					params: { doctype: 'LMS Course' },
				})
			},
		},
		{
			label: __('Import via ZIP'),
			icon: 'lucide-folder-plus',
			onClick() {
				showCourseImportModal.value = true
			},
		},
	]
})

const breadcrumbs = computed(() => [
	{
		label: 'Other Course',
		route: { name: 'Courses' },
	},
])

usePageMeta(() => {
	return {
		title: 'Other Course',
		icon: brand.favicon,
	}
})
</script>

<style scoped>
.catalog-reference-hero{display:grid;grid-template-columns:1.1fr 1fr;align-items:center;gap:28px;width:100%;max-width:1440px;min-height:480px;margin:8px auto 32px;padding:52px 6%;border-radius:32px;overflow:hidden;background:linear-gradient(115deg,#329cd1,#5635a5);color:white;font-family:PublicNavPoppins,Arial,sans-serif}.catalog-reference-copy{position:relative;z-index:2;min-width:0}.catalog-reference-eyebrow{font-size:12px;font-weight:700;letter-spacing:1px;color:#e7f7ff}.catalog-reference-copy h1{font-size:clamp(28px,3.2vw,49px);line-height:1.3;font-weight:700;margin:20px 0 24px}.catalog-reference-copy h1 span{display:block}.catalog-reference-copy p{font-size:17px;line-height:1.9;max-width:580px}.catalog-reference-actions{display:flex;gap:18px;flex-wrap:wrap;margin-top:32px}.catalog-reference-actions a{display:flex;align-items:center;justify-content:center;min-height:48px;padding:10px 24px;border-radius:40px;background:#2bafd4;color:white;font-size:16px;font-weight:700;box-shadow:0 3px 4px #0003;transition:background-color .16s}.catalog-reference-actions a+a{background:#644bfa}.catalog-reference-actions a:hover{background:#34c759}.catalog-reference-art{position:relative;align-self:stretch;min-height:370px}.catalog-reference-mascot{position:absolute;width:100%;height:100%;object-fit:contain}.catalog-reference-tip{position:absolute;width:43%;height:auto;z-index:2}.catalog-tip-start{left:-10%;top:24%}.catalog-tip-upgrade{right:-10%;top:45%}.catalog-tip-flexible{left:-8%;bottom:4%}
@media(max-width:800px){.catalog-reference-hero{grid-template-columns:1fr;padding:32px 24px;gap:24px}.catalog-reference-copy p{font-size:15px}.catalog-reference-actions a{font-size:14px;padding:10px 18px}.catalog-reference-art{min-height:340px;max-width:500px;width:100%;justify-self:center}.catalog-tip-start{left:0}.catalog-tip-upgrade{right:0}.catalog-tip-flexible{left:3%}}
</style>
<style scoped>
.catalog-public-navigation{position:absolute;top:0;left:0;right:0;z-index:40}.catalog-public-navigation :deep(.tramaverse-topnav){background:#ffffffa6;margin-top:clamp(20px,2.083vw,40px)}
.guest-catalog{padding-top:0}.guest-catalog .catalog-reference-hero{display:block;position:relative;max-width:none;width:calc(100% + 40px);aspect-ratio:1920/870;min-height:0;margin:0 -20px 0;padding:0;border-radius:0 0 50% 50% / 0 0 14% 14%;background:#3658ff;background-image:linear-gradient(90deg,transparent 98%,#ffffff16 100%),linear-gradient(transparent 98%,#ffffff16 100%);background-size:6.25vw 5.625vw;font-family:CatalogHeaderPoppins,Arial,sans-serif}
.catalog-reference-copy{position:absolute;left:14%;top:26%;width:42%;z-index:3}.catalog-reference-copy h1{margin:0 0 16px;font-size:clamp(25px,2.5vw,48px);line-height:1.35;font-weight:700}.catalog-reference-copy .catalog-reference-subtitle{margin:0;font-size:clamp(13px,1.094vw,21px);line-height:1.5;max-width:none}.catalog-reference-copy .catalog-reference-description{margin:38px 0 0;padding:14px 16px;background:#ffffff26;border-radius:20px;box-shadow:0 4px 4px #0003;font-size:clamp(13px,1.094vw,21px);line-height:1.4;text-align:justify;max-width:none}.catalog-reference-actions{margin-top:64px;justify-content:center;gap:clamp(18px,2.6vw,50px)}.catalog-reference-actions a{min-height:clamp(40px,3.177vw,61px);padding:10px 18px;font-size:clamp(13px,.938vw,18px);font-weight:700;min-width:clamp(150px,11.25vw,216px)}
.catalog-reference-art{position:absolute;left:53%;top:20%;width:39%;height:80%;min-height:0}.catalog-reference-mascot{width:100%;height:100%;object-fit:contain;object-position:bottom}.catalog-reference-glass{position:absolute;left:47%;top:2%;width:38%;height:71%;border-radius:40px;transform:rotate(4deg);border:2px solid #d7ecff88;background:#d7ecff38}.catalog-reference-tip{width:35%}.catalog-tip-start{left:auto;right:-2%;top:auto;bottom:11%}.catalog-tip-upgrade{right:-13%;top:22%}.catalog-tip-flexible{left:-19%;bottom:8%}
.catalog-reference-introduction{text-align:center;max-width:1200px;width:100%;margin:95px auto 65px;font-family:CatalogHeaderPoppins,Arial,sans-serif}.catalog-reference-introduction h2{font-size:clamp(28px,3.125vw,60px);font-weight:700;line-height:1.3;color:#39318c;margin:0 0 45px}.catalog-reference-introduction p{font-size:clamp(17px,1.667vw,32px);line-height:1.4;color:#61728e;max-width:1160px;margin:0 auto}
.catalog-filter-field{display:flex;align-items:center;gap:10px;font-size:13px;color:#495b8c}.catalog-filter-field select{min-width:160px;max-width:220px;background:#edf2ff;border:1px solid #d5dcec;border-radius:7px;padding:5px 28px 5px 10px;font-size:13px;line-height:1.4;color:#495b8c}.catalog-filter-field select:focus{outline:2px solid #6848fa;outline-offset:2px}
@media(max-width:1500px) and (min-width:801px){.catalog-reference-copy .catalog-reference-description{margin-top:24px;padding:10px 12px}.catalog-reference-actions{margin-top:28px}.catalog-reference-copy h1{margin-bottom:10px}}
@media(max-width:800px){.catalog-public-navigation{position:relative}.guest-catalog .catalog-reference-hero{aspect-ratio:auto;min-height:0;padding:32px 24px 60px;border-radius:0 0 32px 32px;display:flex;flex-direction:column;gap:28px;background-size:80px 72px}.catalog-reference-copy{position:relative;left:auto;top:auto;width:100%}.catalog-reference-copy h1{font-size:29px}.catalog-reference-copy .catalog-reference-description{margin-top:22px;font-size:14px}.catalog-reference-copy .catalog-reference-subtitle{font-size:14px}.catalog-reference-actions{margin-top:28px;gap:14px}.catalog-reference-actions a{min-width:0;font-size:13px}.catalog-reference-art{position:relative;left:auto;top:auto;width:100%;height:360px;max-width:480px;flex:none}.catalog-tip-upgrade{right:-1%}.catalog-tip-flexible{left:0}.catalog-tip-start{right:1%}.catalog-reference-introduction{margin:50px auto 35px}.catalog-reference-introduction h2{margin-bottom:25px}.catalog-filter-field{justify-content:space-between;flex-wrap:wrap}.catalog-filter-field select{max-width:none;flex:1;min-width:150px}}
</style>
<style scoped>.catalog-reference-grid{width:100%;max-width:1200px;margin:40px auto 0}</style>
<style scoped>
.guest-catalog{max-width:none;width:100%;margin-left:0;margin-right:0}
.catalog-reference-mascot{width:118%;left:-9%}.catalog-tip-flexible{bottom:3%}
@media(max-width:800px){.catalog-reference-copy .catalog-reference-description{text-align:left}.catalog-reference-mascot{width:100%;left:0}.catalog-tip-flexible{bottom:8%}}
</style>
<style scoped>
@media(min-width:801px){
.catalog-hero-design{display:block;position:relative;width:1920px;height:870px;transform:scale(var(--catalog-scale));transform-origin:top left;font-family:CatalogHeaderPoppins,Arial,sans-serif}
.guest-catalog .catalog-reference-hero{background-size:calc(120px * var(--catalog-scale)) calc(108px * var(--catalog-scale))}
.catalog-reference-copy{position:absolute;inset:0;width:auto}.catalog-reference-copy h1{position:absolute;left:272px;top:235px;width:803px;font-size:48px;line-height:66px;margin:0}
.catalog-reference-copy .catalog-reference-subtitle{position:absolute;left:272px;top:374px;width:803px;font-size:21px;line-height:32px;margin:0}
.catalog-reference-copy .catalog-reference-description{position:absolute;left:258px;top:440px;width:803px;box-sizing:border-box;padding:14px 16px;font-size:21px;line-height:28px;margin:0;border-radius:20px}
.catalog-reference-actions{position:absolute;left:381px;top:624px;gap:50px;margin:0;justify-content:flex-start;flex-wrap:nowrap}.catalog-reference-actions a{width:217px;min-width:217px;height:61px;min-height:61px;box-sizing:border-box;padding:10px 14px;font-size:18px}
.catalog-reference-art{position:absolute;inset:0;width:1920px;height:870px;min-height:0;pointer-events:none}.catalog-reference-mascot{left:960px;top:190px;width:859px;height:680px;object-fit:contain}
.catalog-reference-tip{height:auto}.catalog-tip-upgrade{left:1560px;top:330px;right:auto;bottom:auto;width:285px}.catalog-tip-start{left:1495px;top:706px;right:auto;bottom:auto;width:256px}.catalog-tip-flexible{left:870px;top:726px;right:auto;bottom:auto;width:270px}
.catalog-reference-glass{left:1420px;top:190px;width:290px;height:600px;border-radius:50px;transform:rotate(6deg)}.catalog-reference-glass::after{content:'';position:absolute;left:-70px;top:70px;width:100%;height:83%;border:2px solid #d7ecff55;border-radius:45px;background:#c9e8ff16}
.catalog-public-navigation{height:calc(130px * var(--catalog-scale));overflow:clip}.catalog-public-navigation :deep(.tramaverse-topnav){position:absolute;left:50%;top:calc(40px * var(--catalog-scale));width:1354px;max-width:none;height:80px;min-height:80px;margin:0;padding:0 45px;gap:40px;transform:translateX(-50%) scale(var(--catalog-scale));transform-origin:top center;border-radius:100px}
.catalog-public-navigation :deep(.tramaverse-topnav-brand img){width:133px;height:auto}.catalog-public-navigation :deep(.tramaverse-topnav-content){gap:60px}.catalog-public-navigation :deep(.tramaverse-topnav-links){gap:30px}.catalog-public-navigation :deep(.tramaverse-topnav-links a){font-size:16px}.catalog-public-navigation :deep(.tramaverse-nav-button){min-width:120px;height:44px;font-size:16px}.catalog-public-navigation :deep(.tramaverse-topnav-actions){gap:40px}
}
@media(max-width:800px){.catalog-hero-design{display:contents}}
</style>
<style scoped>
@media(min-width:801px){.guest-catalog .catalog-reference-hero{border-radius:0;-webkit-mask:url('/assets/lms/landing/catalog-header/banner-mask.svg') 0 0/100% 100% no-repeat;mask:url('/assets/lms/landing/catalog-header/banner-mask.svg') 0 0/100% 100% no-repeat}}
</style>
<style scoped>
.catalog-reference-introduction h2{font-size:clamp(26px,2.0833vw,40px);line-height:1.35;max-width:1100px;margin:0 auto 24px}
.catalog-reference-introduction p{font-size:clamp(16px,1.1458vw,22px);line-height:1.6;max-width:940px}
.guest-catalog .techverse-course-toolbar{box-sizing:border-box;max-width:100%;min-height:clamp(56px,4.1667vw,80px);margin-left:auto;margin-right:auto;padding:14px 28px;border-radius:100px}
.catalog-course-faq{margin-top:120px}
@media(max-width:800px){.guest-catalog .techverse-course-toolbar{border-radius:28px;padding:20px}.catalog-course-faq{margin-top:80px}}
</style>
<style scoped>
/* Gentle, staggered floating for the three benefit labels only. */
.catalog-reference-tip{--chip-drift:8px;--chip-lift:-14px;animation:catalog-chip-float 7.2s ease-in-out infinite;transform-origin:center}
.catalog-tip-start{animation-duration:7.2s;animation-delay:-1.8s}
.catalog-tip-upgrade{animation-duration:8.4s;animation-delay:-4.2s;--chip-drift:-7px;--chip-lift:-12px}
.catalog-tip-flexible{animation-duration:9.1s;animation-delay:-6.1s;--chip-drift:6px;--chip-lift:-10px}
@keyframes catalog-chip-float{0%,100%{transform:translate3d(0,0,0) rotate(0deg)}35%{transform:translate3d(calc(var(--chip-drift) * -.5),var(--chip-lift),0) rotate(-.65deg)}70%{transform:translate3d(var(--chip-drift),calc(var(--chip-lift) * .35),0) rotate(.65deg)}}
@media(max-width:800px){.catalog-reference-tip{--chip-drift:3px;--chip-lift:-6px}}
@media(prefers-reduced-motion:reduce){.catalog-reference-tip{animation:none;transform:none}}
</style>
