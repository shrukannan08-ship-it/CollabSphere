<script lang="ts">
	import { currentProfile, currentUser } from '$lib/stores/auth';
	import {
		usersApi,
		projectsApi,
		positionsApi,
		type ProjectDetail,
		type PositionDetail,
		type ApplicationDetail,
		type JoinRequestDetail,
		type StudentProfile,
	} from '$lib/api/client';
	import { onMount } from 'svelte';

	let recentStudents = $state<StudentProfile[]>([]);
	let loadingStudents = $state(true);
	let myProjects = $state<ProjectDetail[]>([]);
	let exploreProjects = $state<ProjectDetail[]>([]);
	let openPositions = $state<PositionDetail[]>([]);
	let loadingProjects = $state(true);
	let myApplications = $state<ApplicationDetail[]>([]);
	let myJoinRequests = $state<JoinRequestDetail[]>([]);

	let projectSearchQuery = $state('');
	let selectedCategory = $state('All');
	let activeTab = $state<'all' | 'ai' | 'web' | 'mobile'>('all');

	const profile = $derived($currentProfile);
	const user = $derived($currentUser);

	onMount(async () => {
		try {
			const [uRes, pMyRes, pListRes, posRes, appsRes, reqsRes] = await Promise.all([
				usersApi.search({ limit: 12 }).catch(() => null),
				projectsApi.getMyProjects().catch(() => null),
				projectsApi.list({ limit: 12 }).catch(() => null),
				positionsApi.list({ isOpen: true, limit: 12 }).catch(() => null),
				positionsApi.getMyApplications().catch(() => null),
				projectsApi.getMySentJoinRequests().catch(() => null),
			]);

			if (uRes) recentStudents = uRes.data ?? [];
			if (pMyRes) myProjects = pMyRes.data ?? [];
			if (pListRes) exploreProjects = pListRes.data ?? [];
			if (posRes) openPositions = posRes.data ?? [];
			if (appsRes) myApplications = appsRes.data ?? [];
			if (reqsRes) myJoinRequests = reqsRes.data ?? [];
		} catch {
			// Graceful fallback
		} finally {
			loadingStudents = false;
			loadingProjects = false;
		}
	});

	function getInitials(name?: string | null): string {
		if (!name) return 'CS';
		return name
			.split(' ')
			.map((n) => n[0])
			.join('')
			.slice(0, 2)
			.toUpperCase();
	}

	const filteredProjects = $derived.by(() => {
		let list = exploreProjects.length > 0 ? [...exploreProjects] : [...myProjects];
		if (projectSearchQuery.trim()) {
			const q = projectSearchQuery.toLowerCase();
			list = list.filter(
				(p) =>
					p.name.toLowerCase().includes(q) ||
					(p.description && p.description.toLowerCase().includes(q)) ||
					(p.domain && p.domain.toLowerCase().includes(q))
			);
		}
		if (selectedCategory !== 'All') {
			list = list.filter(
				(p) => p.domain && p.domain.toLowerCase().includes(selectedCategory.toLowerCase())
			);
		}
		return list;
	});
</script>

<svelte:head>
	<title>Home — CollabSphere</title>
</svelte:head>

<div class="novaflow-dashboard castle-grand-hall">
	<!-- Grand Hall Subtle Atmospheric Banner -->
	<div class="grand-hall-crest-bar" aria-hidden="true">
		<img src="/castle/sky-stars.jpg" alt="" class="hall-bg-sky" />
		<img src="/castle/lights-particles.png" alt="" class="hall-bg-lights" />
		<div class="hall-gold-trim"></div>
	</div>
	<!-- Hero Section matching Screenshot 2 -->
	<section class="dashboard-hero-section">
		<!-- Left: Hero Headline & CTA -->
		<div class="hero-left-content">
			<!-- Platform Badge Pill -->
			<div class="platform-badge-pill">
				<svg class="badge-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#f3d085" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
					<path d="M12 2L15 6H9L12 2Z" />
					<path d="M5 10V20H19V10" />
					<path d="M3 10H21" />
					<path d="M9 20V14H15V20" />
				</svg>
				<span>Student Collaboration Platform</span>
			</div>

			<!-- Main Heading -->
			<h1 class="hero-main-title">
				Collaborate. Learn.<br />
				Grow Together.
			</h1>

			<!-- Subtitle -->
			<p class="hero-description">
				A student-only platform to discover ideas, work on projects and share knowledge.
			</p>

			<!-- Action Buttons Row -->
			<div class="hero-actions-row">
				<a href="/teams" class="hero-btn-primary">
					<span>Explore Communities</span>
					<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
						<line x1="5" y1="12" x2="19" y2="12" />
						<polyline points="12 5 19 12 12 19" />
					</svg>
				</a>

				<a href="/projects/new" class="hero-btn-secondary">
					<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
						<circle cx="12" cy="12" r="10" />
						<line x1="12" y1="8" x2="12" y2="16" />
						<line x1="8" y1="12" x2="16" y2="12" />
					</svg>
					<span>Create Project</span>
				</a>
			</div>
		</div>

		<!-- Right: 3D Graduation Illustration & Floating Badges matching Screenshot 2 -->
		<div class="hero-right-visual">
			<div class="illustration-container">
				<!-- Floating Frosted Badge 1 (Top Left) -->
				<div class="floating-badge badge-top-left">
					<svg class="badge-emoji" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#f3d085" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
						<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
					</svg>
					<span>Join Communities</span>
				</div>

				<!-- Floating Frosted Badge 2 (Top Right) -->
				<div class="floating-badge badge-top-right">
					<svg class="badge-emoji" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#f3d085" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
						<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
						<line x1="4" y1="22" x2="4" y2="15" />
					</svg>
					<span>Share Projects</span>
				</div>

				<!-- Center Royal Arched Window looking out to the Castle -->
				<div class="royal-arched-window" aria-hidden="true">
					<img src="/castle/sky-stars.jpg" alt="" class="window-layer window-sky" />
					<img src="/castle/castle-towers.jpg" alt="" class="window-layer window-castle" />
					<img src="/castle/lights-particles.png" alt="" class="window-layer window-lights" />
					<div class="window-mullions"></div>
					<div class="window-gold-glow"></div>
				</div>

				<!-- Floating Frosted Badge 3 (Bottom Right) -->
				<div class="floating-badge badge-bottom-right">
					<span class="badge-emoji">💡</span>
					<span>Get Inspired</span>
				</div>
			</div>
		</div>
	</section>

	<!-- Horizontal Category Capsule Bar -->
	<section class="category-capsule-strip" aria-label="Quick Category Access">
		<a href="/teams" class="capsule-item">
			<svg class="capsule-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#C6A15B" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
				<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
				<circle cx="9" cy="7" r="4" />
				<path d="M23 21v-2a4 4 0 0 0-3-3.87" />
				<path d="M16 3.13a4 4 0 0 1 0 7.75" />
			</svg>
			<span class="capsule-title">Student Communities</span>
		</a>

		<a href="/projects" class="capsule-item">
			<svg class="capsule-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#C6A15B" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
				<path d="M3 21h18" />
				<path d="M5 21V7l7-4 7 4v14" />
				<path d="M9 21v-6h6v6" />
			</svg>
			<span class="capsule-title">Collaborative Projects</span>
		</a>

		<a href="/positions" class="capsule-item">
			<svg class="capsule-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#C6A15B" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
				<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
				<path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
			</svg>
			<span class="capsule-title">Study Resources</span>
		</a>

		<a href="/dashboard" class="capsule-item">
			<svg class="capsule-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#C6A15B" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
				<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
			</svg>
			<span class="capsule-title">Real-time Updates</span>
		</a>
	</section>

	<!-- Main Three-Container Grid matching Screenshot 2 -->
	<section class="main-sections-grid">
		<!-- Left Container: Popular Communities -->
		<div class="frosted-feature-card left-communities-card">
			<div class="card-top-header">
				<div class="header-title-group">
					<h2 class="card-main-title">Popular Communities</h2>
					<span class="card-count-badge">{recentStudents.length} Active Peers</span>
				</div>
				<a href="/discover" class="card-view-all-link">View All →</a>
			</div>

			<div class="communities-list">
				{#if loadingStudents}
					<div class="skeleton-group">
						<div class="skeleton-line"></div>
						<div class="skeleton-line"></div>
					</div>
				{:else if recentStudents.length === 0}
					<div class="empty-state-box">
						<p>No active peers found yet. Be the first to invite teammates!</p>
					</div>
				{:else}
					{#each recentStudents.slice(0, 3) as student}
						<div class="community-row-item">
							<div class="item-avatar-wrap">
								{#if student.avatarUrl}
									<img src={student.avatarUrl} alt={student.fullName} />
								{:else}
									<span>{getInitials(student.fullName)}</span>
								{/if}
							</div>
							<div class="item-info">
								<h3 class="item-title">{student.fullName}</h3>
								<p class="item-desc">{student.headline || 'Student Collaborator'}</p>
								<div class="item-skills-tags">
									{#each (student.skills || []).slice(0, 2) as skill}
										<span class="skill-tag">{skill}</span>
									{/each}
								</div>
							</div>
							<a href={`/profile/${student.username}`} class="item-action-pill">
								View
							</a>
						</div>
					{/each}
				{/if}
			</div>
		</div>

		<!-- Center Container: Turn Ideas Into Impact Showcase -->
		<div class="frosted-feature-card center-showcase-card">
			<div class="showcase-content">
				<div class="showcase-icon-badge">
					<svg width="28" height="28" viewBox="0 0 24 24" fill="none">
						<path d="M12 2L15 9L22 9L16 14L18 21L12 17L6 21L8 14L2 9L9 9Z" fill="#D9986F" />
					</svg>
				</div>
				<h2 class="showcase-title">Turn Ideas Into Impact</h2>
				<p class="showcase-description">
					Connect with passionate students across universities, collaborate on ambitious projects, and build real-world portfolios together.
				</p>
				<a href="/projects/new" class="showcase-action-btn">
					<span>Join Now</span>
					<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
						<line x1="5" y1="12" x2="19" y2="12" />
						<polyline points="12 5 19 12 12 19" />
					</svg>
				</a>
			</div>
		</div>

		<!-- Right Container: Trending Projects -->
		<div class="frosted-feature-card right-trending-card">
			<div class="card-top-header">
				<div class="header-title-group">
					<h2 class="card-main-title">Trending Projects</h2>
					<span class="card-count-badge">{exploreProjects.length} Projects</span>
				</div>
				<a href="/projects" class="card-view-all-link">Explore →</a>
			</div>

			<div class="projects-list">
				{#if loadingProjects}
					<div class="skeleton-group">
						<div class="skeleton-line"></div>
						<div class="skeleton-line"></div>
					</div>
				{:else if filteredProjects.length === 0}
					<div class="empty-state-box">
						<p>No projects published yet. Create the first one!</p>
						<a href="/projects/new" class="inline-create-btn">Create Project +</a>
					</div>
				{:else}
					{#each filteredProjects.slice(0, 3) as proj}
						<div class="project-row-item">
							<div class="project-header-line">
								<span class="project-domain-pill">{proj.domain || 'General'}</span>
								<span class="project-team-size">
									👥 {proj.members?.length || 1}/{proj.teamSize}
								</span>
							</div>
							<h3 class="project-name">{proj.name}</h3>
							<p class="project-snippet">{proj.description || 'Collaborative student project.'}</p>
							<div class="project-footer-row">
								<span class="project-creator">by {proj.creatorName}</span>
								<a href={`/projects/${proj.id}`} class="project-link-btn">
									View Project →
								</a>
							</div>
						</div>
					{/each}
				{/if}
			</div>
		</div>
	</section>
</div>

<style>
	/* Full Dashboard Container */
	.novaflow-dashboard {
		display: flex;
		flex-direction: column;
		gap: 36px;
		width: 100%;
		max-width: 1200px;
		margin: 0 auto;
		box-sizing: border-box;
	}

	/* Hero Section matching Screenshot 2 */
	.dashboard-hero-section {
		display: grid;
		grid-template-columns: 1.15fr 0.85fr;
		align-items: center;
		gap: 40px;
		padding: 32px 0 16px;
	}

	/* Left Hero Column */
	.hero-left-content {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
	}

	.platform-badge-pill {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		background: rgba(255, 255, 255, 0.65);
		backdrop-filter: blur(14px);
		border: 1px solid rgba(255, 255, 255, 0.9);
		border-radius: 9999px;
		padding: 6px 16px;
		font-size: 0.875rem;
		font-weight: 600;
		color: #27473a;
		box-shadow: 0 4px 12px rgba(35, 55, 45, 0.04);
		margin-bottom: 20px;
	}

	.badge-icon {
		font-size: 0.95rem;
	}

	.hero-main-title {
		font-size: 3.4rem;
		line-height: 1.12;
		font-weight: 850;
		letter-spacing: -0.03em;
		color: #152920;
		margin: 0 0 18px 0;
	}

	.hero-description {
		font-size: 1.125rem;
		line-height: 1.6;
		color: #435e52;
		max-width: 480px;
		margin: 0 0 32px 0;
		font-weight: 450;
	}

	.hero-actions-row {
		display: flex;
		align-items: center;
		gap: 16px;
		flex-wrap: wrap;
	}

	.hero-btn-primary {
		display: inline-flex;
		align-items: center;
		gap: 10px;
		background: linear-gradient(135deg, #38675c 0%, #467a6f 42%, #d89b72 100%);
		color: #ffffff;
		font-size: 0.975rem;
		font-weight: 700;
		border-radius: 9999px;
		padding: 13px 26px;
		text-decoration: none;
		box-shadow: 0 10px 24px rgba(56, 103, 92, 0.32);
		transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
	}

	.hero-btn-primary:hover {
		transform: translateY(-2px);
		box-shadow: 0 14px 28px rgba(56, 103, 92, 0.4);
		filter: brightness(1.04);
	}

	.hero-btn-secondary {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		background: rgba(255, 255, 255, 0.7);
		backdrop-filter: blur(14px);
		border: 1.5px solid rgba(255, 255, 255, 0.95);
		color: #27473a;
		font-size: 0.975rem;
		font-weight: 600;
		border-radius: 9999px;
		padding: 12px 24px;
		text-decoration: none;
		box-shadow: 0 4px 14px rgba(35, 55, 45, 0.05);
		transition: all 0.2s ease;
	}

	.hero-btn-secondary:hover {
		background: #ffffff;
		transform: translateY(-2px);
		box-shadow: 0 8px 18px rgba(35, 55, 45, 0.09);
	}

	/* Right Hero Visual & 3D Illustration */
	.hero-right-visual {
		display: flex;
		justify-content: center;
		align-items: center;
		position: relative;
	}

	.illustration-container {
		position: relative;
		width: 100%;
		max-width: 400px;
		height: 280px;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.academic-cap-graphic {
		filter: drop-shadow(0 20px 30px rgba(35, 55, 45, 0.15));
		animation: softFloat 4s ease-in-out infinite alternate;
	}

	@keyframes softFloat {
		0% { transform: translateY(0); }
		100% { transform: translateY(-8px); }
	}

	/* Floating Frosted Badges */
	.floating-badge {
		position: absolute;
		display: inline-flex;
		align-items: center;
		gap: 8px;
		background: rgba(255, 255, 255, 0.85);
		backdrop-filter: blur(16px);
		-webkit-backdrop-filter: blur(16px);
		border: 1.5px solid rgba(255, 255, 255, 0.95);
		border-radius: 9999px;
		padding: 8px 16px;
		font-size: 0.875rem;
		font-weight: 700;
		color: #1d362c;
		box-shadow: 0 10px 24px rgba(35, 55, 45, 0.09);
		z-index: 5;
		white-space: nowrap;
	}

	.badge-top-left {
		top: 10px;
		left: 0;
		animation: floatBadge1 3.5s ease-in-out infinite alternate;
	}

	.badge-top-right {
		top: 30px;
		right: 0;
		animation: floatBadge2 4s ease-in-out infinite alternate;
	}

	.badge-bottom-right {
		bottom: 20px;
		right: 20px;
		animation: floatBadge3 3.8s ease-in-out infinite alternate;
	}

	@keyframes floatBadge1 {
		0% { transform: translateY(0); }
		100% { transform: translateY(-6px); }
	}
	@keyframes floatBadge2 {
		0% { transform: translateY(0); }
		100% { transform: translateY(6px); }
	}
	@keyframes floatBadge3 {
		0% { transform: translateY(0); }
		100% { transform: translateY(-5px); }
	}

	/* Horizontal Category Capsule Strip matching Screenshot 2 */
	.category-capsule-strip {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 16px;
		width: 100%;
	}

	.capsule-item {
		display: flex;
		align-items: center;
		gap: 12px;
		background: rgba(255, 255, 255, 0.62);
		backdrop-filter: blur(18px);
		-webkit-backdrop-filter: blur(18px);
		border: 1.5px solid rgba(255, 255, 255, 0.88);
		border-radius: 9999px;
		padding: 12px 20px;
		text-decoration: none;
		color: #1d362c;
		box-shadow: 0 6px 18px rgba(35, 55, 45, 0.05);
		transition: all 0.2s ease;
	}

	.capsule-item:hover {
		background: #ffffff;
		transform: translateY(-2px);
		box-shadow: 0 10px 24px rgba(35, 55, 45, 0.1);
	}

	.capsule-icon {
		font-size: 1.25rem;
	}

	.capsule-title {
		font-size: 0.95rem;
		font-weight: 700;
	}

	/* Main Three-Container Grid matching Screenshot 2 */
	.main-sections-grid {
		display: grid;
		grid-template-columns: 1fr 1fr 1fr;
		gap: 24px;
		width: 100%;
	}

	.frosted-feature-card {
		background: rgba(255, 255, 255, 0.65);
		backdrop-filter: blur(24px) saturate(180%);
		-webkit-backdrop-filter: blur(24px) saturate(180%);
		border: 1.5px solid rgba(255, 255, 255, 0.88);
		border-radius: 28px;
		padding: 24px;
		box-shadow:
			0 16px 36px rgba(35, 55, 45, 0.07),
			inset 0 1px 1px rgba(255, 255, 255, 0.9);
		display: flex;
		flex-direction: column;
		box-sizing: border-box;
	}

	.card-top-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-bottom: 20px;
		padding-bottom: 12px;
		border-bottom: 1px solid rgba(0, 0, 0, 0.05);
	}

	.header-title-group {
		display: flex;
		flex-direction: column;
		gap: 2px;
	}

	.card-main-title {
		font-size: 1.15rem;
		font-weight: 800;
		color: #172b22;
		margin: 0;
	}

	.card-count-badge {
		font-size: 0.775rem;
		font-weight: 600;
		color: #557265;
	}

	.card-view-all-link {
		font-size: 0.85rem;
		font-weight: 700;
		color: #38675c;
		text-decoration: none;
		transition: color 0.15s ease;
	}

	.card-view-all-link:hover {
		color: #172b22;
		text-decoration: underline;
	}

	/* Left Container Communities List */
	.communities-list {
		display: flex;
		flex-direction: column;
		gap: 14px;
	}

	.community-row-item {
		display: flex;
		align-items: center;
		gap: 12px;
		background: rgba(255, 255, 255, 0.7);
		border: 1px solid rgba(255, 255, 255, 0.95);
		border-radius: 18px;
		padding: 12px 14px;
		transition: all 0.18s ease;
	}

	.community-row-item:hover {
		background: #ffffff;
		box-shadow: 0 4px 12px rgba(35, 55, 45, 0.06);
	}

	.item-avatar-wrap {
		width: 40px;
		height: 40px;
		border-radius: 50%;
		background: linear-gradient(135deg, #38675c 0%, #d89b72 100%);
		color: #ffffff;
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 0.85rem;
		font-weight: 700;
		flex-shrink: 0;
		overflow: hidden;
	}

	.item-avatar-wrap img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.item-info {
		flex: 1;
		min-width: 0;
	}

	.item-title {
		font-size: 0.9rem;
		font-weight: 700;
		color: #172b22;
		margin: 0;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.item-desc {
		font-size: 0.775rem;
		color: #557265;
		margin: 2px 0 6px 0;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.item-skills-tags {
		display: flex;
		gap: 6px;
		flex-wrap: wrap;
	}

	.skill-tag {
		font-size: 0.7rem;
		font-weight: 600;
		background: rgba(56, 103, 92, 0.1);
		color: #27473a;
		padding: 2px 8px;
		border-radius: 9999px;
	}

	.item-action-pill {
		padding: 6px 14px;
		border-radius: 9999px;
		background: #ffffff;
		border: 1px solid #c9d5cf;
		font-size: 0.8rem;
		font-weight: 600;
		color: #27473a;
		text-decoration: none;
		transition: all 0.15s ease;
		flex-shrink: 0;
	}

	.item-action-pill:hover {
		background: #38675c;
		color: #ffffff;
		border-color: #38675c;
	}

	/* Center Showcase Banner */
	.center-showcase-card {
		background: linear-gradient(135deg, rgba(255, 255, 255, 0.75) 0%, rgba(247, 230, 215, 0.6) 100%);
		text-align: center;
		justify-content: center;
		align-items: center;
		padding: 36px 24px;
	}

	.showcase-content {
		display: flex;
		flex-direction: column;
		align-items: center;
		max-width: 300px;
	}

	.showcase-icon-badge {
		width: 56px;
		height: 56px;
		border-radius: 50%;
		background: #ffffff;
		border: 1.5px solid rgba(255, 255, 255, 0.95);
		display: flex;
		align-items: center;
		justify-content: center;
		box-shadow: 0 8px 20px rgba(217, 152, 111, 0.25);
		margin-bottom: 18px;
	}

	.showcase-title {
		font-size: 1.45rem;
		font-weight: 850;
		letter-spacing: -0.02em;
		color: #172b22;
		margin: 0 0 12px 0;
	}

	.showcase-description {
		font-size: 0.925rem;
		line-height: 1.55;
		color: #4b6357;
		margin: 0 0 24px 0;
	}

	.showcase-action-btn {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		background: linear-gradient(135deg, #38675c 0%, #d89b72 100%);
		color: #ffffff;
		font-size: 0.925rem;
		font-weight: 700;
		border-radius: 9999px;
		padding: 11px 24px;
		text-decoration: none;
		box-shadow: 0 8px 20px rgba(56, 103, 92, 0.25);
		transition: all 0.2s ease;
	}

	.showcase-action-btn:hover {
		transform: translateY(-2px);
		box-shadow: 0 12px 24px rgba(56, 103, 92, 0.35);
	}

	/* Right Container Projects List */
	.projects-list {
		display: flex;
		flex-direction: column;
		gap: 14px;
	}

	.project-row-item {
		background: rgba(255, 255, 255, 0.7);
		border: 1px solid rgba(255, 255, 255, 0.95);
		border-radius: 18px;
		padding: 14px;
		display: flex;
		flex-direction: column;
		gap: 6px;
		transition: all 0.18s ease;
	}

	.project-row-item:hover {
		background: #ffffff;
		box-shadow: 0 4px 14px rgba(35, 55, 45, 0.06);
	}

	.project-header-line {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	.project-domain-pill {
		font-size: 0.725rem;
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.04em;
		background: rgba(56, 103, 92, 0.12);
		color: #244639;
		padding: 2px 8px;
		border-radius: 9999px;
	}

	.project-team-size {
		font-size: 0.75rem;
		font-weight: 600;
		color: #557265;
	}

	.project-name {
		font-size: 0.95rem;
		font-weight: 750;
		color: #172b22;
		margin: 0;
	}

	.project-snippet {
		font-size: 0.8rem;
		color: #557265;
		margin: 0;
		line-height: 1.4;
		display: -webkit-box;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		-webkit-box-orient: vertical;
		overflow: hidden;
	}

	.project-footer-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-top: 4px;
	}

	.project-creator {
		font-size: 0.75rem;
		color: #688478;
	}

	.project-link-btn {
		font-size: 0.8rem;
		font-weight: 700;
		color: #38675c;
		text-decoration: none;
	}

	.project-link-btn:hover {
		text-decoration: underline;
	}

	/* Footer Stats Strip matching Screenshot 2 */
	.platform-metrics-footer {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		background: rgba(255, 255, 255, 0.65);
		backdrop-filter: blur(20px);
		-webkit-backdrop-filter: blur(20px);
		border: 1.5px solid rgba(255, 255, 255, 0.88);
		border-radius: 9999px;
		padding: 20px 32px;
		box-shadow: 0 10px 30px rgba(35, 55, 45, 0.06);
		margin-top: 12px;
	}

	.metric-col {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
	}

	.metric-number {
		font-size: 1.65rem;
		font-weight: 850;
		letter-spacing: -0.02em;
		color: #172b22;
	}

	.metric-label {
		font-size: 0.825rem;
		font-weight: 600;
		color: #557265;
		margin-top: 2px;
	}

	/* Empty States & Skeletons */
	.empty-state-box {
		padding: 24px 12px;
		text-align: center;
		color: #557265;
		font-size: 0.875rem;
	}

	.inline-create-btn {
		display: inline-block;
		margin-top: 10px;
		font-weight: 700;
		color: #38675c;
		text-decoration: none;
	}

	.skeleton-group {
		display: flex;
		flex-direction: column;
		gap: 10px;
	}

	.skeleton-line {
		height: 36px;
		background: rgba(255, 255, 255, 0.5);
		border-radius: 12px;
		animation: pulse 1.5s infinite ease-in-out;
	}

	@keyframes pulse {
		0%, 100% { opacity: 0.6; }
		50% { opacity: 0.25; }
	}

	/* Responsive Media Queries */
	@media (max-width: 1040px) {
		.dashboard-hero-section {
			grid-template-columns: 1fr;
			text-align: center;
		}

		.hero-left-content {
			align-items: center;
		}

		.hero-actions-row {
			justify-content: center;
		}

		.main-sections-grid {
			grid-template-columns: 1fr;
		}

		.category-capsule-strip {
			grid-template-columns: repeat(2, 1fr);
		}
	}

	@media (max-width: 640px) {
		.hero-main-title {
			font-size: 2.35rem;
		}

		.category-capsule-strip {
			grid-template-columns: 1fr;
		}

		.platform-metrics-footer {
			grid-template-columns: repeat(2, 1fr);
			border-radius: 24px;
			gap: 16px;
			padding: 16px;
		}
	}

	/* Castle Grand Hall Atmosphere */
	.castle-grand-hall {
		position: relative;
	}

	.grand-hall-crest-bar {
		position: relative;
		height: 6px;
		border-radius: 999px;
		overflow: hidden;
		margin-bottom: 18px;
		border: 1px solid rgba(201, 154, 69, 0.35);
		box-shadow: 0 4px 18px rgba(201, 154, 69, 0.14);
	}

	.hall-bg-sky {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		opacity: 0.85;
	}

	.hall-bg-lights {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		mix-blend-mode: screen;
		opacity: 0.75;
	}

	.hall-gold-trim {
		position: absolute;
		inset: 0;
		background: linear-gradient(90deg, rgba(201, 154, 69, 0.25), rgba(243, 208, 133, 0.65), rgba(201, 154, 69, 0.25));
	}

	/* Royal Arched Window */
	.royal-arched-window {
		position: relative;
		width: 240px;
		height: 300px;
		border-radius: 120px 120px 18px 18px;
		overflow: hidden;
		border: 3px solid rgba(232, 195, 118, 0.55);
		box-shadow:
			0 24px 50px rgba(0, 0, 0, 0.55),
			0 0 40px rgba(243, 208, 133, 0.18),
			inset 0 0 24px rgba(0, 0, 0, 0.5);
		background: #070b18;
	}

	.window-layer {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.window-castle {
		mix-blend-mode: multiply;
		filter: brightness(1.15) contrast(1.08);
	}

	.window-lights {
		mix-blend-mode: screen;
		opacity: 0.75;
	}

	.window-mullions {
		position: absolute;
		inset: 0;
		border: 1px solid rgba(232, 195, 118, 0.25);
		background:
			linear-gradient(90deg, transparent 49.2%, rgba(232, 195, 118, 0.32) 49.5%, rgba(232, 195, 118, 0.32) 50.5%, transparent 50.8%),
			linear-gradient(0deg, transparent 58%, rgba(232, 195, 118, 0.28) 58.4%, rgba(232, 195, 118, 0.28) 59.2%, transparent 59.6%);
		pointer-events: none;
	}

	.window-gold-glow {
		position: absolute;
		inset: 0;
		background: radial-gradient(circle at 50% 60%, rgba(243, 208, 133, 0.16), transparent 65%);
		pointer-events: none;
	}

	/* Midnight Navy & Gold Royal Hall Overrides */
	.castle-grand-hall :global(.dashboard-hero-section) {
		background: linear-gradient(135deg, rgba(13, 20, 40, 0.86) 0%, rgba(19, 28, 56, 0.78) 100%);
		border: 1px solid rgba(232, 195, 118, 0.3);
		border-radius: 28px;
		padding: 36px 32px;
		box-shadow: 0 24px 60px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 232, 179, 0.14);
	}

	.castle-grand-hall :global(.platform-badge-pill) {
		background: rgba(232, 195, 118, 0.14);
		border: 1px solid rgba(232, 195, 118, 0.4);
		color: #f3d085;
	}

	.castle-grand-hall :global(.hero-main-title) {
		color: #f8fafc;
		text-shadow: 0 2px 18px rgba(0, 0, 0, 0.45);
	}

	.castle-grand-hall :global(.hero-description) {
		color: #cbd5e1;
	}

	.castle-grand-hall :global(.hero-btn-primary) {
		background: linear-gradient(135deg, #d4a145 0%, #f3d085 100%);
		color: #131829;
		border: 1px solid rgba(255, 232, 179, 0.5);
		box-shadow: 0 8px 24px rgba(212, 161, 69, 0.32);
	}

	.castle-grand-hall :global(.hero-btn-secondary) {
		background: rgba(15, 23, 42, 0.75);
		color: #f3d085;
		border: 1px solid rgba(232, 195, 118, 0.38);
	}

	.castle-grand-hall :global(.floating-badge) {
		background: rgba(11, 17, 36, 0.88);
		border: 1px solid rgba(232, 195, 118, 0.4);
		color: #f8fafc;
	}

	.castle-grand-hall :global(.capsule-item),
	.castle-grand-hall :global(.frosted-feature-card),
	.castle-grand-hall :global(.category-capsule-card),
	.castle-grand-hall :global(.bento-card),
	.castle-grand-hall :global(.project-card) {
		background: rgba(20, 29, 43, 0.85);
		border: 1px solid rgba(198, 161, 91, 0.3);
		color: #faf8f3;
		box-shadow: 0 14px 36px rgba(0, 0, 0, 0.35), inset 0 1px 0 rgba(250, 248, 243, 0.08);
	}

	.castle-grand-hall :global(h2),
	.castle-grand-hall :global(h3),
	.castle-grand-hall :global(.metric-value) {
		color: #f8fafc;
	}

	.castle-grand-hall :global(p),
	.castle-grand-hall :global(.metric-label) {
		color: #cbd5e1;
	}
</style>
