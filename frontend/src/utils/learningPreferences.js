import { createResource } from 'frappe-ui'

// One cached copy shared by Pengaturan, the quiz, and the lesson player.
export const learningPreferences = createResource({
	url: 'lms.lms.participant_dashboard.get_learning_preferences',
	cache: 'participantLearningPreferences',
})

export function loadLearningPreferences() {
	const guest = !/(^|;\s*)user_id=/.test(document.cookie) || /(^|;\s*)user_id=Guest(;|$)/.test(document.cookie)
	if (!guest && !learningPreferences.data && !learningPreferences.loading) learningPreferences.fetch().catch(() => null)
	return learningPreferences
}

// Auto-advance hands "start playing" to the next lesson's player through sessionStorage.
const AUTOPLAY_KEY = 'tramaverse-autoplay-next'
export function markAutoplay() {
	try { sessionStorage.setItem(AUTOPLAY_KEY, String(Date.now())) } catch { /* storage unavailable */ }
}
export function consumeAutoplay() {
	try {
		const stamp = Number(sessionStorage.getItem(AUTOPLAY_KEY))
		sessionStorage.removeItem(AUTOPLAY_KEY)
		return Boolean(stamp) && Date.now() - stamp < 30000
	} catch {
		return false
	}
}

export const reminderDays = [
	{ value: 'mon', label: 'Sen' },
	{ value: 'tue', label: 'Sel' },
	{ value: 'wed', label: 'Rab' },
	{ value: 'thu', label: 'Kam' },
	{ value: 'fri', label: 'Jum' },
	{ value: 'sat', label: 'Sab' },
	{ value: 'sun', label: 'Min' },
]
