import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { z } from "zod";
import { apiFetch } from "../lib/api.js";
import { queryClient } from "../lib/query-client.js";
import { queryKeys } from "../lib/query-keys.js";
import { UserSchema, type User, type UserRole } from "../lib/schemas.js";
import { PermissionsEditor } from "@/components/PermissionsEditor.js";
import { useAuth } from "@/contexts/auth-context.js";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";

const UsersArraySchema = z.array(UserSchema);

const ROLES: UserRole[] = ["admin", "operator", "viewer"];

const getRoleBadge = (role: UserRole) => {
	const colors: Record<UserRole, string> = {
		admin: "bg-tertiary/10 text-tertiary",
		operator: "bg-muted text-muted-foreground",
		viewer: "bg-muted text-muted-foreground",
	};
	return (
		<span className={`px-2 py-1 rounded-full text-xs font-medium capitalize ${colors[role]}`}>
			{role}
		</span>
	);
};

export function Users() {
	const { role, canAccess, canAccessSome } = useAuth();
	const {
		data: users,
		isLoading,
		error,
	} = useQuery({
		queryKey: queryKeys.users,
		queryFn: () => apiFetch("/users", UsersArraySchema),
	});

	// Create form state
	const [newUsername, setNewUsername] = useState("");
	const [newEmail, setNewEmail] = useState("");
	const [newPassword, setNewPassword] = useState("");
	const [newRole, setNewRole] = useState<UserRole>("viewer");
	const [createError, setCreateError] = useState("");

	// Edit state
	const [editId, setEditId] = useState<number | null>(null);
	const [editRole, setEditRole] = useState<UserRole>("viewer");
	const [editEmail, setEditEmail] = useState("");
	const [editPassword, setEditPassword] = useState("");
	const [editError, setEditError] = useState("");
	const [permissionsUser, setPermissionsUser] = useState<User | null>(null);

	const createUserMutation = useMutation({
		mutationFn: async (userData: {
			username: string;
			email?: string;
			password: string;
			role: UserRole;
		}) => {
			return apiFetch("/users", UserSchema, {
				method: "POST",
				body: JSON.stringify(userData),
			});
		},
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: queryKeys.users });
			setNewUsername("");
			setNewEmail("");
			setNewPassword("");
			setNewRole("viewer");
			setCreateError("");
		},
		onError: (err: Error) => {
			setCreateError(err.message || "Failed to create user");
		},
	});

	const updateUserMutation = useMutation({
		mutationFn: async ({
			id,
			data,
		}: {
			id: number;
			data: { role?: UserRole; password?: string; email?: string };
		}) => {
			return apiFetch(`/users/${id}`, UserSchema, {
				method: "PUT",
				body: JSON.stringify(data),
			});
		},
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: queryKeys.users });
			setEditId(null);
			setEditPassword("");
			setEditError("");
		},
		onError: (err: Error) => {
			setEditError(err.message || "Failed to update user");
		},
	});

	const deleteUserMutation = useMutation({
		mutationFn: async (id: number) => {
			return apiFetch(`/users/${id}`, z.object({ success: z.literal(true) }), {
				method: "DELETE",
			});
		},
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: queryKeys.users });
		},
	});

	const handleCreate = async (e: React.FormEvent) => {
		e.preventDefault();
		setCreateError("");
		createUserMutation.mutate({
			username: newUsername,
			email: newEmail || undefined,
			password: newPassword,
			role: newRole,
		});
	};

	const handleEditSave = async (id: number) => {
		setEditError("");
		const body: { role?: UserRole; password?: string; email?: string } =
			role === "admin" ? { role: editRole } : {};
		if (editEmail.trim()) body.email = editEmail.trim();
		if (!editEmail.trim() && editId !== null) body.email = "";
		if (editPassword) body.password = editPassword;
		updateUserMutation.mutate({ id, data: body });
	};

	const handleDelete = async (id: number, username: string) => {
		if (!confirm(`Delete user "${username}"?`)) return;
		deleteUserMutation.mutate(id);
	};

	const startEdit = (user: User) => {
		setEditId(user.id);
		setEditRole(user.role);
		setEditEmail(user.email ?? "");
		setEditPassword("");
		setEditError("");
	};

	const userList = users ?? [];
	const errorMessage = error?.message || "";

	return (
		<div>
			<h1 className="text-2xl font-bold mb-6">User Management</h1>

			{/* Create user form */}
			{canAccessSome("users", "create") && (
				<div className="bg-card rounded-lg border border-border p-6 mb-6">
					<h2 className="text-lg font-semibold mb-4">Add User</h2>
					<form onSubmit={handleCreate} className="flex flex-col gap-3">
						<div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
							<div>
								<label htmlFor="new-username" className="block text-sm font-medium mb-1">
									Username
								</label>
								<Input
									id="new-username"
									type="text"
									value={newUsername}
									onChange={(e) => setNewUsername(e.target.value)}
									className="w-full"
									required
									autoComplete="off"
								/>
							</div>
							<div>
								<label htmlFor="new-email" className="block text-sm font-medium mb-1">
									Email
								</label>
								<Input
									id="new-email"
									type="email"
									value={newEmail}
									onChange={(e) => setNewEmail(e.target.value)}
									className="w-full"
									autoComplete="email"
									placeholder="you@example.com"
								/>
							</div>
							<div>
								<label htmlFor="new-password" className="block text-sm font-medium mb-1">
									Password
								</label>
								<Input
									id="new-password"
									type="password"
									value={newPassword}
									onChange={(e) => setNewPassword(e.target.value)}
									className="w-full"
									required
									autoComplete="new-password"
								/>
							</div>
							<div>
								<label htmlFor="new-role" className="block text-sm font-medium mb-1">
									Role
								</label>
								<NativeSelect
									id="new-role"
									value={newRole}
									onChange={(e) => setNewRole(e.target.value as UserRole)}
									className="w-full"
								>
									{ROLES.filter((r) => role === "admin" || r !== "admin").map((r) => (
										<option key={r} value={r}>
											{r}
										</option>
									))}
								</NativeSelect>
							</div>
						</div>
						{createError && <p className="text-destructive text-sm">{createError}</p>}
						<div>
							<Button type="submit" disabled={!canAccess("users", "create", newUsername)}>
								Add User
							</Button>
						</div>
					</form>
				</div>
			)}

			{/* Users list */}
			<div className="bg-card rounded-lg border border-border overflow-hidden">
				<h2 className="text-lg font-semibold p-6 pb-0">Users</h2>
				{errorMessage && <p className="text-destructive text-sm px-6 py-2">{errorMessage}</p>}
				{isLoading ? (
					<p className="p-6 text-muted-foreground">Loading…</p>
				) : (
					<div className="overflow-x-auto">
						<table className="min-w-full text-sm mt-4">
							<thead className="bg-muted/50 text-left">
								<tr>
									<th className="px-6 py-3 font-medium text-muted-foreground">Username</th>
									<th className="px-6 py-3 font-medium text-muted-foreground">Email</th>
									<th className="px-6 py-3 font-medium text-muted-foreground">Role</th>
									<th className="px-6 py-3 font-medium text-muted-foreground hidden sm:table-cell">
										Created
									</th>
									<th className="px-6 py-3 font-medium text-muted-foreground">Actions</th>
								</tr>
							</thead>
							<tbody className="divide-y divide-border">
								{userList.map((user) => (
									<tr key={user.id}>
										<td className="px-6 py-3 font-medium">{user.username}</td>
										<td className="px-6 py-3 whitespace-nowrap">
											{editId === user.id ? (
												<Input
													type="email"
													value={editEmail}
													onChange={(e) => setEditEmail(e.target.value)}
													className="w-56 max-w-full"
													placeholder="you@example.com"
													autoComplete="email"
												/>
											) : (
												(user.email ?? <span className="text-muted-foreground/60">—</span>)
											)}
										</td>
										<td className="px-6 py-3 whitespace-nowrap">
											{editId === user.id && role === "admin" ? (
												<NativeSelect
													value={editRole}
													onChange={(e) => setEditRole(e.target.value as UserRole)}
													className="w-auto"
												>
													{ROLES.map((r) => (
														<option key={r} value={r}>
															{r}
														</option>
													))}
												</NativeSelect>
											) : (
												getRoleBadge(user.role)
											)}
										</td>
										<td className="px-6 py-3 text-muted-foreground whitespace-nowrap hidden sm:table-cell">
											{new Date(user.createdAt).toLocaleDateString()}
										</td>
										<td className="px-6 py-3 whitespace-nowrap">
											{editId === user.id ? (
												<div className="flex items-center gap-2 flex-wrap">
													<Input
														type="password"
														placeholder="New password (optional)"
														aria-label={`New password for ${user.username}`}
														value={editPassword}
														onChange={(e) => setEditPassword(e.target.value)}
														className="w-40"
														autoComplete="new-password"
													/>
													{editError && (
														<span className="text-destructive text-xs">{editError}</span>
													)}
													<Button
														type="button"
														onClick={() => handleEditSave(user.id)}
														variant="ghost"
														size="sm"
													>
														Save
													</Button>
													<Button
														type="button"
														onClick={() => setEditId(null)}
														variant="ghost"
														size="sm"
													>
														Cancel
													</Button>
												</div>
											) : (
												<div className="flex items-center gap-2">
													<Button
														type="button"
														onClick={() => startEdit(user)}
														disabled={
															!canAccess("users", "update", user.username) ||
															(role !== "admin" && user.role === "admin")
														}
														variant="ghost"
														size="sm"
													>
														Edit
													</Button>
													{role === "admin" && user.role !== "admin" && (
														<Button
															type="button"
															onClick={() => setPermissionsUser(user)}
															variant="ghost"
															size="sm"
														>
															Permissions
														</Button>
													)}
													<Button
														type="button"
														onClick={() => handleDelete(user.id, user.username)}
														disabled={
															!canAccess("users", "delete", user.username) ||
															(role !== "admin" && user.role === "admin")
														}
														variant="ghost"
														size="sm"
														className="text-destructive hover:text-destructive"
													>
														Delete
													</Button>
												</div>
											)}
										</td>
									</tr>
								))}
								{userList.length === 0 && (
									<tr>
										<td colSpan={5} className="px-6 py-4 text-center text-muted-foreground/60">
											No users yet
										</td>
									</tr>
								)}
							</tbody>
						</table>
						{permissionsUser && (
							<PermissionsEditor user={permissionsUser} onClose={() => setPermissionsUser(null)} />
						)}
					</div>
				)}
			</div>
		</div>
	);
}
