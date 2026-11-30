import mascotImage from '@/assets/settings-mascot.png'

export const defaultAvatar = mascotImage

export const profileStatuses = ['Pelajar', 'Mahasiswa', 'Fresh graduate', 'Karyawan', 'Wiraswasta', 'Freelancer', 'Lainnya']

export const interestGroups = {
	Teknologi: ['Cyber Security', 'Jaringan Komputer', 'Cloud Computing', 'Programming', 'Web Development', 'Mobile Development', 'Data & AI', 'DevOps'],
	Kreatif: ['UI/UX Design', 'Desain Grafis', 'Video Editing'],
	Bisnis: ['Digital Marketing', 'Bisnis Digital'],
	'Pengembangan Diri': ['Public Speaking', 'Pengembangan Diri', 'Persiapan Karier'],
}

export const allInterests = Object.values(interestGroups).flat()

export const languages = [
	{ value: 'id', label: 'Bahasa Indonesia' },
	{ value: 'en', label: 'English' },
]

export const timeZones = [
	{ value: 'Asia/Jakarta', label: 'WIB (GMT+7)' },
	{ value: 'Asia/Makassar', label: 'WITA (GMT+8)' },
	{ value: 'Asia/Jayapura', label: 'WIT (GMT+9)' },
]

export function parseInterests(value) {
	if (Array.isArray(value)) return value
	return (value || '').split(',').map(item => item.trim()).filter(item => allInterests.includes(item))
}

// Same nine checks everywhere (sidebar, profile, edit page) so the percentage agrees.
export function profileChecklist(person = {}) {
	return [
		{ key: 'photo', label: 'Foto profil', done: Boolean(person.user_image) },
		{ key: 'name', label: 'Nama lengkap', done: Boolean(person.full_name?.trim()) },
		{ key: 'username', label: 'Username', done: Boolean(person.username?.trim()) },
		{ key: 'phone', label: 'Nomor WhatsApp', done: Boolean(person.mobile_no?.trim()) },
		{ key: 'city', label: 'Kota', done: Boolean(person.city?.trim()) },
		{ key: 'status', label: 'Status / pekerjaan', done: Boolean(person.profession) },
		{ key: 'college', label: 'Institusi / perusahaan', done: Boolean(person.college?.trim()) },
		{ key: 'interests', label: 'Minat', done: parseInterests(person.interests ?? person.interest).length > 0 },
		{ key: 'links', label: 'Tautan LinkedIn / GitHub', done: Boolean(person.linkedin?.trim() || person.github?.trim()) },
	]
}

export function profileCompleteness(person = {}) {
	const items = profileChecklist(person)
	return Math.round((items.filter(item => item.done).length / items.length) * 100)
}

export function joinedLabel(date) {
	if (!date) return ''
	const parsed = new Date(String(date).replace(' ', 'T'))
	if (Number.isNaN(parsed.getTime())) return ''
	return `Bergabung ${parsed.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}`
}

export function errorMessage(error, fallback) {
	const raw = error?.messages?.[0] || error?.message || ''
	return raw && !/^\w+Error$/.test(raw) ? raw.replace(/<[^>]+>/g, '') : fallback
}
