<script lang="ts">
	import { onMount } from 'svelte';
	import { resourcesApi, type ResourceDetail } from '$lib/api/client';
	import { currentUser, ui } from '$lib/stores/auth';

	interface Props {
		projectId: string;
		isProjectMember: boolean;
		isProjectOwner: boolean;
	}

	let { projectId, isProjectMember, isProjectOwner }: Props = $props();

	let resources = $state<ResourceDetail[]>([]);
	let loading = $state(true);
	let uploading = $state(false);
	let addingLink = $state(false);
	let error = $state<string | null>(null);

	// File upload state
	let showUploadForm = $state(false);
	let uploadFile = $state<File | null>(null);
	let uploadName = $state('');
	let uploadDesc = $state('');

	// Link form state
	let showLinkForm = $state(false);
	let linkName = $state('');
	let linkUrl = $state('');
	let linkDesc = $state('');

	const BASE_URL = (
		import.meta.env.PUBLIC_API_BASE_URL ??
		(import.meta.env.DEV ? 'http://localhost:8081/api/v1' : '/api/v1')
	).replace(/\/api\/v1\/?$/, '');

	function getFileIcon(mimeType: string | null): string {
		if (!mimeType) return '📎';
		if (mimeType.startsWith('image/')) return '🖼️';
		if (mimeType === 'application/pdf') return '📄';
		if (mimeType.includes('word')) return '📝';
		if (mimeType.includes('excel') || mimeType.includes('spreadsheet') || mimeType === 'text/csv') return '📊';
		if (mimeType.includes('powerpoint') || mimeType.includes('presentation')) return '📊';
		if (mimeType.includes('zip')) return '🗜️';
		if (mimeType === 'application/json' || mimeType.startsWith('text/')) return '📄';
		return '📎';
	}

	function formatBytes(bytes: number | null): string {
		if (!bytes) return '';
		if (bytes < 1024) return `${bytes} B`;
		if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
		return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
	}

	function getResourceUrl(resource: ResourceDetail): string {
		if (resource.resourceType === 'link') return resource.url;
		return `${BASE_URL}/uploads/${resource.url}`;
	}

	function formatDate(iso: string): string {
		return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
	}

	async function load() {
		if (!isProjectMember) { loading = false; return; }
		try {
			const res = await resourcesApi.list(projectId);
			resources = res.data;
		} catch (err: unknown) {
			error = err instanceof Error ? err.message : 'Failed to load resources';
		} finally {
			loading = false;
		}
	}

	async function handleUpload(e: Event) {
		e.preventDefault();
		if (!uploadFile) return;
		uploading = true;
		try {
			const resource = await resourcesApi.uploadFile(
				projectId,
				uploadFile,
				uploadName.trim() || uploadFile.name,
				uploadDesc.trim() || undefined
			);
			resources = [resource, ...resources];
			showUploadForm = false;
			uploadFile = null;
			uploadName = '';
			uploadDesc = '';
			ui.toast.success('File uploaded');
		} catch (err: unknown) {
			ui.toast.error(err instanceof Error ? err.message : 'Upload failed');
		} finally {
			uploading = false;
		}
	}

	async function handleAddLink(e: Event) {
		e.preventDefault();
		if (!linkName.trim() || !linkUrl.trim()) return;
		addingLink = true;
		try {
			const res = await resourcesApi.addLink(projectId, linkName.trim(), linkUrl.trim(), linkDesc.trim() || undefined);
			resources = [res.data, ...resources];
			showLinkForm = false;
			linkName = '';
			linkUrl = '';
			linkDesc = '';
			ui.toast.success('Link added');
		} catch (err: unknown) {
			ui.toast.error(err instanceof Error ? err.message : 'Failed to add link');
		} finally {
			addingLink = false;
		}
	}

	async function handleDelete(resource: ResourceDetail) {
		if (!confirm(`Remove "${resource.name}"?`)) return;
		try {
			await resourcesApi.delete(resource.id);
			resources = resources.filter((r) => r.id !== resource.id);
			ui.toast.success('Resource removed');
		} catch (err: unknown) {
			ui.toast.error(err instanceof Error ? err.message : 'Failed to delete');
		}
	}

	onMount(load);
</script>

<section class="resources-section card">
	<div class="res-header">
		<div>
			<h2 class="section-title">Project Resources</h2>
			<p class="section-sub">Files and links shared by the project team.</p>
		</div>
		{#if isProjectMember}
			<div class="res-actions">
				<button class="add-btn" onclick={() => { showUploadForm = !showUploadForm; showLinkForm = false; }}>
					<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
					Upload File
				</button>
				<button class="add-btn secondary" onclick={() => { showLinkForm = !showLinkForm; showUploadForm = false; }}>
					<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
					Add Link
				</button>
			</div>
		{/if}
	</div>

	{#if showUploadForm}
		<form class="add-resource-form" onsubmit={handleUpload}>
			<div class="form-title">Upload a File</div>
			<div class="file-drop">
				<input
					type="file"
					id="res-file"
					class="file-input"
					onchange={(e) => { const t = e.currentTarget as HTMLInputElement; uploadFile = t.files?.[0] ?? null; if (uploadFile && !uploadName) uploadName = uploadFile.name; }}
					required
				/>
				<label for="res-file" class="file-label">
					{uploadFile ? uploadFile.name : 'Click to choose a file (PDF, images, docs, zip — max 20 MB)'}
				</label>
			</div>
			<input class="res-input" type="text" placeholder="Display name (optional)" bind:value={uploadName} />
			<input class="res-input" type="text" placeholder="Description (optional)" bind:value={uploadDesc} />
			<div class="form-btns">
				<button type="submit" class="btn-primary" disabled={uploading || !uploadFile}>
					{uploading ? 'Uploading…' : 'Upload'}
				</button>
				<button type="button" class="btn-cancel" onclick={() => (showUploadForm = false)}>Cancel</button>
			</div>
		</form>
	{/if}

	{#if showLinkForm}
		<form class="add-resource-form" onsubmit={handleAddLink}>
			<div class="form-title">Add an External Link</div>
			<input class="res-input" type="text" placeholder="Name *" bind:value={linkName} required />
			<input class="res-input" type="url" placeholder="URL (https://…) *" bind:value={linkUrl} required />
			<input class="res-input" type="text" placeholder="Description (optional)" bind:value={linkDesc} />
			<div class="form-btns">
				<button type="submit" class="btn-primary" disabled={addingLink}>
					{addingLink ? 'Adding…' : 'Add Link'}
				</button>
				<button type="button" class="btn-cancel" onclick={() => (showLinkForm = false)}>Cancel</button>
			</div>
		</form>
	{/if}

	{#if loading}
		<div class="res-loading">Loading resources…</div>
	{:else if !isProjectMember}
		<div class="res-empty">Only project members can view shared resources.</div>
	{:else if error}
		<div class="res-error">{error}</div>
	{:else if resources.length === 0}
		<div class="res-empty">
			<svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" opacity="0.3"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
			<p>No resources shared yet. Upload a file or add a link to get started.</p>
		</div>
	{:else}
		<ul class="res-list">
			{#each resources as resource}
				<li class="res-item">
					<a
						href={getResourceUrl(resource)}
						target="_blank"
						rel="noopener noreferrer"
						class="res-link"
					>
						<span class="res-icon">{resource.resourceType === 'link' ? '🔗' : getFileIcon(resource.mimeType)}</span>
						<div class="res-info">
							<span class="res-name">{resource.name}</span>
							{#if resource.description}
								<span class="res-desc">{resource.description}</span>
							{/if}
							<span class="res-meta">
								{#if resource.resourceType === 'file' && resource.fileSize}
									{formatBytes(resource.fileSize)} ·
								{/if}
								{resource.uploaderName ?? 'Member'} · {formatDate(resource.createdAt)}
							</span>
						</div>
					</a>
					{#if $currentUser && (resource.uploadedBy === $currentUser.id || isProjectOwner)}
						<button class="res-delete" title="Remove" onclick={() => handleDelete(resource)}>
							<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>
						</button>
					{/if}
				</li>
			{/each}
		</ul>
	{/if}
</section>

<style>
	.resources-section {
		padding: 24px;
		display: flex;
		flex-direction: column;
		gap: 16px;
	}
	.res-header {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 12px;
		flex-wrap: wrap;
	}
	.section-title { font-size: 1.0625rem; font-weight: 700; margin: 0; color: var(--color-text-primary); }
	.section-sub { font-size: 0.8125rem; color: var(--color-text-tertiary); margin: 4px 0 0; }
	.res-actions { display: flex; gap: 8px; flex-wrap: wrap; }
	.add-btn {
		display: flex; align-items: center; gap: 5px;
		font-size: 0.8125rem; font-weight: 600;
		padding: 7px 14px; border-radius: 8px; border: none; cursor: pointer;
		background: var(--color-primary, #38675c); color: white;
		transition: opacity 0.15s;
	}
	.add-btn:hover { opacity: 0.85; }
	.add-btn.secondary { background: #f3f4f6; color: var(--color-text-primary); }
	.add-btn.secondary:hover { background: #e5e7eb; }

	.add-resource-form {
		background: #f8f9fa; border: 1.5px solid #e5e7eb; border-radius: 10px;
		padding: 16px; display: flex; flex-direction: column; gap: 10px;
	}
	.form-title { font-size: 0.875rem; font-weight: 700; color: var(--color-text-primary); }
	.res-input {
		padding: 9px 12px; border: 1.5px solid #e5e7eb; border-radius: 8px;
		font-size: 0.875rem; color: var(--color-text-primary); background: white; outline: none;
	}
	.res-input:focus { border-color: var(--color-primary, #38675c); }
	.file-drop { display: flex; }
	.file-input { position: absolute; opacity: 0; width: 0; height: 0; }
	.file-label {
		cursor: pointer; padding: 10px 14px; border: 1.5px dashed #cbd5e1; border-radius: 8px;
		font-size: 0.8125rem; color: var(--color-text-secondary); width: 100%;
		transition: border-color 0.15s;
	}
	.file-label:hover { border-color: var(--color-primary, #38675c); }
	.form-btns { display: flex; gap: 8px; }
	.btn-primary {
		padding: 8px 18px; border-radius: 8px; border: none; cursor: pointer;
		background: var(--color-primary, #38675c); color: white; font-size: 0.875rem; font-weight: 600;
	}
	.btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }
	.btn-cancel {
		padding: 8px 14px; border-radius: 8px; border: 1.5px solid #e5e7eb; cursor: pointer;
		background: white; color: var(--color-text-secondary); font-size: 0.875rem;
	}

	.res-loading, .res-empty, .res-error {
		text-align: center; padding: 32px 16px;
		color: var(--color-text-tertiary); font-size: 0.875rem;
		display: flex; flex-direction: column; align-items: center; gap: 10px;
	}
	.res-error { color: #ef4444; }

	.res-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 2px; }
	.res-item {
		display: flex; align-items: center; gap: 8px;
		border-radius: 8px; transition: background 0.15s;
	}
	.res-item:hover { background: #f8f9fa; }
	.res-link {
		display: flex; align-items: center; gap: 10px; flex: 1;
		padding: 10px 8px; text-decoration: none; color: inherit; border-radius: 8px;
	}
	.res-icon { font-size: 1.25rem; flex-shrink: 0; }
	.res-info { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
	.res-name {
		font-size: 0.9rem; font-weight: 600; color: var(--color-primary, #38675c);
		white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
	}
	.res-name:hover { text-decoration: underline; }
	.res-desc { font-size: 0.8rem; color: var(--color-text-secondary); }
	.res-meta { font-size: 0.75rem; color: var(--color-text-tertiary); }
	.res-delete {
		flex-shrink: 0; background: none; border: none; cursor: pointer; padding: 6px;
		border-radius: 6px; color: var(--color-text-tertiary); transition: color 0.15s, background 0.15s;
	}
	.res-delete:hover { color: #ef4444; background: #fee2e2; }
</style>
