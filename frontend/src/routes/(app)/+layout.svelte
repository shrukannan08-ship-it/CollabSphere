<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { authStore, currentProfile } from '$lib/stores/auth';
	import { onMount } from 'svelte';
	import { fly } from 'svelte/transition';
	import NotificationDropdown from '$lib/components/notifications/NotificationDropdown.svelte';

	interface Props {
		children: import('svelte').Snippet;
	}
	let { children }: Props = $props();

	let mobileMenuOpen = $state(false);
	let profileMenuOpen = $state(false);
	let globalSearch = $state('');

	onMount(() => {
		const unsub = authStore.subscribe((state) => {
			if (state.isInitialized && !state.user) {
				goto('/login');
				unsub();
			}
		});
	});

	const profile = $derived($currentProfile);

	const navItems = $derived([
		{ id: 'home', href: '/dashboard', label: 'Home' },
		{ id: 'explore', href: '/discover', label: 'Explore' },
		{ id: 'communities', href: '/teams', label: 'Communities' },
		{ id: 'projects', href: '/projects', label: 'Projects' },
		{ id: 'resources', href: '/positions', label: 'Resources' },
	]);

	function isActive(id: string): boolean {
		const path = page.url.pathname;
		switch (id) {
			case 'home':
				return path === '/dashboard';
			case 'explore':
				return path.startsWith('/discover');
			case 'communities':
				return path.startsWith('/teams');
			case 'projects':
				return path.startsWith('/projects');
			case 'resources':
				return path.startsWith('/positions');
			default:
				return false;
		}
	}

	async function logout() {
		profileMenuOpen = false;
		await authStore.logout();
		goto('/login');
	}

	function handleGlobalSearch(e: KeyboardEvent) {
		if (e.key === 'Enter' && globalSearch.trim()) {
			goto(`/projects?q=${encodeURIComponent(globalSearch.trim())}`);
		}
	}

	function handleWindowClick(e: MouseEvent) {
		const target = e.target as HTMLElement | null;
		if (target && !target.closest('.profile-chip-wrap')) {
			profileMenuOpen = false;
		}
	}

	function getInitials(name?: string | null): string {
		if (!name) return 'CS';
		return name
			.split(' ')
			.map((n) => n[0])
			.join('')
			.slice(0, 2)
			.toUpperCase();
	}
</script>

<svelte:window onclick={handleWindowClick} />

<div class="novaflow-app-canvas castle-interior-shell">
	<!-- Castle Interior Ambient Atmosphere -->
	<div class="castle-interior-backdrop" aria-hidden="true">
		<img src="/castle/sky-stars.jpg" alt="" class="interior-sky-tint" />
		<img src="/castle/lights-particles.png" alt="" class="interior-gold-dust" />
		<div class="interior-gold-arch"></div>
	</div>
	<!-- Background Ambient Fluid Waves matching Screenshot 2 -->
	<div class="bg-waves-backdrop" aria-hidden="true">
		<svg
			class="waves-svg"
			viewBox="0 0 1440 900"
			fill="none"
			xmlns="http://www.w3.org/2000/svg"
			preserveAspectRatio="xMidYMid slice"
		>
			<defs>
				<linearGradient id="appSkyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
					<stop offset="0%" stop-color="#E2EBE5" />
					<stop offset="40%" stop-color="#EFF5F1" />
					<stop offset="80%" stop-color="#FBF4EC" />
					<stop offset="100%" stop-color="#F7E6D7" />
				</linearGradient>

				<linearGradient id="appSageRibbon" x1="0%" y1="0%" x2="100%" y2="100%">
					<stop offset="0%" stop-color="#6F9384" />
					<stop offset="60%" stop-color="#8FAFA1" />
					<stop offset="100%" stop-color="#B7D3C7" />
				</linearGradient>

				<linearGradient id="appPeachRibbon" x1="0%" y1="0%" x2="100%" y2="100%">
					<stop offset="0%" stop-color="#E7AE88" />
					<stop offset="60%" stop-color="#F2CBB0" />
					<stop offset="100%" stop-color="#FBE6D5" />
				</linearGradient>

				<radialGradient id="appSunGlow" cx="80%" cy="15%" r="60%">
					<stop offset="0%" stop-color="#FFFDF9" stop-opacity="0.65" />
					<stop offset="60%" stop-color="#FFF5EB" stop-opacity="0.2" />
					<stop offset="100%" stop-color="#EFF5F1" stop-opacity="0" />
				</radialGradient>
			</defs>

			<rect width="1440" height="900" fill="url(#appSkyGrad)" />
			<rect width="1440" height="900" fill="url(#appSunGlow)" />

			<!-- Soft organic background fluid waves -->
			<path
				d="M-60 120 C 180 80, 420 240, 720 180 C 1040 120, 1260 280, 1500 220 L 1500 0 L -60 0 Z"
				fill="url(#appSageRibbon)"
				opacity="0.18"
			/>
			<path
				d="M-80 620 C 240 540, 520 680, 840 600 C 1140 520, 1340 700, 1520 640 L 1520 900 L -80 900 Z"
				fill="url(#appPeachRibbon)"
				opacity="0.28"
			/>
		</svg>
	</div>

	<!-- Top Floating Frosted Glass Navbar matching Screenshot 2 -->
	<header class="app-top-header">
		<nav class="nav-capsule-bar" aria-label="Main Navigation">
			<!-- Left: Logo & Wordmark -->
			<a href="/dashboard" class="brand-link">
				<svg width="28" height="28" viewBox="0 0 44 44" fill="none" xmlns="http://www.w3.org/2000/svg">
					<circle cx="22" cy="22" r="21" stroke="rgba(198,161,91,0.55)" stroke-width="1.5" />
					<circle cx="22" cy="22" r="4.5" fill="#C6A15B" />
					<path d="M14 22C14 17.58 17.58 14 22 14C26.42 14 30 17.58 30 22" stroke="#C6A15B" stroke-width="2" stroke-linecap="round"/>
					<path d="M17 29C17 29 18.5 32 22 32C25.5 32 27 29 27 29" stroke="#C6A15B" stroke-width="2" stroke-linecap="round"/>
				</svg>
				<span class="brand-name">CollabSphere</span>
			</a>

			<!-- Center: Navigation Pills -->
			<div class="nav-items-pill-list">
				{#each navItems as item}
					<a
						href={item.href}
						class="nav-pill-link"
						class:active={isActive(item.id)}
					>
						{item.label}
					</a>
				{/each}
			</div>

			<!-- Right: Search Pill, Notifications, Profile Chip -->
			<div class="nav-actions-right">
				<!-- Search Capsule -->
				<div class="search-capsule">
					<span class="search-icon" aria-hidden="true">
						<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
							<circle cx="11" cy="11" r="8" />
							<line x1="21" y1="21" x2="16.65" y2="16.65" />
						</svg>
					</span>
					<input
						type="text"
						class="search-input"
						placeholder="Search anything..."
						bind:value={globalSearch}
						onkeydown={handleGlobalSearch}
						aria-label="Search"
					/>
				</div>

				<!-- Notification Bell Pill -->
				<div class="action-bell-wrapper">
					<NotificationDropdown />
				</div>

				<!-- User Profile Chip -->
				{#if profile}
					<div class="profile-chip-wrap">
						<button
							type="button"
							class="profile-avatar-pill-btn"
							onclick={() => (profileMenuOpen = !profileMenuOpen)}
							aria-expanded={profileMenuOpen}
							aria-haspopup="menu"
							title={profile.fullName}
						>
							<div class="avatar-circle">
								{#if profile.avatarUrl}
									<img src={profile.avatarUrl} alt={profile.fullName} />
								{:else}
									<span>{getInitials(profile.fullName)}</span>
								{/if}
							</div>
							<span class="profile-name-text">{profile.fullName.split(' ')[0]}</span>
							<svg class="chevron-svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
								<polyline points="6 9 12 15 18 9" />
							</svg>
						</button>

						{#if profileMenuOpen}
							<div class="profile-dropdown-menu" role="menu">
								<div class="dropdown-header">
									<div class="dropdown-user-name">{profile.fullName}</div>
									<div class="dropdown-user-handle">@{profile.username}</div>
								</div>

								<div class="dropdown-divider"></div>

								<a
									href={`/profile/${profile.username}`}
									class="dropdown-item"
									onclick={() => (profileMenuOpen = false)}
									role="menuitem"
								>
									<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
									<span>View Profile</span>
								</a>

								<a
									href="/profile/edit"
									class="dropdown-item"
									onclick={() => (profileMenuOpen = false)}
									role="menuitem"
								>
									<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
									<span>Edit Profile</span>
								</a>

								<a
									href="/projects?tab=my"
									class="dropdown-item"
									onclick={() => (profileMenuOpen = false)}
									role="menuitem"
								>
									<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
									<span>My Projects</span>
								</a>

								<div class="dropdown-divider"></div>

								<button
									type="button"
									class="dropdown-item dropdown-logout"
									onclick={logout}
									role="menuitem"
								>
									<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
									<span>Sign Out</span>
								</button>
							</div>
						{/if}
					</div>
				{/if}

				<!-- Mobile Hamburger Toggle -->
				<button
					type="button"
					class="mobile-menu-toggle-btn"
					onclick={() => (mobileMenuOpen = !mobileMenuOpen)}
					aria-label="Toggle navigation menu"
				>
					<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
						<line x1="3" y1="6" x2="21" y2="6" />
						<line x1="3" y1="12" x2="21" y2="12" />
						<line x1="3" y1="18" x2="21" y2="18" />
					</svg>
				</button>
			</div>
		</nav>

		<!-- Mobile Navigation Dropdown Drawer -->
		{#if mobileMenuOpen}
			<div class="mobile-nav-drawer" role="menu">
				{#each navItems as item}
					<a
						href={item.href}
						class="mobile-nav-item"
						class:active={isActive(item.id)}
						onclick={() => (mobileMenuOpen = false)}
					>
						{item.label}
					</a>
				{/each}
				<a
					href="/projects?tab=my"
					class="mobile-nav-item"
					onclick={() => (mobileMenuOpen = false)}
				>
					My Projects
				</a>
			</div>
		{/if}
	</header>

	<!-- Main Body Viewport -->
	<main class="novaflow-main-viewport">
		{#key page.url.pathname}
			<div in:fly={{ y: 8, duration: 220 }}>
				{@render children()}
			</div>
		{/key}
	</main>
</div>

<style>
	/* Full Canvas Setup — Midnight Royal Castle Interior */
	.novaflow-app-canvas {
		position: relative;
		min-height: 100vh;
		width: 100%;
		display: flex;
		flex-direction: column;
		background: radial-gradient(ellipse at 50% 0%, #131c38 0%, #090e1f 55%, #060914 100%);
		color: #f1f5f9;
		font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
		box-sizing: border-box;
	}

	/* Ambient Backdrop */
	.bg-waves-backdrop {
		position: fixed;
		top: 0;
		left: 0;
		width: 100vw;
		height: 100vh;
		z-index: 0;
		pointer-events: none;
		overflow: hidden;
		opacity: 0.08;
	}

	.waves-svg {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	/* Floating Top Navbar */
	.app-top-header {
		position: sticky;
		top: 0;
		z-index: 50;
		width: 100%;
		display: flex;
		flex-direction: column;
		align-items: center;
		padding: 16px 24px 8px;
		box-sizing: border-box;
	}

	.nav-capsule-bar {
		width: 100%;
		max-width: 1240px;
		height: 60px;
		background: rgba(11, 17, 36, 0.82);
		backdrop-filter: blur(24px) saturate(160%);
		-webkit-backdrop-filter: blur(24px) saturate(160%);
		border: 1px solid rgba(232, 195, 118, 0.32);
		border-radius: 9999px;
		box-shadow:
			0 12px 36px rgba(0, 0, 0, 0.45),
			inset 0 1px 0 rgba(255, 232, 179, 0.16);
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 0 16px 0 20px;
		box-sizing: border-box;
	}

	/* Brand Link */
	.brand-link {
		display: flex;
		align-items: center;
		gap: 10px;
		text-decoration: none;
		color: #f8fafc;
	}

	.brand-emblem-circle {
		width: 34px;
		height: 34px;
		border-radius: 50%;
		background: linear-gradient(135deg, rgba(212, 161, 69, 0.25) 0%, rgba(15, 23, 42, 0.9) 100%);
		border: 1px solid rgba(232, 195, 118, 0.5);
		display: flex;
		align-items: center;
		justify-content: center;
		box-shadow: 0 2px 10px rgba(212, 161, 69, 0.2);
	}

	.brand-name {
		font-size: 1.15rem;
		font-weight: 800;
		letter-spacing: -0.02em;
		color: #f3d085;
	}

	/* Nav Items List */
	.nav-items-pill-list {
		display: flex;
		align-items: center;
		gap: 6px;
	}

	.nav-pill-link {
		padding: 7px 18px;
		border-radius: 9999px;
		font-size: 0.925rem;
		font-weight: 500;
		color: #cbd5e1;
		text-decoration: none;
		transition: all 0.18s ease;
	}

	.nav-pill-link:hover {
		color: #f8fafc;
		background: rgba(232, 195, 118, 0.12);
	}

	.nav-pill-link.active {
		color: #131829;
		font-weight: 700;
		background: linear-gradient(135deg, #d4a145 0%, #f3d085 100%);
		box-shadow: 0 4px 14px rgba(212, 161, 69, 0.35);
	}

	/* Nav Actions Right */
	.nav-actions-right {
		display: flex;
		align-items: center;
		gap: 12px;
	}

	/* Search Capsule */
	.search-capsule {
		position: relative;
		display: flex;
		align-items: center;
		background: rgba(7, 11, 24, 0.65);
		border: 1px solid rgba(232, 195, 118, 0.28);
		border-radius: 9999px;
		padding: 0 14px 0 34px;
		height: 38px;
		box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.25);
		transition: all 0.2s ease;
	}

	.search-capsule:focus-within {
		background: rgba(11, 17, 36, 0.92);
		border-color: #f3d085;
		box-shadow: 0 0 0 3px rgba(243, 208, 133, 0.18);
	}

	.search-icon {
		position: absolute;
		left: 12px;
		display: flex;
		align-items: center;
		color: #688478;
		pointer-events: none;
	}

	.search-input {
		background: transparent;
		border: none;
		outline: none;
		font-size: 0.85rem;
		color: #182e25;
		width: 140px;
		transition: width 0.2s ease;
	}

	.search-input:focus {
		width: 180px;
	}

	.search-input::placeholder {
		color: #8da49a;
	}

	/* Notification Bell Wrapper */
	.action-bell-wrapper {
		display: flex;
		align-items: center;
	}

	/* User Profile Pill */
	.profile-chip-wrap {
		position: relative;
	}

	.profile-avatar-pill-btn {
		display: flex;
		align-items: center;
		gap: 8px;
		background: rgba(255, 255, 255, 0.7);
		border: 1px solid rgba(255, 255, 255, 0.95);
		border-radius: 9999px;
		padding: 3px 12px 3px 4px;
		cursor: pointer;
		box-shadow: 0 2px 8px rgba(35, 55, 45, 0.05);
		transition: all 0.18s ease;
	}

	.profile-avatar-pill-btn:hover {
		background: #ffffff;
		box-shadow: 0 4px 12px rgba(35, 55, 45, 0.1);
	}

	.avatar-circle {
		width: 32px;
		height: 32px;
		border-radius: 50%;
		background: linear-gradient(135deg, #38675c 0%, #d89b72 100%);
		color: #ffffff;
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 0.8rem;
		font-weight: 700;
		overflow: hidden;
	}

	.avatar-circle img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.profile-name-text {
		font-size: 0.875rem;
		font-weight: 600;
		color: #182e25;
	}

	.chevron-svg {
		color: #688478;
	}

	/* Profile Dropdown Menu */
	.profile-dropdown-menu {
		position: absolute;
		right: 0;
		top: calc(100% + 10px);
		width: 210px;
		background: rgba(255, 255, 255, 0.92);
		backdrop-filter: blur(20px);
		border: 1.5px solid rgba(255, 255, 255, 0.95);
		border-radius: 20px;
		box-shadow: 0 16px 36px rgba(35, 55, 45, 0.14);
		padding: 8px;
		z-index: 100;
		animation: dropFade 0.18s ease-out;
	}

	@keyframes dropFade {
		from { opacity: 0; transform: translateY(-6px); }
		to { opacity: 1; transform: translateY(0); }
	}

	.dropdown-header {
		padding: 10px 12px;
	}

	.dropdown-user-name {
		font-size: 0.9rem;
		font-weight: 700;
		color: #182e25;
	}

	.dropdown-user-handle {
		font-size: 0.8rem;
		color: #688478;
	}

	.dropdown-divider {
		height: 1px;
		background: #e5ece8;
		margin: 4px 0;
	}

	.dropdown-item {
		display: flex;
		align-items: center;
		gap: 10px;
		width: 100%;
		padding: 9px 12px;
		border-radius: 12px;
		border: none;
		background: transparent;
		color: #3b5549;
		font-size: 0.875rem;
		font-weight: 500;
		text-decoration: none;
		cursor: pointer;
		transition: background 0.15s ease, color 0.15s ease;
		box-sizing: border-box;
	}

	.dropdown-item:hover {
		background: #eef5f1;
		color: #182e25;
	}

	.dropdown-logout {
		color: #b91c1c;
	}

	.dropdown-logout:hover {
		background: #fee2e2;
		color: #991b1b;
	}

	/* Mobile Toggle */
	.mobile-menu-toggle-btn {
		display: none;
		width: 38px;
		height: 38px;
		border-radius: 50%;
		background: rgba(255, 255, 255, 0.7);
		border: 1px solid rgba(255, 255, 255, 0.9);
		color: #182e25;
		align-items: center;
		justify-content: center;
		cursor: pointer;
	}

	.mobile-nav-drawer {
		width: 100%;
		max-width: 1240px;
		margin-top: 8px;
		background: rgba(255, 255, 255, 0.9);
		backdrop-filter: blur(20px);
		border-radius: 20px;
		border: 1.5px solid rgba(255, 255, 255, 0.95);
		padding: 10px 14px;
		display: flex;
		flex-direction: column;
		gap: 4px;
		box-shadow: 0 12px 28px rgba(35, 55, 45, 0.1);
	}

	.mobile-nav-item {
		padding: 10px 14px;
		border-radius: 12px;
		font-size: 0.925rem;
		font-weight: 600;
		color: #3b5549;
		text-decoration: none;
	}

	.mobile-nav-item.active {
		background: #eef5f1;
		color: #182e25;
	}

	/* Main Viewport Content */
	.novaflow-main-viewport {
		position: relative;
		z-index: 5;
		flex: 1;
		width: 100%;
		max-width: 1240px;
		margin: 0 auto;
		padding: 16px 24px 60px;
		box-sizing: border-box;
	}

	@media (max-width: 900px) {
		.nav-items-pill-list {
			display: none;
		}

		.mobile-menu-toggle-btn {
			display: flex;
		}

		.search-capsule {
			display: none;
		}
	}

	@media (max-width: 640px) {
		.app-top-header {
			padding: 12px 14px 6px;
		}

		.nav-capsule-bar {
			height: 52px;
			padding: 0 12px;
		}

		.profile-name-text {
			display: none;
		}

		.novaflow-main-viewport {
			padding: 12px 14px 48px;
		}
	}

	/* Castle Interior Atmosphere (subtle gold lighting & architectural framing) */
	.castle-interior-shell {
		position: relative;
	}

	.castle-interior-backdrop {
		position: fixed;
		inset: 0;
		z-index: 1;
		pointer-events: none;
		overflow: hidden;
	}

	.interior-sky-tint {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		opacity: 0.05;
		filter: blur(18px);
	}

	.interior-gold-dust {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		mix-blend-mode: screen;
		opacity: 0.14;
	}

	.interior-gold-arch {
		position: absolute;
		inset: 12px;
		border-radius: 28px 28px 16px 16px;
		border: 1px solid rgba(212, 161, 69, 0.16);
		box-shadow: inset 0 1px 40px rgba(243, 208, 133, 0.08);
	}
</style>
