const ROW_IDS = ["a", "b", "c", "d", "e", "f"] as const;

export function LoadingSkeleton({ rows = 3 }: { rows?: number }) {
	return (
		<div role="status" aria-label="Loading" className="space-y-3 py-2">
			{ROW_IDS.slice(0, rows).map((id) => (
				<div key={id} className="h-9 rounded-md bg-muted animate-pulse" />
			))}
		</div>
	);
}
