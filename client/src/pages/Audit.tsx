import { LoadingSkeleton } from "@/components/LoadingSkeleton.js";
import { Fragment, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { z } from "zod";
import { AuditFilters } from "../components/audit-filters.js";
import { AuditPagination } from "../components/audit-pagination.js";
import { useAuth } from "../contexts/auth-context.js";
import { useAuditLogWithFilters } from "../hooks/use-audit-log.js";
import {
	type CommandHistory,
	CommandHistorySchema,
	type UserAuditLog,
	UserAuditLogResultSchema,
} from "../lib/schemas.js";
import { alertBannerClass, badgeClass, statusBadgeClass } from "@/lib/status-styles.js";
import { formatDateTime } from "@/lib/utils.js";
import { Button } from "@/components/ui/button";

type ExitCodeFilter = "all" | "success" | "error";
type AuditTab = "commands" | "users";

const AuditLogResultSchema = z.object({
	logs: z.array(CommandHistorySchema),
	total: z.number(),
	limit: z.number(),
	offset: z.number(),
});

type CommandFilters = {
	startDate: string;
	endDate: string;
	command: string;
	exitCode: ExitCodeFilter;
};

type UserFilters = {
	startDate: string;
	endDate: string;
	userId: string;
	action: string;
};

const defaultCommandFilters: CommandFilters = {
	startDate: "",
	endDate: "",
	command: "",
	exitCode: "all",
};

const defaultUserFilters: UserFilters = {
	startDate: "",
	endDate: "",
	userId: "",
	action: "",
};

function AuditLoadingState() {
	return <LoadingSkeleton rows={5} />;
}

function AuditErrorState({ error }: { error: string }) {
	return <div className={alertBannerClass("error")}>{error}</div>;
}

export function Audit() {
	const [searchParams, setSearchParams] = useSearchParams();
	const activeTab: AuditTab = searchParams.get("tab") === "users" ? "users" : "commands";
	const setActiveTab = (tab: AuditTab) =>
		setSearchParams((prev) => {
			const params = new URLSearchParams(prev);
			if (tab === "commands") params.delete("tab");
			else params.set("tab", tab);
			return params;
		});
	const { role } = useAuth();
	const isAdmin = role === "admin";

	// Command history state
	const {
		logs: commandLogs,
		total: commandTotal,
		loading: commandLoading,
		error: commandError,
		offset: commandOffset,
		setOffset: setCommandOffset,
		filters: commandFilters,
		setFilter: setCommandFilter,
		resetFilters: resetCommandFilters,
	} = useAuditLogWithFilters<CommandHistory, CommandFilters>({
		fetchUrl: "/audit/logs",
		schema: AuditLogResultSchema,
		fetchDeps: [],
		defaultFilters: defaultCommandFilters,
		paramPrefix: "commands",
	});

	// User audit log state
	const {
		logs: userLogs,
		total: userTotal,
		loading: userLoading,
		error: userError,
		offset: userOffset,
		setOffset: setUserOffset,
		filters: userFilters,
		setFilter: setUserFilter,
		resetFilters: resetUserFilters,
	} = useAuditLogWithFilters<UserAuditLog, UserFilters>({
		fetchUrl: "/audit/user-logs",
		schema: UserAuditLogResultSchema,
		fetchDeps: [],
		defaultFilters: defaultUserFilters,
		paramPrefix: "users",
	});

	// Expanded rows for details
	const [expandedCommandRows, setExpandedCommandRows] = useState<Set<number>>(new Set());
	const [expandedUserRows, setExpandedUserRows] = useState<Set<number>>(new Set());

	const toggleRowExpansion = (id: number, isUserTab: boolean) => {
		const setter = isUserTab ? setExpandedUserRows : setExpandedCommandRows;
		setter((prev) => {
			const newSet = new Set(prev);
			if (newSet.has(id)) {
				newSet.delete(id);
			} else {
				newSet.add(id);
			}
			return newSet;
		});
	};

	const getExitCodeBadge = (exitCode: number) => {
		const label = exitCode === 0 ? "Success" : `Error (${exitCode})`;
		return (
			<span className={statusBadgeClass(exitCode === 0 ? "running" : "stopped")}>{label}</span>
		);
	};

	const getActionBadge = (action: string) => {
		const verb = action.split(":").pop() ?? action;
		const variantMap: Record<string, "success" | "warning" | "error"> = {
			create: "success",
			update: "warning",
			delete: "error",
			login: "success",
			logout: "warning",
			deploy: "success",
		};
		const variant = variantMap[verb] ?? "warning";
		return <span className={badgeClass(variant)}>{action}</span>;
	};

	const handleExport = (type: "commands" | "users", format: "json" | "csv") => {
		const params = new URLSearchParams({ type, format });
		if (type === "commands") {
			if (commandFilters.startDate) params.set("startDate", commandFilters.startDate);
			if (commandFilters.endDate) params.set("endDate", commandFilters.endDate);
			if (commandFilters.command) params.set("command", commandFilters.command);
			if (commandFilters.exitCode && commandFilters.exitCode !== "all")
				params.set("exitCode", commandFilters.exitCode);
		} else {
			if (userFilters.startDate) params.set("startDate", userFilters.startDate);
			if (userFilters.endDate) params.set("endDate", userFilters.endDate);
			if (userFilters.userId) params.set("userId", userFilters.userId);
			if (userFilters.action) params.set("action", userFilters.action);
		}
		const link = document.createElement("a");
		link.href = `/api/audit/export?${params.toString()}`;
		link.click();
	};

	return (
		<div>
			<h1 className="page-title mb-6">Audit Logs</h1>

			{/* Tabs */}
			<div className="border-b border-border mb-6">
				<nav className="-mb-px flex space-x-8">
					<button
						onClick={() => setActiveTab("commands")}
						className={`${
							activeTab === "commands"
								? "border-tertiary text-tertiary"
								: "border-transparent text-muted-foreground hover:text-foreground hover:border-border"
						} whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
						type="button"
					>
						Command History
					</button>
					<button
						onClick={() => setActiveTab("users")}
						className={`${
							activeTab === "users"
								? "border-tertiary text-tertiary"
								: "border-transparent text-muted-foreground hover:text-foreground hover:border-border"
						} whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
						type="button"
					>
						User Actions
					</button>
				</nav>
			</div>

			{activeTab === "commands" ? (
				<>
					{/* Command Filters */}
					<AuditFilters
						fields={[
							{ name: "startDate", label: "Start Date", type: "date" },
							{ name: "endDate", label: "End Date", type: "date" },
							{
								name: "command",
								label: "Command Search",
								type: "text",
								placeholder: "Search commands...",
							},
							{
								name: "exitCode",
								label: "Exit Code",
								type: "select",
								options: [
									{ value: "all", label: "All" },
									{ value: "success", label: "Success Only" },
									{ value: "error", label: "Errors Only" },
								],
							},
						]}
						filters={commandFilters}
						onFilterChange={setCommandFilter}
						onReset={resetCommandFilters}
						total={commandTotal}
						singularLabel="command"
						pluralLabel="commands"
					/>

					{isAdmin && (
						<div className="flex gap-2 mb-4">
							<Button
								onClick={() => handleExport("commands", "json")}
								variant="outline"
								size="sm"
								type="button"
							>
								Export JSON
							</Button>
							<Button
								onClick={() => handleExport("commands", "csv")}
								variant="outline"
								size="sm"
								type="button"
							>
								Export CSV
							</Button>
						</div>
					)}

					{/* Command Logs Table */}
					{commandLoading ? (
						<AuditLoadingState />
					) : commandError ? (
						<AuditErrorState error={commandError} />
					) : commandLogs.length === 0 ? (
						<div className="bg-card rounded-lg border border-border p-6">
							<p className="text-muted-foreground">No audit logs found matching your filters.</p>
						</div>
					) : (
						<div className="bg-card rounded-lg border border-border overflow-hidden">
							<div className="overflow-x-auto">
								<table className="data-table">
									<thead>
										<tr>
											<th>Timestamp</th>
											<th>Command</th>
											<th>Exit Code</th>
										</tr>
									</thead>
									<tbody>
										{commandLogs.map((log) => (
											<Fragment key={log.id}>
												<tr
													className="hover:bg-accent cursor-pointer"
													tabIndex={0}
													onClick={() => toggleRowExpansion(log.id, false)}
													onKeyDown={(e) => {
														if (e.key === "Enter" || e.key === " ") {
															e.preventDefault();
															toggleRowExpansion(log.id, false);
														}
													}}
												>
													<td className="whitespace-nowrap text-sm text-foreground">
														{formatDateTime(log.createdAt)}
													</td>
													<td className="text-sm text-foreground">
														<code className="bg-muted px-2 py-1 rounded text-xs max-w-md block truncate">
															{log.command}
														</code>
													</td>
													<td className="whitespace-nowrap">{getExitCodeBadge(log.exitCode)}</td>
												</tr>
												{expandedCommandRows.has(log.id) && (
													<tr className="bg-muted/50">
														<td colSpan={3}>
															<div className="space-y-3">
																<div>
																	<h4 className="text-sm font-medium text-foreground mb-1">
																		Stdout
																	</h4>
																	{log.stdout ? (
																		<pre className="bg-muted text-foreground p-3 rounded text-xs overflow-x-auto max-h-40 overflow-y-auto">
																			{log.stdout}
																		</pre>
																	) : (
																		<p className="text-muted-foreground/60 text-sm">No output</p>
																	)}
																</div>
																<div>
																	<h4 className="text-sm font-medium text-foreground mb-1">
																		Stderr
																	</h4>
																	{log.stderr ? (
																		<pre className="bg-muted text-destructive p-3 rounded text-xs overflow-x-auto max-h-40 overflow-y-auto">
																			{log.stderr}
																		</pre>
																	) : (
																		<p className="text-muted-foreground/60 text-sm">No errors</p>
																	)}
																</div>
															</div>
														</td>
													</tr>
												)}
											</Fragment>
										))}
									</tbody>
								</table>
							</div>

							<AuditPagination
								total={commandTotal}
								offset={commandOffset}
								setOffset={setCommandOffset}
							/>
						</div>
					)}
				</>
			) : (
				<>
					{/* User Audit Log Filters */}
					<AuditFilters
						fields={[
							{ name: "startDate", label: "Start Date", type: "date" },
							{ name: "endDate", label: "End Date", type: "date" },
							{
								name: "userId",
								label: "User ID",
								type: "text",
								placeholder: "Filter by user ID...",
							},
							{
								name: "action",
								label: "Action",
								type: "text",
								placeholder: "Filter by action...",
							},
						]}
						filters={userFilters}
						onFilterChange={setUserFilter}
						onReset={resetUserFilters}
						total={userTotal}
						singularLabel="log"
						pluralLabel="logs"
					/>

					{isAdmin && (
						<div className="flex gap-2 mb-4">
							<Button
								onClick={() => handleExport("users", "json")}
								variant="outline"
								size="sm"
								type="button"
							>
								Export JSON
							</Button>
							<Button
								onClick={() => handleExport("users", "csv")}
								variant="outline"
								size="sm"
								type="button"
							>
								Export CSV
							</Button>
						</div>
					)}

					{/* User Audit Logs Table */}
					{userLoading ? (
						<AuditLoadingState />
					) : userError ? (
						<AuditErrorState error={userError} />
					) : userLogs.length === 0 ? (
						<div className="bg-card rounded-lg border border-border p-6">
							<p className="text-muted-foreground">
								No user audit logs found matching your filters.
							</p>
						</div>
					) : (
						<div className="bg-card rounded-lg border border-border overflow-hidden">
							<div className="overflow-x-auto">
								<table className="data-table">
									<thead>
										<tr>
											<th>Timestamp</th>
											<th>User ID</th>
											<th>Action</th>
											<th>Resource</th>
											<th>IP Address</th>
										</tr>
									</thead>
									<tbody>
										{userLogs.map((log) => (
											<Fragment key={log.id}>
												<tr
													className="hover:bg-accent cursor-pointer"
													tabIndex={0}
													onClick={() => toggleRowExpansion(log.id, true)}
													onKeyDown={(e) => {
														if (e.key === "Enter" || e.key === " ") {
															e.preventDefault();
															toggleRowExpansion(log.id, true);
														}
													}}
												>
													<td className="whitespace-nowrap text-sm text-foreground">
														{formatDateTime(log.createdAt)}
													</td>
													<td className="whitespace-nowrap text-sm text-foreground">
														{log.userId ?? "N/A"}
													</td>
													<td className="whitespace-nowrap">{getActionBadge(log.action)}</td>
													<td className="text-sm text-foreground">{log.resource ?? "N/A"}</td>
													<td className="whitespace-nowrap text-sm text-foreground">
														{log.ipAddress ?? "N/A"}
													</td>
												</tr>
												{expandedUserRows.has(log.id) && (
													<tr className="bg-muted/50">
														<td colSpan={5}>
															<div className="space-y-3">
																<div>
																	<h4 className="text-sm font-medium text-foreground mb-1">
																		Details
																	</h4>
																	{log.details ? (
																		<pre className="bg-muted text-foreground p-3 rounded text-xs overflow-x-auto max-h-40 overflow-y-auto">
																			{log.details}
																		</pre>
																	) : (
																		<p className="text-muted-foreground/60 text-sm">No details</p>
																	)}
																</div>
															</div>
														</td>
													</tr>
												)}
											</Fragment>
										))}
									</tbody>
								</table>
							</div>

							<AuditPagination total={userTotal} offset={userOffset} setOffset={setUserOffset} />
						</div>
					)}
				</>
			)}
		</div>
	);
}
