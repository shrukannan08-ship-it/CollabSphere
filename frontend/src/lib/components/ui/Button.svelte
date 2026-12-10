<script lang="ts">
	interface Props {
		variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline';
		size?: 'sm' | 'md' | 'lg';
		type?: 'button' | 'submit' | 'reset';
		disabled?: boolean;
		loading?: boolean;
		href?: string;
		fullWidth?: boolean;
		onclick?: (e: MouseEvent) => void;
		children: import('svelte').Snippet;
		class?: string;
	}

	let {
		variant = 'primary',
		size = 'md',
		type = 'button',
		disabled = false,
		loading = false,
		href,
		fullWidth = false,
		onclick,
		children,
		class: extraClass = ''
	}: Props = $props();

	const isDisabled = $derived(disabled || loading);
</script>

{#if href && !isDisabled}
	<a
		{href}
		class="btn btn-{variant} btn-{size} {fullWidth ? 'btn-full' : ''} {extraClass}"
	>
		{#if loading}
			<span class="btn-spinner"></span>
		{/if}
		{@render children()}
	</a>
{:else}
	<button
		{type}
		disabled={isDisabled}
		onclick={onclick}
		class="btn btn-{variant} btn-{size} {fullWidth ? 'btn-full' : ''} {extraClass}"
		aria-busy={loading}
	>
		{#if loading}
			<span class="btn-spinner"></span>
		{/if}
		{@render children()}
	</button>
{/if}

<style>
	.btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 8px;
		font-family: var(--font-sans);
		font-weight: 500;
		border: none;
		border-radius: var(--radius-md);
		cursor: pointer;
		text-decoration: none;
		transition:
			background var(--transition-fast),
			color var(--transition-fast),
			box-shadow var(--transition-fast),
			transform var(--transition-fast),
			opacity var(--transition-fast);
		white-space: nowrap;
		position: relative;
		flex-shrink: 0;
	}

	.btn:active:not(:disabled) {
		transform: translateY(1px);
	}

	.btn:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}

	/* Sizes */
	.btn-sm { padding: 6px 14px; font-size: 0.8125rem; height: 32px; }
	.btn-md { padding: 10px 20px; font-size: 0.875rem; height: 40px; }
	.btn-lg { padding: 12px 28px; font-size: 1rem; height: 48px; }

	.btn-full { width: 100%; }

	/* Variants — Royal Castle Theme */
	.btn-primary {
		background: linear-gradient(135deg, #d4a145 0%, #f3d085 50%, #c68d2e 100%);
		color: #131829;
		font-weight: 600;
		border: 1px solid rgba(255, 232, 179, 0.45);
		box-shadow: 0 4px 14px rgba(212, 161, 69, 0.28);
	}
	.btn-primary:hover:not(:disabled) {
		box-shadow: 0 6px 20px rgba(212, 161, 69, 0.45);
		filter: brightness(1.04);
	}

	.btn-secondary {
		background: rgba(15, 23, 42, 0.85);
		color: #f3d085;
		border: 1px solid rgba(232, 195, 118, 0.35);
	}
	.btn-secondary:hover:not(:disabled) {
		background: rgba(23, 34, 62, 0.95);
		border-color: rgba(232, 195, 118, 0.65);
	}

	.btn-outline {
		background: transparent;
		color: #f3d085;
		border: 1.5px solid rgba(232, 195, 118, 0.45);
	}
	.btn-outline:hover:not(:disabled) {
		background: rgba(232, 195, 118, 0.12);
		border-color: #f3d085;
		background: var(--color-neutral-50);
	}

	.btn-ghost {
		background: transparent;
		color: var(--color-text-secondary);
	}
	.btn-ghost:hover:not(:disabled) {
		background: var(--color-neutral-100);
		color: var(--color-text-primary);
	}

	.btn-danger {
		background: var(--color-error);
		color: white;
	}
	.btn-danger:hover:not(:disabled) {
		background: #dc2626;
		box-shadow: 0 4px 12px rgba(239, 68, 68, 0.3);
	}

	/* Spinner */
	.btn-spinner {
		width: 14px;
		height: 14px;
		border: 2px solid rgba(255, 255, 255, 0.4);
		border-top-color: white;
		border-radius: 50%;
		animation: spin 0.7s linear infinite;
		flex-shrink: 0;
	}

	.btn-secondary .btn-spinner,
	.btn-outline .btn-spinner,
	.btn-ghost .btn-spinner {
		border-color: rgba(91, 76, 245, 0.3);
		border-top-color: var(--color-primary-500);
	}

	@keyframes spin {
		to { transform: rotate(360deg); }
	}
</style>
