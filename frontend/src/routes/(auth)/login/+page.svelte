<script lang="ts">
	import { goto } from '$app/navigation';
	import { authStore } from '$lib/stores/auth';
	import { ApiClientError } from '$lib/api/client';

	let email = $state('');
	let password = $state('');
	let rememberMe = $state(true);
	let showPassword = $state(false);
	let loading = $state(false);
	let error = $state<string | null>(null);
	let videoEl: HTMLVideoElement | undefined = $state();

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

	function replayAnimation() {
		if (videoEl) {
			videoEl.currentTime = 1.25;
			videoEl.play().catch(() => {});
		}
	}

	function handleVideoTimeUpdate() {
		if (videoEl && videoEl.currentTime < 1.25) {
			videoEl.currentTime = 1.25;
		}
	}
</script>

<svelte:head>
	<title>Sign In — CollabSphere</title>
</svelte:head>

<div class="split-castle-shell">
	<!-- Left 60% Panel: Castle Video -->
	<section class="castle-panel" aria-label="Castle entrance animation">
		<video
			bind:this={videoEl}
			class="castle-video"
			src="/castle/castle-entrance.mp4#t=1.25"
			autoplay
			muted
			loop
			playsinline
			preload="auto"
			ontimeupdate={handleVideoTimeUpdate}
		></video>

		<button type="button" class="replay-btn" onclick={replayAnimation} title="Replay castle entrance">
			<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
				<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
				<path d="M3 3v5h5" />
			</svg>
			<span>Replay Entrance</span>
		</button>

		<div class="castle-scrim" aria-hidden="true"></div>

		<div class="castle-editorial">
			<h2>Where Ideas Become Reality.</h2>
			<p>Discover projects. Connect with talented student builders. Create something extraordinary together.</p>
			<div class="castle-highlights">
				<span>Discover Projects</span>
				<span class="dot">•</span>
				<span>Build Together</span>
				<span class="dot">•</span>
				<span>Showcase Your Work</span>
			</div>
		</div>
	</section>

	<!-- Right 40% Panel: Full-Height Sign-In Form -->
	<main class="form-panel">
		<div class="form-inner">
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
	.split-castle-shell {
		display: grid;
		grid-template-columns: 60% 40%;
		width: 100%;
		min-height: 100dvh;
		height: 100dvh;
		background: #070b18;
		font-family: 'Inter', system-ui, -apple-system, sans-serif;
		overflow: hidden;
	}

	.castle-panel {
		position: relative;
		width: 100%;
		height: 100%;
		background: #070b18;
		overflow: hidden;
	}

	.castle-video {
		position: relative;
		top: -12%;
		width: 100%;
		height: 138%;
		object-fit: cover;
		object-position: center 42%;
		display: block;
	}

	.castle-scrim {
		position: absolute;
		inset: 0;
		background: linear-gradient(180deg, rgba(7, 11, 24, 0.08) 0%, rgba(7, 11, 24, 0.28) 55%, rgba(7, 11, 24, 0.88) 100%);
		pointer-events: none;
	}

	.castle-editorial {
		position: absolute;
		left: 36px;
		right: 36px;
		bottom: 32px;
		z-index: 5;
		max-width: 560px;
		color: #f8fafc;
	}

	.castle-editorial h2 {
		margin: 0 0 10px;
		font-size: clamp(1.6rem, 2.5vw, 2.25rem);
		font-weight: 700;
		letter-spacing: -0.02em;
		color: #ffffff;
		text-shadow: 0 2px 16px rgba(0, 0, 0, 0.55);
	}

	.castle-editorial p {
		margin: 0 0 16px;
		font-size: 14.5px;
		line-height: 1.55;
		color: rgba(226, 232, 240, 0.9);
	}

	.castle-highlights {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 10px;
		font-size: 12.5px;
		font-weight: 600;
		letter-spacing: 0.03em;
		color: #f3d085;
	}

	.castle-highlights .dot {
		opacity: 0.55;
	}

	.replay-btn {
		position: absolute;
		top: 20px;
		left: 20px;
		z-index: 10;
		display: inline-flex;
		align-items: center;
		gap: 6px;
		padding: 8px 14px;
		border-radius: 999px;
		border: 1px solid rgba(232, 195, 118, 0.35);
		background: rgba(10, 15, 32, 0.65);
		backdrop-filter: blur(12px);
		color: #f4d896;
		font-size: 12px;
		font-weight: 500;
		cursor: pointer;
	}

	.replay-btn:hover {
		background: rgba(18, 26, 52, 0.85);
		border-color: rgba(232, 195, 118, 0.65);
	}

	.form-panel {
		display: flex;
		align-items: center;
		justify-content: center;
		height: 100%;
		padding: 40px 36px;
		background: linear-gradient(160deg, #0b1124 0%, #090d1a 100%);
		color: #f8fafc;
		box-sizing: border-box;
		overflow-y: auto;
	}

	.form-inner {
		width: 100%;
		max-width: 380px;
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

	@media (max-width: 900px) {
		.split-castle-shell {
			grid-template-columns: 1fr;
			height: auto;
			min-height: 100dvh;
			overflow-y: auto;
		}
		.castle-panel {
			height: 46vh;
		}
		.form-panel {
			height: auto;
			padding: 32px 20px;
		}
	}
</style>
