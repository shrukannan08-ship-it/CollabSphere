<script lang="ts">
	import { goto } from '$app/navigation';
	import { authStore } from '$lib/stores/auth';
	import { ApiClientError } from '$lib/api/client';
	import { onMount } from 'svelte';

	let email = $state('');
	let password = $state('');
	let rememberMe = $state(true);
	let showPassword = $state(false);
	let loading = $state(false);
	let error = $state<string | null>(null);

	let pointerX = $state(0);
	let pointerY = $state(0);
	let starCanvas: HTMLCanvasElement | undefined = $state();

	function validate(): boolean {
		error = null;
		if (!email.trim()) {
			error = 'Please enter your email or username';
			return false;
		}
		if (!password) {
			error = 'Please enter your password';
			return false;
		}
		return true;
	}

	async function handleLogin(e: Event) {
		e.preventDefault();
		if (!validate()) return;

		loading = true;
		error = null;
		try {
			await authStore.login(email.trim(), password);
			goto('/dashboard');
		} catch (err) {
			if (err instanceof ApiClientError) {
				if (err.status === 401) {
					error = 'Invalid email/username or password';
				} else if (err.details && err.details.length > 0) {
					error = err.details[0].message;
				} else {
					error = err.message || 'Login failed. Please check your credentials.';
				}
			} else {
				error = 'Unable to connect to server. Please try again.';
			}
		} finally {
			loading = false;
		}
	}

	function handlePointerMove(e: PointerEvent) {
		pointerX = (e.clientX / window.innerWidth - 0.5) * 2;
		pointerY = (e.clientY / window.innerHeight - 0.5) * 2;
	}

	// Lightweight transparent star & atmospheric particle layer
	onMount(() => {
		if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

		const canvas = starCanvas;
		if (!canvas) return;
		const ctx = canvas.getContext('2d');
		if (!ctx) return;

		let rafId = 0;
		let width = 0;
		let height = 0;

		function resize() {
			if (!canvas) return;
			const rect = canvas.getBoundingClientRect();
			const dpr = Math.min(window.devicePixelRatio || 1, 2);
			width = rect.width;
			height = rect.height;
			canvas.width = width * dpr;
			canvas.height = height * dpr;
			ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
		}
		resize();
		window.addEventListener('resize', resize);

		// Subtle twinkling stars in the upper night sky
		const stars = Array.from({ length: 42 }, () => ({
			x: Math.random(),
			y: Math.random() * 0.42,
			r: 0.7 + Math.random() * 1.4,
			speed: 0.0012 + Math.random() * 0.0018,
			phase: Math.random() * Math.PI * 2
		}));

		// Occasional gentle golden atmospheric particles near lamps & stairs
		const motes = Array.from({ length: 24 }, () => ({
			x: 0.1 + Math.random() * 0.8,
			y: 0.35 + Math.random() * 0.55,
			r: 0.9 + Math.random() * 1.6,
			vy: -0.00012 - Math.random() * 0.00018,
			vx: (Math.random() - 0.5) * 0.00008,
			phase: Math.random() * Math.PI * 2
		}));

		function draw(now: number) {
			ctx!.clearRect(0, 0, width, height);

			for (const s of stars) {
				const alpha = 0.2 + 0.65 * (0.5 + 0.5 * Math.sin(now * s.speed + s.phase));
				ctx!.fillStyle = `rgba(235, 245, 255, ${alpha})`;
				ctx!.beginPath();
				ctx!.arc(s.x * width, s.y * height, s.r, 0, Math.PI * 2);
				ctx!.fill();
			}

			for (const m of motes) {
				m.y += m.vy;
				m.x += m.vx;
				if (m.y < 0.3) m.y = 0.9;
				const alpha = 0.18 + 0.42 * (0.5 + 0.5 * Math.sin(now * 0.0015 + m.phase));
				ctx!.fillStyle = `rgba(248, 214, 138, ${alpha})`;
				ctx!.beginPath();
				ctx!.arc(m.x * width, m.y * height, m.r, 0, Math.PI * 2);
				ctx!.fill();
			}

			rafId = requestAnimationFrame(draw);
		}

		rafId = requestAnimationFrame(draw);

		return () => {
			cancelAnimationFrame(rafId);
			window.removeEventListener('resize', resize);
		};
	});
</script>

<svelte:head>
	<title>Sign In — CollabSphere</title>
</svelte:head>

<div class="fullscreen-castle-stage" onpointermove={handlePointerMove}>
	<!-- Full-Screen Castle Background with Cinematic Video-Style Motion -->
	<div
		class="castle-bg-layer"
		style="--px: {pointerX * 6}px; --py: {pointerY * 4}px;"
		aria-hidden="true"
	>
		<img src="/castle/royal-castle-hero.jpg" alt="" class="castle-hero-img" />
	</div>

	<!-- Slowly Moving Clouds & Atmospheric Mist Layers -->
	<div class="castle-clouds-layer" aria-hidden="true"></div>
	<div class="castle-fog-layer" aria-hidden="true"></div>
	<div class="castle-light-pulse" aria-hidden="true"></div>

	<!-- Transparent Animated Star & Particle Layer -->
	<canvas bind:this={starCanvas} class="star-particle-layer" aria-hidden="true"></canvas>

	<div class="castle-vignette" aria-hidden="true"></div>

	<!-- Editorial Wording (bottom-left, unobstructed castle) -->
	<div class="castle-hero-copy">
		<h2>Great Ideas Begin Together.</h2>
		<p>Find your people, bring your ideas to life, and build something extraordinary.</p>
		<span class="hero-tagline">Discover. Collaborate. Create.</span>
	</div>

	<!-- Frosted Glass Sign-In Panel (positioned right on desktop so central castle is unobstructed) -->
	<main class="auth-glass-dock">
		<div class="auth-glass-card">
			<div class="card-crest">
				<svg width="28" height="28" viewBox="0 0 44 44" fill="none" xmlns="http://www.w3.org/2000/svg">
					<circle cx="22" cy="22" r="21" stroke="rgba(232,195,118,0.55)" stroke-width="1.5" />
					<circle cx="22" cy="22" r="4.5" fill="#F3D085" />
					<path d="M14 22C14 17.58 17.58 14 22 14C26.42 14 30 17.58 30 22" stroke="#F3D085" stroke-width="2" stroke-linecap="round"/>
					<path d="M17 29C17 29 18.5 32 22 32C25.5 32 27 29 27 29" stroke="#F3D085" stroke-width="2" stroke-linecap="round"/>
				</svg>
				<span class="brand-name">CollabSphere</span>
			</div>

			<header class="card-header">
				<h1>Enter the Castle</h1>
				<p>Sign in to collaborate with student builders worldwide</p>
			</header>

			{#if error}
				<div class="auth-error" role="alert">
					<span>{error}</span>
				</div>
			{/if}

			<form onsubmit={handleLogin} class="auth-form" novalidate>
				<div class="field">
					<label for="email">Email or Username</label>
					<input
						id="email"
						type="text"
						bind:value={email}
						placeholder="you@university.edu"
						autocomplete="username"
						required
						disabled={loading}
					/>
				</div>

				<div class="field">
					<label for="password">Password</label>
					<div class="password-wrap">
						<input
							id="password"
							type={showPassword ? 'text' : 'password'}
							bind:value={password}
							placeholder="Enter your password"
							autocomplete="current-password"
							required
							disabled={loading}
						/>
						<button
							type="button"
							class="toggle-pw"
							onclick={() => (showPassword = !showPassword)}
							aria-label={showPassword ? 'Hide password' : 'Show password'}
						>
							{showPassword ? 'Hide' : 'Show'}
						</button>
					</div>
				</div>

				<div class="form-row">
					<label class="remember-label">
						<input type="checkbox" bind:checked={rememberMe} />
						<span>Remember me</span>
					</label>
					<a href="/register" class="gold-link">Create account</a>
				</div>

				<button type="submit" class="enter-btn" disabled={loading}>
					{#if loading}
						<span class="spinner"></span>
						<span>Opening Gates...</span>
					{:else}
						<span>Sign In</span>
					{/if}
				</button>
			</form>
		</div>
	</main>
</div>

<style>
	.fullscreen-castle-stage {
		position: relative;
		width: 100%;
		min-height: 100dvh;
		height: 100dvh;
		overflow: hidden;
		background: #070b18;
		display: flex;
		align-items: center;
		justify-content: flex-end;
		padding: 24px 5vw;
		box-sizing: border-box;
		font-family: 'Inter', system-ui, -apple-system, sans-serif;
	}

	.castle-bg-layer {
		position: absolute;
		inset: -2%;
		width: 104%;
		height: 104%;
		will-change: transform;
		z-index: 1;
		animation: heroCameraDrift 28s ease-in-out infinite alternate;
	}

	.castle-hero-img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: center center;
		display: block;
	}

	.castle-clouds-layer {
		position: absolute;
		inset: -4%;
		width: 108%;
		height: 55%;
		z-index: 2;
		pointer-events: none;
		background:
			radial-gradient(ellipse 60% 45% at 25% 35%, rgba(180, 205, 240, 0.14), transparent 70%),
			radial-gradient(ellipse 55% 40% at 75% 28%, rgba(153, 167, 189, 0.12), transparent 70%);
		animation: cloudDriftSlow 34s ease-in-out infinite alternate;
	}

	.castle-fog-layer {
		position: absolute;
		left: -6%;
		right: -6%;
		bottom: -4%;
		height: 45%;
		z-index: 2;
		pointer-events: none;
		background:
			radial-gradient(ellipse 70% 60% at 30% 85%, rgba(250, 248, 243, 0.08), transparent 70%),
			radial-gradient(ellipse 65% 55% at 70% 90%, rgba(198, 161, 91, 0.09), transparent 70%);
		animation: fogFloatSlow 22s ease-in-out infinite alternate;
	}

	.castle-light-pulse {
		position: absolute;
		inset: 0;
		z-index: 2;
		pointer-events: none;
		background: radial-gradient(circle at 48% 52%, rgba(243, 208, 133, 0.12), transparent 52%);
		mix-blend-mode: screen;
		animation: warmGlowPulse 8s ease-in-out infinite alternate;
	}

	@keyframes heroCameraDrift {
		0% {
			transform: translate3d(calc(var(--px, 0px) - 0.6%), var(--py, 0px), 0) scale(1);
		}
		100% {
			transform: translate3d(calc(var(--px, 0px) + 0.6%), calc(var(--py, 0px) - 0.4%), 0) scale(1.1);
		}
	}

	@keyframes cloudDriftSlow {
		0% { transform: translate3d(-2%, 0, 0); }
		100% { transform: translate3d(2%, 1%, 0); }
	}

	@keyframes fogFloatSlow {
		0% { transform: translate3d(1.5%, 0.5%, 0); opacity: 0.7; }
		100% { transform: translate3d(-1.5%, -0.5%, 0); opacity: 1; }
	}

	@keyframes warmGlowPulse {
		0% { opacity: 0.55; }
		100% { opacity: 1; }
	}

	.star-particle-layer {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		pointer-events: none;
		z-index: 2;
	}

	.castle-vignette {
		position: absolute;
		inset: 0;
		z-index: 3;
		background: radial-gradient(circle at 42% 50%, transparent 45%, rgba(5, 8, 20, 0.62) 100%);
		pointer-events: none;
	}

	.auth-glass-dock {
		position: relative;
		z-index: 10;
		width: 100%;
		max-width: 390px;
	}

	.castle-hero-copy {
		position: absolute;
		left: 5vw;
		bottom: 44px;
		z-index: 8;
		max-width: 460px;
		color: #faf8f3;
		pointer-events: none;
	}

	.castle-hero-copy h2 {
		margin: 0 0 10px;
		font-size: clamp(1.75rem, 2.8vw, 2.5rem);
		font-weight: 700;
		letter-spacing: -0.02em;
		color: #faf8f3;
		text-shadow: 0 2px 18px rgba(20, 29, 43, 0.75);
	}

	.castle-hero-copy p {
		margin: 0 0 12px;
		font-size: 15px;
		line-height: 1.55;
		color: #99a7bd;
		text-shadow: 0 1px 10px rgba(20, 29, 43, 0.7);
	}

	.hero-tagline {
		font-size: 13px;
		font-weight: 600;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: #c6a15b;
	}

	.auth-glass-card {
		background: rgba(11, 17, 36, 0.72);
		backdrop-filter: blur(18px);
		-webkit-backdrop-filter: blur(18px);
		border: 1px solid rgba(232, 195, 118, 0.36);
		border-radius: 20px;
		padding: 28px 26px;
		box-shadow: 0 24px 60px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(255, 232, 179, 0.18);
		color: #f8fafc;
	}

	.card-crest {
		display: flex;
		align-items: center;
		gap: 10px;
		margin-bottom: 20px;
	}

	.brand-name {
		font-size: 15px;
		font-weight: 600;
		letter-spacing: 0.04em;
		color: #f3d085;
	}

	.card-header h1 {
		margin: 0 0 6px;
		font-size: 26px;
		font-weight: 700;
		color: #ffffff;
	}

	.card-header p {
		margin: 0 0 24px;
		font-size: 14px;
		color: rgba(226, 232, 240, 0.78);
	}

	.auth-error {
		margin-bottom: 16px;
		padding: 10px 12px;
		border-radius: 10px;
		background: rgba(220, 38, 38, 0.18);
		border: 1px solid rgba(248, 113, 113, 0.45);
		color: #fecaca;
		font-size: 13px;
	}

	.auth-form {
		display: flex;
		flex-direction: column;
		gap: 16px;
	}

	.field {
		display: flex;
		flex-direction: column;
		gap: 6px;
	}

	.field label {
		font-size: 13px;
		font-weight: 500;
		color: rgba(241, 245, 249, 0.88);
	}

	.field input {
		width: 100%;
		padding: 11px 13px;
		border-radius: 10px;
		border: 1px solid rgba(232, 195, 118, 0.28);
		background: rgba(7, 11, 24, 0.72);
		color: #ffffff;
		font-size: 14px;
		outline: none;
		box-sizing: border-box;
	}

	.field input:focus {
		border-color: #f3d085;
		box-shadow: 0 0 0 3px rgba(243, 208, 133, 0.18);
	}

	.password-wrap {
		position: relative;
		display: flex;
		align-items: center;
	}

	.password-wrap input {
		padding-right: 58px;
	}

	.toggle-pw {
		position: absolute;
		right: 10px;
		background: none;
		border: none;
		color: #f3d085;
		font-size: 12px;
		font-weight: 600;
		cursor: pointer;
	}

	.form-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		font-size: 13px;
	}

	.remember-label {
		display: inline-flex;
		align-items: center;
		gap: 7px;
		color: rgba(226, 232, 240, 0.82);
		cursor: pointer;
	}

	.gold-link {
		color: #f3d085;
		text-decoration: none;
		font-weight: 500;
	}

	.gold-link:hover {
		text-decoration: underline;
	}

	.enter-btn {
		margin-top: 6px;
		width: 100%;
		padding: 12px 16px;
		border-radius: 12px;
		border: 1px solid rgba(255, 232, 179, 0.45);
		background: linear-gradient(135deg, #d4a145 0%, #f3d085 50%, #c68d2e 100%);
		color: #131829;
		font-size: 15px;
		font-weight: 700;
		cursor: pointer;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 8px;
		box-shadow: 0 8px 24px rgba(212, 161, 69, 0.35);
	}

	.enter-btn:disabled {
		opacity: 0.7;
		cursor: not-allowed;
	}

	.spinner {
		width: 16px;
		height: 16px;
		border: 2px solid rgba(19, 24, 41, 0.25);
		border-top-color: #131829;
		border-radius: 50%;
		animation: spin 0.7s linear infinite;
	}

	@keyframes spin {
		to { transform: rotate(360deg); }
	}

	@media (max-width: 768px) {
		.fullscreen-castle-stage {
			justify-content: center;
			padding: 16px;
		}
		.castle-hero-copy {
			display: none;
		}
		.auth-glass-card {
			padding: 22px 18px;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.castle-bg-layer,
		.castle-clouds-layer,
		.castle-fog-layer,
		.castle-light-pulse {
			animation: none !important;
		}
	}
</style>
