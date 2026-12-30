import type { ReactNode } from "react";

export const TABS = [
	"overview",
	"config",
	"domains",
	"logs",
	"ssl",
	"settings",
	"git",
	"checks",
] as const;

export type TabType = (typeof TABS)[number];

export interface ScaleChange {
	processType: string;
	count: number;
}

export interface CopySuccess {
	remote: boolean;
	push: boolean;
}

export interface AppDetailHeaderProps {
	appName: string;
	status: "running" | "stopped";
	canModify: boolean;
	onStop: () => void;
	onStart: () => void;
	onRestart: () => void;
	onRebuild: () => void;
}

export interface DialogProps {
	visible: boolean;
	onClose: () => void;
	onConfirm: () => void;
	title: string;
	message: ReactNode;
	confirmText?: string;
	cancelText?: string;
	confirmDisabled?: boolean;
	isDestructive?: boolean;
}
