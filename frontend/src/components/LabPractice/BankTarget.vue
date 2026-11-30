<template>
	<!-- Fictional practice site. The "server" is simulated in the browser; nothing is sent anywhere. -->
	<div class="bank">
		<header class="bank-top">
			<span class="bank-logo" aria-hidden="true">🏦</span>
			<strong>{{ name }}</strong>
			<span class="bank-badge">LAB LATIHAN · FIKTIF</span>
			<nav aria-label="Menu situs latihan"><span>Beranda</span><span>Produk</span><span>Bantuan</span></nav>
		</header>

		<main v-if="!account" class="bank-body">
			<div class="bank-intro">
				<h2>Internet Banking</h2>
				<p>Masuk untuk melihat saldo dan riwayat transaksi. Situs ini hanya untuk latihan keamanan di mesin lab.</p>
			</div>
			<div class="bank-card" role="group" aria-label="Form masuk situs latihan">
				<h3>Masuk</h3>
				<div class="bank-field">
					<span :id="`${uid}-u`">Username</span>
					<input v-model="username" :aria-labelledby="`${uid}-u`" autocomplete="off" spellcheck="false" @keydown.enter="login" />
				</div>
				<div class="bank-field">
					<span :id="`${uid}-p`">Password</span>
					<input v-model="password" type="password" :aria-labelledby="`${uid}-p`" autocomplete="off" @keydown.enter="login" />
				</div>
				<button type="button" class="bank-submit" @click="login">Masuk</button>
				<p v-if="error" class="bank-error" role="alert">{{ error }}</p>
			</div>
		</main>

		<main v-else class="bank-body dash">
			<div class="bank-intro">
				<h2>Selamat datang, {{ account }}</h2>
				<p>Login berhasil tanpa password yang benar — inilah dampak SQL injection.</p>
				<div class="bank-balance"><small>Saldo rekening (fiktif)</small><b>Rp 1.250.000.000</b></div>
				<button type="button" class="bank-link" @click="logout">Keluar</button>
			</div>
			<div class="bank-card">
				<h3>Riwayat transaksi</h3>
				<table>
					<tbody>
						<tr><td>24/11</td><td>Transfer masuk</td><td>+ 50.000.000</td></tr>
						<tr><td>25/11</td><td>Pembayaran vendor</td><td>− 12.400.000</td></tr>
						<tr><td>26/11</td><td>Catatan internal</td><td><code>TRAMA{sqli_login_bypass}</code></td></tr>
					</tbody>
				</table>
			</div>
		</main>

		<section class="bank-panel" aria-label="Panel latihan: query yang dijalankan server">
			<header>Panel latihan · query yang dijalankan server</header>
			<code>SELECT * FROM users WHERE username='<mark>{{ username }}</mark>' AND password='<mark>{{ '•'.repeat(password.length) }}</mark>'</code>
		</section>
	</div>
</template>

<script setup>
import { ref } from 'vue'

defineProps({ name: { type: String, default: 'Bank Trama' } })
const emit = defineEmits(['page'])

const uid = 'bank-' + Math.random().toString(36).slice(2, 7)
const username = ref('')
const password = ref('')
const error = ref('')
const account = ref('')

// Classic login bypasses: ' OR 1=1 --, ' OR '1'='1' --, admin'-- , admin'#
const BYPASS = /'\s*or\s+(?:'?\w+'?\s*=\s*'?\w+'?)\s*(?:--|#)|^\s*(\w+)'\s*(?:--|#)/i

function login() {
	const user = username.value
	error.value = ''
	if (!user.trim()) {
		error.value = 'Isi username terlebih dahulu.'
		return
	}
	const bypass = user.match(BYPASS)
	if (bypass) {
		account.value = bypass[1] || 'admin'
		emit('page', { title: 'Dasbor', path: '/dashboard' })
		return
	}
	if ((user.match(/'/g) || []).length % 2) {
		error.value = `You have an error in your SQL syntax; check the manual that corresponds to your MySQL server version for the right syntax to use near '${user.slice(user.indexOf("'") + 1)}' AND password='${'•'.repeat(password.value.length)}'' at line 1`
		return
	}
	error.value = 'Username atau password salah.'
}

function logout() {
	account.value = ''
	username.value = ''
	password.value = ''
	emit('page', { title: 'Masuk', path: '/login' })
}
</script>

<style scoped>
.bank{flex:1;min-height:0;overflow:auto;background:#f4f7f7;color:#0f2e2b;font-family:Inter,Arial,sans-serif}
.bank-top{display:flex;align-items:center;gap:10px;padding:12px 20px;background:#0f7a6c;color:#fff}
.bank-logo{font-size:18px}
.bank-top strong{font-size:17px;font-weight:800}
.bank-badge{padding:3px 7px;border-radius:4px;background:#fde68a;color:#7a4a00;font-size:9.5px;font-weight:800;letter-spacing:.02em}
.bank-top nav{display:flex;gap:18px;margin-left:auto;font-size:12.5px;font-weight:600}
.bank-body{display:grid;grid-template-columns:1fr minmax(260px,360px);gap:24px;padding:24px 20px 18px;align-items:start}
.bank-intro h2{margin:8px 0 8px;font-size:22px;font-weight:700;color:#0f3d3a}
.bank-intro p{margin:0;max-width:300px;color:#4b6461;font-size:13px;line-height:1.55}
.bank-card{padding:16px 18px 18px;border:1px solid #dfe7e6;border-radius:10px;background:#fff;box-shadow:0 2px 8px rgba(15,61,58,.06)}
.bank-card h3{margin:0 0 10px;font-size:15px;font-weight:700;color:#0f3d3a}
.bank-field{display:flex;flex-direction:column;gap:6px;margin-bottom:10px;font-size:12.5px;color:#4b6461}
.bank-field input{height:38px;padding:0 12px;border:1px solid #cfd9d8;border-radius:6px;background:#fff;color:#0f2e2b;font:13px/1 'JetBrains Mono',ui-monospace,monospace}
.bank-field input:focus{outline:2px solid #5fb8ac;border-color:#0f7a6c}
.bank-submit{width:100%;height:40px;margin-top:4px;border:0;border-radius:6px;background:#0f7a6c;color:#fff;font-size:14px;font-weight:700;cursor:pointer}
.bank-submit:hover{background:#0b6155}
.bank-error{margin:10px 0 0;padding:8px 10px;border-radius:6px;background:#fdecec;color:#a52a20;font:12px/1.45 'JetBrains Mono',ui-monospace,monospace;overflow-wrap:anywhere}
.bank-balance{display:flex;flex-direction:column;margin-top:14px}
.bank-balance small{color:#4b6461;font-size:12px}
.bank-balance b{font-size:22px;color:#0f3d3a}
.bank-link{margin-top:12px;padding:0;border:0;background:transparent;color:#0f7a6c;font-weight:700;text-decoration:underline;cursor:pointer}
.bank-card table{width:100%;font-size:12.5px;border-collapse:collapse}
.bank-card td{padding:7px 4px;border-top:1px solid #edf1f1}
.bank-card td:last-child{text-align:right}
.bank-card code{font:11.5px 'JetBrains Mono',monospace;color:#0f7a6c}
.bank-panel{margin:6px 20px 20px;border-radius:8px;overflow:hidden;background:#111530;color:#e6e8f2;border:1px solid #2b3050}
.bank-panel header{padding:8px 12px;background:#1b1f3b;font-size:11px;font-weight:700}
.bank-panel code{display:block;padding:12px;font:12px/1.5 'JetBrains Mono',ui-monospace,monospace;white-space:pre-wrap;overflow-wrap:anywhere}
.bank-panel mark{background:transparent;color:#fbbf24}
@media(max-width:760px){.bank-body{grid-template-columns:1fr}.bank-top nav{display:none}}
</style>
