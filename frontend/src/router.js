import { createRouter, createWebHistory } from 'vue-router'
import { call } from 'frappe-ui'
import { usersStore } from './stores/user'
import { sessionStore } from './stores/session'
import { useSettings } from './stores/settings'
import { getLmsBasePath } from './utils/basePath'
import ParticipantSettings from '@/pages/Home/ParticipantSettings.vue'

// Run the fresh-site-admin persona check at most once per app load.
let personaChecked = false

async function shouldCapturePersona() {
	const captured = await call('frappe.client.get_single_value', {
		doctype: 'LMS Settings',
		field: 'persona_captured',
	})
	if (captured) return false
	const courseCount = await call('frappe.client.get_count', {
		doctype: 'LMS Course',
		filters: {
			title: ['not like', '%A guide to Frappe Learning%'],
		},
	})
	return !courseCount
}

const routes = [
 {path:'/notifikasi',name:'ParticipantNotifications',component:()=>import('@/pages/Home/ParticipantNotifications.vue')},
 {path:'/rank-dashboard',name:'ParticipantRank',component:()=>import('@/components/Home/ParticipantRank.vue')},
 {path:'/pengaturan',name:'ParticipantSettings',component:ParticipantSettings},
 {path:'/profil',name:'ParticipantProfile',component:()=>import('@/pages/Home/ParticipantProfile.vue')},
 {path:'/profil/edit',name:'ParticipantProfileEdit',component:()=>import('@/pages/Home/ParticipantProfileEdit.vue')},
	{path:'/riwayat-pembelian',name:'PurchaseHistory',component:()=>import('@/pages/Orders/ParticipantOrders.vue')},
	{path:'/keranjang',name:'OrderCart',component:()=>import('@/pages/Orders/ParticipantOrders.vue')},
	{path:'/checkout',name:'OrderCheckout',component:()=>import('@/pages/Orders/ParticipantOrders.vue')},
	{path:'/pesanan/:paymentName',name:'OrderDetail',component:()=>import('@/pages/Orders/ParticipantOrders.vue')},
	{path:'/diskusi-kelas',name:'Discussions',component:()=>import('@/pages/Home/ParticipantDiscussions.vue')},
	{path:'/admin-diskusi',name:'AdminStudioDiscussions',component:()=>import('@/pages/Home/ParticipantDiscussions.vue'),props:{adminMode:true}},
	{path:'/progres-belajar',name:'ParticipantProgress',component:()=>import('@/pages/Home/ParticipantProgress.vue')},
	{path:'/lab-practice',name:'LabCatalog',redirect:{name:'LearningSpace'}},
	{path:'/lab-practice/:assignment',name:'LabRoom',component:()=>import('@/pages/LabPractice/LabRoom.vue')},
	{ path:'/roadmap', name:'Roadmap', component:()=>import('@/pages/Roadmap.vue') },
	{path:'/admin',alias:'/user/administrator',name:'AdminStudio',component:()=>import('@/pages/AdminStudio.vue')},
	...['dashboard','home-content','roadmap','dashboard-peserta','konten','kursus','editor','lab','kuis','peserta','penjualan','diskusi','penilaian','pengaturan','profil','belajar','sertifikat','notifikasi','admins','audit','videos','enrollment','keuangan'].map(section=>({
		path:`/admin/${section}`,name:`AdminStudio-${section}`,
		redirect:to=>({name:'AdminStudio',query:{...to.query,section}}),
	})),
	{ path: '/ruang-belajar', name: 'LearningSpace', component: () => import('@/pages/Home/LearningSpace.vue') },
	{ path: '/sertifikat', name: 'ParticipantCertificates', component: () => import('@/pages/Home/ParticipantCertificates.vue') },
	{ path: '/news-events', name: 'NewsEvents', component: () => import('@/pages/NewsEvents.vue') },
	{ path: '/news-events/category/:category(Artikel|News|Event|Promo|Video)', name: 'BlogCategory', component: () => import('@/pages/BlogCategory.vue') },
	{ path: '/news-events/:newsName', name: 'NewsEventDetail', component: () => import('@/pages/NewsEventDetail.vue') },
	{
		path: '/dashboard',
		name: 'Dashboard',
		component: () => import('@/pages/Home/ParticipantDashboard.vue'),
	},
	{
		path: '/',
		name: 'Home',
		component: () => import('@/pages/Home/Home.vue'),
	},
	{
		path: '/courses',
		name: 'Courses',
		component: () => import('@/pages/Courses/Courses.vue'),
	},
	{
		path: '/courses/:courseName',
		name: 'CourseDetail',
		component: () => import('@/pages/Courses/CourseDetail.vue'),
		props: true,
	},
	{
		path: '/courses/:courseName/learn/:chapterNumber-:lessonNumber',
		name: 'Lesson',
		component: () => import('@/pages/Lesson.vue'),
		props: true,
	},
	{
		path: '/courses/:courseName/certification',
		name: 'CourseCertification',
		component: () => import('@/pages/Courses/CourseCertification.vue'),
		props: true,
	},
	{
		path: '/courses/:courseName/learn/:chapterName',
		name: 'SCORMChapter',
		component: () => import('@/pages/SCORMChapter.vue'),
		props: true,
	},
	{
		path: '/batches',
		name: 'Batches',
		component: () => import('@/pages/Batches/Batches.vue'),
	},
	{
		path: '/batches/details/:batchName',
		redirect: (to) => `/batches/${to.params.batchName}`,
	},
	{
		path: '/batches/:batchName',
		name: 'BatchDetail',
		component: () => import('@/pages/Batches/BatchDetail.vue'),
		props: true,
	},
	{
		path: '/billing/:type/:name',
		name: 'Billing',
		beforeEnter: to => to.params.type === 'course' && !to.query.certificate ? {name:'OrderCart',query:{course:to.params.name}} : true,
		component: () => import('@/pages/Billing.vue'),
		props: true,
	},
	{
		path: '/gdcpay/:paymentName',
		name: 'GDCPayCheckout',
		component: () => import('@/pages/Orders/ParticipantOrders.vue'),
		props: true,
	},
	{
		path: '/statistics',
		name: 'Statistics',
		component: () => import('@/pages/Statistics.vue'),
	},
	{
		path: '/user/:username',
		name: 'Profile',
		component: () => import('@/pages/Profile.vue'),
		props: true,
		redirect: { name: 'ProfileAbout' },
		children: [
			{
				name: 'ProfileAbout',
				path: '',
				component: () => import('@/pages/ProfileAbout.vue'),
			},
			{
				name: 'ProfileCertificates',
				path: 'certificates',
				component: () => import('@/pages/ProfileCertificates.vue'),
			},
			{
				name: 'ProfileRoles',
				path: 'roles',
				component: () => import('@/pages/ProfileRoles.vue'),
			},
			{
				name: 'ProfileEvaluator',
				path: 'slots',
				component: () => import('@/pages/ProfileEvaluator.vue'),
			},
			{
				name: 'ProfileEvaluationSchedule',
				path: 'schedule',
				component: () =>
					import('@/pages/ProfileEvaluationSchedule.vue'),
			},
		],
	},
	{
		path: '/job-openings',
		name: 'Jobs',
		component: () => import('@/pages/Jobs.vue'),
	},
	{
		path: '/job-openings/:job',
		name: 'JobDetail',
		component: () => import('@/pages/JobDetail.vue'),
		props: true,
	},
	{
		path: '/job-openings/:job/applications',
		name: 'JobApplications',
		component: () => import('@/pages/JobApplications.vue'),
		props: true,
	},
	{
		path: '/job-opening/:jobName/edit',
		name: 'JobForm',
		component: () => import('@/pages/JobForm.vue'),
		props: true,
	},
	{
		path: '/certified-participants',
		name: 'CertifiedParticipants',
		component: () => import('@/pages/CertifiedParticipants.vue'),
	},
	{
		path: '/quizzes',
		name: 'Quizzes',
		component: () => import('@/pages/Quizzes.vue'),
	},
	{
		path: '/quizzes/:quizID',
		name: 'QuizForm',
		component: () => import('@/pages/QuizForm.vue'),
		props: true,
	},
	{
		path: '/quiz/:quizID',
		name: 'QuizPage',
		component: () => import('@/pages/QuizPage.vue'),
		props: true,
	},
	{
		path: '/quiz-submissions/:quizID',
		name: 'QuizSubmissionList',
		component: () => import('@/pages/QuizSubmissionList.vue'),
		props: true,
	},
	{
		path: '/quiz-submission/:submission',
		name: 'QuizSubmission',
		component: () => import('@/pages/QuizSubmission.vue'),
		props: true,
	},
	{
		path: '/programs',
		name: 'Programs',
		component: () => import('@/pages/Programs/Programs.vue'),
	},
	{
		path: '/programs/:programName',
		name: 'ProgramDetail',
		component: () => import('@/pages/Programs/ProgramDetail.vue'),
		props: true,
	},
	{
		path: '/assignments',
		name: 'Assignments',
		component: () => import('@/pages/Assignments.vue'),
	},
	{
		path: '/assignment-submission/:assignmentID/:submissionName',
		name: 'AssignmentSubmission',
		component: () => import('@/pages/AssignmentSubmission.vue'),
		props: true,
	},
	{
		path: '/assignment-submissions',
		name: 'AssignmentSubmissionList',
		component: () => import('@/pages/AssignmentSubmissionList.vue'),
	},
	{
		path: '/persona',
		name: 'PersonaForm',
		component: () => import('@/pages/PersonaForm.vue'),
	},
	{
		path: '/programming-exercises',
		name: 'ProgrammingExercises',
		component: () =>
			import('@/pages/ProgrammingExercises/ProgrammingExercises.vue'),
	},
	{
		path: '/programming-exercises/submissions',
		name: 'ProgrammingExerciseSubmissions',
		component: () =>
			import(
				'@/pages/ProgrammingExercises/ProgrammingExerciseSubmissions.vue'
			),
		props: true,
	},
	{
		path: '/programming-exercises/:exerciseID/submission/:submissionID',
		name: 'ProgrammingExerciseSubmission',
		component: () =>
			import(
				'@/pages/ProgrammingExercises/ProgrammingExerciseSubmission.vue'
			),
		props: true,
	},
	{
		path: '/data-import',
		name: 'DataImportList',
		component: () => import('@/pages/DataImport.vue'),
	},
	{
		path: '/data-import/doctype/:doctype',
		name: 'NewDataImport',
		component: () => import('@/pages/DataImport.vue'),
		props: true,
	},
	{
		path: '/data-import/:importName',
		name: 'DataImport',
		component: () => import('@/pages/DataImport.vue'),
		props: true,
	},
]

let router = createRouter({
	history: createWebHistory(`/${getLmsBasePath()}`),
	routes,
})

router.beforeEach(async (to, from, next) => {
	// Keep the dedicated preview inside the learner interface when following links.
	if(from.query.studentPreview==='1' && to.name!=='AdminStudio' && to.query.studentPreview!=='1') {
		return next({...to,query:{...to.query,preview:'1',studentPreview:'1'}})
	}
	const { userResource } = usersStore()
	let { isLoggedIn } = sessionStore()
	if (isLoggedIn && ['BlogCategory','NewsEventDetail','NewsEvents'].includes(to.name) && to.query.learner!=='1' && to.query.website!=='1' && from.query.learner==='1') {
		return next({...to,query:{...to.query,learner:'1'}})
	}
	const { settings } = useSettings()

	try {
		if (isLoggedIn) {
			await userResource.promise
		}
	} catch (error) {
		isLoggedIn = false
	}

	if (!isLoggedIn) {
		if(['AdminStudio','AdminStudioDiscussions'].includes(to.name)){window.location.assign('/admin-login');return next(false)}
		if (['Dashboard', 'LearningSpace', 'ParticipantCertificates', 'ParticipantProgress', 'PurchaseHistory', 'OrderCart', 'OrderCheckout', 'OrderDetail', 'GDCPayCheckout', 'Discussions', 'ParticipantNotifications', 'ParticipantRank', 'ParticipantSettings', 'ParticipantProfile', 'ParticipantProfileEdit'].includes(to.name)) return next({ name: 'Courses', query: { login: '1', 'redirect-to': `/${getLmsBasePath()}${to.fullPath}` } })
		if (to.name == 'Home') router.push({ name: 'Courses' })

		await settings.promise
		if (!settings.data.allow_guest_access) {
			window.location.href = '/login'
			return
		}
	}

	if (isLoggedIn && userResource.data?.is_lms_admin && to.query.preview !== '1' && to.query.cmsPreview !== '1') {
		const sections={Quizzes:'kuis',QuizForm:'kuis',Assignments:'penilaian',AssignmentSubmissionList:'penilaian',Statistics:'dashboard'}
		const section=sections[to.name]
		if(section){
			const query=new URLSearchParams({section,...(to.params.courseName?{course:to.params.courseName}:{}),...(to.query.editLesson?{lessonIndex:to.query.editLesson}:{}),...(to.params.quizID?{quiz:to.params.quizID}:{})})
			window.location.replace(`/lms/user/administrator?${query}`)
			return next(false)
		}
	}
	if(['AdminStudio','AdminStudioDiscussions'].includes(to.name) && !userResource.data?.is_lms_admin) return next({name:'Dashboard'})

	if (
		isLoggedIn &&
		!personaChecked &&
		to.name !== 'PersonaForm' &&
		to.name === 'AdminStudio' &&
		userResource.data?.is_system_manager &&
		!userResource.data?.developer_mode
	) {
		personaChecked = true
		try {
			if (await shouldCapturePersona()) {
				return next({ name: 'PersonaForm' })
			}
		} catch (_) {
			// Fail open — a transient API error must not block navigation.
		}
	}

	return next()
})

export default router
