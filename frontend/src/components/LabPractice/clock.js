import { onBeforeUnmount, reactive } from 'vue'

// Clock shown in the lab desktop's taskbar/panel, updated every 15 seconds.
export function useLabClock() {
	const clock = reactive({ time: '', date: '' })
	const pad = n => String(n).padStart(2, '0')
	const tick = () => {
		const now = new Date()
		clock.time = `${pad(now.getHours())}:${pad(now.getMinutes())}`
		clock.date = `${now.getDate()}/${now.getMonth() + 1}/${now.getFullYear()}`
	}
	tick()
	const timer = setInterval(tick, 15000)
	onBeforeUnmount(() => clearInterval(timer))
	return clock
}
