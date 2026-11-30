<template><iframe :src="source" class="admin-studio-frame" title="TRAMAVERSE Admin Studio" /></template>
<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
const route=useRoute()
const source=computed(()=>{
	const params=new URLSearchParams({v:'2',visit:String(Date.now())})
	for(const key of ['course','quiz','lesson']) if(typeof route.query[key]==='string') params.set(key,route.query[key])
	const sections=['dashboard','home-content','roadmap','dashboard-peserta','konten','kursus','editor','lab','kuis','peserta','penjualan','diskusi','penilaian','pengaturan','profil','belajar','sertifikat','notifikasi','admins','permissions','audit','pricing','videos','enrollment','keuangan']
	const section=sections.includes(route.query.section)?route.query.section:'dashboard'
	return `/assets/lms/admin-panel/index.html?${params}#${section}`
})
</script>
<style scoped>.admin-studio-frame{display:block;width:100%;height:100dvh;border:0;background:#f2f4f8}</style>
