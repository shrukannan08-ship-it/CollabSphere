<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import {
		tasksApi,
		projectsApi,
		ApiClientError,
		type MilestoneDetail,
	} from '$lib/api/client';
	import { currentUser, ui } from '$lib/stores/auth';

	const projectId = $derived(page.params.id);

	let milestones = $state<MilestoneDetail[]>([]);
	let loading = $state(true);
	let error = $state<string | null>(null);
	let projectName = $state('');
	let isOwner = $state(false);
	let isMember = $state(false);

	// --- Create milestone ---
	let showCreateModal = $state(false);
	let creating = $state(false);
	let newTitle = $state('');
	let newDescription = $state('');
	let newDueDate = $state('');

	// --- Edit milestone ---
	let editingMs = $state<MilestoneDetail | null>(null);
	let editTitle = $state('');
	let editDescription = $state('');
	let editDueDate = $state('');
	let saving = $state(false);

	async function loadAll() {
		loading = true;
		error = null;
		try {
			const [projectRes, milestonesRes] = await Promise.all([
				projectsApi.get(projectId),
				tasksApi.listMilestones(projectId),
			]);
			projectName = projectRes.data?.name ?? '';
			milestones = milestonesRes.data ?? [];

			const members = projectRes.data?.members ?? [];
			isOwner = Boolean(
				projectRes.data && $currentUser && projectRes.data.createdBy === $currentUser.id
			);
			isMember =
				isOwner || Boolean(members.some((m) => $currentUser && m.userId === $currentUser.id));
		} catch (e) {
			error = e instanceof Error ? e.message : 'Failed to load milestones';
		} finally {
			loading = false;
		}
	}

	onMount(() => loadAll());

	function getProgressPct(ms: MilestoneDetail) {
		if (ms.taskCount === 0) return 0;
		return Math.round((ms.doneCount / ms.taskCount) * 100);
	}

	function formatDate(d: string | null) {
		if (!d) return null;
		return new Date(d).toLocaleDateString([], { year: 'numeric', month: 'short', day: 'numeric' });
	}

	function isOverdue(ms: MilestoneDetail) {
		if (!ms.dueDate || ms.completedAt) return false;
		return new Date(ms.dueDate) < new Date();
	}

	async function handleCreate() {
		if (!newTitle.trim()) { ui.toast.error('Title is required'); return; }
		creating = true;
		try {
			const res = await tasksApi.createMilestone({
				projectId,
				title: newTitle.trim(),
				description: newDescription.trim() || null,
				dueDate: newDueDate || null,
			});
			milestones = [...milestones, res.data];
			showCreateModal = false;
			newTitle = '';
			newDescription = '';
			newDueDate = '';
			ui.toast.success('Milestone created');
		} catch (e) {
			ui.toast.error(e instanceof ApiClientError ? e.message : 'Failed to create milestone');
		} finally {
			creating = false;
		}
	}

	function openEdit(ms: MilestoneDetail) {
		editingMs = ms;
		editTitle = ms.title;
		editDescription = ms.description ?? '';
		editDueDate = ms.dueDate ?? '';
	}

	async function handleSaveEdit() {
		if (!editingMs) return;
		if (!editTitle.trim()) { ui.toast.error('Title is required'); return; }
		saving = true;
		try {
			const res = await tasksApi.updateMilestone(editingMs.id, {
				title: editTitle.trim(),
				description: editDescription.trim() || null,
				dueDate: editDueDate || null,
			});
			milestones = milestones.map((m) => (m.id === editingMs!.id ? res.data : m));
			editingMs = null;
			ui.toast.success('Milestone updated');
		} catch (e) {
			ui.toast.error(e instanceof ApiClientError ? e.message : 'Failed to update milestone');
		} finally {
			saving = false;
		}
	}

	async function handleComplete(ms: MilestoneDetail) {
		if (ms.completedAt) return;
		try {
			const res = await tasksApi.completeMilestone(ms.id);
			milestones = milestones.map((m) => (m.id === ms.id ? res.data : m));
			ui.toast.success('Milestone marked complete! 🎉');
		} catch (e) {
			ui.toast.error(e instanceof ApiClientError ? e.message : 'Failed to complete milestone');
		}
	}

	async function handleDelete(ms: MilestoneDetail) {
		if (!confirm(`Delete milestone "${ms.title}"? Tasks in this milestone will be unlinked.`)) return;
		try {
			await tasksApi.deleteMilestone(ms.id);
			milestones = milestones.filter((m) => m.id !== ms.id);
			ui.toast.success('Milestone deleted');
		} catch (e) {
			ui.toast.error(e instanceof ApiClientError ? e.message : 'Failed to delete milestone');
		}
	}
</script>

<svelte:head>
	<title>Milestones — {projectName} | CollabSphere</title>
</svelte:head>

<div class="milestones-page">
	<!-- Header -->
	<div class="page-header">
		<div class="header-left">
			<a href="/projects/{projectId}" class="back-link">
				<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"/></svg>
				{projectName}
			</a>
			<h1 class="page-title">Milestones</h1>
		</div>
		<div class="header-actions">
			<a href="/projects/{projectId}/tasks" class="pill-link">
				<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>
				Task Board
			</a>
			{#if isMember}
				<button class="btn-primary" onclick={() => (showCreateModal = true)}>
					<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
					New Milestone
				</button>
			{/if}
		</div>
	</div>

	{#if loading}
		<div class="loading-state">
			<div class="spinner"></div>
			<p>Loading milestones…</p>
		</div>
	{:else if error}
		<div class="error-banner">{error}</div>
	{:else if milestones.length === 0}
		<div class="empty-state">
			<div class="empty-icon">🏁</div>
			<h3>No milestones yet</h3>
			<p>Create milestones to track major project goals and group related tasks together.</p>
			{#if isMember}
				<button class="btn-primary" onclick={() => (showCreateModal = true)}>Create First Milestone</button>
			{/if}
		</div>
	{:else}
		<!-- Progress summary -->
		{@const completedCount = milestones.filter(m => m.completedAt).length}
		<div class="summary-bar">
			<div class="summary-stat">
				<span class="stat-value">{milestones.length}</span>
				<span class="stat-label">Total</span>
			</div>
			<div class="summary-divider"></div>
			<div class="summary-stat">
				<span class="stat-value done">{completedCount}</span>
				<span class="stat-label">Completed</span>
			</div>
			<div class="summary-divider"></div>
			<div class="summary-stat">
				<span class="stat-value pending">{milestones.length - completedCount}</span>
				<span class="stat-label">In Progress</span>
			</div>
		</div>

		<!-- Milestone list -->
		<div class="milestones-list">
			{#each milestones as ms (ms.id)}
				{@const pct = getProgressPct(ms)}
				<div class="ms-card" class:completed={!!ms.completedAt} class:overdue={isOverdue(ms)}>
					<div class="ms-left">
						<!-- Status icon -->
						<div class="ms-icon" class:done={!!ms.completedAt}>
							{#if ms.completedAt}
								<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
							{:else}
								<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>
							{/if}
						</div>
					</div>

					<div class="ms-body">
						<div class="ms-top">
							<h3 class="ms-title">{ms.title}</h3>
							<div class="ms-meta">
								{#if ms.completedAt}
									<span class="badge done">Completed {formatDate(ms.completedAt)}</span>
								{:else if ms.dueDate}
									<span class="badge" class:overdue={isOverdue(ms)}>
										{isOverdue(ms) ? '⚠ Overdue' : 'Due'} {formatDate(ms.dueDate)}
									</span>
								{/if}
							</div>
						</div>

						{#if ms.description}
							<p class="ms-desc">{ms.description}</p>
						{/if}

						<!-- Progress bar -->
						<div class="progress-section">
							<div class="progress-bar">
								<div class="progress-fill" style="width:{pct}%"></div>
							</div>
							<span class="progress-label">
								{ms.doneCount}/{ms.taskCount} tasks · {pct}%
							</span>
						</div>
					</div>

					<!-- Actions -->
					<div class="ms-actions">
						<a href="/projects/{projectId}/tasks?milestone={ms.id}" class="action-link">
							View tasks
						</a>
						{#if isMember && !ms.completedAt}
							<button class="btn-complete" onclick={() => handleComplete(ms)}>
								Mark Complete
							</button>
						{/if}
						{#if isMember}
							<button class="icon-btn" onclick={() => openEdit(ms)} title="Edit">
								<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
							</button>
						{/if}
						{#if isOwner}
							<button class="icon-btn danger" onclick={() => handleDelete(ms)} title="Delete">
								<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>
							</button>
						{/if}
					</div>
				</div>
			{/each}
		</div>
	{/if}
</div>

<!-- Create Milestone Modal -->
{#if showCreateModal}
	<div class="modal-backdrop" role="presentation" onclick={() => (showCreateModal = false)}></div>
	<div class="modal" role="dialog" aria-modal="true" aria-label="Create Milestone">
		<div class="modal-header">
			<h2 class="modal-title">New Milestone</h2>
			<button class="modal-close" onclick={() => (showCreateModal = false)}>✕</button>
		</div>
		<div class="modal-body">
			<div class="field">
				<label for="ms-title" class="field-label">Title <span class="required">*</span></label>
				<input id="ms-title" class="field-input" type="text" bind:value={newTitle} placeholder="e.g. MVP Launch, Phase 1 complete…" />
			</div>
			<div class="field">
				<label for="ms-desc" class="field-label">Description</label>
				<textarea id="ms-desc" class="field-input" rows="3" bind:value={newDescription} placeholder="What needs to be achieved for this milestone?"></textarea>
			</div>
			<div class="field">
				<label for="ms-due" class="field-label">Due Date</label>
				<input id="ms-due" class="field-input" type="date" bind:value={newDueDate} />
			</div>
		</div>
		<div class="modal-footer">
			<button class="btn-secondary" onclick={() => (showCreateModal = false)}>Cancel</button>
			<button class="btn-primary" onclick={handleCreate} disabled={creating}>
				{creating ? 'Creating…' : 'Create Milestone'}
			</button>
		</div>
	</div>
{/if}

<!-- Edit Milestone Modal -->
{#if editingMs}
	<div class="modal-backdrop" role="presentation" onclick={() => (editingMs = null)}></div>
	<div class="modal" role="dialog" aria-modal="true" aria-label="Edit Milestone">
		<div class="modal-header">
			<h2 class="modal-title">Edit Milestone</h2>
			<button class="modal-close" onclick={() => (editingMs = null)}>✕</button>
		</div>
		<div class="modal-body">
			<div class="field">
				<label for="edit-ms-title" class="field-label">Title <span class="required">*</span></label>
				<input id="edit-ms-title" class="field-input" type="text" bind:value={editTitle} />
			</div>
			<div class="field">
				<label for="edit-ms-desc" class="field-label">Description</label>
				<textarea id="edit-ms-desc" class="field-input" rows="3" bind:value={editDescription}></textarea>
			</div>
			<div class="field">
				<label for="edit-ms-due" class="field-label">Due Date</label>
				<input id="edit-ms-due" class="field-input" type="date" bind:value={editDueDate} />
			</div>
		</div>
		<div class="modal-footer">
			<button class="btn-secondary" onclick={() => (editingMs = null)}>Cancel</button>
			<button class="btn-primary" onclick={handleSaveEdit} disabled={saving}>
				{saving ? 'Saving…' : 'Save Changes'}
			</button>
		</div>
	</div>
{/if}

<style>
	.milestones-page {
		max-width: 900px;
		margin: 0 auto;
		padding: 2rem 1.5rem;
	}

	.page-header {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 1rem;
		margin-bottom: 1.75rem;
		flex-wrap: wrap;
	}
	.header-left { display: flex; flex-direction: column; gap: 0.25rem; }
	.back-link {
		display: inline-flex;
		align-items: center;
		gap: 0.375rem;
		color: var(--color-text-secondary, #6b7280);
		font-size: 0.8125rem;
		text-decoration: none;
		transition: color 0.15s;
	}
	.back-link:hover { color: var(--color-primary, #38675c); }
	.page-title { font-size: 1.75rem; font-weight: 800; color: var(--color-text-primary); margin: 0; }

	.header-actions { display: flex; align-items: center; gap: 0.75rem; }
	.pill-link {
		display: inline-flex;
		align-items: center;
		gap: 0.375rem;
		padding: 0.5rem 1rem;
		border: 1.5px solid var(--color-border, #e5e7eb);
		border-radius: 9999px;
		font-size: 0.8125rem;
		font-weight: 600;
		color: var(--color-text-primary);
		text-decoration: none;
		transition: border-color 0.15s, color 0.15s;
	}
	.pill-link:hover { border-color: var(--color-primary, #38675c); color: var(--color-primary, #38675c); }

	.btn-primary {
		display: inline-flex;
		align-items: center;
		gap: 0.375rem;
		padding: 0.5rem 1.125rem;
		background: var(--color-primary, #38675c);
		color: #fff;
		border: none;
		border-radius: 9999px;
		font-size: 0.875rem;
		font-weight: 600;
		cursor: pointer;
		transition: opacity 0.15s;
	}
	.btn-primary:hover { opacity: 0.88; }
	.btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }

	.btn-secondary {
		padding: 0.5rem 1rem;
		background: transparent;
		border: 1.5px solid var(--color-border, #e5e7eb);
		border-radius: 9999px;
		font-size: 0.875rem;
		font-weight: 600;
		color: var(--color-text-primary);
		cursor: pointer;
		transition: border-color 0.15s;
	}
	.btn-secondary:hover { border-color: var(--color-primary, #38675c); }

	/* Summary bar */
	.summary-bar {
		display: flex;
		align-items: center;
		gap: 1.5rem;
		background: white;
		border: 1px solid var(--color-border, #e5e7eb);
		border-radius: 16px;
		padding: 1rem 1.5rem;
		margin-bottom: 1.5rem;
	}
	.summary-stat { display: flex; flex-direction: column; align-items: center; gap: 0.125rem; }
	.stat-value { font-size: 1.5rem; font-weight: 800; color: var(--color-text-primary); }
	.stat-value.done { color: var(--color-primary, #38675c); }
	.stat-value.pending { color: #d89b72; }
	.stat-label { font-size: 0.75rem; color: var(--color-text-secondary); font-weight: 600; }
	.summary-divider { width: 1px; height: 32px; background: var(--color-border, #e5e7eb); }

	/* Milestones list */
	.milestones-list { display: flex; flex-direction: column; gap: 1rem; }

	.ms-card {
		display: flex;
		gap: 1rem;
		align-items: flex-start;
		background: white;
		border: 1px solid var(--color-border, #e5e7eb);
		border-radius: 16px;
		padding: 1.25rem;
		transition: box-shadow 0.15s;
	}
	.ms-card:hover { box-shadow: 0 4px 16px rgba(0,0,0,0.07); }
	.ms-card.completed { opacity: 0.75; }
	.ms-card.overdue { border-color: #fca5a5; }

	.ms-icon {
		width: 40px;
		height: 40px;
		border-radius: 50%;
		background: #38675c18;
		color: var(--color-primary, #38675c);
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		margin-top: 2px;
	}
	.ms-icon.done { background: #38675c; color: white; }

	.ms-body { flex: 1; min-width: 0; }

	.ms-top {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 0.75rem;
		flex-wrap: wrap;
		margin-bottom: 0.375rem;
	}
	.ms-title { font-size: 1.0625rem; font-weight: 700; color: var(--color-text-primary); margin: 0; }
	.ms-meta { flex-shrink: 0; }

	.badge {
		display: inline-block;
		font-size: 0.75rem;
		font-weight: 600;
		padding: 3px 10px;
		border-radius: 9999px;
		background: #f3f4f6;
		color: var(--color-text-secondary);
	}
	.badge.done { background: #d1fae5; color: #065f46; }
	.badge.overdue { background: #fee2e2; color: #b91c1c; }

	.ms-desc {
		font-size: 0.8125rem;
		color: var(--color-text-secondary);
		margin: 0 0 0.75rem;
		line-height: 1.5;
	}

	.progress-section { display: flex; align-items: center; gap: 0.75rem; }
	.progress-bar {
		flex: 1;
		height: 6px;
		background: #f3f4f6;
		border-radius: 9999px;
		overflow: hidden;
	}
	.progress-fill {
		height: 100%;
		background: var(--color-primary, #38675c);
		border-radius: 9999px;
		transition: width 0.4s ease;
	}
	.progress-label { font-size: 0.75rem; color: var(--color-text-tertiary); white-space: nowrap; }

	.ms-actions {
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		gap: 0.5rem;
		flex-shrink: 0;
	}
	.action-link {
		font-size: 0.8rem;
		color: var(--color-primary, #38675c);
		text-decoration: none;
		font-weight: 600;
		white-space: nowrap;
	}
	.action-link:hover { text-decoration: underline; }
	.btn-complete {
		font-size: 0.75rem;
		font-weight: 700;
		padding: 4px 12px;
		border-radius: 9999px;
		border: 1.5px solid var(--color-primary, #38675c);
		background: none;
		color: var(--color-primary, #38675c);
		cursor: pointer;
		white-space: nowrap;
		transition: background 0.15s, color 0.15s;
	}
	.btn-complete:hover { background: var(--color-primary, #38675c); color: white; }

	.icon-btn {
		background: none;
		border: none;
		padding: 5px;
		border-radius: 8px;
		cursor: pointer;
		color: var(--color-text-tertiary);
		transition: color 0.15s, background 0.15s;
	}
	.icon-btn:hover { color: var(--color-text-primary); background: var(--color-surface-subtle, #f3f4f6); }
	.icon-btn.danger:hover { color: #ef4444; background: #fee2e2; }

	/* Empty */
	.empty-state {
		text-align: center;
		padding: 5rem 2rem;
		color: var(--color-text-secondary);
	}
	.empty-icon { font-size: 3rem; margin-bottom: 1rem; }
	.empty-state h3 { font-size: 1.25rem; font-weight: 700; color: var(--color-text-primary); margin: 0 0 0.5rem; }
	.empty-state p { font-size: 0.9rem; margin-bottom: 1.5rem; }

	/* Loading / Error */
	.loading-state { display: flex; flex-direction: column; align-items: center; gap: 1rem; padding: 4rem; color: var(--color-text-secondary); }
	.spinner { width: 36px; height: 36px; border: 3px solid #e5e7eb; border-top-color: var(--color-primary, #38675c); border-radius: 50%; animation: spin 0.8s linear infinite; }
	@keyframes spin { to { transform: rotate(360deg); } }
	.error-banner { background: #fee2e2; color: #b91c1c; border-radius: 12px; padding: 1rem 1.25rem; font-size: 0.875rem; }

	/* Modal */
	.modal-backdrop { position: fixed; inset: 0; background: rgba(0,0,0,0.45); z-index: 400; }
	.modal {
		position: fixed;
		top: 50%;
		left: 50%;
		transform: translate(-50%, -50%);
		z-index: 500;
		background: white;
		border-radius: 20px;
		width: min(520px, calc(100vw - 2rem));
		max-height: 90vh;
		display: flex;
		flex-direction: column;
		box-shadow: 0 20px 60px rgba(0,0,0,0.2);
	}
	.modal-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 1.25rem 1.5rem;
		border-bottom: 1px solid var(--color-border, #e5e7eb);
	}
	.modal-title { font-size: 1.125rem; font-weight: 700; margin: 0; }
	.modal-close { background: none; border: none; font-size: 1.125rem; color: var(--color-text-secondary); cursor: pointer; padding: 4px 8px; border-radius: 8px; }
	.modal-close:hover { background: var(--color-surface-subtle); }
	.modal-body { padding: 1.25rem 1.5rem; overflow-y: auto; display: flex; flex-direction: column; gap: 1rem; }
	.field { display: flex; flex-direction: column; gap: 0.375rem; }
	.field-label { font-size: 0.8125rem; font-weight: 600; color: var(--color-text-primary); }
	.required { color: #ef4444; }
	.field-input {
		padding: 0.5rem 0.75rem;
		border: 1.5px solid var(--color-border, #e5e7eb);
		border-radius: 10px;
		font-size: 0.875rem;
		color: var(--color-text-primary);
		background: white;
		outline: none;
		transition: border-color 0.15s;
		width: 100%;
		box-sizing: border-box;
		font-family: inherit;
	}
	.field-input:focus { border-color: var(--color-primary, #38675c); }
	.modal-footer {
		display: flex;
		justify-content: flex-end;
		gap: 0.75rem;
		padding: 1rem 1.5rem;
		border-top: 1px solid var(--color-border, #e5e7eb);
	}
</style>
