import { Trash2 } from "lucide-react";
import type { ConfigVars } from "../../lib/schemas.js";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { alertBannerClass } from "@/lib/status-styles.js";

interface AppConfigProps {
	configVars: ConfigVars;
	loading: boolean;
	error: string | null;
	newKey: string;
	newValue: string;
	submitting: boolean;
	visibleValues: Set<string>;
	canModify: boolean;
	onKeyChange: (key: string) => void;
	onValueChange: (value: string) => void;
	onAdd: () => void;
	onRemove: (key: string) => void;
	onToggleVisibility: (key: string) => void;
}

export function AppConfig({
	configVars,
	loading,
	error,
	newKey,
	newValue,
	submitting,
	visibleValues,
	canModify,
	onKeyChange,
	onValueChange,
	onAdd,
	onRemove,
	onToggleVisibility,
}: AppConfigProps) {
	return (
		<div className="bg-card rounded-lg border border-border p-6">
			<div className="flex justify-between items-center mb-4">
				<h2 className="text-lg font-semibold">Environment Variables</h2>
			</div>

			{loading ? (
				<div className="flex justify-center py-8">
					<div className="animate-spin rounded-full h-8 w-8 border-b-2 border-tertiary" />
				</div>
			) : error ? (
				<div className={alertBannerClass("error")}>{error}</div>
			) : (
				<>
					{canModify && (
						<div className="mb-6">
							<h3 className="text-sm font-medium text-foreground mb-2">Add New Variable</h3>
							<div className="flex flex-col sm:flex-row gap-2">
								<Input
									type="text"
									placeholder="Key"
									value={newKey}
									onChange={(e) => onKeyChange(e.target.value)}
									className="flex-1"
									aria-label="Config variable key"
								/>
								<Input
									type="text"
									placeholder="Value"
									value={newValue}
									onChange={(e) => onValueChange(e.target.value)}
									className="flex-1"
									aria-label="Config variable value"
								/>
								<Button onClick={onAdd} disabled={!newKey || !newValue || submitting} type="button">
									Set
								</Button>
							</div>
						</div>
					)}

					{Object.keys(configVars).length > 0 ? (
						<div className="overflow-x-auto">
							<table className="min-w-full divide-y divide-border">
								<thead>
									<tr>
										<th className="px-4 py-2 text-left text-sm font-medium text-foreground">Key</th>
										<th className="px-4 py-2 text-left text-sm font-medium text-foreground">
											Value
										</th>
										<th className="px-4 py-2">
											<span className="sr-only">Actions</span>
										</th>
									</tr>
								</thead>
								<tbody className="divide-y divide-border">
									{Object.entries(configVars).map(([key, value]) => (
										<tr key={key}>
											<td className="px-4 py-2">
												<code className="bg-muted px-2 py-1 rounded text-sm">{key}</code>
											</td>
											<td className="px-4 py-2">
												<button
													onClick={() => onToggleVisibility(key)}
													className="font-mono text-sm cursor-pointer hover:text-tertiary"
													type="button"
												>
													{visibleValues.has(key) ? value : "••••••"}
												</button>
											</td>
											<td className="px-4 py-2 text-right">
												{canModify && (
													<Button
														onClick={() => onRemove(key)}
														variant="ghost"
														size="icon"
														className="text-destructive hover:text-destructive"
														title="Remove"
														aria-label="Remove"
														type="button"
													>
														<Trash2 className="h-4 w-4" aria-hidden="true" />
													</Button>
												)}
											</td>
										</tr>
									))}
								</tbody>
							</table>
						</div>
					) : (
						<p className="text-muted-foreground">No environment variables configured.</p>
					)}
				</>
			)}
		</div>
	);
}
