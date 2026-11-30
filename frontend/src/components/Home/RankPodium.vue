<template><div class="rank-podium" :class="{compact}"><div v-for="place in [2,1,3]" :key="place" class="podium-place" :class="'place-'+place"><template v-if="person(place)"><span v-if="place===1" class="podium-crown">♛</span><span class="rank-avatar"><img v-if="avatar(person(place))" :src="avatar(person(place))" alt="" @error="$event.target.hidden=true" /><b v-else>{{ initials(person(place).name) }}</b></span><strong>{{ compact?person(place).name.split(' ')[0]:person(place).name }}</strong><small>{{ format(person(place).points) }}{{ compact?'':' poin' }}</small><div class="podium-block"><b>{{ place }}</b><span v-if="!compact">Juara {{ place }}</span></div></template><template v-else><div class="podium-empty">Belum ada peserta</div><div class="podium-block"><b>{{ place }}</b></div></template></div></div></template>
<script setup>
import {defaultAvatar} from '@/utils/profile'
const props=defineProps({rows:{type:Array,default:()=>[]},compact:Boolean})
const person=place=>props.rows[place-1]
const avatar=person=>person.image || (person.is_me?defaultAvatar:'')
const initials=name=>name.split(' ').slice(0,2).map(s=>s[0]).join('')
const format=value=>new Intl.NumberFormat('id-ID').format(value||0)
</script>
