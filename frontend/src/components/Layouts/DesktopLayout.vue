<template>
	<div
		class="techverse-shell flex h-screen w-screen"
		:class="{ 'flex-col': isPublicLanding }"
	>
		<div
			v-if="!isPublicLanding"
			class="techverse-sidebar-frame h-full border-e bg-surface-sidebar"
		>
			<AppSidebar />
		</div>
		<div
			class="techverse-main flex-1 flex flex-col h-full overflow-auto bg-surface-base"
		>
			<slot />
		</div>
	</div>
</template>
<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import AppSidebar from '@/components/Sidebar/AppSidebar.vue'
import { sessionStore } from '@/stores/session'

const route = useRoute()
const session = sessionStore()
const isPublicLanding = computed(
	() => route.name === 'Courses' && !session.isLoggedIn
)
</script>
