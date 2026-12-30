import type { AppDetail as AppDetailData } from "../../lib/schemas.js";
import type { CopySuccess } from "./types.js";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface AppOverviewProps {
	app: AppDetailData;
	hostname: string;
	copySuccess: CopySuccess;
	scaleChanges: Record<string, number>;
	canModify: boolean;
	canDelete: boolean;
	onCopyRemote: () => void;
	onCopyPush: () => void;
	onScaleChange: (processType: string, count: number, currentCount: number) => void;
	onApplyScale: () => void;
	onDeleteApp: () => void;
}

export function AppOverview({
	app,
	hostname,
	copySuccess,
	scaleChanges,
	canModify,
	canDelete,
	onCopyRemote,
	onCopyPush,
	onScaleChange,
	onApplyScale,
	onDeleteApp,
}: AppOverviewProps) {
	return (
		<div className="bg-card rounded-lg border border-border p-6">
			<h2 className="text-lg font-semibold mb-4">Overview</h2>
			<div className="space-y-8">
				<dl className="grid grid-cols-[max-content_1fr] gap-x-6 gap-y-2 text-sm">
					<dt className="text-muted-foreground">Git remote</dt>
					<dd>
						<code className="font-mono">{app.gitRemote || "-"}</code>
					</dd>
					<dt className="text-muted-foreground">Domains</dt>
					<dd>
						{app.domains.length > 0 ? (
							<ul>
								{app.domains.map((domain) => (
									<li key={domain}>{domain}</li>
								))}
							</ul>
						) : (
							<span className="text-muted-foreground">No domains</span>
						)}
					</dd>
				</dl>

				<section>
					<h3 className="text-base font-semibold mb-3">Manual deployment</h3>
					<div className="space-y-3 text-sm">
						<div>
							<p className="text-muted-foreground mb-1">1. Add the Dokku remote:</p>
							<div className="flex items-center gap-2">
								<code className="flex-1 bg-muted px-3 py-2 rounded-md text-xs break-all font-mono">
									git remote add dokku dokku@{hostname}:{app.name}
								</code>
								<Button
									type="button"
									variant="ghost"
									size="sm"
									onClick={onCopyRemote}
									className="text-tertiary hover:text-tertiary hover:bg-tertiary/10"
									title="Copy to clipboard"
								>
									{copySuccess.remote ? "Copied!" : "Copy"}
								</Button>
							</div>
						</div>
						<div>
							<p className="text-muted-foreground mb-1">2. Push your code:</p>
							<div className="flex items-center gap-2">
								<code className="flex-1 bg-muted px-3 py-2 rounded-md text-xs font-mono">
									git push dokku main
								</code>
								<Button
									type="button"
									variant="ghost"
									size="sm"
									onClick={onCopyPush}
									className="text-tertiary hover:text-tertiary hover:bg-tertiary/10"
									title="Copy to clipboard"
								>
									{copySuccess.push ? "Copied!" : "Copy"}
								</Button>
							</div>
						</div>
					</div>
				</section>

				<section>
					<h3 className="text-base font-semibold mb-3">Processes</h3>
					{Object.keys(app.processes).length > 0 ? (
						<>
							<div className="space-y-3 text-sm">
								{Object.entries(app.processes).map(([type, count]) => (
									<div key={type} className="flex flex-wrap items-center gap-x-6 gap-y-2">
										<div className="w-32 font-medium">{type}</div>
										<div className="flex items-center gap-2 whitespace-nowrap">
											<span className="text-muted-foreground">Current</span>
											<span className="font-mono tabular-nums">{count}</span>
										</div>
										{canModify && app.canScale && (
											<div className="flex items-center gap-2 whitespace-nowrap">
												<span className="text-muted-foreground">Scale to</span>
												<Input
													type="number"
													min="0"
													max="100"
													defaultValue={count}
													onChange={(e) => onScaleChange(type, parseInt(e.target.value, 10), count)}
													className="w-20"
													aria-label={`Scale ${type}`}
												/>
											</div>
										)}
									</div>
								))}
							</div>
							{canModify && app.canScale && Object.keys(scaleChanges).length > 0 && (
								<Button onClick={onApplyScale} type="button" className="mt-4">
									Apply Scaling
								</Button>
							)}
						</>
					) : (
						<p className="text-sm text-muted-foreground">No processes running</p>
					)}
				</section>

				{canDelete && (
					<section className="pt-6 border-t border-border">
						<h3 className="text-base font-semibold mb-1">Delete app</h3>
						<p className="text-sm text-muted-foreground mb-4">
							Deleting an app is irreversible. All data, logs, and configurations will be
							permanently removed.
						</p>
						<Button
							onClick={onDeleteApp}
							variant="outline"
							className="text-destructive hover:text-destructive"
							type="button"
						>
							Delete App
						</Button>
					</section>
				)}
			</div>
		</div>
	);
}
