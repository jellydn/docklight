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
						<Button onClick={onStop} variant="outline" type="button">
							Stop
						</Button>
					)}
					{status === "stopped" && (
						<Button onClick={onStart} type="button">
							Start
						</Button>
					)}
					<Button
						onClick={onRestart}
						variant={status === "stopped" ? "outline" : "default"}
						type="button"
					>
						Restart
					</Button>
					<Button onClick={onRebuild} variant="outline" type="button">
						Rebuild
					</Button>
				</div>
			)}
		</div>
	);
}
