import type * as React from "react";

import { cn } from "@/lib/utils";

function NativeSelect({
	className,
	ref,
	...props
}: React.ComponentProps<"select"> & { ref?: React.Ref<HTMLSelectElement> }) {
	return (
		<select
			className={cn(
				"flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-base shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
				className
			)}
			ref={ref}
			{...props}
		/>
	);
}
NativeSelect.displayName = "NativeSelect";

export { NativeSelect };
