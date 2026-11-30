// Formulas (KaTeX) and charts authored in Admin Studio share one renderer with the Studio:
// /assets/lms/admin-panel/tv-visuals.js. It is loaded only when content actually needs it.
let loader = null

function loadVisuals() {
	if (window.TramaVisuals) return Promise.resolve(window.TramaVisuals)
	loader ||= new Promise((resolve, reject) => {
		const script = document.createElement('script')
		script.src = '/assets/lms/admin-panel/tv-visuals.js?v=2'
		script.async = true
		script.onload = () => resolve(window.TramaVisuals)
		script.onerror = () => {
			loader = null
			reject(new Error('Visual renderer unavailable'))
		}
		document.head.append(script)
	})
	return loader
}

export function renderVisuals(root) {
	if (!root?.querySelector?.('.tv-math[data-tex],.tv-chart[data-chart],.tv-video[data-src],.tv-callout')) return
	// Fallback text / data table stays visible if the renderer cannot load.
	loadVisuals()
		.then((visuals) => visuals?.render(root))
		.catch((error) => console.warn(error.message))
}
