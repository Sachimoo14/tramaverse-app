import { defineStore } from 'pinia'
import { createResource } from 'frappe-ui'

export const usersStore = defineStore('lms-users', () => {
	let userResource = createResource({
		url: 'lms.lms.api.get_user_info',
		transform(data) {
			if((data?.is_system_manager||data?.is_lms_admin) && new URLSearchParams(window.location.search).get('studentPreview')==='1') {
				return {...data,name:"preview-student",username:"preview-student",user_image:"",bio:"",headline:"",full_name:"Pratinjau Peserta",email:"",roles:[],admin_permissions:{},is_lms_admin:false,is_cms_admin:false,is_admin_preview:true,is_system_manager:false,is_moderator:false,is_instructor:false,is_evaluator:false,is_student:true}
			}
			return data
		},
		onError(error) {
			if (error && error.exc_type === 'AuthenticationError') {
				window.location.href = '/login'
			}
		},
	})

	const allUsers = createResource({
		url: 'lms.lms.api.get_all_users',
		cache: ['allUsers'],
	})

	return {
		userResource,
		allUsers,
	}
})
