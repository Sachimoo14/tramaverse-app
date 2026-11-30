<template>
	<Teleport to="body">
		<dialog ref="dialog" class="participant-signup" :style="appearance.image?{backgroundImage:`url('${appearance.image}')`}:{}" aria-labelledby="participant-signup-title" @cancel.prevent="close" @click="backdropClick">
			<button type="button" class="signup-close" :aria-label="isLogin ? 'Tutup login' : 'Tutup pendaftaran'" @click="close">×</button>
			<div class="signup-glass">
				<img class="signup-brand" :src="signupLogo" alt="TRAMAVERSE" />
				<h1 id="participant-signup-title">{{ appearance.title || (isLogin ? 'Login' : 'Sign Up') }}</h1>
				<p class="signup-subtitle">{{ appearance.subtitle || (isLogin ? "Let's login to your account." : "Let's setup your account.") }}</p>
				<form class="participant-signup-form" @submit.prevent="submit">
					<div v-if="!isLogin" class="signup-name-row">
						<label>Nama Depan <span aria-hidden="true">*</span><input ref="firstInput" v-model="fields.firstName" name="given-name" autocomplete="given-name" placeholder="Nama depan" required maxlength="140" /></label>
						<label>Nama Belakang<input v-model="fields.lastName" name="family-name" autocomplete="family-name" placeholder="Nama belakang" maxlength="140" /></label>
					</div>
					<label>{{ isLogin ? 'Email atau Username' : 'Email' }} <span aria-hidden="true">*</span><input ref="emailInput" v-model="fields.email" name="email" :type="isLogin ? 'text' : 'email'" :autocomplete="isLogin ? 'username' : 'email'" :placeholder="isLogin ? 'Email atau username' : 'nama@email.com'" required maxlength="140" /></label>
					<label v-if="!isLogin">Nomor WhatsApp <span class="optional">(Opsional)</span><input v-model="fields.mobile" name="tel" type="tel" autocomplete="tel" placeholder="08xxxxxxxxxx" maxlength="24" /></label>
					<label>Password <span aria-hidden="true">*</span><input v-model="fields.password" :name="isLogin ? 'current-password' : 'new-password'" type="password" :autocomplete="isLogin ? 'current-password' : 'new-password'" :placeholder="isLogin ? 'Password' : 'Minimal 8 karakter'" :minlength="isLogin ? undefined : 8" required /></label>
					<label v-if="!isLogin">Konfirmasi Password <span aria-hidden="true">*</span><input v-model="fields.confirm" name="confirm-password" type="password" autocomplete="new-password" placeholder="Ulangi password" minlength="8" required /></label>
					<a v-if="isLogin" class="signup-forgot" href="/login#forgot">Lupa password?</a>
					<div class="signup-form-bottom">
						<label v-if="!isLogin" class="signup-consent"><input v-model="fields.terms" type="checkbox" required /><span>Saya menyetujui pembuatan akun dan penggunaan data untuk keperluan pembelajaran.</span></label>
						<p v-if="error" class="signup-feedback is-error" role="alert">{{ error }}</p>
						<p v-if="success" class="signup-feedback is-success" role="status">Akun berhasil dibuat. Silakan login.</p>
						<button class="signup-submit" type="submit" :disabled="busy || success" :aria-busy="busy">{{ busy ? (isLogin ? 'Masuk…' : 'Membuat akun…') : (isLogin ? 'Login' : 'Sign up') }}</button>
						<p v-if="isLogin" class="signup-login">Don't have an account? <a href="/login#signup" @click.prevent="switchMode('signup')">Sign up</a></p>
						<p v-else class="signup-login">Have an account? <a href="/login" @click.prevent="switchMode('login')">Login</a></p>
					</div>
				</form>
			</div>
		</dialog>
	</Teleport>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { call } from 'frappe-ui'
import { getLmsRoute } from '@/utils/basePath'

const props = defineProps({ mode: { type: String, default: 'signup' }, redirectTo: { type: String, default: '' } })
const appearance=ref({})
watch(()=>props.mode,async mode=>{try{const url=new URL('/assets/lms/cms/public.js?v=3',location.origin).href,cms=await import(/* @vite-ignore */ url);const page=await cms.getPage(mode==='login'?'login':'signup',new URLSearchParams(location.search).get('cmsPreview')==='1');appearance.value=cms.fields(page,'appearance')}catch{appearance.value={}}},{immediate:true})
const isLogin = computed(() => props.mode === 'login')
const emit = defineEmits(['close', 'switch-mode'])
const signupLogo = '/assets/lms/landing/tramaverse0.png'
const dialog = ref(null)
const firstInput = ref(null)
const emailInput = ref(null)
const busy = ref(false)
const error = ref('')
const success = ref(false)
const fields = reactive({ firstName: '', lastName: '', email: '', mobile: '', password: '', confirm: '', terms: false })
let previousFocus

const close = () => emit('close')
const switchMode = (mode) => { if (!busy.value) emit('switch-mode', mode) }
watch(() => props.mode, async () => {
	error.value = ''
	success.value = false
	fields.password = ''
	fields.confirm = ''
	await nextTick()
	;(isLogin.value ? emailInput.value : firstInput.value)?.focus()
})
const backdropClick = (event) => {
	if (event.target !== dialog.value) return
	const rect = dialog.value.getBoundingClientRect()
	if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) close()
}
async function submit() {
	if (busy.value || success.value) return
	error.value = ''
	if (isLogin.value) {
		busy.value = true
		try {
			await call('login', { usr: fields.email.trim(), pwd: fields.password })
			const response = await fetch('/api/method/frappe.auth.get_logged_user', { credentials: 'same-origin' })
			const data = await response.json()
			if (!response.ok || !data.message || data.message === 'Guest') throw new Error('Login belum berhasil. Silakan periksa akun Anda.')
			const fallback = new URL(getLmsRoute('/dashboard'), window.location.origin)
			window.location.assign(fallback.href)
		} catch (exception) {
			error.value = String(exception.messages?.[0] || exception.message || 'Email/username atau password tidak sesuai.').replace(/<[^>]*>/g, '')
		} finally {
			busy.value = false
		}
		return
	}
	if (!fields.firstName.trim()) { error.value = 'Nama depan wajib diisi.'; firstInput.value.focus(); return }
	if (fields.password !== fields.confirm) { error.value = 'Konfirmasi password tidak cocok.'; return }
	if (!fields.terms) { error.value = 'Silakan centang persetujuan terlebih dahulu.'; return }
	busy.value = true
	try {
		const result = await call('lms.lms.user.sign_up', {
			email: fields.email.trim(),
			full_name: [fields.firstName.trim(), fields.lastName.trim()].filter(Boolean).join(' '),
			first_name: fields.firstName.trim(),
			last_name: fields.lastName.trim(),
			mobile_no: fields.mobile.trim(),
			password: fields.password,
			verify_terms: 1,
			user_category: '',
		})
		if (Array.isArray(result) && result[0] === 1) {
			await call('login', { usr: fields.email.trim(), pwd: fields.password })
			window.location.assign(getLmsRoute('/dashboard'))
		}
		else error.value = 'Email sudah terdaftar atau akun dinonaktifkan. Silakan login atau gunakan email lain.'
	} catch (exception) {
		error.value = String(exception.messages?.[0] || exception.message || 'Pendaftaran belum berhasil. Silakan coba lagi.').replace(/<[^>]*>/g, '')
	} finally {
		busy.value = false
	}
}
onMounted(() => {
	previousFocus = document.activeElement
	dialog.value.showModal()
	;(isLogin.value ? emailInput.value : firstInput.value)?.focus()
})
onBeforeUnmount(() => {
	dialog.value?.close()
	previousFocus?.focus?.()
})
</script>

<style scoped>
.participant-signup { position: fixed; inset: 0; width: min(1060px, calc(100vw - 72px)); height: min(795px, calc(100dvh - 64px)); max-width: none; max-height: none; margin: auto; padding: 0; border: 0; border-radius: 30px; overflow: hidden; background: #8cb5fd url('/assets/lms/landing/signup-duo.png') center / cover no-repeat; box-shadow: 0 28px 90px #111a4155; color: #152652; font-family: Inter, Arial, sans-serif; }
.participant-signup::backdrop { background: #141c35a6; backdrop-filter: blur(3px); }
.signup-close { position: absolute; top: 18px; right: 18px; z-index: 2; width: 44px; height: 44px; display: grid; place-items: center; border: 1px solid #ffffffb0; border-radius: 50%; background: #ffffffd9; color: #24345f; font-size: 32px; line-height: 1; cursor: pointer; }
.signup-close:hover { background: white; }
.signup-glass { position: absolute; left: 14px; top: 32px; bottom: 32px; width: 46%; padding: 24px 30px; border: 1px solid #ffffffa8; border-radius: 22px; overflow-y: auto; overscroll-behavior: contain; background: #ffffffdf; backdrop-filter: blur(4px); box-shadow: 12px 20px 32px #17214240; }
.signup-brand { display: block; width: 190px; height: 54px; object-fit: contain; object-position: left; margin-bottom: 12px; }
.signup-glass h1 { margin: 0; font-size: 28px; line-height: 1.2; font-weight: 700; color: #172652; }
.signup-subtitle { margin: 6px 0 18px; font-size: 16px; line-height: 1.5; color: #5c6684; }
.participant-signup-form { display: grid; gap: 10px; }
.participant-signup-form label { display: block; font-size: 14px; line-height: 1.5; font-weight: 600; color: #263557; }
.signup-name-row { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
.participant-signup-form input:not([type='checkbox']) { display: block; width: 100%; height: 40px; margin-top: 5px; padding: 8px 16px; border: 1px solid #b8c8e0; border-radius: 24px; background: #ffffff57; box-shadow: none; color: #172652; font: inherit; font-weight: 400; }
.participant-signup-form input::placeholder { color: #7e88a0; opacity: 1; }
.participant-signup-form input:focus-visible, .signup-close:focus-visible, .signup-submit:focus-visible, .signup-login a:focus-visible { outline: 3px solid #6c50ff; outline-offset: 2px; }
.optional { font-weight: 400; }
.signup-form-bottom { padding-top: 5px; }
.participant-signup-form .signup-consent { display: flex; gap: 10px; align-items: flex-start; font-size: 13px; font-weight: 400; line-height: 1.6; }
.signup-consent input { flex: none; width: 18px; height: 18px; margin-top: 2px; accent-color: #6446ef; }
.signup-submit { display: block; width: 100%; height: 44px; margin-top: 16px; border: none; border-radius: 24px; background: #6848fa; color: white; font: inherit; font-size: 15px; font-weight: 600; cursor: pointer; transition: background-color .16s; }
.signup-submit:hover:not(:disabled), .signup-submit:active:not(:disabled), .signup-submit:focus-visible:not(:disabled) { background: #b9c1f8; }
.signup-submit:disabled { opacity: .6; cursor: default; }
.signup-login { margin: 12px 0 0; text-align: center; font-size: 14px; line-height: 1.6; }
.signup-login a { color: #315ab4; font-weight: 600; text-decoration: underline; text-underline-offset: 3px; }
.signup-forgot { justify-self: end; color: #315ab4; font-size: 13px; text-decoration: underline; text-underline-offset: 3px; }
.signup-feedback { margin: 10px 0 0; font-size: 13px; line-height: 1.5; }
.is-error { color: #ab243b; }
.is-success { color: #167149; }
@media (max-width: 760px) {
	.participant-signup { width: calc(100vw - 24px); height: calc(100dvh - 24px); border-radius: 24px; background-position: 65% center; }
	.signup-glass { left: 12px; right: 12px; top: 58px; bottom: 14px; width: auto; padding: 22px 20px; background: #ffffffeb; }
	.signup-close { top: 12px; right: 12px; width: 38px; height: 38px; }
	.signup-brand { width: 185px; height: 54px; }
}
@media (max-width: 390px) { .signup-name-row { grid-template-columns: 1fr; gap: 13px; } }
</style>
