import { Link, useNavigate } from "react-router-dom";
import { formatDateTime } from "@/lib/utils.js";
import { statusBadgeClass, statusDotClass } from "@/lib/status-styles.js";
import type { App } from "../lib/schemas.js";

export function AppsTable({ apps }: { apps: App[] }) {
	const navigate = useNavigate();
	return (
		<div className="overflow-x-auto">
			<table className="data-table">
				<thead>
					<tr>
						<th>Name</th>
						<th>Status</th>
						<th>Domains</th>
						<th>Last Deploy</th>
					</tr>
				</thead>
				<tbody>
					{apps.map((app) => (
						<tr
							key={app.name}
							className="cursor-pointer transition-colors [@media(hover:hover)]:hover:bg-accent/50"
							onClick={(event) => {
								if ((event.target as HTMLElement).closest("a, button")) return;
								navigate(`/apps/${app.name}`);
							}}
						>
							<td>
								<Link
									to={`/apps/${app.name}`}
									className="text-tertiary hover:underline font-medium break-all"
								>
									{app.name}
								</Link>
							</td>
							<td>
								<span className={statusBadgeClass(app.status)}>
									<span
										className={`mr-1.5 h-1.5 w-1.5 rounded-full ${statusDotClass(app.status)}`}
									/>
									{app.status}
								</span>
							</td>
							<td className="text-muted-foreground">
								{app.domains.length > 0 ? (
									<ul className="space-y-0.5">
										{app.domains.map((domain) => (
											<li key={domain}>{domain}</li>
										))}
									</ul>
								) : (
									<span className="text-muted-foreground/60">-</span>
								)}
							</td>
							<td className="text-muted-foreground">{formatDateTime(app.lastDeployTime)}</td>
						</tr>
					))}
				</tbody>
			</table>
		</div>
	);
}
