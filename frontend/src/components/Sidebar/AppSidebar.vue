<template>
	<div
		class="techverse-sidebar flex h-full flex-col justify-start transition-all duration-300 ease-in-out border-e bg-surface-sidebar overflow-x-hidden"
		:class="[sidebarStore.isSidebarCollapsed ? 'w-14' : 'w-56', 'participant-dashboard-sidebar']"
	>
		<div
			class="flex flex-col overflow-y-auto flex-1 min-h-0"
			:class="sidebarStore.isSidebarCollapsed ? 'items-center' : ''"
		>
			<div class="sidebar-brand">
 <router-link :to="{name:'Courses',query:{website:'1'}}" class="sidebar-brand-link" aria-label="Home TRAMAVERSE"><span class="sidebar-logo-frame"><img v-if="!sidebarStore.isSidebarCollapsed" :src="'/assets/lms/landing/catalog-header/logo.png'" alt="TRAMAVERSE" /><svg v-else viewBox="0 0 68 37" width="38" height="26" role="img" aria-label="Logo TRAMAVERSE"><defs><clipPath id="participant-brand-icon-only"><rect width="68" height="37" /></clipPath></defs><image :href="'/assets/lms/landing/catalog-header/logo.png'" width="132" height="37" clip-path="url(#participant-brand-icon-only)" /></svg></span></router-link>
 <button class="sidebar-fold" @click="toggleSidebar" :aria-label="sidebarStore.isSidebarCollapsed?'Perluas sidebar':'Ringkas sidebar'"><span :class="sidebarStore.isSidebarCollapsed?'lucide-chevron-right':'lucide-chevron-left'" class="size-4" /></button>
 </div>
			<DashboardProfile v-if="!sidebarStore.isSidebarCollapsed" />
 <button v-else class="collapsed-avatar" @click="toggleSidebar" aria-label="Buka sidebar peserta">{{ (userResource.data?.full_name||'Peserta').split(' ').slice(0,2).map(n=>n[0]).join('') }}</button>
			<div class="flex flex-col" v-if="sidebarSettings.data">
				<div v-for="link in dashboardSidebarLinks" :key="link.label" class="sidebar-menu-group mx-2 my-2.5">
					<div
						v-if="!link.hideLabel && !sidebarStore.isSidebarCollapsed"
						class="mb-2 mt-3 flex cursor-pointer gap-1.5 px-1 text-base-medium text-ink-gray-5 transition-all duration-300 ease-in-out"
					>
						<span>{{ __(link.label) }}</span>
					</div>
					<nav class="space-y-1">
						<div v-for="item in link.items">
							<SidebarLink
								:link="item"
								:isCollapsed="sidebarStore.isSidebarCollapsed"
							/>
						</div>
					</nav>
				</div>
			</div>
 <div class="sidebar-support" aria-label="Bantuan">
 <h2 v-if="!sidebarStore.isSidebarCollapsed">BANTUAN</h2>
 <SidebarLink v-for="link in supportLinks" :key="link.label" :link="link" :isCollapsed="sidebarStore.isSidebarCollapsed" />
 </div>
 <div v-if="sidebarStore.isSidebarCollapsed" class="sidebar-compact-controls">
 <button @click="toggleTheme" :aria-label="theme==='dark'?'Gunakan mode terang':'Gunakan mode gelap'"><span :class="theme==='dark'?'lucide-sun':'lucide-moon'" class="size-4" /></button>
 <button :disabled="participantLogout.loading" @click="participantLogout.submit()" aria-label="Keluar"><span class="lucide-log-out size-4" /></button>
 </div>
 </div>
		<IntermediateStepModal
			v-model="showIntermediateModal"
			:currentStep="currentStep"
		/>
	</div>
	<CommandPalette v-model="settingsStore.isCommandPaletteOpen" />
	<PageModal
		v-model="showPageModal"
		v-model:reloadSidebar="sidebarSettings"
		:page="pageToEdit"
	/>
</template>

<script setup>
import { getSidebarLinks } from '@/utils'
import { usersStore } from '@/stores/user'
import { sessionStore } from '@/stores/session'
import { useSidebar } from '@/stores/sidebar'
import { useSettings } from '@/stores/settings'
import { Button, call, createResource, Tooltip, toast } from 'frappe-ui'
import PageModal from '@/components/Modals/PageModal.vue'
import LMSLogo from '@/components/Icons/LMSLogo.vue'
import { useRouter } from 'vue-router'
import {
	ref,
	onMounted,
	inject,
	watch,
	reactive,
	markRaw,
	h,
	onUnmounted,
	computed,
} from 'vue'
import {
	BookOpen,
	CircleHelp,
	FolderTree,
	FileText,
	UserPlus,
	Users,
	BookText,
} from 'lucide-vue-next'
import {
	TrialBanner,
	showHelpModal,
	minimize,
	IntermediateStepModal,
	useTelemetry,
} from 'frappe-ui/frappe'
import InviteIcon from '@/components/Icons/InviteIcon.vue'
import CollapseSidebar from '@/components/Icons/CollapseSidebar.vue'
import SidebarLink from '@/components/Sidebar/SidebarLink.vue'
import DashboardProfile from '@/components/Sidebar/DashboardProfile.vue'
import {applyTheme,toggleTheme,theme} from '@/utils/theme'
import CommandPalette from '@/components/CommandPalette/CommandPalette.vue'

const { user, logout: participantLogout } = sessionStore()
const { userResource } = usersStore()
let sidebarStore = useSidebar()
const socket = inject('$socket')
const unreadCount = ref(0)
const sidebarLinks = ref(null)
const { capture } = useTelemetry()
const showPageModal = ref(false)
const isModerator = ref(false)
const isInstructor = ref(false)
const pageToEdit = ref(null)
const { sidebarSettings, activeTab, isSettingsOpen, programs } = useSettings()
const settingsStore = useSettings()
const showOnboarding = ref(false)
const showIntermediateModal = ref(false)
const currentStep = ref({})
const router = useRouter()
// One menu model for every participant page. Profile actions live in the profile card.
const dashboardSidebarLinks = computed(() => (sidebarLinks.value || []).filter(group => group.label !== 'AKUN'))
const supportLinks = [
 {label:'WhatsApp Admin',icon:'MessageCircle',to:'https://wa.me/6285188337500'},
 {label:'Email Admin',icon:'Mail',to:'info@tramatek.id'},
 {label:'Pusat Bantuan (FAQ)',icon:'CircleHelp',to:'#faq'},
]
const readOnlyMode = window.read_only_mode
const isRtl = document.documentElement.dir === 'rtl'
const iconProps = {
	strokeWidth: 1.5,
	width: 16,
	height: 16,
}

onMounted(() => {
 if (['light','dark'].includes(theme.value)) applyTheme(theme.value)
	addKeyboardShortcut()
	updateSidebarLinks()
	socket.on('publish_lms_notifications', (data) => {
		unreadNotifications.reload()
	})
})

const updateSidebarLinksVisibility = () => {
	sidebarSettings.reload(
		{},
		{
			onSuccess(data) {
				Object.keys(data).forEach((key) => {
					if (!parseInt(data[key])) {
						sidebarLinks.value.forEach((link) => {
							link.items = link.items.filter(
								(item) => item.label.toLowerCase().split(' ').join('_') !== key
							)
						})
					}
				})
			},
		}
	)
}

const addKeyboardShortcut = () => {
	window.addEventListener('keydown', (e) => {
		if (
			e.key === 'k' &&
			(e.ctrlKey || e.metaKey) &&
			!e.target.classList.contains('ProseMirror')
		) {
			toggleCommandPalette()
			e.preventDefault()
		}
	})
}

const toggleCommandPalette = () => {
	settingsStore.isCommandPaletteOpen = !settingsStore.isCommandPaletteOpen
}

const unreadNotifications = createResource({
	cache: 'Unread Notifications Count',
	url: 'frappe.client.get_count',
	makeParams(values) {
		return {
			doctype: 'Notification Log',
			filters: {
				for_user: user,
				read: 0,
			},
		}
	},
	onSuccess(data) {
		unreadCount.value = data
		updateUnreadCount()
	},
	auto: user ? true : false,
})

const updateUnreadCount = () => {
	sidebarLinks.value?.forEach((link) => {
		link.items.forEach((item) => {
			if (item.label === 'Notifications') {
				item.count = unreadCount.value || 0
			}
		})
	})
}

const openPageModal = (link) => {
	showPageModal.value = true
	pageToEdit.value = link
}

const deletePage = (link) => {
	call('lms.lms.api.delete_documents', {
		doctype: 'LMS Sidebar Item',
		documents: [link.name],
	}).then(() => {
		sidebarSettings.reload()
		toast.success(__('Page deleted successfully'))
	})
}

const toggleSidebar = () => {
	sidebarStore.isSidebarCollapsed = !sidebarStore.isSidebarCollapsed
	localStorage.setItem(
		'isSidebarCollapsed',
		JSON.stringify(sidebarStore.isSidebarCollapsed)
	)
}

const toggleWebPages = () => {
	sidebarStore.isWebpagesCollapsed = !sidebarStore.isWebpagesCollapsed
	localStorage.setItem(
		'isWebpagesCollapsed',
		JSON.stringify(sidebarStore.isWebpagesCollapsed)
	)
}

const getFirstCourse = async () => {
	let firstCourse = localStorage.getItem('firstCourse')
	if (firstCourse) return firstCourse
	return await call('lms.lms.onboarding.get_first_course')
}

const getFirstBatch = async () => {
	let firstBatch = localStorage.getItem('firstBatch')
	if (firstBatch) return firstBatch
	return await call('lms.lms.onboarding.get_first_batch')
}

const steps = reactive([
	{
		name: 'create_first_course',
		title: __('Create your first course'),
		icon: markRaw(h(BookOpen, iconProps)),
		completed: false,
		onClick: () => {
			minimize.value = true
			router.push({
				name: 'Courses',
			})
		},
	},
	{
		name: 'create_first_chapter',
		title: __('Add your first chapter'),
		icon: markRaw(h(FolderTree, iconProps)),
		completed: false,
		dependsOn: 'create_first_course',
		onClick: async () => {
			minimize.value = true
			let course = await getFirstCourse()
			if (course) {
				router.push({
					name: 'CourseDetail',
					params: { courseName: course },
					hash: '#settings',
				})
			} else {
				router.push({ name: 'Courses', query: { newCourse: '1' } })
			}
		},
	},
	{
		name: 'create_first_lesson',
		title: __('Add your first lesson'),
		icon: markRaw(h(FileText, iconProps)),
		completed: false,
		dependsOn: 'create_first_chapter',
		onClick: async () => {
			minimize.value = true
			let course = await getFirstCourse()
			if (course) {
				router.push({
					name: 'CourseDetail',
					params: { courseName: course },
					hash: '#settings',
				})
			} else {
				router.push({ name: 'Courses', query: { newCourse: '1' } })
			}
		},
	},
	{
		name: 'create_first_quiz',
		title: __('Create your first quiz'),
		icon: markRaw(h(CircleHelp, iconProps)),
		completed: false,
		dependsOn: 'create_first_course',
		onClick: () => {
			minimize.value = true
			router.push({ name: 'Quizzes' })
		},
	},
	{
		name: 'invite_students',
		title: __('Invite your team and students'),
		icon: markRaw(h(InviteIcon, iconProps)),
		completed: false,
		onClick: () => {
			minimize.value = true
			activeTab.value = 'Members'
			isSettingsOpen.value = true
		},
	},
	{
		name: 'create_first_batch',
		title: __('Create your first batch'),
		icon: markRaw(h(Users, iconProps)),
		completed: false,
		onClick: () => {
			minimize.value = true
			router.push({ name: 'Batches' })
		},
	},
	{
		name: 'add_batch_student',
		title: __('Add students to your batch'),
		icon: markRaw(h(UserPlus, iconProps)),
		completed: false,
		dependsOn: 'create_first_batch',
		onClick: async () => {
			minimize.value = true
			let batch = await getFirstBatch()
			if (batch) {
				router.push({
					name: 'BatchDetail',
					params: {
						batchName: batch,
					},
				})
			} else {
				router.push({ name: 'Batches' })
			}
		},
	},
	{
		name: 'add_batch_course',
		title: __('Add courses to your batch'),
		icon: markRaw(h(BookText, iconProps)),
		completed: false,
		dependsOn: 'create_first_batch',
		onClick: async () => {
			minimize.value = true
			let batch = await getFirstBatch()
			if (batch) {
				router.push({
					name: 'BatchDetail',
					params: {
						batchName: batch,
					},
					hash: '#courses',
				})
			} else {
				router.push({ name: 'Batches' })
			}
		},
	},
])

const articles = ref([
	{
		title: __('Introduction'),
		opened: false,
		subArticles: [
			{ name: 'introduction', title: __('Introduction') },
			{ name: 'setting-up', title: __('Setting up') },
		],
	},
	{
		title: __('Creating a course'),
		opened: false,
		subArticles: [
			{ name: 'create-a-course', title: __('Create a course') },
			{ name: 'add-a-chapter', title: __('Add a chapter') },
			{ name: 'add-a-lesson', title: __('Add a lesson') },
		],
	},
	{
		title: __('Creating a batch'),
		opened: false,
		subArticles: [
			{ name: 'create-a-batch', title: __('Create a batch') },
			{ name: 'create-a-live-class', title: __('Create a live class') },
		],
	},
	{
		title: __('Learning Paths'),
		opened: false,
		subArticles: [{ name: 'add-a-program', title: __('Add a program') }],
	},
	{
		title: __('Assessments'),
		opened: false,
		subArticles: [
			{ name: 'quizzes', title: __('Quizzes') },
			{ name: 'assignments', title: __('Assignments') },
		],
	},
	{
		title: __('Certification'),
		opened: false,
		subArticles: [
			{ name: 'issue-a-certificate', title: __('Issue a Certificate') },
			{
				name: 'custom-certificate-templates',
				title: __('Custom Certificate Templates'),
			},
		],
	},
	{
		title: __('Monetization'),
		opened: false,
		subArticles: [
			{
				name: 'setting-up-payment-gateway',
				title: __('Setting up payment gateway'),
			},
		],
	},
	{
		title: __('Settings'),
		opened: false,
		subArticles: [{ name: 'roles', title: __('Roles') }],
	},
])

watch(userResource, async () => {
	await userResource.promise
	if (userResource.data) {
		isModerator.value = userResource.data.is_moderator
		isInstructor.value = userResource.data.is_instructor
		await programs.reload()
	}
	updateSidebarLinks()
})

watch(settingsStore.settings, () => {
	updateSidebarLinks()
})

const updateSidebarLinks = () => {
	sidebarLinks.value = getSidebarLinks()
	updateSidebarLinksVisibility()
	updateUnreadCount()
}

const redirectToWebsite = () => {
	window.open('https://frappe.io/learning', '_blank')
}

const isStudent = computed(() => {
	return userResource.data?.is_student
})

const profileIsComplete = computed(() => {
	return (
		userResource.data?.user_image &&
		userResource.data?.headline &&
		userResource.data?.bio
	)
})

const showAppointmentIcon = computed(() => {
	let isTrialPlan = userResource.data?.site_info?.plan?.is_trial_plan
	let trialEndDate = calculateTrialEndDays(
		userResource.data?.site_info?.trial_end_date
	)
	return (
		userResource.data?.is_system_manager &&
		userResource.data?.is_fc_site &&
		isTrialPlan &&
		trialEndDate > 0
	)
})

const calculateTrialEndDays = (trialEndDate) => {
	if (!trialEndDate) return 0

	trialEndDate = new Date(trialEndDate)
	const today = new Date()
	const diffTime = trialEndDate - today
	const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
	return diffDays
}

const redirectToAppointmentScreen = () => {
	window.open(
		'https://calendar.google.com/calendar/u/0/appointments/schedules/AcZssZ0c7Z3XIpW1WgbeIuktSaoX6qudoYuSdRbIlJty5TW7p4IZaOk5viHQGwTNi6HpNVqzOZOTHcle',
		'_blank'
	)
}

onUnmounted(() => {
	socket.off('publish_lms_notifications')
})
</script>
<style scoped>
.participant-dashboard-sidebar{background:linear-gradient(180deg,#fff,#edf4ff 35%,#d9e8ff);border-color:#d6e2fa}
.participant-dashboard-sidebar:not(.w-14){width:247px}
.sidebar-support{flex-shrink:0;margin:0 10px;padding:8px 2px 2px;border-top:1px solid #d9e2f4;background:#e7f0ff}
.sidebar-support h2{font-size:10px;letter-spacing:.06em;font-weight:700;color:#5262ff;margin:0 8px 4px}
.participant-dashboard-sidebar .sidebar-menu-group{margin-top:5px;margin-bottom:5px}
.participant-dashboard-sidebar .sidebar-menu-group>div{margin-top:5px;margin-bottom:5px;font-size:10px;font-weight:700;color:#5262ff}
.participant-dashboard-sidebar :deep(.techverse-sidebar-link){min-height:33px;height:33px;font-size:13px}
.participant-dashboard-sidebar .sidebar-bottom{margin-top:0;margin-bottom:4px}
.participant-dashboard-sidebar .sidebar-bottom>div:last-child{margin-top:4px}
</style>
<style scoped>
.participant-dashboard-sidebar.w-14{width:72px}.collapsed-avatar{display:grid;place-items:center;width:42px;height:42px;border:3px solid white;outline:2px solid #c4cfff;border-radius:50%;background:linear-gradient(120deg,#86baff,#b298ff);color:white;font-weight:750;margin:0 auto 12px}.collapsed-theme{display:grid;place-items:center;width:34px;height:34px;border:1px solid #dce3fa;border-radius:10px;background:white;color:#535dff;margin:4px auto}.participant-dashboard-sidebar.w-14 .sidebar-menu-group{margin:5px auto}.participant-dashboard-sidebar.w-14 :deep(.techverse-sidebar-link){width:40px;height:40px;min-height:40px}.participant-dashboard-sidebar.w-14 .sidebar-support{margin:0 10px}
</style>
<style scoped>
.sidebar-brand{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:12px;min-height:58px;box-sizing:border-box;width:100%;flex-shrink:0}.sidebar-brand-link{display:flex;align-items:center;gap:8px;min-width:0;color:#1d2342}.sidebar-brand-link img{width:32px;height:32px;object-fit:contain;flex:none}.sidebar-brand-link strong{font-size:13px;font-weight:750}.sidebar-fold,.sidebar-compact-controls button{display:grid;place-items:center;flex:none;width:31px;height:31px;border:1px solid #dce3fa;border-radius:8px;background:white;color:#535dff}.sidebar-compact-controls{display:flex;flex-direction:column;align-items:center;gap:7px;margin:10px 0 12px}.sidebar-compact-controls button[aria-label=Keluar]{color:#e95d66}.participant-dashboard-sidebar .sidebar-support{margin-top:5px;padding-top:4px;border:0;background:transparent}.participant-dashboard-sidebar.w-14 .sidebar-brand{justify-content:center;padding:12px 4px}.participant-dashboard-sidebar.w-14 .sidebar-support{margin-top:5px}.participant-dashboard-sidebar.w-14 .sidebar-menu-group{margin:3px auto}.participant-dashboard-sidebar.w-14 :deep(.techverse-sidebar-link){height:35px;min-height:35px}.sidebar-brand button:hover,.sidebar-compact-controls button:hover{background:#ecefff}
:global(html[data-theme=dark] .sidebar-brand-link){color:#e1e7f5}:global(html[data-theme=dark] .sidebar-fold),:global(html[data-theme=dark] .sidebar-compact-controls button){background:#192138;border-color:#354165;color:#bac9ff}
</style>
<style scoped>
.sidebar-logo-frame{display:block;width:150px;height:36px;overflow:hidden}.sidebar-brand-link .sidebar-logo-frame img{display:block;width:150px;height:36px;object-fit:contain;max-width:none}.participant-dashboard-sidebar.w-14 .sidebar-logo-frame{width:32px;height:32px}.participant-dashboard-sidebar.w-14 .sidebar-logo-frame img{width:96px;height:32px;object-fit:contain}
</style>
<style scoped>
.sidebar-logo-frame{width:145px;height:38px;overflow:visible}.sidebar-brand-link .sidebar-logo-frame img{width:132px;height:38px;object-fit:contain}.participant-dashboard-sidebar.w-14 .sidebar-brand{flex-direction:column-reverse;gap:8px;padding:10px 4px}.participant-dashboard-sidebar.w-14 .sidebar-logo-frame{width:38px;height:26px;overflow:visible}.sidebar-logo-frame svg{display:block;width:38px;height:26px;overflow:hidden}
</style>
