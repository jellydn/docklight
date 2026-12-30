import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogTitle,
} from "@/components/ui/dialog";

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
	return (
		<Dialog open={visible} onOpenChange={(open) => !open && onClose()}>
			<DialogContent className="max-w-md bg-card">
				<DialogTitle className={isDestructive ? "text-destructive" : undefined}>
					{title}
				</DialogTitle>
				<DialogDescription asChild>
					<div className="text-sm text-foreground">{children}</div>
				</DialogDescription>
				<DialogFooter className="gap-2">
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
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
