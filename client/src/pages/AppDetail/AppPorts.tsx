import { Trash2 } from "lucide-react";
import type { PortMapping, ProxyReport } from "../../lib/schemas.js";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { alertBannerClass } from "@/lib/status-styles.js";

interface AppPortsProps {
	ports: PortMapping[];
	proxyReport: ProxyReport | null;
	loading: boolean;
	error: string | null;
	newScheme: string;
	newHostPort: string;
	newContainerPort: string;
	submitting: boolean;
	proxySubmitting: boolean;
	canModify: boolean;
	onSchemeChange: (scheme: string) => void;
	onHostPortChange: (port: string) => void;
	onContainerPortChange: (port: string) => void;
	onAdd: () => void;
	onRemove: (port: PortMapping) => void;
	onClearAll: () => void;
	onEnableProxy: () => void;
	onDisableProxy: () => void;
}

export function AppPorts({
	ports,
	proxyReport,
	loading,
	error,
	newScheme,
	newHostPort,
	newContainerPort,
	submitting,
	proxySubmitting,
	canModify,
	onSchemeChange,
	onHostPortChange,
	onContainerPortChange,
	onAdd,
	onRemove,
	onClearAll,
	onEnableProxy,
	onDisableProxy,
}: AppPortsProps) {
	return (
		<div className="bg-card rounded-lg border border-border p-6">
			<h2 className="text-lg font-semibold mb-4">Ports & Proxy</h2>

			{loading ? (
				<div className="flex justify-center py-8">
					<div className="animate-spin rounded-full h-8 w-8 border-b-2 border-tertiary" />
				</div>
			) : error ? (
				<div className={alertBannerClass("error")}>{error}</div>
			) : (
				<div className="space-y-6">
					<div>
						<p className="text-sm text-muted-foreground mb-3">
							Each app should use a unique host port. Sharing port 80 between apps breaks HTTPS and
							Let&apos;s Encrypt.
						</p>
						<h3 className="text-sm font-medium text-foreground mb-3">Port Mappings</h3>

						{ports.length > 0 ? (
							<div className="overflow-x-auto mb-4">
								<table className="min-w-full divide-y divide-border">
									<thead>
										<tr>
											<th className="px-3 py-2 text-left text-sm font-medium text-foreground">
												Scheme
											</th>
											<th className="px-3 py-2 text-left text-sm font-medium text-foreground">
												Host Port
											</th>
											<th className="px-3 py-2 text-left text-sm font-medium text-foreground">
												Container Port
											</th>
											<th className="px-3 py-2">
												<span className="sr-only">Actions</span>
											</th>
										</tr>
									</thead>
									<tbody className="divide-y divide-border">
										{ports.map((port) => (
											<tr key={`${port.scheme}-${port.hostPort}-${port.containerPort}`}>
												<td className="px-3 py-2">
													<code className="bg-muted px-2 py-1 rounded text-sm">{port.scheme}</code>
												</td>
												<td className="px-3 py-2">{port.hostPort}</td>
												<td className="px-3 py-2">{port.containerPort}</td>
												<td className="px-3 py-2 text-right">
													{canModify && (
														<Button
															variant="ghost"
															size="icon"
															onClick={() => onRemove(port)}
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
							<p className="text-muted-foreground mb-4">No port mappings configured.</p>
						)}

						{canModify && (
							<div className="flex flex-col sm:flex-row gap-2 mb-4">
								<NativeSelect
									value={newScheme}
									onChange={(e) => onSchemeChange(e.target.value)}
									className="w-auto"
									aria-label="Port scheme"
								>
									<option value="http">http</option>
									<option value="https">https</option>
									<option value="tcp">tcp</option>
								</NativeSelect>
								<Input
									type="number"
									placeholder="Host Port"
									value={newHostPort}
									onChange={(e) => onHostPortChange(e.target.value)}
									min="1"
									max="65535"
									className="w-32"
									aria-label="Host port"
								/>
								<Input
									type="number"
									placeholder="Container Port"
									value={newContainerPort}
									onChange={(e) => onContainerPortChange(e.target.value)}
									min="1"
									max="65535"
									className="w-40"
									aria-label="Container port"
								/>
								<Button
									onClick={onAdd}
									disabled={!newHostPort || !newContainerPort || submitting}
									type="button"
								>
									Add Port
								</Button>

								{ports.length > 0 && (
									<Button
										variant="ghost"
										size="sm"
										onClick={onClearAll}
										className="text-destructive hover:text-destructive"
										type="button"
									>
										Clear All Ports
									</Button>
								)}
							</div>
						)}

						<div className="pt-4 border-t">
							<h3 className="text-sm font-medium text-foreground mb-3">Proxy</h3>
							<div className="flex items-center justify-between p-4 bg-muted/50 rounded">
								<div>
									<strong className="text-foreground">Status:</strong>{" "}
									{proxyReport?.enabled ? (
										<span className="ml-2 px-3 py-1 rounded-full text-sm font-medium bg-success-surface text-success-on-surface">
											Enabled
										</span>
									) : (
										<span className="ml-2 px-3 py-1 rounded-full text-sm font-medium bg-muted text-foreground">
											Disabled
										</span>
									)}
									{proxyReport?.type && (
										<span className="ml-4 text-sm text-muted-foreground">
											Type: {proxyReport.type}
										</span>
									)}
								</div>
								{canModify && (
									<div className="flex gap-2">
										{proxyReport?.enabled ? (
											<Button
												onClick={onDisableProxy}
												disabled={proxySubmitting}
												variant="destructive"
												type="button"
											>
												Disable
											</Button>
										) : (
											<Button onClick={onEnableProxy} disabled={proxySubmitting} type="button">
												Enable
											</Button>
										)}
									</div>
								)}
							</div>
						</div>
					</div>
				</div>
			)}
		</div>
	);
}
