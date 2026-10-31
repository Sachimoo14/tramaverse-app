<template>
	<footer id="contact" class="tramaverse-footer">
		<div class="tramaverse-footer-grid">
			<div class="tramaverse-footer-brand">
				<img :src="TramaverseLogo" alt="TRAMAVERSE" />
				<p>
					Ruang belajar digital untuk membangun skill, mengeksplorasi
					teknologi, dan tumbuh bersama komunitas.
				</p>
			</div>

			<div class="tramaverse-footer-column">
				<h3>Program</h3>
				<a href="/lms">Course</a>
				<a href="/lms">Learning Module</a>
				<a href="#faq">Webinar &amp; Event</a>
			</div>

			<div class="tramaverse-footer-column">
				<h3>About</h3>
				<a href="#faq">About Trama Verse</a>
				<a href="#faq">FAQ</a>
				<a href="#">Privacy Policy</a>
				<a href="#">Terms &amp; Conditions</a>
			</div>

			<div class="tramaverse-footer-column tramaverse-contact">
				<h3>Contact &amp; Follow Us</h3>
				<a href="https://wa.me/628513332305" target="_blank" rel="noopener">
					<span class="lucide-message-circle" />
					<span>Trama Verse Official: <strong>08513332305</strong></span>
				</a>
				<a href="mailto:admin@tramaverse.test">admin@tramaverse.test</a>
				<div class="tramaverse-socials" aria-label="Social media">
					<a href="#" aria-label="Instagram">
						<svg viewBox="0 0 24 24" aria-hidden="true">
							<rect x="3" y="3" width="18" height="18" rx="5" />
							<circle cx="12" cy="12" r="4" />
							<circle class="is-filled" cx="17.5" cy="6.5" r="1" />
						</svg>
					</a>
					<a href="#" aria-label="TikTok">
						<svg viewBox="0 0 24 24" aria-hidden="true">
							<path d="M9 18V5l8-2v13" />
							<circle cx="6" cy="18" r="3" />
							<circle cx="14" cy="16" r="3" />
						</svg>
					</a>
					<a href="#" aria-label="LinkedIn">
						<svg viewBox="0 0 24 24" aria-hidden="true">
							<path d="M7 9v10M7 5.5v.5M11 19v-6a4 4 0 0 1 8 0v6M11 9v10" />
						</svg>
					</a>
					<a href="#" aria-label="YouTube">
						<svg viewBox="0 0 24 24" aria-hidden="true">
							<path d="M21 12c0 4-1 6-3 6.5a38 38 0 0 1-12 0C4 18 3 16 3 12s1-6 3-6.5a38 38 0 0 1 12 0C20 6 21 8 21 12Z" />
							<path class="is-filled" d="m10 9 5 3-5 3Z" />
						</svg>
					</a>
					<span class="tramaverse-social-name">tramaverse</span>
				</div>
			</div>

			<div class="tramaverse-footer-slogan">
				<span>{</span>
				<strong>Learn.<br />Explore.<br />Grow.</strong>
			</div>
		</div>

		<div class="tramaverse-footer-bottom">
			<span>© {{ currentYear }} Trama Verse. All Rights Reserved.</span>
			<span>Learn securely. Grow continuously.</span>
		</div>
	</footer>
</template>

<script setup>
import TramaverseLogo from '@/assets/techverse/tramaverse-logo.png'

const currentYear = new Date().getFullYear()
</script>

<style scoped>
.tramaverse-footer {
	position: relative;
	flex-shrink: 0;
	margin: 34px auto 10px;
	padding: clamp(28px, 4vw, 42px);
	overflow: hidden;
	border: 1px solid rgba(47, 123, 255, 0.15);
	border-radius: 22px;
	background:
		radial-gradient(circle at 85% 30%, rgba(0, 212, 255, 0.11), transparent 22rem),
		radial-gradient(circle at 12% 85%, rgba(49, 87, 220, 0.08), transparent 22rem),
		rgba(255, 255, 255, 0.96);
	box-shadow: 0 20px 46px rgba(16, 85, 245, 0.1);
}

.tramaverse-footer-grid {
	display: grid;
	grid-template-columns: 1.25fr 0.8fr 0.9fr 1.7fr 0.75fr;
	gap: clamp(24px, 3vw, 48px);
}

.tramaverse-footer-brand img {
	display: block;
	width: 190px;
	height: 76px;
	object-fit: contain;
	object-position: left center;
}

.tramaverse-footer-brand p {
	max-width: 260px;
	margin: 14px 0 0;
	color: #4b587c;
	font-size: 13px;
	font-weight: 600;
	line-height: 1.7;
}

.tramaverse-footer-column {
	display: flex;
	flex-direction: column;
	align-items: flex-start;
	gap: 10px;
}

.tramaverse-footer-column h3 {
	margin: 4px 0 5px;
	color: #147eb7;
	font-size: 17px;
	font-weight: 900;
}

.tramaverse-footer-column a {
	color: #354260;
	font-size: 13px;
	font-weight: 650;
	transition: color 160ms ease;
}

.tramaverse-footer-column a:hover {
	color: #3157dc;
}

.tramaverse-contact > a:first-of-type {
	display: flex;
	align-items: center;
	gap: 8px;
}

.tramaverse-contact > a:first-of-type > span:first-child {
	width: 17px;
	height: 17px;
	color: #1688c2;
}

.tramaverse-contact strong {
	color: #1688c2;
}

.tramaverse-socials {
	display: flex;
	align-items: center;
	gap: 8px;
	margin-top: 2px;
}

.tramaverse-socials > a {
	display: grid;
	width: 32px;
	height: 32px;
	place-items: center;
	border: 1px solid #e1e8f5;
	border-radius: 9px;
	background: #ffffff;
}

.tramaverse-socials > a svg {
	width: 15px;
	height: 15px;
	fill: none;
	stroke: currentColor;
	stroke-linecap: round;
	stroke-linejoin: round;
	stroke-width: 1.8;
}

.tramaverse-socials > a svg .is-filled {
	fill: currentColor;
	stroke: none;
}

.tramaverse-social-name {
	margin-left: 2px;
	color: #4b587c;
	font-size: 12px;
	font-weight: 800;
}

.tramaverse-footer-slogan {
	display: flex;
	align-items: center;
	gap: 12px;
	color: #147eb7;
}

.tramaverse-footer-slogan > span {
	font-size: 64px;
	font-weight: 300;
	line-height: 1;
}

.tramaverse-footer-slogan strong {
	font-size: 20px;
	line-height: 1.45;
}

.tramaverse-footer-bottom {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 20px;
	margin-top: 32px;
	padding-top: 18px;
	border-top: 1px solid #e5ebf7;
	color: #576789;
	font-size: 11px;
	font-weight: 700;
}

@media (max-width: 1100px) {
	.tramaverse-footer-grid {
		grid-template-columns: repeat(2, minmax(0, 1fr));
	}

	.tramaverse-footer-slogan {
		align-self: center;
	}
}

@media (max-width: 640px) {
	.tramaverse-footer {
		margin-top: 24px;
		padding: 26px 20px;
		border-radius: 20px;
	}

	.tramaverse-footer-grid {
		grid-template-columns: 1fr;
		gap: 28px;
	}

	.tramaverse-footer-brand img {
		width: 170px;
		height: 66px;
	}

	.tramaverse-footer-bottom {
		flex-direction: column;
		align-items: flex-start;
	}
}
</style>
