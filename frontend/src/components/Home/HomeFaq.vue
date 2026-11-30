<template>
 <div ref="host" class="home-shared-faq" aria-label="FAQ TRAMAVERSE"><p v-if="error" role="alert">FAQ belum dapat dimuat. <button @click="loadFaq">Coba lagi</button></p></div>
</template>
<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
const host=ref(null),error=ref(false)
const base=new URL('/assets/lms/landing/',window.location.origin)
let observer,stage,disposed=false,request=0
function resize(){
 if(!host.value||!stage)return
 const width=host.value.clientWidth,scale=Math.min(width,1320)/1920
 stage.style.transform='scale('+scale+')'
 stage.style.left=((width-1920*scale)/2)+'px'
 host.value.style.height=(stage.offsetHeight*scale)+'px'
}
async function loadFaq(){
 const current=++request;error.value=false
 try{
  const response=await fetch(new URL('index.html?faq='+Date.now(),base))
  if(!response.ok)throw Error('FAQ unavailable')
  const home=new DOMParser().parseFromString(await response.text(),'text/html')
  const original=home.querySelector('.home-faq');if(!original)throw Error('FAQ missing')
  if(disposed||current!==request)return
  observer?.disconnect()
  const shadow=host.value.shadowRoot||host.value.attachShadow({mode:'open'})
  shadow.replaceChildren()
  home.querySelectorAll('head style').forEach(n=>shadow.append(n.cloneNode(true)))
  const sheets=[...home.querySelectorAll('link[rel="stylesheet"]')].map(link=>new Promise(resolve=>{const sheet=document.createElement('link');sheet.rel='stylesheet';sheet.href=new URL(link.getAttribute('href'),base).href;sheet.onload=resolve;sheet.onerror=resolve;shadow.append(sheet)}))
  const style=document.createElement('style');style.textContent=':host{display:block;position:relative;width:100%;flex:none}.landing{position:absolute!important;top:0;width:1920px;height:auto!important;min-height:0;display:flow-root;overflow:visible!important;background:transparent!important;transform-origin:top left}.home-faq{opacity:1!important}';shadow.append(style)
  stage=document.createElement('div');stage.className='landing';stage.style.visibility='hidden'
  const faq=original.cloneNode(true)
  faq.querySelectorAll('[src]').forEach(n=>n.setAttribute('src',new URL(n.getAttribute('src'),base).href))
  faq.querySelectorAll('details').forEach(n=>n.removeAttribute('name'))
  try{const cms=await import(/* @vite-ignore */ new URL('/assets/lms/cms/public.js?v=3',location.origin).href);cms.applyFaq(faq,await cms.getPage('global',new URLSearchParams(location.search).get('cmsPreview')==='1'))}catch{}
  stage.append(faq);shadow.append(stage)
  await Promise.all(sheets)
  if(disposed||current!==request)return
  resize();stage.style.visibility='visible'
  observer=new ResizeObserver(resize);observer.observe(stage);observer.observe(host.value)
 }catch{if(!disposed&&current===request)error.value=true}
}
onMounted(loadFaq)
onBeforeUnmount(()=>{disposed=true;++request;observer?.disconnect()})
</script>
<style scoped>
.home-shared-faq{display:block;position:relative;width:100%;flex:none;min-height:1px}.home-shared-faq>p{padding:24px}.home-shared-faq button{color:#6848fa;text-decoration:underline}
</style>
