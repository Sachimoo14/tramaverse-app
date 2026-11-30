<template>
	<span class="profile-avatar" :class="{ round }" :style="{ width: `${size}px`, height: `${size}px` }">
		<img v-if="src" :src="src" :alt="alt" class="photo" />
		<img v-else :src="defaultAvatar" :alt="alt" class="mascot" />
	</span>
</template>

<script setup>
import { defaultAvatar } from '@/utils/profile'

defineProps({
	src: { type: String, default: '' },
	size: { type: Number, default: 88 },
	alt: { type: String, default: 'Foto profil' },
	round: { type: Boolean, default: false },
})
</script>

<style scoped>
.profile-avatar{position:relative;display:block;flex:none;overflow:hidden;border:3px solid #fff;border-radius:18px;background:linear-gradient(140deg,#3e63ff 0%,#5a49ff 55%,#7c3df2 100%);box-shadow:0 0 0 1px rgba(79,91,255,.25),0 6px 16px rgba(37,42,110,.18);box-sizing:border-box}
.profile-avatar.round{border-radius:50%}
.profile-avatar img{display:block;width:100%;height:100%}
.photo{object-fit:cover}
.mascot{object-fit:cover;object-position:50% 20%;transform:scale(1.18) translateY(6%)}
</style>
