import type { AppDetailHeaderProps } from "./types.js";
import { Button } from "@/components/ui/button";
import { statusBadgeClass } from "@/lib/status-styles.js";

export function AppDetailHeader({
	appName,
	status,
	canModify,
	onStop,
	onStart,
	onRestart,
	onRebuild,
}: AppDetailHeaderProps) {
	return (
		<div className="page-header items-start sm:items-center">
			<div className="min-w-0">
				<h1 className="page-title break-all">{appName}</h1>
				<div className="mt-2">
					<span className={statusBadgeClass(status)}>{status}</span>
				</div>
			</div>
			{canModify && (
				<div className="flex flex-wrap gap-2 w-full sm:w-auto">
					{status === "running" && (
						<Button
							onClick={onStop}
							className="bg-warning text-warning-foreground hover:bg-warning/90"
							type="button"
						>
							Stop
						</Button>
					)}
					{status === "stopped" && (
						<Button
							onClick={onStart}
							className="bg-success text-success-foreground hover:bg-success/90"
							type="button"
						>
							Start
						</Button>
					)}
					<Button onClick={onRestart} type="button">
						Restart
					</Button>
					<Button onClick={onRebuild} variant="secondary" type="button">
						Rebuild
					</Button>
				</div>
			)}
		</div>
	);
}
