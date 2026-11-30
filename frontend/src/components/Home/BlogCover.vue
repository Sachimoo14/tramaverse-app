<template>
 <div class="blog-cover" :style="{background:featured?theme.cover:theme.tint,color:featured?'#ffffff55':theme.accent}">
  <span v-if="backdrop && item.image && broken!==item.image" class="blog-cover-backdrop" :style="{backgroundImage:'url('+JSON.stringify(item.image)+')'}" aria-hidden="true" />
  <img v-if="item.image && broken!==item.image" :src="item.image" :alt="item.title" @error="broken=item.image" />
  <component v-else :is="theme.icon" :size="featured?106:46" :stroke-width="1.5" aria-hidden="true" />
 </div>
</template>
<script setup>
import { computed,ref } from 'vue'
import { blogThemes } from '@/utils/blog'
const props=defineProps({item:{type:Object,required:true},featured:Boolean,backdrop:Boolean})
const broken=ref(''),theme=computed(()=>blogThemes[props.item.category]||blogThemes.Artikel)
</script>
<style scoped>
.blog-cover{display:flex;align-items:center;justify-content:center;min-width:0;overflow:hidden;aspect-ratio:16/9;position:relative}.blog-cover img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.blog-cover-backdrop{position:absolute;inset:-10px;background-size:cover;background-position:center;filter:blur(10px);opacity:.55}
</style>
