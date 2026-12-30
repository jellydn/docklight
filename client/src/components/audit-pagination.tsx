import { Button } from "@/components/ui/button";
import { ITEMS_PER_PAGE } from "../lib/constants.js";

interface AuditPaginationProps {
	total: number;
	offset: number;
	setOffset: (offset: number) => void;
}

export function AuditPagination({ total, offset, setOffset }: AuditPaginationProps) {
	const totalPages = Math.ceil(total / ITEMS_PER_PAGE);
	const currentPage = Math.floor(offset / ITEMS_PER_PAGE) + 1;

	if (totalPages <= 1) return null;

	const handlePrevious = () => setOffset(Math.max(0, offset - ITEMS_PER_PAGE));
	const handleNext = () => setOffset(offset + ITEMS_PER_PAGE);

	return (
		<div className="bg-muted/50 px-4 py-3 flex items-center justify-between border-t border-border">
			<div className="flex-1 flex justify-between sm:hidden">
				<Button
					onClick={handlePrevious}
					disabled={offset === 0}
					variant="outline"
					size="sm"
					type="button"
				>
					Previous
				</Button>
				<Button
					onClick={handleNext}
					disabled={offset + ITEMS_PER_PAGE >= total}
					variant="outline"
					size="sm"
					className="ml-3"
					type="button"
				>
					Next
				</Button>
			</div>
			<div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
				<div>
					<p className="text-sm text-foreground">
						Showing <span className="font-medium">{offset + 1}</span> to{" "}
						<span className="font-medium">{Math.min(offset + ITEMS_PER_PAGE, total)}</span> of{" "}
						<span className="font-medium">{total}</span> results
					</p>
				</div>
				<div>
					<nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px">
						<Button
							onClick={handlePrevious}
							disabled={offset === 0}
							variant="outline"
							size="sm"
							className="relative rounded-r-none"
							type="button"
						>
							Previous
						</Button>
						<span className="relative inline-flex items-center px-4 py-2 border border-border bg-card text-sm font-medium text-foreground">
							Page {currentPage} of {totalPages}
						</span>
						<Button
							onClick={handleNext}
							disabled={offset + ITEMS_PER_PAGE >= total}
							variant="outline"
							size="sm"
							className="relative rounded-l-none"
							type="button"
						>
							Next
						</Button>
					</nav>
				</div>
			</div>
		</div>
	);
}
