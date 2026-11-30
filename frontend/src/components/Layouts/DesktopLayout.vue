<template>
	<div
		class="techverse-shell flex h-screen w-screen"
		:class="{ 'flex-col': isPublicLanding, 'participant-theme-scope': session.isLoggedIn && !String(route.name).startsWith('AdminStudio') }"
	>
		<div
			v-if="!isPublicLanding"
			class="techverse-sidebar-frame h-full border-e bg-surface-sidebar"
		>
			<AppSidebar />
		</div>
		<div
			class="techverse-main flex-1 flex flex-col h-full overflow-auto bg-surface-base"
			:class="{ 'public-home-background': isPublicLanding, 'participant-page-background': session.isLoggedIn && !['NewsEvents', 'NewsEventDetail', 'BlogCategory'].includes(route.name) && !String(route.name).startsWith('AdminStudio') }"
		>
			<LearnerHeader v-if="!isPublicLanding && session.isLoggedIn" />
			<slot />
		</div>
	</div>
</template>
<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import AppSidebar from '@/components/Sidebar/AppSidebar.vue'
import LearnerHeader from './LearnerHeader.vue'
import { sessionStore } from '@/stores/session'

const route = useRoute()
const session = sessionStore()
const isPublicLanding = computed(
	() => ['Courses', 'CourseDetail', 'NewsEvents', 'NewsEventDetail', 'BlogCategory', 'Roadmap'].includes(route.name) && !session.isLoggedIn
)
</script>
<style scoped>
.techverse-main.public-home-background { background: #fff; }
</style>
