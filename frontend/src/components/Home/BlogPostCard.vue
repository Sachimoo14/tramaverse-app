<template>
 <router-link :to="blogDestination(item)" class="blog-post-card" :title="item.title">
  <BlogCover :item="item" class="post-cover" />
  <div class="post-copy"><div class="post-topic"><span>{{ item.course_category || item.category || 'Umum' }}</span></div><h3>{{ item.title }}</h3><small>{{ metadata || blogDate(item) }}</small></div>
 </router-link>
</template>
<script setup>
import BlogCover from './BlogCover.vue'
import { blogDestination,blogDate } from '@/utils/blog'
defineProps({item:{type:Object,required:true},metadata:{type:String,default:''}})
</script>
<style scoped>
.blog-post-card{display:flex;flex-direction:column;min-width:0;height:100%;overflow:hidden;border:1px solid #dee0f1;border-radius:16px;background:#fff;color:#1f2853;text-decoration:none;transition:box-shadow .18s,border-color .18s}.post-cover{width:100%;height:auto;aspect-ratio:16/9;flex:none}.post-copy{display:grid;grid-template-rows:28px 78px minmax(22px,auto);gap:10px;padding:22px;min-width:0;flex:1}.post-topic{min-width:0;display:flex;align-items:center}.post-topic span{display:block;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:4px 11px;border-radius:99px;background:#eeeff8;color:#283661;font-size:12px;line-height:18px;font-weight:600}.post-copy h3{margin:0;font-size:18px;font-weight:700;line-height:26px;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}.post-copy small{align-self:start;font-size:12px;line-height:20px;color:#5a5d77;overflow-wrap:anywhere}.blog-post-card:hover{border-color:#aeb8ed;box-shadow:0 6px 18px #1f285312}.blog-post-card:focus-visible{outline:3px solid #3658ff;outline-offset:3px}
@media(max-width:600px){.post-copy{padding:20px}}
</style>
