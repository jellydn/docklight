import type { DeploymentSettings } from "../../lib/schemas.js";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { alertBannerClass } from "@/lib/status-styles.js";

interface AppDeploymentProps {
	settings: DeploymentSettings | null;
	loading: boolean;
	error: string | null;
	deployBranch: string;
	buildDir: string;
	builder: string;
	submitting: boolean;
	canModify: boolean;
	onDeployBranchChange: (value: string) => void;
	onBuildDirChange: (value: string) => void;
	onBuilderChange: (value: string) => void;
	onSave: () => void;
}

export function AppDeployment({
	// settings is passed for future use but not currently needed in the component
	settings: _settings,
	loading,
	error,
	deployBranch,
	buildDir,
	builder,
	submitting,
	canModify,
	onDeployBranchChange,
	onBuildDirChange,
	onBuilderChange,
	onSave,
}: AppDeploymentProps) {
	return (
		<div className="bg-card rounded-lg border border-border p-6">
			<h2 className="text-lg font-semibold mb-4">Deployment Settings</h2>

			{loading ? (
				<div className="flex justify-center py-8">
					<div className="animate-spin rounded-full h-8 w-8 border-b-2 border-tertiary" />
				</div>
			) : error ? (
				<div className={alertBannerClass("error")}>{error}</div>
			) : (
				<div className="space-y-4">
					<div>
						<label
							htmlFor="deploy-branch"
							className="block text-sm font-medium text-foreground mb-1"
						>
							Deploy Branch
						</label>
						<Input
							id="deploy-branch"
							type="text"
							value={deployBranch}
							onChange={(e) => onDeployBranchChange(e.target.value)}
							placeholder="main"
							className="max-w-md"
						/>
						<p className="mt-1 text-sm text-muted-foreground">
							The branch to deploy (default: main)
						</p>
					</div>

					<div>
						<label htmlFor="build-dir" className="block text-sm font-medium text-foreground mb-1">
							Build Directory
						</label>
						<Input
							id="build-dir"
							type="text"
							value={buildDir}
							onChange={(e) => onBuildDirChange(e.target.value)}
							placeholder="e.g., apps/api"
							className="max-w-md"
						/>
						<p className="mt-1 text-sm text-muted-foreground">
							Set a subdirectory to deploy from when using a monorepo
						</p>
					</div>

					<div>
						<label htmlFor="builder" className="block text-sm font-medium text-foreground mb-1">
							Builder
						</label>
						<NativeSelect
							id="builder"
							value={builder}
							onChange={(e) => onBuilderChange(e.target.value)}
							className="max-w-md"
						>
							<option value="">Auto-detect</option>
							<option value="herokuish">Herokuish</option>
							<option value="dockerfile">Dockerfile</option>
							<option value="pack">Cloud Native Buildpacks (pack)</option>
						</NativeSelect>
						<p className="mt-1 text-sm text-muted-foreground">
							The build strategy to use for this app
						</p>
					</div>

					{canModify && (
						<div className="pt-4">
							<Button onClick={onSave} disabled={submitting} type="button">
								{submitting ? "Saving..." : "Save Settings"}
							</Button>
						</div>
					)}
				</div>
			)}
		</div>
	);
}
