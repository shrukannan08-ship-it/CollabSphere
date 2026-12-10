<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import {
		tasksApi,
		ApiClientError,
		type TaskDetail,
		type MilestoneDetail,
		type ProjectMemberDetail,
	} from '$lib/api/client';
	import { currentUser, ui } from '$lib/stores/auth';
	import { projectsApi } from '$lib/api/client';

	const projectId = $derived(page.params.id);

	let tasks = $state<TaskDetail[]>([]);
	let milestones = $state<MilestoneDetail[]>([]);
	let members = $state<ProjectMemberDetail[]>([]);
	let loading = $state(true);
	let error = $state<string | null>(null);
	let projectName = $state('');
	let isOwner = $state(false);
	let isMember = $state(false);

	// --- Create task modal ---
	let showCreateModal = $state(false);
	let creating = $state(false);
	let newTitle = $state('');
	let newDescription = $state('');
	let newPriority = $state<'low' | 'medium' | 'high' | 'urgent'>('medium');
	let newStatus = $state<'todo' | 'in_progress' | 'done' | 'cancelled'>('todo');
	let newMilestoneId = $state('');
	let newDueDate = $state('');

	// --- Edit task ---
	let editingTask = $state<TaskDetail | null>(null);
	let editTitle = $state('');
	let editDescription = $state('');
	let editPriority = $state<'low' | 'medium' | 'high' | 'urgent'>('medium');
	let editStatus = $state<'todo' | 'in_progress' | 'done' | 'cancelled'>('todo');
	let editMilestoneId = $state('');
	let editDueDate = $state('');
	let saving = $state(false);

	// --- Columns ---
	const columns: { key: TaskDetail['status']; label: string; color: string }[] = [
		{ key: 'todo', label: 'To Do', color: '#6b7280' },
		{ key: 'in_progress', label: 'In Progress', color: '#d89b72' },
		{ key: 'done', label: 'Done', color: '#38675c' },
	];

	const todoTasks = $derived(tasks.filter((t) => t.status === 'todo'));
	const inProgressTasks = $derived(tasks.filter((t) => t.status === 'in_progress'));
	const doneTasks = $derived(tasks.filter((t) => t.status === 'done'));

	function getColumnTasks(status: TaskDetail['status']) {
		if (status === 'todo') return todoTasks;
		if (status === 'in_progress') return inProgressTasks;
		return doneTasks;
	}

	const priorityColors: Record<string, string> = {
		low: '#6b7280',
		medium: '#d89b72',
		high: '#ef4444',
		urgent: '#7c3aed',
	};

	const priorityLabels: Record<string, string> = {
		low: 'Low',
		medium: 'Medium',
		high: 'High',
		urgent: 'Urgent',
	};

	async function loadAll() {
		loading = true;
		error = null;
		try {
			const [projectRes, tasksRes, milestonesRes] = await Promise.all([
				projectsApi.get(projectId),
				tasksApi.listTasks({ projectId }),
				tasksApi.listMilestones(projectId),
			]);
			projectName = projectRes.data?.name ?? '';
			tasks = tasksRes.data ?? [];
			milestones = milestonesRes.data ?? [];
			members = projectRes.data?.members ?? [];

			isOwner = Boolean(
				projectRes.data && $currentUser && projectRes.data.createdBy === $currentUser.id
			);
			isMember =
				isOwner ||
				Boolean(members.some((m) => $currentUser && m.userId === $currentUser.id));
		} catch (e) {
			error = e instanceof Error ? e.message : 'Failed to load tasks';
		} finally {
			loading = false;
		}
	}

	onMount(() => {
		loadAll();
	});

	async function handleStatusChange(task: TaskDetail, newSt: TaskDetail['status']) {
		if (!isMember) return;
		try {
			const res = await tasksApi.updateTask(task.id, { status: newSt });
			tasks = tasks.map((t) => (t.id === task.id ? res.data : t));
			ui.toast.success('Task updated');
		} catch (e) {
			ui.toast.error(e instanceof ApiClientError ? e.message : 'Failed to update task');
		}
	}

	async function handleCreate() {
		if (!newTitle.trim()) { ui.toast.error('Title is required'); return; }
		creating = true;
		try {
			const res = await tasksApi.createTask({
				projectId,
				title: newTitle.trim(),
				description: newDescription.trim() || null,
				priority: newPriority,
				status: newStatus,
				milestoneId: newMilestoneId || null,
				dueDate: newDueDate || null,
			});
			tasks = [res.data, ...tasks];
			showCreateModal = false;
			newTitle = '';
			newDescription = '';
			newPriority = 'medium';
			newStatus = 'todo';
			newMilestoneId = '';
			newDueDate = '';
			ui.toast.success('Task created');
		} catch (e) {
			ui.toast.error(e instanceof ApiClientError ? e.message : 'Failed to create task');
		} finally {
			creating = false;
		}
	}

	function openEdit(task: TaskDetail) {
		editingTask = task;
		editTitle = task.title;
		editDescription = task.description ?? '';
		editPriority = task.priority;
		editStatus = task.status;
		editMilestoneId = task.milestoneId ?? '';
		editDueDate = task.dueDate ? task.dueDate.split('T')[0] : '';
	}

	async function handleSaveEdit() {
		if (!editingTask) return;
		if (!editTitle.trim()) { ui.toast.error('Title is required'); return; }
		saving = true;
		try {
			const res = await tasksApi.updateTask(editingTask.id, {
				title: editTitle.trim(),
				description: editDescription.trim() || null,
				priority: editPriority,
				status: editStatus,
				milestoneId: editMilestoneId || null,
				dueDate: editDueDate || null,
			});
			tasks = tasks.map((t) => (t.id === editingTask!.id ? res.data : t));
			editingTask = null;
			ui.toast.success('Task saved');
		} catch (e) {
			ui.toast.error(e instanceof ApiClientError ? e.message : 'Failed to save task');
		} finally {
			saving = false;
		}
	}

	async function handleDelete(taskId: string) {
		if (!confirm('Delete this task?')) return;
		try {
			await tasksApi.deleteTask(taskId);
			tasks = tasks.filter((t) => t.id !== taskId);
			ui.toast.success('Task deleted');
		} catch (e) {
			ui.toast.error(e instanceof ApiClientError ? e.message : 'Failed to delete task');
		}
	}

	function formatDate(iso: string | null) {
		if (!iso) return null;
		return new Date(iso).toLocaleDateString([], { month: 'short', day: 'numeric' });
	}

	function isOverdue(task: TaskDetail) {
		if (!task.dueDate || task.status === 'done') return false;
		return new Date(task.dueDate) < new Date();
	}
</script>

<svelte:head>
	<title>Tasks — {projectName} | CollabSphere</title>
</svelte:head>

<div class="tasks-page">
	<!-- Header -->
	<div class="page-header">
		<div class="header-left">
			<a href="/projects/{projectId}" class="back-link">
				<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"/></svg>
				{projectName}
			</a>
			<h1 class="page-title">Task Board</h1>
		</div>
		<div class="header-actions">
			<a href="/projects/{projectId}/milestones" class="pill-link">
				<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>
				Milestones
			</a>
			{#if isMember}
				<button class="btn-primary" onclick={() => (showCreateModal = true)}>
					<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
					New Task
				</button>
			{/if}
		</div>
	</div>

	{#if loading}
		<div class="loading-state">
			<div class="spinner"></div>
			<p>Loading tasks…</p>
		</div>
	{:else if error}
		<div class="error-banner">{error}</div>
	{:else}
		<!-- Milestone filter pills -->
		{#if milestones.length > 0}
			<div class="milestone-pills">
				<span class="pills-label">Milestone:</span>
				<!-- svelte-ignore a11y_consider_explicit_label -->
				<a href="/projects/{projectId}/milestones" class="ms-pill">View all milestones →</a>
			</div>
		{/if}

		<!-- Kanban Board -->
		<div class="kanban-board">
			{#each columns as col}
				{@const colTasks = getColumnTasks(col.key)}
				<div class="kanban-col">
					<div class="col-header" style="--col-color:{col.color}">
						<span class="col-title">{col.label}</span>
						<span class="col-count">{colTasks.length}</span>
					</div>

					<div class="task-list">
						{#each colTasks as task (task.id)}
							<div class="task-card" class:overdue={isOverdue(task)}>
								<!-- Priority + Actions -->
								<div class="task-top">
									<span class="priority-badge" style="background:{priorityColors[task.priority]}22;color:{priorityColors[task.priority]}">
										{priorityLabels[task.priority]}
									</span>
									<div class="task-actions">
										{#if isMember}
											<button class="icon-btn" onclick={() => openEdit(task)} title="Edit task">
												<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
											</button>
										{/if}
										{#if isOwner || task.createdBy === $currentUser?.id}
											<button class="icon-btn danger" onclick={() => handleDelete(task.id)} title="Delete task">
												<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg>
											</button>
										{/if}
									</div>
								</div>

								<!-- Title -->
								<p class="task-title">{task.title}</p>

								{#if task.description}
									<p class="task-desc">{task.description}</p>
								{/if}

								<!-- Milestone tag -->
								{#if task.milestoneTitle}
									<span class="milestone-tag">
										<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>
										{task.milestoneTitle}
									</span>
								{/if}

								<!-- Footer -->
								<div class="task-footer">
									<!-- Assignees -->
									<div class="assignees">
										{#each task.assignees.slice(0, 3) as a}
											<div class="assignee-avatar" title={a.fullName}>
												{a.fullName.charAt(0).toUpperCase()}
											</div>
										{/each}
										{#if task.assignees.length > 3}
											<div class="assignee-avatar more">+{task.assignees.length - 3}</div>
										{/if}
									</div>

									<!-- Due date -->
									{#if task.dueDate}
										<span class="due-date" class:overdue={isOverdue(task)}>
											<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
											{formatDate(task.dueDate)}
										</span>
									{/if}
								</div>

								<!-- Status move buttons -->
								{#if isMember}
									<div class="status-btns">
										{#each columns.filter(c => c.key !== task.status) as targetCol}
											<button class="status-move-btn" onclick={() => handleStatusChange(task, targetCol.key)}>
												→ {targetCol.label}
											</button>
										{/each}
									</div>
								{/if}
							</div>
						{/each}

						{#if colTasks.length === 0}
							<div class="col-empty">No tasks here</div>
						{/if}
					</div>
				</div>
			{/each}
		</div>
	{/if}
</div>

<!-- Create Task Modal -->
{#if showCreateModal}
	<div class="modal-backdrop" role="presentation" onclick={() => (showCreateModal = false)}></div>
	<div class="modal" role="dialog" aria-modal="true" aria-label="Create Task">
		<div class="modal-header">
			<h2 class="modal-title">New Task</h2>
			<button class="modal-close" onclick={() => (showCreateModal = false)}>✕</button>
		</div>
		<div class="modal-body">
			<div class="field">
				<label for="new-title" class="field-label">Title <span class="required">*</span></label>
				<input id="new-title" class="field-input" type="text" bind:value={newTitle} placeholder="Task title…" />
			</div>
			<div class="field">
				<label for="new-desc" class="field-label">Description</label>
				<textarea id="new-desc" class="field-input" rows="3" bind:value={newDescription} placeholder="Optional details…"></textarea>
			</div>
			<div class="field-row">
				<div class="field">
					<label for="new-priority" class="field-label">Priority</label>
					<select id="new-priority" class="field-input" bind:value={newPriority}>
						<option value="low">Low</option>
						<option value="medium">Medium</option>
						<option value="high">High</option>
						<option value="urgent">Urgent</option>
					</select>
				</div>
				<div class="field">
					<label for="new-status" class="field-label">Status</label>
					<select id="new-status" class="field-input" bind:value={newStatus}>
						<option value="todo">To Do</option>
						<option value="in_progress">In Progress</option>
						<option value="done">Done</option>
					</select>
				</div>
			</div>
			<div class="field-row">
				<div class="field">
					<label for="new-milestone" class="field-label">Milestone</label>
					<select id="new-milestone" class="field-input" bind:value={newMilestoneId}>
						<option value="">None</option>
						{#each milestones as ms}
							<option value={ms.id}>{ms.title}</option>
						{/each}
					</select>
				</div>
				<div class="field">
					<label for="new-due" class="field-label">Due Date</label>
					<input id="new-due" class="field-input" type="date" bind:value={newDueDate} />
				</div>
			</div>
		</div>
		<div class="modal-footer">
			<button class="btn-secondary" onclick={() => (showCreateModal = false)}>Cancel</button>
			<button class="btn-primary" onclick={handleCreate} disabled={creating}>
				{creating ? 'Creating…' : 'Create Task'}
			</button>
		</div>
	</div>
{/if}

<!-- Edit Task Modal -->
{#if editingTask}
	<div class="modal-backdrop" role="presentation" onclick={() => (editingTask = null)}></div>
	<div class="modal" role="dialog" aria-modal="true" aria-label="Edit Task">
		<div class="modal-header">
			<h2 class="modal-title">Edit Task</h2>
			<button class="modal-close" onclick={() => (editingTask = null)}>✕</button>
		</div>
		<div class="modal-body">
			<div class="field">
				<label for="edit-title" class="field-label">Title <span class="required">*</span></label>
				<input id="edit-title" class="field-input" type="text" bind:value={editTitle} />
			</div>
			<div class="field">
				<label for="edit-desc" class="field-label">Description</label>
				<textarea id="edit-desc" class="field-input" rows="3" bind:value={editDescription}></textarea>
			</div>
			<div class="field-row">
				<div class="field">
					<label for="edit-priority" class="field-label">Priority</label>
					<select id="edit-priority" class="field-input" bind:value={editPriority}>
						<option value="low">Low</option>
						<option value="medium">Medium</option>
						<option value="high">High</option>
						<option value="urgent">Urgent</option>
					</select>
				</div>
				<div class="field">
					<label for="edit-status" class="field-label">Status</label>
					<select id="edit-status" class="field-input" bind:value={editStatus}>
						<option value="todo">To Do</option>
						<option value="in_progress">In Progress</option>
						<option value="done">Done</option>
						<option value="cancelled">Cancelled</option>
					</select>
				</div>
			</div>
			<div class="field-row">
				<div class="field">
					<label for="edit-milestone" class="field-label">Milestone</label>
					<select id="edit-milestone" class="field-input" bind:value={editMilestoneId}>
						<option value="">None</option>
						{#each milestones as ms}
							<option value={ms.id}>{ms.title}</option>
						{/each}
					</select>
				</div>
				<div class="field">
					<label for="edit-due" class="field-label">Due Date</label>
					<input id="edit-due" class="field-input" type="date" bind:value={editDueDate} />
				</div>
			</div>
		</div>
		<div class="modal-footer">
			<button class="btn-secondary" onclick={() => (editingTask = null)}>Cancel</button>
			<button class="btn-primary" onclick={handleSaveEdit} disabled={saving}>
				{saving ? 'Saving…' : 'Save Changes'}
			</button>
		</div>
	</div>
{/if}

<style>
	.tasks-page {
		max-width: 1300px;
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

	.page-title {
		font-size: 1.75rem;
		font-weight: 800;
		color: var(--color-text-primary, #111827);
		margin: 0;
	}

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
		color: var(--color-text-primary, #111827);
		text-decoration: none;
		transition: border-color 0.15s, background 0.15s;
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

	/* Milestone pills */
	.milestone-pills {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		margin-bottom: 1.25rem;
	}
	.pills-label { font-size: 0.8rem; color: var(--color-text-secondary); font-weight: 600; }
	.ms-pill {
		font-size: 0.8rem;
		color: var(--color-primary, #38675c);
		text-decoration: none;
		font-weight: 600;
	}
	.ms-pill:hover { text-decoration: underline; }

	/* Kanban */
	.kanban-board {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 1.25rem;
		align-items: start;
	}

	@media (max-width: 900px) {
		.kanban-board { grid-template-columns: 1fr; }
	}

	.kanban-col {
		background: var(--color-surface-subtle, #f9fafb);
		border-radius: 16px;
		overflow: hidden;
		border: 1px solid var(--color-border, #e5e7eb);
	}

	.col-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 0.875rem 1rem;
		border-bottom: 3px solid var(--col-color, #6b7280);
		background: white;
	}
	.col-title { font-weight: 700; font-size: 0.9rem; color: var(--color-text-primary); }
	.col-count {
		font-size: 0.75rem;
		font-weight: 700;
		background: var(--col-color, #6b7280);
		color: white;
		border-radius: 9999px;
		padding: 2px 8px;
	}

	.task-list {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
		padding: 0.75rem;
		min-height: 120px;
	}

	.col-empty {
		padding: 2rem;
		text-align: center;
		font-size: 0.8125rem;
		color: var(--color-text-tertiary, #9ca3af);
	}

	/* Task card */
	.task-card {
		background: white;
		border-radius: 12px;
		padding: 0.875rem;
		border: 1px solid var(--color-border, #e5e7eb);
		box-shadow: 0 1px 4px rgba(0,0,0,0.04);
		transition: box-shadow 0.15s, transform 0.15s;
	}
	.task-card:hover { box-shadow: 0 4px 12px rgba(0,0,0,0.08); transform: translateY(-1px); }
	.task-card.overdue { border-color: #fca5a5; }

	.task-top {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-bottom: 0.5rem;
	}

	.priority-badge {
		font-size: 0.6875rem;
		font-weight: 700;
		padding: 2px 8px;
		border-radius: 9999px;
		letter-spacing: 0.03em;
	}

	.task-actions { display: flex; gap: 0.25rem; }

	.icon-btn {
		background: none;
		border: none;
		padding: 4px;
		border-radius: 6px;
		cursor: pointer;
		color: var(--color-text-tertiary, #9ca3af);
		transition: color 0.15s, background 0.15s;
	}
	.icon-btn:hover { color: var(--color-text-primary); background: var(--color-surface-subtle, #f3f4f6); }
	.icon-btn.danger:hover { color: #ef4444; background: #fee2e2; }

	.task-title {
		font-size: 0.875rem;
		font-weight: 600;
		color: var(--color-text-primary);
		margin: 0 0 0.375rem;
		line-height: 1.4;
	}

	.task-desc {
		font-size: 0.75rem;
		color: var(--color-text-secondary);
		margin: 0 0 0.5rem;
		line-height: 1.5;
		display: -webkit-box;
		-webkit-line-clamp: 2;
		-webkit-box-orient: vertical;
		overflow: hidden;
	}

	.milestone-tag {
		display: inline-flex;
		align-items: center;
		gap: 0.25rem;
		font-size: 0.6875rem;
		color: var(--color-primary, #38675c);
		background: #38675c18;
		padding: 2px 8px;
		border-radius: 9999px;
		margin-bottom: 0.5rem;
		font-weight: 600;
	}

	.task-footer {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-top: 0.5rem;
	}

	.assignees { display: flex; gap: -4px; }
	.assignee-avatar {
		width: 24px;
		height: 24px;
		border-radius: 9999px;
		background: var(--color-primary, #38675c);
		color: white;
		font-size: 0.6875rem;
		font-weight: 700;
		display: flex;
		align-items: center;
		justify-content: center;
		border: 2px solid white;
		margin-right: -4px;
	}
	.assignee-avatar.more { background: #6b7280; }

	.due-date {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		font-size: 0.6875rem;
		color: var(--color-text-tertiary, #9ca3af);
	}
	.due-date.overdue { color: #ef4444; font-weight: 600; }

	/* Status move buttons */
	.status-btns {
		display: flex;
		gap: 0.375rem;
		margin-top: 0.625rem;
		flex-wrap: wrap;
	}
	.status-move-btn {
		font-size: 0.6875rem;
		font-weight: 600;
		padding: 3px 10px;
		border-radius: 9999px;
		border: 1.5px solid var(--color-border, #e5e7eb);
		background: none;
		color: var(--color-text-secondary);
		cursor: pointer;
		transition: border-color 0.15s, color 0.15s;
	}
	.status-move-btn:hover { border-color: var(--color-primary, #38675c); color: var(--color-primary, #38675c); }

	/* Loading / Error */
	.loading-state {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 1rem;
		padding: 4rem;
		color: var(--color-text-secondary);
	}
	.spinner {
		width: 36px;
		height: 36px;
		border: 3px solid #e5e7eb;
		border-top-color: var(--color-primary, #38675c);
		border-radius: 50%;
		animation: spin 0.8s linear infinite;
	}
	@keyframes spin { to { transform: rotate(360deg); } }

	.error-banner {
		background: #fee2e2;
		color: #b91c1c;
		border-radius: 12px;
		padding: 1rem 1.25rem;
		font-size: 0.875rem;
	}

	/* Modal */
	.modal-backdrop {
		position: fixed;
		inset: 0;
		background: rgba(0, 0, 0, 0.45);
		z-index: 400;
	}
	.modal {
		position: fixed;
		top: 50%;
		left: 50%;
		transform: translate(-50%, -50%);
		z-index: 500;
		background: white;
		border-radius: 20px;
		width: min(560px, calc(100vw - 2rem));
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
	.modal-close {
		background: none;
		border: none;
		font-size: 1.125rem;
		color: var(--color-text-secondary);
		cursor: pointer;
		padding: 4px 8px;
		border-radius: 8px;
	}
	.modal-close:hover { background: var(--color-surface-subtle); }

	.modal-body { padding: 1.25rem 1.5rem; overflow-y: auto; display: flex; flex-direction: column; gap: 1rem; }

	.field { display: flex; flex-direction: column; gap: 0.375rem; }
	.field-row { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }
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
