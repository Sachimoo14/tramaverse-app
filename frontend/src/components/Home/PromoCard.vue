<template>
 <article class="promo-card" :class="{'promo-featured':featured}">
  <router-link :to="blogDestination(item)" :aria-label="item.title" class="promo-image"><BlogCover :item="item" /></router-link>
  <div class="promo-card-body"><span v-if="featured" class="promo-latest">Terbaru</span><h3>{{ item.title }}</h3><time :datetime="item.published_on">{{ blogDate(item) }}</time><router-link :to="blogDestination(item)" class="promo-button">Lihat Promo</router-link></div>
 </article>
</template>
<script setup>
import BlogCover from './BlogCover.vue'
import { blogDestination,blogDate } from '@/utils/blog'
defineProps({item:{type:Object,required:true},featured:Boolean})
</script>
<style scoped>
.promo-card{display:flex;flex-direction:column;min-width:0;overflow:hidden;border:1px solid #dee0f1;border-radius:18px;background:white;color:#1f2853}.promo-image{display:block;min-width:0}.promo-image :deep(.blog-cover){width:100%;aspect-ratio:16/9;height:auto}.promo-card-body{display:flex;flex-direction:column;align-items:flex-start;gap:18px;flex:1;padding:22px}.promo-card-body h3{font-size:20px;line-height:1.4;font-weight:750;margin:0;overflow-wrap:anywhere}.promo-button{display:inline-flex;align-items:center;justify-content:center;min-height:42px;margin-top:auto;padding:0 22px;border-radius:99px;background:#1f2853;color:white;font-size:14px;font-weight:700}.promo-button:hover{background:#3658ff}.promo-card a:focus-visible{outline:3px solid #3658ff;outline-offset:-3px}
</style>
<style scoped>
.promo-card{height:100%}.promo-card:not(.promo-featured) .promo-card-body{display:grid;grid-template-rows:78px 22px 42px;gap:14px;align-content:start}.promo-card:not(.promo-featured) h3{font-size:18px;line-height:26px;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}.promo-card-body time{display:block;font-size:12px;line-height:22px;color:#5a5d77}.promo-featured{position:relative;min-height:440px;border:0;color:#fff}.promo-featured .promo-image{position:absolute;inset:0}.promo-featured .promo-image :deep(.blog-cover){height:100%;aspect-ratio:auto}.promo-featured .promo-card-body{position:relative;justify-content:flex-end;gap:12px;padding:100px 30px 28px;background:linear-gradient(transparent 20%,#141834eb 85%);pointer-events:none}.promo-featured .promo-card-body h3{font-size:26px;line-height:1.3;min-height:68px}.promo-featured time{color:white}.promo-latest{align-self:flex-start;border-radius:99px;background:#684df6;padding:5px 12px;color:white;font-size:12px;font-weight:700}.promo-featured .promo-button{margin-top:0;background:#fff;color:#1f2853;pointer-events:auto}.promo-featured .promo-button:hover{background:#e8eaff}
@media(max-width:600px){.promo-featured{min-height:380px}.promo-featured .promo-card-body{padding:80px 24px 24px}.promo-featured .promo-card-body h3{font-size:23px}}
</style>
