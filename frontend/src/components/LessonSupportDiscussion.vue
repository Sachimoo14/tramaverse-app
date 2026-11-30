<template>
 <section class="support-ui lesson-support-discussion"><SupportComposer compact :lesson="lesson" @sent="load"/><div v-if="topics.length" class="lesson-support-recent"><span>Percakapan Anda di lesson ini:</span><router-link v-for="topic in topics.slice(0,3)" :key="topic.name" :to="{name:'Discussions',query:{thread:topic.name}}"><b>{{ topic.title }}</b><span :class="topic.status">{{ statusLabel(topic.status) }}</span><small>{{ timeLabel(topic.modified) }}</small></router-link></div></section>
</template>
<script setup>
import {ref,onMounted} from 'vue'
import SupportComposer from '@/components/SupportComposer.vue'
import {supportCall,statusLabel,timeLabel} from '@/utils/supportDiscussions'
const props=defineProps({lesson:{type:String,required:true}}),topics=ref([])
async function load(){try{topics.value=await supportCall('inbox',{lesson:props.lesson})}catch{topics.value=[]}}
onMounted(load)
</script>
