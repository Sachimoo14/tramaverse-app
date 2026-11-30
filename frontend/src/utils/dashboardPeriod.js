export function monthKey(date) {
	return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

export function defaultPeriod(now = new Date()) {
	return {
		from: monthKey(new Date(now.getFullYear(), now.getMonth() - 5, 1)),
		to: monthKey(now),
	}
}

function monthIndex(value) {
	if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(value)) return null
	const [year, month] = value.split('-').map(Number)
	return year >= 1 ? year * 12 + month - 1 : null
}

export function periodError(from, to) {
	if (monthIndex(from) === null || monthIndex(to) === null) return 'Pilih bulan awal dan bulan akhir yang valid.'
	return to < from ? 'Bulan akhir tidak boleh sebelum bulan awal.' : ''
}

export function activityMonths(from, to, activity = []) {
	if (periodError(from, to)) return []
	const counts = new Map()
	for (const row of activity) {
		const key = String(row.date).slice(0, 7)
		counts.set(key, (counts.get(key) || 0) + 1)
	}
	const start = monthIndex(from), end = monthIndex(to)
	return Array.from({ length: end - start + 1 }, (_, i) => {
		const index = start + i
		const date = new Date(2000, index % 12, 1)
		date.setFullYear(Math.floor(index / 12))
		const key = monthKey(date)
		return { key, label: date.toLocaleDateString('id-ID', { month: 'short', year: '2-digit' }), count: counts.get(key) || 0 }
	})
}

export const chartX = (index, count) => count === 1 ? 500 : 25 + index * 950 / (count - 1)
