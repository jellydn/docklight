import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { App } from "../lib/schemas.js";
import { Apps } from "./Apps";

const createTestQueryClient = () =>
	new QueryClient({
		defaultOptions: {
			queries: {
				retry: false,
			},
		},
	});

const renderWithQueryClient = (ui: React.ReactElement) => {
	const testQueryClient = createTestQueryClient();
	return render(<QueryClientProvider client={testQueryClient}>{ui}</QueryClientProvider>);
};

vi.mock("../lib/api.js", () => ({
	apiFetch: vi.fn(),
}));

const mockAuthState: { role: string; loading: boolean; canModify: boolean; canCreateApp: boolean } =
	{
		role: "admin",
		loading: false,
		canModify: true,
		canCreateApp: true,
	};

vi.mock("../contexts/auth-context.js", () => ({
	useAuth: () => mockAuthState,
}));

const mockToastContext = {
	addToast: vi.fn(),
	removeToast: vi.fn(),
};

vi.mock("@/components/ToastProvider.js", () => ({
	useToast: () => mockToastContext,
}));

const mockApps: App[] = [
	{
		name: "my-app",
		status: "running",
		domains: ["my-app.example.com"],
		lastDeployTime: "2024-01-15T10:30:00Z",
	},
	{
		name: "another-app",
		status: "stopped",
		domains: [],
		lastDeployTime: undefined,
	},
];

describe("Apps", () => {
	let apiFetchMock: ReturnType<typeof vi.fn>;

	beforeEach(async () => {
		vi.clearAllMocks();
		mockAuthState.role = "admin";
		mockAuthState.canModify = true;
		mockAuthState.canCreateApp = true;
		mockAuthState.loading = false;
		const { apiFetch } = await import("../lib/api.js");
		apiFetchMock = apiFetch as any;
	});

	it("should render loading state", () => {
		apiFetchMock.mockImplementation(() => new Promise(() => {}));

		renderWithQueryClient(
			<MemoryRouter>
				<Apps />
			</MemoryRouter>
		);

		const spinner = screen.getByRole("status", { name: "Loading" });
		expect(spinner).toBeInTheDocument();
	});

	it("should render apps list", async () => {
		apiFetchMock.mockResolvedValue(mockApps);

		renderWithQueryClient(
			<MemoryRouter>
				<Apps />
			</MemoryRouter>
		);

		await waitFor(() => {
			expect(screen.getByText("my-app")).toBeInTheDocument();
			expect(screen.getByText("another-app")).toBeInTheDocument();
		});

		expect(screen.getByText("running")).toBeInTheDocument();
		expect(screen.getByText("stopped")).toBeInTheDocument();
		expect(screen.getByText("my-app.example.com")).toBeInTheDocument();
	});

	it("should render empty state when no apps", async () => {
		apiFetchMock.mockResolvedValue([]);

		renderWithQueryClient(
			<MemoryRouter>
				<Apps />
			</MemoryRouter>
		);

		await waitFor(() => {
			expect(screen.getByText("No apps found")).toBeInTheDocument();
			expect(screen.getByText("Create your first app")).toBeInTheDocument();
		});
	});

	it("should render error state", async () => {
		apiFetchMock.mockRejectedValue(new Error("Failed to load"));

		renderWithQueryClient(
			<MemoryRouter>
				<Apps />
			</MemoryRouter>
		);

		await waitFor(() => {
			expect(screen.getByText("Failed to load")).toBeInTheDocument();
		});
	});

	it("should open create app dialog when button is clicked", async () => {
		apiFetchMock.mockResolvedValue([]);

		renderWithQueryClient(
			<MemoryRouter>
				<Apps />
			</MemoryRouter>
		);

		await waitFor(() => {
			expect(screen.getByText("Create App")).toBeInTheDocument();
		});

		const createButton = screen.getAllByText("Create App")[0];
		await userEvent.click(createButton);

		await waitFor(() => {
			expect(screen.getByText("Create New App")).toBeInTheDocument();
		});
	});

	it("should hide create app button for viewer role", async () => {
		mockAuthState.role = "viewer";
		mockAuthState.canModify = false;
		mockAuthState.canCreateApp = false;

		apiFetchMock.mockResolvedValue(mockApps);

		renderWithQueryClient(
			<MemoryRouter>
				<Apps />
			</MemoryRouter>
		);

		await waitFor(() => {
			expect(screen.getByText("my-app")).toBeInTheDocument();
		});

		expect(screen.queryByText("Create App")).not.toBeInTheDocument();
	});

	it("should display app names as links", async () => {
		apiFetchMock.mockResolvedValue(mockApps);

		renderWithQueryClient(
			<MemoryRouter>
				<Apps />
			</MemoryRouter>
		);

		await waitFor(() => {
			const appLink = screen.getByRole("link", { name: "my-app" });
			expect(appLink).toBeInTheDocument();
			expect(appLink).toHaveAttribute("href", "/apps/my-app");
		});
	});

	it("should show domains list for apps with domains", async () => {
		apiFetchMock.mockResolvedValue(mockApps);

		renderWithQueryClient(
			<MemoryRouter>
				<Apps />
			</MemoryRouter>
		);

		await waitFor(() => {
			expect(screen.getByText("my-app.example.com")).toBeInTheDocument();
		});
	});

	it("should show dash for apps without domains", async () => {
		apiFetchMock.mockResolvedValue(mockApps);

		renderWithQueryClient(
			<MemoryRouter>
				<Apps />
			</MemoryRouter>
		);

		await waitFor(() => {
			const dashes = screen.getAllByText("-");
			expect(dashes.length).toBeGreaterThan(0);
		});
	});

	it("should format last deploy time", async () => {
		apiFetchMock.mockResolvedValue(mockApps);

		renderWithQueryClient(
			<MemoryRouter>
				<Apps />
			</MemoryRouter>
		);

		const formatted = new Date("2024-01-15T10:30:00Z").toLocaleString(undefined, {
			dateStyle: "medium",
			timeStyle: "short",
		});
		await waitFor(() => {
			expect(screen.getByText(formatted)).toBeInTheDocument();
		});
	});
});
