<template>
	<figure v-if="videoId" class="lesson-youtube"><div class="lesson-youtube-player"><iframe ref="frame" :key="videoId" class="youtube-video" :src="src" title="Video pembelajaran YouTube" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" @load="listen" /></div><figcaption v-if="caption">{{ caption }}</figcaption></figure>
</template>
<script setup>
import {computed,onBeforeUnmount,onMounted,ref} from 'vue'
import {getYouTubeId} from '@/utils/video'
import {consumeAutoplay} from '@/utils/learningPreferences'
const props=defineProps({url:String,caption:String})
const emit=defineEmits(['ended'])
const videoId=computed(()=>getYouTubeId(props.url))
const frame=ref(null)
// Set when the previous lesson's video ended and "Putar video berikutnya otomatis" moved here.
const autoplay=consumeAutoplay()
const src=computed(()=>`https://www.youtube.com/embed/${videoId.value}?enablejsapi=1&controls=1&playsinline=1&rel=0${autoplay?'&autoplay=1':''}`)
// The YouTube iframe API reports player state over postMessage once we subscribe.
function listen(){
	const target=frame.value?.contentWindow
	if(!target)return
	target.postMessage(JSON.stringify({event:'listening',id:videoId.value,channel:'widget'}),'https://www.youtube.com')
	target.postMessage(JSON.stringify({event:'command',func:'addEventListener',args:['onStateChange'],id:videoId.value,channel:'widget'}),'https://www.youtube.com')
}
let endedSent=false
function onMessage(event){
	if(!/^https:\/\/www\.youtube(-nocookie)?\.com$/.test(event.origin)||event.source!==frame.value?.contentWindow)return
	let data
	try{data=typeof event.data==='string'?JSON.parse(event.data):event.data}catch{return}
	const state=data?.event==='onStateChange'?data.info:data?.event==='infoDelivery'?data.info?.playerState:undefined
	if(state===1)endedSent=false
	if(state===0&&!endedSent){endedSent=true;emit('ended')}
}
onMounted(()=>window.addEventListener('message',onMessage))
onBeforeUnmount(()=>window.removeEventListener('message',onMessage))
</script>
<style scoped>
.lesson-youtube{margin:16px 0;width:100%;min-width:0}.lesson-youtube-player{aspect-ratio:16/9;border-radius:14px;overflow:hidden;background:#10131a}.lesson-youtube iframe{display:block;width:100%;height:100%;border:0}.lesson-youtube figcaption{white-space:pre-wrap;overflow-wrap:anywhere;margin-top:12px;font-size:var(--lesson-font-size,14px);line-height:1.8;color:inherit}
</style>
