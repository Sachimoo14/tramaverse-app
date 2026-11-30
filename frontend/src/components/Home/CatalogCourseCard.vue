<template>
	<article class="catalog-course-card" :data-course="course.name">
		<router-link :to="destination" class="catalog-course-cover" :aria-label="course.title">
			<img v-if="course.image && failedImage !== course.image" :src="course.image" :alt="course.title" @error="failedImage = course.image" />
			<span v-else class="catalog-cover-title">{{ course.title }}</span>
		</router-link>
		<div class="catalog-course-body">
			<div class="catalog-course-category"><img :src="iconBase + 'shield0.svg'" alt="" aria-hidden="true" />{{ course.category || 'Course' }}</div>
			<router-link :to="destination" class="catalog-course-title"><h3>{{ course.title }}</h3></router-link>
			<div class="catalog-course-tags">
				<div class="catalog-course-tags-row"><span v-for="badge in view.badges.slice(0, 3)" :key="badge.icon"><img :src="iconBase + badge.icon" alt="" aria-hidden="true" />{{ badge.text }}</span></div>
				<span><img :src="iconBase + view.badges[3].icon" alt="" aria-hidden="true" />{{ view.badges[3].text }}</span>
			</div>
			<div class="catalog-price-row"><strong class="catalog-course-price">{{ view.price }}</strong><del v-if="view.hasDiscount" class="catalog-original-price"><span class="catalog-sr-only">Harga sebelum diskon </span>{{ view.originalPrice }}</del></div>
			<router-link :to="destination" class="catalog-course-button">{{ view.isFree ? 'Lihat Course' : 'Order' }}</router-link>
		</div>
	</article>
</template>
<script setup>
import { computed, ref } from 'vue'
import { coursePresentation, iconBase } from '../../../../lms/public/course-card/presentation.js'
const props = defineProps({ course: { type: Object, required: true } })
const failedImage = ref(null)
const destination = computed(() => ({ name:'CourseDetail', params:{courseName:props.course.name} }))
const view = computed(() => coursePresentation(props.course))
</script>
<style src="../../../../lms/public/course-card/card.css"></style>
