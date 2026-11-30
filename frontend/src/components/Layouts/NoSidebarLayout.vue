<template>
	<div class="relative flex h-full flex-col" :class="{ 'participant-theme-scope': session.isLoggedIn && !String(route.name).startsWith('AdminStudio') }">
		<div class="h-full flex-1">
			<div class="flex h-screen text-base bg-surface-base">
				<div class="w-full overflow-auto" id="scrollContainer">
					<slot />
				</div>
			</div>
		</div>
	</div>
</template>
<script setup>
import { useRoute } from 'vue-router'
import { sessionStore } from '@/stores/session'

const route = useRoute()
const session = sessionStore()
</script>
