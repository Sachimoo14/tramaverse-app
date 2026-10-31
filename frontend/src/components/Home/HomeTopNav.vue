<template>
	<header class="tramaverse-topnav">
		<a class="tramaverse-topnav-brand" href="#home" aria-label="TRAMAVERSE Home">
			<img :src="TramaverseLogo" alt="TRAMAVERSE" />
		</a>

		<button
			type="button"
			class="tramaverse-menu-toggle"
			:aria-expanded="menuOpen"
			aria-controls="tramaverse-public-menu"
			aria-label="Buka menu navigasi"
			@click="menuOpen = !menuOpen"
		>
			<span :class="menuOpen ? 'lucide-x' : 'lucide-menu'" />
		</button>

		<div
			id="tramaverse-public-menu"
			class="tramaverse-topnav-content"
			:class="{ 'is-open': menuOpen }"
		>
			<nav class="tramaverse-topnav-links" aria-label="Menu utama">
				<a href="#home" @click="closeMenu">Home</a>
				<a href="#program" @click="closeMenu">Program</a>
				<a href="#faq" @click="closeMenu">FAQ</a>
				<a href="#contact" @click="closeMenu">Contact</a>
			</nav>

			<nav class="tramaverse-topnav-actions" aria-label="Akses akun">
				<a class="tramaverse-nav-button" href="/login">Login</a>
				<a class="tramaverse-nav-button is-primary" href="/login#signup">
					Daftar
				</a>
			</nav>
		</div>
	</header>
</template>

<script setup>
import { ref } from 'vue'
import TramaverseLogo from '@/assets/techverse/tramaverse-logo.png'

const menuOpen = ref(false)
const closeMenu = () => {
	menuOpen.value = false
}
</script>

<style scoped>
.tramaverse-topnav {
	position: sticky;
	top: 0;
	z-index: 40;
	display: flex;
	min-height: 88px;
	align-items: center;
	gap: clamp(22px, 4vw, 58px);
	padding: 11px clamp(18px, 4vw, 58px);
	border-bottom: 1px solid rgba(47, 123, 255, 0.14);
	background: rgba(255, 255, 255, 0.95);
	box-shadow: 0 10px 30px rgba(16, 85, 245, 0.07);
	backdrop-filter: blur(18px);
}

.tramaverse-topnav-brand {
	display: flex;
	flex: 0 0 auto;
	align-items: center;
}

.tramaverse-topnav-brand img {
	display: block;
	width: clamp(166px, 16vw, 218px);
	height: 62px;
	object-fit: contain;
	object-position: left center;
}

.tramaverse-topnav-content {
	display: flex;
	min-width: 0;
	flex: 1;
	align-items: center;
	justify-content: space-between;
	gap: 24px;
}

.tramaverse-topnav-links,
.tramaverse-topnav-actions {
	display: flex;
	align-items: center;
	gap: clamp(10px, 2vw, 30px);
}

.tramaverse-topnav-links a {
	position: relative;
	padding: 12px 4px;
	color: #1f2a4a;
	font-size: 15px;
	font-weight: 800;
	transition: color 160ms ease;
}

.tramaverse-topnav-links a::after {
	position: absolute;
	right: 4px;
	bottom: 5px;
	left: 4px;
	height: 3px;
	border-radius: 99px;
	background: linear-gradient(90deg, #3157dc, #00aeea);
	content: '';
	transform: scaleX(0);
	transform-origin: left;
	transition: transform 160ms ease;
}

.tramaverse-topnav-links a:hover {
	color: #3157dc;
}

.tramaverse-topnav-links a:hover::after {
	transform: scaleX(1);
}

.tramaverse-topnav-actions {
	flex: 0 0 auto;
	gap: 10px;
}

.tramaverse-nav-button {
	display: inline-flex;
	min-width: 104px;
	min-height: 46px;
	align-items: center;
	justify-content: center;
	padding: 10px 18px;
	border: 1px solid #3157dc;
	border-radius: 10px;
	color: #3157dc;
	background: #ffffff;
	font-size: 14px;
	font-weight: 850;
	transition:
		transform 160ms ease,
		box-shadow 160ms ease,
		background 160ms ease;
}

.tramaverse-nav-button:hover {
	transform: translateY(-2px);
	background: #eff4ff;
	box-shadow: 0 10px 22px rgba(49, 87, 220, 0.13);
}

.tramaverse-nav-button.is-primary {
	color: #ffffff;
	background: linear-gradient(110deg, #3157dc, #257cf0);
	box-shadow: 0 12px 24px rgba(49, 87, 220, 0.2);
}

.tramaverse-menu-toggle {
	display: none;
	width: 44px;
	height: 44px;
	place-items: center;
	margin-left: auto;
	border: 1px solid rgba(47, 123, 255, 0.18);
	border-radius: 10px;
	color: #3157dc;
	background: #f5f8ff;
}

.tramaverse-menu-toggle span {
	width: 21px;
	height: 21px;
}

@media (max-width: 850px) {
	.tramaverse-topnav {
		min-height: 76px;
		flex-wrap: wrap;
		gap: 0;
		padding: 7px 18px;
	}

	.tramaverse-topnav-brand img {
		width: 164px;
		height: 58px;
	}

	.tramaverse-menu-toggle {
		display: grid;
	}

	.tramaverse-topnav-content {
		display: none;
		width: 100%;
		flex: 0 0 100%;
		align-items: stretch;
		padding: 10px 0 16px;
	}

	.tramaverse-topnav-content.is-open {
		display: grid;
	}

	.tramaverse-topnav-links {
		display: grid;
		gap: 2px;
	}

	.tramaverse-topnav-links a {
		padding: 11px 8px;
		border-radius: 8px;
	}

	.tramaverse-topnav-links a:hover {
		background: #f1f5ff;
	}

	.tramaverse-topnav-links a::after {
		display: none;
	}

	.tramaverse-topnav-actions {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		margin-top: 10px;
	}
}
</style>
