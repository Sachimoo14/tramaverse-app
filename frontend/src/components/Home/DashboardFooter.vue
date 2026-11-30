<template>
 <div ref="host" class="dashboard-footer" aria-label="Footer TRAMAVERSE"><p v-if="error" role="alert" class="footer-load-error">Footer belum dapat dimuat. <button @click="loadFooter">Coba lagi</button></p></div>
</template>
<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { getLmsRoute } from '@/utils/basePath'
const host=ref(null),error=ref(false)
let observer,shadow,stage,footer,stopMotion,disposed=false,request=0
const assetBase=new URL('/assets/lms/landing/',window.location.origin)
const motion=()=>new Promise(resolve=>{
 if(window.tramaverseMountFooterMotion){resolve();return}
 const script=document.createElement('script');script.src=new URL('footer-motion.js?v=20261113-native-footer',assetBase).href;script.onload=resolve;script.onerror=resolve;document.head.append(script)
})
function resize(){
 if(!host.value||!stage||!footer)return
 const width=host.value.clientWidth,scale=width/1920,ratio=.8,inset=192
 Object.assign(stage.style,{width:'1920px',height:'844.8px',transform:'scale('+scale+')'})
 Object.assign(footer.style,{width:'1920px',height:'844.8px'})
 footer.style.setProperty('--footer-background-offset','38.4px')
 Object.assign(footer.querySelector('.footer-reference-layout').style,{position:'absolute',transform:'scale(.8)',top:'38.4px',left:'192px'})
 footer.querySelector('.footer-calendar').style.left=(31-inset/ratio)+'px'
 footer.querySelector('.footer-cap').style.right=(100-inset/ratio)+'px'
}
async function loadFooter(){
 const current=++request;error.value=false
 try{
  const response=await fetch(new URL('index.html?footer='+Date.now(),assetBase))
  if(!response.ok)throw Error('Footer unavailable')
  const home=new DOMParser().parseFromString(await response.text(),'text/html')
  const original=home.querySelector('.home-footer');if(!original)throw Error('Footer missing')
  if(disposed||current!==request)return
  stopMotion?.();observer?.disconnect()
  shadow=host.value.shadowRoot||host.value.attachShadow({mode:'open'});shadow.replaceChildren()
  home.querySelectorAll('head style').forEach(style=>shadow.append(style.cloneNode(true)))
  const sheets=[...home.querySelectorAll('link[rel="stylesheet"]')].map(link=>new Promise(resolve=>{const sheet=document.createElement('link');sheet.rel='stylesheet';sheet.href=new URL(link.getAttribute('href'),assetBase).href;sheet.onload=resolve;sheet.onerror=resolve;shadow.append(sheet)}))
  const style=document.createElement('style');style.textContent=':host{display:block;width:100%;aspect-ratio:25/11;position:relative;overflow:hidden;flex:none;background:transparent}.landing{position:absolute!important;left:0;top:0;background:transparent!important;min-height:0;overflow:visible!important;transform-origin:top left}.home-footer{margin:0!important;padding:0!important}.footer-reference-layout{position:absolute!important}';shadow.append(style)
  stage=document.createElement('div');stage.className='landing';stage.style.visibility='hidden';footer=original.cloneNode(true)
  footer.querySelectorAll('[src]').forEach(node=>node.setAttribute('src',new URL(node.getAttribute('src'),assetBase).href))
  footer.querySelectorAll('a').forEach(link=>{if((link.getAttribute('href')||'').startsWith('#')){link.href=getLmsRoute('courses')+'?catalog=1';link.target='_top'}})
  footer.querySelector('[data-menu="Home"]').href=getLmsRoute('')+'/'
  footer.querySelector('.home-footer-brand a').href=getLmsRoute('')+'/'
  footer.querySelector('[data-menu="Roadmap"]').href=getLmsRoute('roadmap')
  footer.querySelector('[data-menu="Blog"]').href=getLmsRoute('dashboard')+'#updates'
  try{const cms=await import(/* @vite-ignore */ new URL('/assets/lms/cms/public.js?v=3',location.origin).href);cms.applyFooter(footer,await cms.getPage('global',new URLSearchParams(location.search).get('cmsPreview')==='1'))}catch{}
  stage.append(footer);shadow.append(stage)
  await Promise.all(sheets)
  if(disposed||current!==request)return
  resize();stage.style.visibility='visible';observer=new ResizeObserver(resize);observer.observe(host.value)
  await motion();if(disposed||current!==request)return
  stopMotion=window.tramaverseMountFooterMotion?.(shadow)
 }catch{if(!disposed&&current===request)error.value=true}
}
onMounted(loadFooter)
onBeforeUnmount(()=>{disposed=true;++request;observer?.disconnect();stopMotion?.()})
</script>
<style scoped>
.dashboard-footer{display:block;position:relative;width:100%;aspect-ratio:25/11;flex:none;overflow:hidden;background:transparent}.footer-load-error{font-size:14px;padding:20px}.footer-load-error button{color:#5647ef;text-decoration:underline}
</style>
