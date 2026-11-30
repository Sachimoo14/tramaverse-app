<template>
	<FrappeUIProvider>
		<Layout class="isolate text-p-base">
			<router-view />
		</Layout>
		<NotificationPanel />
		<InstallPrompt v-if="isMobile && !settings.data?.disable_pwa" />
		<Dialogs />
	</FrappeUIProvider>
</template>
<script setup>
import { FrappeUIProvider } from 'frappe-ui'
import { Dialogs } from '@/utils/dialogs'
import { computed } from 'vue'
import { useScreenSize } from './utils/composables'
import { useSettings } from '@/stores/settings'
import { useRoute } from 'vue-router'
import DesktopLayout from './components/Layouts/DesktopLayout.vue'
import MobileLayout from './components/Layouts/MobileLayout.vue'
import NoSidebarLayout from './components/Layouts/NoSidebarLayout.vue'
import InstallPrompt from './components/InstallPrompt.vue'
import NotificationPanel from '@/components/Notifications/NotificationPanel.vue'
import { sessionStore } from '@/stores/session'

const { isMobile } = useScreenSize()
const route = useRoute()
const { settings } = useSettings()
const session = sessionStore()

// Derive the layout from the current route, not a navigation guard. Flipping it
// in beforeEach swaps the layout the instant a navigation starts — before a lazy
// route component resolves — which re-mounts <router-view> while the old page is
// still showing, flashing it back into view. A route-driven computed changes in
// the same tick as the route, so the swap and the page change happen together.
const noSidebar = computed(
	() => route.query.cmsPreview==='1' || route.query.website==='1' || (route.name==='Courses' && (route.query.catalog!=='1' || !session.isLoggedIn)) || (['Roadmap','NewsEvents','BlogCategory','NewsEventDetail'].includes(route.name) && route.query.learner!=='1' && route.query.studentPreview!=='1') || ['AdminStudio','AdminStudioDiscussions'].includes(route.name) || (Boolean(route.query.fromLesson) && route.name !== 'Courses') || route.path === '/persona'
)

const Layout = computed(() => {
	if (noSidebar.value) {
		return NoSidebarLayout
	}
	if (isMobile.value) {
		return MobileLayout
	}
	return DesktopLayout
})
</script>
