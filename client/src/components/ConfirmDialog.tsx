import type { ReactNode } from "react";
import { useId } from "react";
import { useNativeDialog } from "@/hooks/use-native-dialog.js";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ConfirmDialogProps {
	visible: boolean;
	title: string;
	onClose: () => void;
	onConfirm: () => void;
	confirmDisabled?: boolean;
	submitting?: boolean;
	submittingText?: string;
	confirmText: string;
	isDestructive?: boolean;
	children: ReactNode;
}

export function ConfirmDialog({
	visible,
	title,
	onClose,
	onConfirm,
	confirmDisabled = false,
	submitting = false,
	submittingText = "Processing...",
	confirmText,
	isDestructive = false,
	children,
}: ConfirmDialogProps) {
	const dialogRef = useNativeDialog({ open: visible, onClose });
	const titleId = useId();

	return (
		<dialog
			ref={dialogRef}
			className="fixed left-1/2 top-1/2 z-50 w-full max-w-md -translate-x-1/2 -translate-y-1/2 rounded-lg border bg-card p-0 border border-border backdrop:bg-foreground/50"
			aria-labelledby={titleId}
		>
			<div className="p-6">
				<div className="flex justify-between items-start mb-4">
					<h2
						id={titleId}
						className={`text-lg font-semibold ${isDestructive ? "text-destructive" : ""}`}
					>
						{title}
					</h2>
					<button
						onClick={onClose}
						className="text-muted-foreground hover:text-foreground"
						type="button"
						aria-label="Close dialog"
					>
						<X className="w-5 h-5" />
					</button>
				</div>
				<div className="mb-6">{children}</div>
				<div className="flex justify-end space-x-2">
					<Button onClick={onClose} variant="outline" type="button">
						Cancel
					</Button>
					<Button
						onClick={onConfirm}
						disabled={confirmDisabled || submitting}
						variant={isDestructive ? "destructive" : "default"}
						type="button"
					>
						{submitting ? submittingText : confirmText}
					</Button>
				</div>
			</div>
		</dialog>
	);
}
