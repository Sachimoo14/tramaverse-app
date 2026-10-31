<template>
	<div class="mx-auto w-full max-w-2xl px-4 py-10">
		<div class="overflow-hidden rounded-2xl border border-outline-gray-2 bg-surface-white shadow-sm">
			<div class="bg-gradient-to-r from-blue-600 to-violet-700 px-6 py-7 text-white">
				<p class="text-sm opacity-85">TRAMAVERSE × GDCPay</p>
				<h1 class="mt-1 text-2xl font-semibold">Selesaikan pembayaran Anda</h1>
			</div>

			<div v-if="details.loading" class="p-10 text-center text-ink-gray-5">
				Memuat detail pembayaran...
			</div>
			<div v-else-if="details.data" class="space-y-6 p-6">
				<div class="flex items-start justify-between gap-5 border-b border-outline-gray-2 pb-5">
					<div>
						<p class="text-sm text-ink-gray-5">Pesanan</p>
						<p class="mt-1 font-medium text-ink-gray-9">{{ details.data.title }}</p>
					</div>
					<div class="text-right">
						<p class="text-sm text-ink-gray-5">Total</p>
						<p class="mt-1 text-xl font-semibold text-ink-gray-9">{{ formattedAmount }}</p>
					</div>
				</div>

				<div v-if="isPaid" class="rounded-xl bg-green-50 p-5 text-center">
					<div class="text-lg font-semibold text-green-700">Pembayaran berhasil</div>
					<p class="mt-1 text-sm text-green-700">Akses course Anda sekarang sudah aktif.</p>
				</div>

				<div v-else-if="details.data.channel === 'QRIS'" class="text-center">
					<p class="mb-4 text-sm text-ink-gray-6">Pindai kode QRIS ini menggunakan aplikasi bank atau dompet digital.</p>
					<img v-if="qrDataUrl" :src="qrDataUrl" alt="QRIS GDCPay" class="mx-auto size-72 rounded-xl border bg-white p-3" />
				</div>

				<div v-else class="rounded-xl bg-surface-gray-1 p-5 text-center">
					<p class="text-sm text-ink-gray-5">Nomor Virtual Account</p>
					<p class="mt-2 break-all text-2xl font-semibold tracking-wide text-ink-gray-9">{{ details.data.va_number }}</p>
					<Button class="mt-4" @click="copyVa">Salin nomor</Button>
					<p v-if="details.data.expires_at" class="mt-3 text-xs text-ink-gray-5">
						Berlaku sampai {{ formattedExpiry }}
					</p>
				</div>

				<div class="rounded-xl border border-outline-gray-2 p-4 text-sm text-ink-gray-6">
					<p class="font-medium text-ink-gray-8">Keamanan pembayaran</p>
					<p class="mt-1">Akses course hanya diaktifkan setelah TRAMAVERSE memverifikasi status berhasil dan nominal langsung ke GDCPay.</p>
				</div>

				<div class="flex flex-wrap justify-center gap-3">
					<Button v-if="!isPaid" variant="solid" :loading="status.loading" @click="checkStatus">
						Saya sudah bayar — periksa status
					</Button>
					<Button v-else variant="solid" @click="continueLearning">Lanjutkan</Button>
				</div>
				<p v-if="!isPaid" class="text-center text-xs text-ink-gray-5">{{ statusMessage }}</p>
			</div>
		</div>
	</div>
</template>

<script setup>
import { Button, createResource, toast } from 'frappe-ui'
import QRCode from 'qrcode'
import { computed, onBeforeUnmount, ref, watch } from 'vue'

const props = defineProps({ paymentName: { type: String, required: true } })
const qrDataUrl = ref('')
let pollTimer = null

const details = createResource({
	url: 'lms.lms.gdcpay.get_payment_details',
	params: { payment_name: props.paymentName },
	auto: true,
})

const status = createResource({
	url: 'lms.lms.gdcpay.check_payment_status',
	makeParams: () => ({ payment_name: props.paymentName }),
	onSuccess(data) {
		if (details.data) details.data.status = data.status
		if (data.status === 'PAID') toast.success('Pembayaran berhasil diverifikasi.')
	},
	onError(error) {
		toast.error(error.messages?.[0] || 'Status pembayaran belum dapat diperiksa.')
	},
})

const isPaid = computed(() => details.data?.status === 'PAID')
const formattedAmount = computed(() =>
	new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(details.data?.amount || 0))
)
const formattedExpiry = computed(() =>
	details.data?.expires_at ? new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(details.data.expires_at)) : ''
)
const statusMessage = computed(() =>
	details.data?.status === 'FAILED'
		? 'Pembayaran telah kedaluwarsa atau gagal. Silakan buat transaksi baru.'
		: 'Status diperiksa otomatis setiap 15 detik.'
)

watch(
	() => details.data?.qr_content,
	async (value) => {
		qrDataUrl.value = value
			? await QRCode.toDataURL(value, { width: 360, margin: 2, errorCorrectionLevel: 'M' })
			: ''
	},
	{ immediate: true }
)

watch(
	() => details.data,
	(value) => {
		if (value && !pollTimer) pollTimer = window.setInterval(checkStatus, 15000)
	},
	{ immediate: true }
)

function checkStatus() {
	if (!isPaid.value && !status.loading) status.reload()
}

async function copyVa() {
	await navigator.clipboard.writeText(details.data.va_number)
	toast.success('Nomor Virtual Account berhasil disalin.')
}

function continueLearning() {
	window.location.href = details.data.redirect_to
}

onBeforeUnmount(() => {
	if (pollTimer) window.clearInterval(pollTimer)
})
</script>
