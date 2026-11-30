import { ref } from 'vue'
import { call } from 'frappe-ui'
import { usersStore } from '@/stores/user'
import { errorMessage } from '@/utils/profile'

// Saves the chosen photo ('' = built-in character) and refreshes the sidebar user.
export function usePhotoChange(onSaved) {
	const { userResource } = usersStore()
	const open = ref(false)
	const saving = ref(false)
	const picker = ref(null)

	async function select(url) {
		saving.value = true
		try {
			const result = await call('lms.lms.participant_dashboard.set_profile_photo', { file_url: url })
			await Promise.all([userResource.reload(), onSaved?.(result.user_image)])
			open.value = false
		} catch (error) {
			picker.value?.setError(errorMessage(error, 'Foto profil belum dapat disimpan. Coba lagi.'))
			console.error('Unable to save profile photo', error)
		} finally {
			saving.value = false
		}
	}

	return { open, saving, picker, select }
}
