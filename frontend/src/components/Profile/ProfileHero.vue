<template>
	<section class="profile-hero">
		<div class="hero-avatar">
			<ProfileAvatar :src="avatar" :size="88" :alt="`Foto profil ${title}`" />
			<button v-if="editable" type="button" class="avatar-edit" aria-label="Ganti foto profil" @click="$emit('edit-photo')">
				<Pencil :size="13" />
			</button>
		</div>
		<div class="hero-copy">
			<nav class="hero-crumb" aria-label="Breadcrumb">
				<router-link :to="{ name: 'Dashboard' }">Dasbor</router-link>
				<span aria-hidden="true">/</span>
				<span>{{ crumb }}</span>
			</nav>
			<h1>{{ title }}</h1>
			<p>{{ subtitle }}</p>
			<div class="hero-progress">
				<span class="bar" aria-hidden="true"><i :style="{ width: `${completeness}%` }"></i></span>
				<router-link v-if="progressLink" :to="progressLink">Profil {{ completeness }}% lengkap →</router-link>
				<span v-else>Profil {{ completeness }}% lengkap</span>
			</div>
		</div>
		<div class="hero-side"><slot /></div>
		<img :src="defaultAvatar" alt="" class="hero-mascot" aria-hidden="true" />
	</section>
</template>

<script setup>
import { Pencil } from 'lucide-vue-next'
import ProfileAvatar from '@/components/Profile/ProfileAvatar.vue'
import { defaultAvatar } from '@/utils/profile'

defineProps({
	avatar: { type: String, default: '' },
	crumb: { type: String, required: true },
	title: { type: String, required: true },
	subtitle: { type: String, default: '' },
	completeness: { type: Number, default: 0 },
	progressLink: { type: [Object, String], default: null },
	editable: { type: Boolean, default: false },
})
defineEmits(['edit-photo'])
</script>

<style scoped>
.profile-hero{position:relative;display:flex;align-items:center;gap:14px;min-height:150px;padding:24px 180px 24px 24px;border-radius:22px;overflow:hidden;color:#fff;background:linear-gradient(90deg,#141a3e 0%,#1b2058 42%,#3134b8 76%,#5a47f0 100%);box-sizing:border-box}
.profile-hero:before{position:absolute;inset:0;content:"";pointer-events:none;background-image:linear-gradient(rgba(255,255,255,.06) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.06) 1px,transparent 1px);background-size:22px 22px;-webkit-mask-image:linear-gradient(90deg,transparent 35%,#000 75%);mask-image:linear-gradient(90deg,transparent 35%,#000 75%)}
.hero-avatar{position:relative;z-index:1;flex:none}
.avatar-edit{position:absolute;right:-8px;bottom:-6px;display:grid;place-items:center;width:28px;height:28px;border:2px solid #fff;border-radius:50%;background:#3d5afe;color:#fff;cursor:pointer}
.avatar-edit:hover{background:#2f48e0}
.hero-copy{position:relative;z-index:1;min-width:0;flex:1}
.hero-crumb{display:flex;gap:4px;font-size:12px;color:rgba(255,255,255,.8)}
.hero-crumb a{color:inherit;text-decoration:none}.hero-crumb a:hover{text-decoration:underline}
.profile-hero h1{margin:4px 0 2px;font-size:28px;line-height:1.2;font-weight:800;letter-spacing:-.01em;color:#fff}
.profile-hero p{margin:0;font-size:15px;color:rgba(255,255,255,.9);overflow-wrap:anywhere}
.hero-progress{display:flex;align-items:center;gap:10px;margin-top:10px;font-size:12px;font-weight:700;color:#6fe3f5}
.hero-progress .bar{display:block;width:180px;height:5px;border-radius:9px;background:rgba(255,255,255,.22);overflow:hidden}
.hero-progress .bar i{display:block;height:100%;border-radius:inherit;background:#5ee0f0}
.hero-progress a{color:inherit;text-decoration:none}.hero-progress a:hover{text-decoration:underline}
.hero-side{position:relative;z-index:1;display:flex;align-items:center;gap:10px}
.hero-mascot{position:absolute;right:-34px;bottom:-26px;z-index:0;width:auto;height:180px;pointer-events:none}
.profile-hero :deep(a:focus-visible),.profile-hero button:focus-visible{outline:2px solid #fff;outline-offset:3px}
@media(max-width:1100px){.profile-hero{flex-wrap:wrap;padding-right:150px}.hero-side{flex-basis:100%;flex-wrap:wrap}.hero-mascot{height:150px}}
@media(max-width:650px){.profile-hero{padding:20px;gap:12px}.hero-mascot{display:none}.profile-hero h1{font-size:23px}.profile-hero p{font-size:13px}.hero-progress .bar{width:120px}}
</style>
