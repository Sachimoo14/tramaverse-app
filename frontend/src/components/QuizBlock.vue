<template>
	<GameQuiz v-if="user.data && game" :bundle="bundle.data" :key="quiz" />
	<Quiz v-else-if="user.data && !bundle.loading" :quizName="quiz"></Quiz>
	<p v-else-if="user.data" role="status">Memuat kuis...</p>
	<div v-else class="border rounded-md text-center py-20">
		<div>
			{{ __('Please login to access the quiz.') }}
		</div>
		<Button @click="redirectToLogin()" class="mt-2">
			<span>
				{{ __('Login') }}
			</span>
		</Button>
	</div>
</template>
<script setup>
import { inject,computed,watch } from 'vue'
import { Button,createResource } from 'frappe-ui'
import Quiz from '@/components/Quiz.vue'
import GameQuiz from '@/components/GameQuiz.vue'

const user = inject('$user')
const props = defineProps({
	quiz: {
		type: String,
		required: true,
	},
})
const bundle=createResource({url:'lms.lms.utils.get_quiz_with_questions',makeParams:()=>({quiz:props.quiz})})
watch(()=>[user.data,props.quiz],()=>{if(user.data)bundle.fetch()},{immediate:true})
const game=computed(()=>bundle.data?.presentation?.mode==='game' && Object.values(bundle.data.questions_by_name||{}).every(q=>q.type==='Choices'))

const redirectToLogin = () => {
	window.location.href = `/login`
}
</script>
