import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AppDetail as AppDetailData } from "../lib/schemas.js";
import { AppDetail } from "./AppDetail";

const createTestQueryClient = () =>
	new QueryClient({
		defaultOptions: {
			queries: {
				retry: false,
			},
		},
	});

const renderWithQueryClient = (ui: React.ReactElement) => {
	const queryClient = createTestQueryClient();
	return render(<QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>);
};

vi.mock("../lib/api.js", () => ({
	apiFetch: vi.fn(),
}));

vi.mock("../lib/logger.js", () => ({
	logger: {
		error: vi.fn(),
	},
}));

const mockToastContext = {
	addToast: vi.fn(),
};

vi.mock("../components/ToastProvider", () => ({
	useToast: () => mockToastContext,
}));

vi.mock("../contexts/auth-context.js", () => ({
	useAuth: () => ({
		role: "admin",
		loading: false,
		canModify: true,
		canModifyApp: () => true,
		canDeleteApp: () => true,
	}),
}));

const mockAppDetail: AppDetailData = {
	name: "test-app",
	status: "running",
	gitRemote: "dokku@test-app.example.com",
	domains: ["test-app.example.com"],
	processes: { web: 1, worker: 2 },
	canScale: true,
};

describe("AppDetail", () => {
	let apiFetchMock: ReturnType<typeof vi.fn>;

	beforeEach(async () => {
		vi.clearAllMocks();
		const { apiFetch } = await import("../lib/api.js");
		apiFetchMock = apiFetch as any;
	});

	it("should render loading state", () => {
		apiFetchMock.mockImplementation(() => new Promise(() => {}));

		renderWithQueryClient(
			<MemoryRouter initialEntries={["/apps/test-app"]}>
				<Routes>
					<Route path="/apps/:name" element={<AppDetail />} />
				</Routes>
			</MemoryRouter>
		);

		const spinner = screen.getByRole("status", { name: "Loading" });
		expect(spinner).toBeInTheDocument();
	});

	it("should render app detail", async () => {
		apiFetchMock.mockResolvedValue(mockAppDetail);

		renderWithQueryClient(
			<MemoryRouter initialEntries={["/apps/test-app"]}>
				<Routes>
					<Route path="/apps/:name" element={<AppDetail />} />
				</Routes>
			</MemoryRouter>
		);

		await waitFor(() => {
			expect(screen.getByRole("heading", { name: "test-app" })).toBeInTheDocument();
			const runningBadges = screen.getAllByText("running");
			expect(runningBadges.length).toBeGreaterThan(0);
		});
	});

	it("should render error state", async () => {
		apiFetchMock.mockRejectedValue(new Error("App not found"));

		renderWithQueryClient(
			<MemoryRouter initialEntries={["/apps/test-app"]}>
				<Routes>
					<Route path="/apps/:name" element={<AppDetail />} />
				</Routes>
			</MemoryRouter>
		);

		await waitFor(() => {
			expect(screen.getByText("App not found")).toBeInTheDocument();
		});
	});

	it("should display tabs for navigation", async () => {
		apiFetchMock.mockResolvedValue(mockAppDetail);

		renderWithQueryClient(
			<MemoryRouter initialEntries={["/apps/test-app"]}>
				<Routes>
					<Route path="/apps/:name" element={<AppDetail />} />
				</Routes>
			</MemoryRouter>
		);

		await waitFor(() => {
			const overviewTabs = screen.getAllByText("Overview");
			expect(overviewTabs.length).toBeGreaterThan(0);
			expect(screen.getByText("Config")).toBeInTheDocument();
			expect(screen.getByRole("button", { name: "Domains" })).toBeInTheDocument();
			expect(screen.getByText("Logs")).toBeInTheDocument();
			expect(screen.getByText("SSL")).toBeInTheDocument();
		});
	});

	it("should show stop button for running apps", async () => {
		apiFetchMock.mockResolvedValue(mockAppDetail);

		renderWithQueryClient(
			<MemoryRouter initialEntries={["/apps/test-app"]}>
				<Routes>
					<Route path="/apps/:name" element={<AppDetail />} />
				</Routes>
			</MemoryRouter>
		);

		await waitFor(() => {
			expect(screen.getByText("Stop")).toBeInTheDocument();
			expect(screen.queryByText("Start")).not.toBeInTheDocument();
		});
	});

	it("should show start button for stopped apps", async () => {
		const stoppedApp = { ...mockAppDetail, status: "stopped" as const };
		apiFetchMock.mockResolvedValue(stoppedApp);

		renderWithQueryClient(
			<MemoryRouter initialEntries={["/apps/test-app"]}>
				<Routes>
					<Route path="/apps/:name" element={<AppDetail />} />
				</Routes>
			</MemoryRouter>
		);

		await waitFor(() => {
			expect(screen.getByText("Start")).toBeInTheDocument();
			expect(screen.queryByText("Stop")).not.toBeInTheDocument();
		});
	});

	it("should open confirm dialog when restart is clicked", async () => {
		const user = userEvent.setup();
		apiFetchMock.mockResolvedValue(mockAppDetail);

		renderWithQueryClient(
			<MemoryRouter initialEntries={["/apps/test-app"]}>
				<Routes>
					<Route path="/apps/:name" element={<AppDetail />} />
				</Routes>
			</MemoryRouter>
		);

		await waitFor(() => {
			expect(screen.getByText("Restart")).toBeInTheDocument();
		});

		await user.click(screen.getByText("Restart"));

		await waitFor(() => {
			const confirmHeading = screen.getByText("Confirm Action");
			expect(confirmHeading).toBeInTheDocument();
			expect(confirmHeading.closest(".bg-card")).toHaveTextContent(
				"Are you sure you want to restart test-app?"
			);
		});
	});

	it("should display processes with scale controls", async () => {
		apiFetchMock.mockResolvedValue(mockAppDetail);

		renderWithQueryClient(
			<MemoryRouter initialEntries={["/apps/test-app"]}>
				<Routes>
					<Route path="/apps/:name" element={<AppDetail />} />
				</Routes>
			</MemoryRouter>
		);

		await waitFor(() => {
			expect(screen.getByText(/processes/i)).toBeInTheDocument();
			expect(screen.getByText("web")).toBeInTheDocument();
			expect(screen.getByText("worker")).toBeInTheDocument();
		});
	});

	it("should hide scale controls when app cannot be scaled", async () => {
		apiFetchMock.mockResolvedValue({ ...mockAppDetail, canScale: false });

		renderWithQueryClient(
			<MemoryRouter initialEntries={["/apps/test-app"]}>
				<Routes>
					<Route path="/apps/:name" element={<AppDetail />} />
				</Routes>
			</MemoryRouter>
		);

		await waitFor(() => {
			expect(screen.getByText(/processes/i)).toBeInTheDocument();
		});

		expect(screen.queryByText("Apply Scaling")).not.toBeInTheDocument();
	});

	it("should show danger zone with delete button", async () => {
		apiFetchMock.mockResolvedValue(mockAppDetail);

		renderWithQueryClient(
			<MemoryRouter initialEntries={["/apps/test-app"]}>
				<Routes>
					<Route path="/apps/:name" element={<AppDetail />} />
				</Routes>
			</MemoryRouter>
		);

		await waitFor(() => {
			expect(screen.getByRole("heading", { name: "Delete app" })).toBeInTheDocument();
			expect(screen.getByRole("button", { name: "Delete App" })).toBeInTheDocument();
		});
	});

	it("should open delete dialog when delete button is clicked", async () => {
		const user = userEvent.setup();
		apiFetchMock.mockResolvedValue(mockAppDetail);

		renderWithQueryClient(
			<MemoryRouter initialEntries={["/apps/test-app"]}>
				<Routes>
					<Route path="/apps/:name" element={<AppDetail />} />
				</Routes>
			</MemoryRouter>
		);

		await waitFor(() => {
			expect(screen.getByRole("button", { name: "Delete App" })).toBeInTheDocument();
		});

		const deleteButton = screen.getByRole("button", { name: "Delete App" });
		await user.click(deleteButton);

		await waitFor(() => {
			const dialog = screen.getByRole("dialog", { name: "Delete App" });
			expect(dialog).toHaveAttribute("data-state", "open");
		});
	});

	it("should switch between tabs", async () => {
		const user = userEvent.setup();
		apiFetchMock.mockResolvedValue(mockAppDetail);

		renderWithQueryClient(
			<MemoryRouter initialEntries={["/apps/test-app"]}>
				<Routes>
					<Route path="/apps/:name" element={<AppDetail />} />
				</Routes>
			</MemoryRouter>
		);

		await waitFor(() => {
			const overviewTabs = screen.getAllByText("Overview");
			expect(overviewTabs.length).toBeGreaterThan(0);
		});

		await user.click(screen.getByText("Config"));

		await waitFor(() => {
			expect(screen.getByText("Environment Variables")).toBeInTheDocument();
		});
	});

	it("should display git remote information", async () => {
		apiFetchMock.mockResolvedValue(mockAppDetail);

		renderWithQueryClient(
			<MemoryRouter initialEntries={["/apps/test-app"]}>
				<Routes>
					<Route path="/apps/:name" element={<AppDetail />} />
				</Routes>
			</MemoryRouter>
		);

		await waitFor(() => {
			expect(screen.getAllByText(/git remote/i)).toHaveLength(2);
			expect(screen.getByText("dokku@test-app.example.com")).toBeInTheDocument();
		});
	});

	it("should display domains", async () => {
		apiFetchMock.mockResolvedValue(mockAppDetail);

		renderWithQueryClient(
			<MemoryRouter initialEntries={["/apps/test-app"]}>
				<Routes>
					<Route path="/apps/:name" element={<AppDetail />} />
				</Routes>
			</MemoryRouter>
		);

		await waitFor(() => {
			expect(screen.getByText("test-app.example.com")).toBeInTheDocument();
		});
	});

	describe("with submitting states", () => {
		function mockPendingStream(): { resolve: () => void } {
			let resolveStream: (() => void) | undefined;
			const mockStream = new ReadableStream({
				start(controller) {
					const progress = `data: ${JSON.stringify({ type: "progress", message: "Connecting..." })}\n\n`;
					controller.enqueue(new TextEncoder().encode(progress));
					resolveStream = () => {
						const result = `data: ${JSON.stringify({ type: "result", command: "", exitCode: 0, stdout: "", stderr: "" })}\n\n`;
						controller.enqueue(new TextEncoder().encode(result));
						controller.close();
					};
				},
			});
			vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
				new Response(mockStream, {
					status: 200,
					headers: { "Content-Type": "text/event-stream" },
				})
			);
			return { resolve: () => resolveStream?.() };
		}

		afterEach(() => {
			vi.restoreAllMocks();
		});

		it("should disable confirm button during restart action", async () => {
			const user = userEvent.setup();
			let resolveStream: (() => void) | undefined;

			const mockStream = new ReadableStream({
				start(controller) {
					const progress = `data: ${JSON.stringify({ type: "progress", message: "Connecting to SSH..." })}\n\n`;
					controller.enqueue(new TextEncoder().encode(progress));
					resolveStream = () => {
						const result = `data: ${JSON.stringify({ type: "result", command: "dokku ps:restart test-app", exitCode: 0, stdout: "", stderr: "" })}\n\n`;
						controller.enqueue(new TextEncoder().encode(result));
						controller.close();
					};
				},
			});

			vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
				new Response(mockStream, {
					status: 200,
					headers: { "Content-Type": "text/event-stream" },
				})
			);

			apiFetchMock.mockResolvedValue(mockAppDetail);

			renderWithQueryClient(
				<MemoryRouter initialEntries={["/apps/test-app"]}>
					<Routes>
						<Route path="/apps/:name" element={<AppDetail />} />
					</Routes>
				</MemoryRouter>
			);

			await waitFor(() => {
				expect(screen.getByText("Restart")).toBeInTheDocument();
			});

			await user.click(screen.getByText("Restart"));
			const confirmButton = screen.getByRole("button", { name: "Restart App" });
			await user.click(confirmButton);

			await waitFor(() => {
				expect(confirmButton).toBeDisabled();
			});

			await act(async () => {
				resolveStream?.();
				await Promise.resolve();
			});

			vi.restoreAllMocks();
		});

		it("should disable scale form during scale operation", async () => {
			const user = userEvent.setup();
			let resolveStream: (() => void) | undefined;

			const mockStream = new ReadableStream({
				start(controller) {
					const progress = `data: ${JSON.stringify({ type: "progress", message: "Scaling..." })}\n\n`;
					controller.enqueue(new TextEncoder().encode(progress));
					resolveStream = () => {
						const result = `data: ${JSON.stringify({ type: "result", command: "dokku ps:scale test-app web=2", exitCode: 0, stdout: "", stderr: "" })}\n\n`;
						controller.enqueue(new TextEncoder().encode(result));
						controller.close();
					};
				},
			});

			vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
				new Response(mockStream, {
					status: 200,
					headers: { "Content-Type": "text/event-stream" },
				})
			);

			apiFetchMock.mockResolvedValue(mockAppDetail);

			renderWithQueryClient(
				<MemoryRouter initialEntries={["/apps/test-app"]}>
					<Routes>
						<Route path="/apps/:name" element={<AppDetail />} />
					</Routes>
				</MemoryRouter>
			);

			await waitFor(() => {
				expect(screen.getByText(/processes/i)).toBeInTheDocument();
			});

			const countInputs = screen.getAllByRole("spinbutton");
			await user.clear(countInputs[0]);
			await user.type(countInputs[0], "2");
			await user.click(screen.getByText("Apply Scaling"));
			const scaleDialog = await screen.findByRole("dialog", { name: "Confirm Scale" });
			const confirmButton = within(scaleDialog).getByRole("button", { name: "Scale App" });
			await user.click(confirmButton);

			await waitFor(() => {
				expect(confirmButton).toBeDisabled();
			});

			await act(async () => {
				resolveStream?.();
				await Promise.resolve();
			});
		});

		it("should disable config var set button during submission", async () => {
			const user = userEvent.setup();
			apiFetchMock.mockResolvedValue(mockAppDetail);

			const { resolve } = mockPendingStream();

			renderWithQueryClient(
				<MemoryRouter initialEntries={["/apps/test-app"]}>
					<Routes>
						<Route path="/apps/:name" element={<AppDetail />} />
					</Routes>
				</MemoryRouter>
			);

			await waitFor(() => {
				expect(screen.getByText("Config")).toBeInTheDocument();
			});

			await user.click(screen.getByText("Config"));

			await waitFor(() => {
				expect(screen.getByText("Environment Variables")).toBeInTheDocument();
			});

			const keyInput = screen.getByPlaceholderText("Key");
			const valueInput = screen.getByPlaceholderText("Value");

			await user.type(keyInput, "TEST_KEY");
			await user.type(valueInput, "test-value");

			const setButton = screen.getByText("Set").closest("button");
			await user.click(setButton!);

			await waitFor(() => {
				expect(setButton).toBeDisabled();
			});

			// Cleanup: resolve pending stream
			await act(async () => {
				resolve();
				await Promise.resolve();
			});
		});

		it("should disable add domain button during submission", async () => {
			const user = userEvent.setup();
			apiFetchMock.mockResolvedValue(mockAppDetail);

			const { resolve } = mockPendingStream();

			renderWithQueryClient(
				<MemoryRouter initialEntries={["/apps/test-app"]}>
					<Routes>
						<Route path="/apps/:name" element={<AppDetail />} />
					</Routes>
				</MemoryRouter>
			);

			await waitFor(() => {
				expect(screen.getByRole("button", { name: "Domains" })).toBeInTheDocument();
			});

			await user.click(screen.getByRole("button", { name: "Domains" }));

			await waitFor(() => {
				expect(screen.getByPlaceholderText("example.com")).toBeInTheDocument();
			});

			const domainInput = screen.getByPlaceholderText("example.com");
			await user.type(domainInput, "test.example.com");

			const addButton = screen.getByText("Add").closest("button");
			await user.click(addButton!);

			await waitFor(() => {
				expect(addButton).toBeDisabled();
			});

			// Cleanup: resolve pending stream
			await act(async () => {
				resolve();
				await Promise.resolve();
			});
		});
	});
});
