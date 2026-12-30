import type { NetworkReport } from "../../lib/schemas.js";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { alertBannerClass } from "@/lib/status-styles.js";

interface AppNetworkProps {
	networkReport: NetworkReport | null;
	loading: boolean;
	error: string | null;
	submitting: boolean;
	editingKey: string | null;
	editValue: string;
	canModify: boolean;
	onStartEdit: (key: string, currentValue: string) => void;
	onCancelEdit: () => void;
	onSave: (key: string) => void;
	onClear: (key: string) => void;
	onValueChange: (value: string) => void;
}

const NETWORK_KEYS = [
	"attach-post-create",
	"attach-post-deploy",
	"bind-all-interfaces",
	"initial-network",
	"static-web-listener",
	"tls-internal",
] as const;

export function AppNetwork({
	networkReport,
	loading,
	error,
	submitting,
	editingKey,
	editValue,
	canModify,
	onStartEdit,
	onCancelEdit,
	onSave,
	onClear,
	onValueChange,
}: AppNetworkProps) {
	return (
		<div className="bg-card rounded-lg border border-border p-6">
			<h2 className="text-lg font-semibold mb-4">Network</h2>

			{loading ? (
				<div className="flex justify-center py-8">
					<div className="animate-spin rounded-full h-8 w-8 border-b-2 border-tertiary" />
				</div>
			) : error ? (
				<div className={alertBannerClass("error")}>{error}</div>
			) : (
				<div className="space-y-4">
					<p className="text-sm text-muted-foreground mb-4">
						{canModify
							? "Configure network properties for this app. Click a value to edit, or use the clear button to remove a setting."
							: "Network properties for this app."}
					</p>

					{NETWORK_KEYS.map((key) => {
						const value = networkReport?.[key] ?? "";
						const isEditing = editingKey === key;
						const isNotSet = !value || value === "";

						return (
							<div key={key} className="flex items-center justify-between py-2 border-b">
								<div className="flex-1">
									<span className="font-medium text-foreground">{key}</span>
									{isEditing && canModify ? (
										<div className="flex items-center gap-2 mt-2">
											<Input
												type="text"
												value={editValue}
												onChange={(e) => onValueChange(e.target.value)}
												placeholder="true/false or value"
												className="w-auto"
												aria-label={`Edit ${key}`}
											/>
											<Button
												onClick={() => onSave(key)}
												disabled={submitting}
												size="sm"
												type="button"
											>
												Save
											</Button>
											<Button
												onClick={onCancelEdit}
												disabled={submitting}
												variant="ghost"
												size="sm"
												className="text-muted-foreground"
												type="button"
											>
												Cancel
											</Button>
										</div>
									) : (
										<div className="flex items-center gap-2 mt-1">
											{isNotSet ? (
												<span className="text-muted-foreground/60 italic">not set</span>
											) : (
												<span className="text-foreground font-mono text-sm">{value}</span>
											)}
											{canModify && (
												<Button
													onClick={() => onStartEdit(key, value)}
													variant="ghost"
													size="sm"
													className="text-primary hover:text-primary"
													type="button"
												>
													{isNotSet ? "Set" : "Edit"}
												</Button>
											)}
											{canModify && !isNotSet && (
												<Button
													onClick={() => onClear(key)}
													disabled={submitting}
													variant="ghost"
													size="sm"
													className="text-destructive hover:text-destructive"
													type="button"
												>
													Clear
												</Button>
											)}
										</div>
									)}
								</div>
							</div>
						);
					})}
				</div>
			)}
		</div>
	);
}
