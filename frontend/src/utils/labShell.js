import { reactive } from 'vue'

// Browser-only terminal for Lab Practice. Nothing runs on a real machine: files and
// scenario commands (nmap, curl, …) come from the lab the admin authored.

const lines = text => String(text ?? '').replace(/\r/g, '').split('\n')

function customOutput(commands, input, caseless) {
	const norm = value => {
		const v = String(value || '').trim().replace(/\s+/g, ' ')
		return caseless ? v.toLowerCase() : v
	}
	const typed = norm(input)
	for (const item of commands || []) {
		const cmd = norm(item.cmd)
		if (!cmd) continue
		if (cmd.endsWith('*') ? typed.startsWith(cmd.slice(0, -1).trim()) : typed === cmd) return item.output
	}
	return null
}

function stamp(date = new Date()) {
	const p = n => String(n).padStart(2, '0')
	return `${p(date.getDate())}/${p(date.getMonth() + 1)}/${date.getFullYear()}  ${p(date.getHours())}:${p(date.getMinutes())}`
}

function linuxShell(lab) {
	const user = lab.user || 'student'
	const host = lab.hostname || 'lab'
	const home = '/home/' + user
	const files = new Map()
	const dirs = new Set(['/', '/home', home])
	const resolve = (cwd, path) => {
		let value = String(path || '').trim().replace(/^['"]|['"]$/g, '')
		if (!value || value === '~') return home
		if (value.startsWith('~/')) value = home + value.slice(1)
		if (!value.startsWith('/')) value = cwd + '/' + value
		const parts = []
		for (const piece of value.split('/')) {
			if (!piece || piece === '.') continue
			if (piece === '..') parts.pop()
			else parts.push(piece)
		}
		return '/' + parts.join('/')
	}
	for (const file of lab.files || []) {
		if (!file.path) continue
		const path = resolve(home, file.path.replace(/\\/g, '/'))
		files.set(path, file.content || '')
		const parts = path.split('/').filter(Boolean)
		for (let i = 1; i < parts.length; i++) dirs.add('/' + parts.slice(0, i).join('/'))
	}
	const state = reactive({ cwd: dirs.has(lab.cwd) ? lab.cwd : home, history: [] })
	const children = dir => {
		const prefix = dir === '/' ? '/' : dir + '/'
		const names = new Map()
		for (const path of [...dirs, ...files.keys()]) {
			if (!path.startsWith(prefix) || path === dir) continue
			const name = path.slice(prefix.length).split('/')[0]
			if (name) names.set(name, dirs.has(prefix + name))
		}
		return [...names.entries()].sort((a, b) => a[0].localeCompare(b[0]))
	}
	const read = path => {
		const full = resolve(state.cwd, path)
		if (files.has(full)) return files.get(full)
		throw dirs.has(full) ? `cat: ${path}: Is a directory` : `cat: ${path}: No such file or directory`
	}
	function run(input) {
		const text = input.trim()
		if (!text) return []
		state.history.push(text)
		const custom = customOutput(lab.commands, text, false)
		if (custom !== null) return lines(custom)
		const args = text.match(/"[^"]*"|'[^']*'|\S+/g).map(v => v.replace(/^['"]|['"]$/g, ''))
		const cmd = args.shift()
		const flags = args.filter(a => a.startsWith('-')).join('')
		const plain = args.filter(a => !a.startsWith('-'))
		try {
			switch (cmd) {
				case 'help':
					return ['Perintah: ls, cd, pwd, cat, grep, find, whoami, id, hostname, uname, echo, history, clear.', 'Perintah skenario lain (mis. nmap, curl) mengikuti yang disiapkan di lab ini.']
				case 'clear': return { clear: true }
				case 'pwd': return [state.cwd]
				case 'whoami': return [user]
				case 'id': return [`uid=1000(${user}) gid=1000(${user}) groups=1000(${user})`]
				case 'hostname': return [host]
				case 'uname': return [flags.includes('a') ? `Linux ${host} 6.6.9-amd64 #1 SMP x86_64 GNU/Linux` : 'Linux']
				case 'echo': return [args.join(' ')]
				case 'history': return state.history.map((h, i) => `  ${i + 1}  ${h}`)
				case 'cd': {
					const target = resolve(state.cwd, plain[0])
					if (!dirs.has(target)) throw `cd: ${plain[0]}: No such file or directory`
					state.cwd = target
					return []
				}
				case 'ls': {
					const target = resolve(state.cwd, plain[0] || '.')
					if (files.has(target)) return [plain[0]]
					if (!dirs.has(target)) throw `ls: cannot access '${plain[0]}': No such file or directory`
					let items = children(target)
					if (!flags.includes('a')) items = items.filter(([name]) => !name.startsWith('.'))
					if (flags.includes('l')) return items.map(([name, dir]) => `${dir ? 'drwxr-xr-x' : '-rw-r--r--'} 1 ${user} ${user} ${String(dir ? 4096 : (files.get(target.replace(/\/$/, '') + '/' + name) || '').length).padStart(5)} ${name}`)
					return items.length ? [items.map(([name]) => name).join('  ')] : []
				}
				case 'cat': return plain.flatMap(path => lines(read(path)))
				case 'grep': {
					const [pattern, ...paths] = plain
					if (!pattern || !paths.length) throw 'Penggunaan: grep <teks> <file>'
					const ci = flags.includes('i')
					return paths.flatMap(path => lines(read(path)).filter(l => ci ? l.toLowerCase().includes(pattern.toLowerCase()) : l.includes(pattern)))
				}
				case 'find': {
					const base = resolve(state.cwd, plain[0] || '.')
					const nameIndex = args.indexOf('-name')
					const pattern = nameIndex >= 0 ? args[nameIndex + 1] : ''
					const regex = pattern ? new RegExp('^' + pattern.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$') : null
					return [...dirs, ...files.keys()].filter(p => (p === base || p.startsWith(base === '/' ? '/' : base + '/')) && (!regex || regex.test(p.split('/').pop()))).sort()
				}
				default:
					throw `${cmd}: command not found`
			}
		} catch (error) {
			return [{ t: String(error), err: true }]
		}
	}
	return {
		windows: false, user, host, home, state, run,
		label: () => (state.cwd === home ? '~' : state.cwd.startsWith(home + '/') ? '~' + state.cwd.slice(home.length) : state.cwd),
		files: dir => children(dir || home).filter(([, isDir]) => !isDir).map(([name]) => ({ name, content: files.get(resolve(dir || home, name)) })),
	}
}

function windowsShell(lab) {
	const user = lab.user || 'student'
	const host = lab.hostname || 'lab'
	const home = 'C:\\Users\\' + user
	const files = new Map()
	const dirs = new Map([['c:\\', 'C:\\'], ['c:\\users', 'C:\\Users'], [home.toLowerCase(), home]])
	const resolve = (cwd, path) => {
		let value = String(path || '').trim().replace(/^['"]|['"]$/g, '').replace(/\//g, '\\').replace(/%USERPROFILE%/gi, home)
		if (!value) return cwd
		if (!/^[a-z]:/i.test(value)) value = value.startsWith('\\') ? 'C:' + value : cwd + '\\' + value
		const parts = []
		for (const piece of value.slice(2).split('\\')) {
			if (!piece || piece === '.') continue
			if (piece === '..') parts.pop()
			else parts.push(piece)
		}
		return value.slice(0, 2).toUpperCase() + '\\' + parts.join('\\')
	}
	for (const file of lab.files || []) {
		if (!file.path) continue
		const path = resolve(home, file.path)
		files.set(path.toLowerCase(), { path, content: file.content || '' })
		const parts = path.split('\\')
		for (let i = 2; i < parts.length; i++) {
			const dir = parts.slice(0, i).join('\\')
			dirs.set(dir.toLowerCase(), dir)
		}
	}
	const start = lab.cwd ? resolve(home, lab.cwd) : home + '\\Desktop'
	const state = reactive({ cwd: dirs.get(start.toLowerCase()) || home, history: [] })
	const children = dir => {
		const key = dir.toLowerCase().replace(/\\$/, '')
		const out = new Map()
		for (const path of [...dirs.values(), ...[...files.values()].map(f => f.path)]) {
			const low = path.toLowerCase()
			if (!low.startsWith(key + '\\')) continue
			const name = path.slice(key.length + 1).split('\\')[0]
			if (name) out.set(name.toLowerCase(), { name, dir: dirs.has((key + '\\' + name).toLowerCase()) })
		}
		return [...out.values()].sort((a, b) => a.name.localeCompare(b.name))
	}
	const read = path => {
		const file = files.get(resolve(state.cwd, path).toLowerCase())
		if (!file) throw 'The system cannot find the file specified.'
		return file.content
	}
	function run(input) {
		const text = input.trim()
		if (!text) return []
		state.history.push(text)
		const custom = customOutput(lab.commands, text, true)
		if (custom !== null) return lines(custom)
		const args = text.match(/"[^"]*"|'[^']*'|\S+/g).map(v => v.replace(/^['"]|['"]$/g, ''))
		const cmd = args.shift().toLowerCase()
		const plain = args.filter(a => !/^\/[a-z?]$/i.test(a) && !/^-[a-z]+$/i.test(a))
		try {
			switch (cmd) {
				case 'help':
					return ['Perintah: dir, cd, type, findstr, whoami, hostname, ver, echo, cls.', 'Contoh: findstr 4625 events.log']
				case 'cls': case 'clear': return { clear: true }
				case 'whoami': return [`${host.toLowerCase()}\\${user}`]
				case 'hostname': return [host]
				case 'ver': return ['', 'Microsoft Windows [Version 10.0.22631] (lab simulasi)']
				case 'echo': return [args.join(' ')]
				case 'doskey': return state.history.map(h => h)
				case 'cd': case 'chdir': {
					if (!plain[0]) return [state.cwd]
					const target = resolve(state.cwd, plain.join(' '))
					const found = dirs.get(target.toLowerCase())
					if (!found) throw 'The system cannot find the path specified.'
					state.cwd = found
					return []
				}
				case 'dir': case 'ls': case 'get-childitem': {
					const target = resolve(state.cwd, plain.join(' ') || '.')
					const found = dirs.get(target.toLowerCase())
					if (!found) throw 'File Not Found'
					const items = children(found)
					const when = stamp()
					const rows = items.map(item => item.dir
						? `${when}    <DIR>          ${item.name}`
						: `${when}    <FILE>  ${String(files.get((found + '\\' + item.name).toLowerCase())?.content.length || 0).padStart(6)}  ${item.name}`)
					const count = items.filter(item => !item.dir).length
					return [` Directory of ${found}`, ...rows, `               ${count} File(s)`]
				}
				case 'type': case 'cat': case 'get-content': case 'more': return plain.flatMap(path => lines(read(path)))
				case 'findstr': case 'select-string': {
					const ci = args.some(a => a.toLowerCase() === '/i')
					const [pattern, ...paths] = plain
					if (!pattern || !paths.length) throw 'Penggunaan: findstr <teks> <file>'
					return paths.flatMap(path => lines(read(path)).filter(l => ci ? l.toLowerCase().includes(pattern.toLowerCase()) : l.includes(pattern)))
				}
				default:
					throw `'${cmd}' is not recognized as an internal or external command,\noperable program or batch file.`
			}
		} catch (error) {
			return lines(String(error)).map(t => ({ t, err: true }))
		}
	}
	return {
		windows: true, user, host, home, state, run,
		label: () => state.cwd,
		files: dir => children(dir || state.cwd).filter(item => !item.dir).map(item => ({ name: item.name, content: files.get(((dir || state.cwd) + '\\' + item.name).toLowerCase())?.content || '' })),
	}
}

export function createShell(lab) {
	return lab.desktop === 'windows' ? windowsShell(lab) : linuxShell(lab)
}
