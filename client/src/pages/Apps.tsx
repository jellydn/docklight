import { useState } from "react";
import { z } from "zod";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { AppsTable } from "@/components/AppsTable.js";
import { CreateAppDialog } from "@/components/CreateAppDialog.js";
import { apiFetch } from "../lib/api.js";
import { useAuth } from "@/contexts/auth-context.js";
import { alertBannerClass } from "@/lib/status-styles.js";
import { queryKeys } from "../lib/query-keys.js";
import { AppSchema } from "../lib/schemas.js";

export function Apps() {
	const { canCreateApp } = useAuth();
	const [createAppOpen, setCreateAppOpen] = useState(false);

	const {
		data: apps,
		isLoading,
		error,
		refetch,
	} = useQuery({
		queryKey: queryKeys.apps.all,
		queryFn: () => apiFetch("/apps", z.array(AppSchema)),
	});

	return (
		<div>
			<div className="page-header">
				<h1 className="page-title">Apps</h1>
				{canCreateApp && <Button onClick={() => setCreateAppOpen(true)}>Create App</Button>}
			</div>

			{isLoading && (
				<div className="flex justify-center items-center py-12">
					<div className="animate-spin rounded-full h-12 w-12 border-b-2 border-tertiary"></div>
				</div>
			)}

			{error && <div className={`${alertBannerClass("error")} mb-6`}>{error.message}</div>}

			{!isLoading && !error && (
				<div className="bg-card rounded-lg border border-border">
					{(apps?.length ?? 0) === 0 ? (
						<div className="text-center py-12">
							<p className="text-muted-foreground mb-4">No apps found</p>
							{canCreateApp && (
								<Button onClick={() => setCreateAppOpen(true)}>Create your first app</Button>
							)}
						</div>
					) : (
						<AppsTable apps={apps ?? []} />
					)}
				</div>
			)}

			{canCreateApp && (
				<CreateAppDialog
					open={createAppOpen}
					onOpenChange={setCreateAppOpen}
					onCreated={() => {
						void refetch();
					}}
				/>
			)}
		</div>
	);
}
