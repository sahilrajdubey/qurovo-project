"use client";

import {
  AlertCircle,
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Database,
  Loader2,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { SafeUser } from "@/lib/users";

interface DashboardClientProps {
  currentUser: SafeUser;
  initialUsers: SafeUser[];
}

function formatDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return isoDate;
  }
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export default function DashboardClient({
  currentUser,
  initialUsers,
}: DashboardClientProps) {
  const router = useRouter();
  const [users, setUsers] = useState<SafeUser[]>(initialUsers);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [confirmDeleteUser, setConfirmDeleteUser] = useState<SafeUser | null>(null);
  const [deletingUserId, setDeletingUserId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  useEffect(() => {
    if (!confirmDeleteUser) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !deletingUserId) {
        setConfirmDeleteUser(null);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    function renderUserAction(user: SafeUser) {
    const isCurrent = user.id === currentUser.id;
    if (isCurrent) {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[12px] font-medium text-[#64748b]">
          <ShieldCheck className="w-3.5 h-3.5 text-[#5b2ee5]" />
          <span>Active account</span>
        </span>
      );
    }

    const isDeleting = deletingUserId === user.id;
    return (
      <button
        type="button"
        disabled={Boolean(deletingUserId) || isLoggingOut}
        onClick={() => setConfirmDeleteUser(user)}
        className="h-8 px-3 rounded-lg border border-red-200 bg-red-50/70 hover:bg-red-100 text-[12.5px] font-semibold text-red-700 inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {isDeleting ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : (
          <Trash2 className="w-3.5 h-3.5" />
        )}
        <span>Delete</span>
      </button>
    );
  }

  return () => window.removeEventListener("keydown", onKeyDown);
  }, [confirmDeleteUser, deletingUserId]);

  async function handleLogout() {
    if (isLoggingOut || deletingUserId) return;
    setIsLoggingOut(true);
    setFeedback(null);

    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) {
        setFeedback({
          type: "error",
          message: "Unable to sign out right now. Please try again.",
        });
        setIsLoggingOut(false);
        return;
      }
      router.push("/?notice=signed-out");
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        message: "Network error while signing out. Please try again.",
      });
      setIsLoggingOut(false);
    }
  }

  async function handleRefreshUsers() {
    if (isRefreshing || deletingUserId || isLoggingOut) return;
    setIsRefreshing(true);
    setFeedback(null);

    try {
      const response = await fetch("/api/users", { cache: "no-store" });
      if (response.status === 401) {
        router.push("/");
        router.refresh();
        return;
      }
      const data = (await response.json().catch(() => null)) as {
        users?: SafeUser[];
        error?: string;
      } | null;

      if (!response.ok || !data?.users) {
        setFeedback({
          type: "error",
          message: data?.error ?? "Failed to refresh registered users.",
        });
        setIsRefreshing(false);
        return;
      }

      setUsers(data.users);
      setIsRefreshing(false);
    } catch {
      setFeedback({
        type: "error",
        message: "Network error while refreshing user records.",
      });
      setIsRefreshing(false);
    }
  }

  async function handleConfirmDelete() {
    if (!confirmDeleteUser || deletingUserId) return;
    const target = confirmDeleteUser;
    if (target.id === currentUser.id) {
      setConfirmDeleteUser(null);
      setFeedback({
        type: "error",
        message: "You cannot delete the account you are currently logged in with.",
      });
      return;
    }

    setDeletingUserId(target.id);
    setFeedback(null);

    try {
      const response = await fetch(`/api/users/${encodeURIComponent(target.id)}`, {
        method: "DELETE",
      });
      const data = (await response.json().catch(() => null)) as {
        deleted?: boolean;
        error?: string;
      } | null;

      if (response.status === 401) {
        router.push("/");
        router.refresh();
        return;
      }

      if (!response.ok) {
        if (response.status === 404) {
          setUsers((prev) => prev.filter((item) => item.id !== target.id));
        }
        setFeedback({
          type: "error",
          message: data?.error ?? "Unable to delete the selected user.",
        });
        setConfirmDeleteUser(null);
        setDeletingUserId(null);
        return;
      }

      setUsers((prev) => prev.filter((item) => item.id !== target.id));
      setFeedback({
        type: "success",
        message: `Removed user ${target.email} from local JSON storage.`,
      });
      setConfirmDeleteUser(null);
      setDeletingUserId(null);
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        message: "Network error while deleting user. Please try again.",
      });
      setDeletingUserId(null);
    }
  }

  function renderUserAction(user: SafeUser) {
    const isCurrent = user.id === currentUser.id;
    if (isCurrent) {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[12px] font-medium text-[#64748b]">
          <ShieldCheck className="w-3.5 h-3.5 text-[#5b2ee5]" />
          <span>Active account</span>
        </span>
      );
    }

    const isDeleting = deletingUserId === user.id;
    return (
      <button
        type="button"
        disabled={Boolean(deletingUserId) || isLoggingOut}
        onClick={() => setConfirmDeleteUser(user)}
        className="h-8 px-3 rounded-lg border border-red-200 bg-red-50/70 hover:bg-red-100 text-[12.5px] font-semibold text-red-700 inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {isDeleting ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : (
          <Trash2 className="w-3.5 h-3.5" />
        )}
        <span>Delete</span>
      </button>
    );
  }

  return (
    <div className="min-h-screen w-full bg-[#152238] text-slate-900 flex flex-col">
      {/* Top Navigation Bar */}
      <header className="border-b border-white/10 bg-[#0e192d]/90 backdrop-blur-sm">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="text-[22px] font-bold tracking-tight text-white">ABC</span>
            <span className="h-5 w-[3px] rounded-full bg-[#6d3df5]" aria-hidden="true" />
            <span className="text-[13.5px] font-medium text-slate-300 truncate">
              Healthcare AI Workspace
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 rounded-full bg-white/8 border border-white/10 px-3.5 py-1.5 text-[12.5px] text-slate-200">
              <ShieldCheck className="w-4 h-4 text-[#8b6dff]" />
              <span className="truncate max-w-[220px]">{currentUser.email}</span>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              disabled={isLoggingOut || Boolean(deletingUserId)}
              className="h-9 px-3.5 rounded-lg bg-white/10 hover:bg-white/16 border border-white/15 text-[13px] font-semibold text-white inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isLoggingOut ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Signing out...</span>
                </>
              ) : (
                <>
                  <LogOut className="w-4 h-4" />
                  <span>Logout</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-7 sm:px-6 sm:py-9 lg:px-8 space-y-6">
        {/* Session Summary Cards */}
        <section
          aria-label="Account summary"
          className="grid grid-cols-1 md:grid-cols-3 gap-4"
        >
          <div className="md:col-span-2 rounded-2xl bg-[#fdfdfe] p-6 shadow-xl border border-white/10">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full bg-[#622fe8]/10 px-2.5 py-1 text-[11.5px] font-semibold text-[#5b2ee5]">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Authenticated Session Active</span>
                </div>
                <h1 className="mt-3 text-[22px] sm:text-[25px] font-bold tracking-tight text-[#0f172a]">
                  Welcome back to ABC Healthcare
                </h1>
                <p className="mt-1 text-[13.5px] text-[#64748b]">
                  Signed in as{" "}
                  <span className="font-semibold text-[#0f172a] break-all">
                    {currentUser.email}
                  </span>
                </p>
              </div>
            </div>

            <div className="mt-5 pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-3 text-[12.5px]">
              <div className="rounded-xl bg-[#f8fafc] border border-slate-200/80 px-3.5 py-2.5">
                <div className="text-[#64748b] font-medium">Account ID</div>
                <div className="mt-0.5 font-mono text-[12px] text-[#0f172a] truncate">
                  {currentUser.id}
                </div>
              </div>
              <div className="rounded-xl bg-[#f8fafc] border border-slate-200/80 px-3.5 py-2.5">
                <div className="text-[#64748b] font-medium">Registered On</div>
                <div className="mt-0.5 font-medium text-[#0f172a]">
                  {formatDate(currentUser.createdAt)}
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-[#1d2d4e] to-[#111c33] p-6 shadow-xl border border-white/10 text-white flex flex-col justify-between">
            <div>
              <div className="w-10 h-10 rounded-xl bg-[#6d3df5]/25 border border-[#7252ff]/40 flex items-center justify-center text-[#9d87ff]">
                <Database className="w-5 h-5" />
              </div>
              <div className="mt-4 text-[13px] font-medium text-slate-300">
                Registered Accounts
              </div>
              <div className="mt-1 text-[34px] font-bold tracking-tight leading-none">
                {users.length}
              </div>
            </div>
            <p className="mt-4 text-[12px] leading-relaxed text-slate-300/90">
              Persisted locally in{" "}
              <code className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[11px] text-white">
                data/users.json
              </code>{" "}
              with bcrypt password hashes.
            </p>
          </div>
        </section>

        {/* Feedback Alert */}
        {feedback && (
          <div
            role={feedback.type === "error" ? "alert" : "status"}
            aria-live="polite"
            className={`flex items-start justify-between gap-3 rounded-xl px-4 py-3 text-[13.5px] shadow-md border ${
              feedback.type === "error"
                ? "bg-red-50 border-red-200 text-red-800"
                : "bg-emerald-50 border-emerald-200 text-emerald-800"
            }`}
          >
            <div className="flex items-start gap-2.5">
              {feedback.type === "error" ? (
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
              ) : (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
              )}
              <span>{feedback.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              aria-label="Dismiss notification"
              className="p-0.5 rounded hover:bg-black/5 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* User Management Table / Cards */}
        <section
          aria-label="Registered users management"
          className="rounded-2xl bg-[#fdfdfe] shadow-xl border border-white/10 overflow-hidden"
        >
          <div className="px-6 py-5 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#622fe8]/10 text-[#5b2ee5] flex items-center justify-center shrink-0">
                <Users className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-[17px] font-bold text-[#0f172a]">
                  User Management
                </h2>
                <p className="text-[12.5px] text-[#64748b]">
                  Review registered accounts or permanently remove an existing user.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleRefreshUsers}
              disabled={isRefreshing || Boolean(deletingUserId) || isLoggingOut}
              className="h-9 px-3.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[13px] font-semibold text-slate-700 inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin" : ""}`}
              />
              <span>{isRefreshing ? "Refreshing..." : "Refresh"}</span>
            </button>
          </div>

          {users.length === 0 ? (
            <div className="px-6 py-12 text-center text-[14px] text-[#64748b]">
              No registered users found.
            </div>
          ) : (
            <>
              {/* Desktop / Tablet Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#f8fafc] border-b border-slate-200/80 text-[11.5px] font-semibold uppercase tracking-wider text-[#64748b]">
                      <th className="py-3.5 px-6">Email Address</th>
                      <th className="py-3.5 px-4">User ID</th>
                      <th className="py-3.5 px-4">Created</th>
                      <th className="py-3.5 px-6 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-[13.5px]">
                    {users.map((user) => {
                      const isCurrent = user.id === currentUser.id;
                      const isDeleting = deletingUserId === user.id;

                      function renderUserAction(user: SafeUser) {
    const isCurrent = user.id === currentUser.id;
    if (isCurrent) {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[12px] font-medium text-[#64748b]">
          <ShieldCheck className="w-3.5 h-3.5 text-[#5b2ee5]" />
          <span>Active account</span>
        </span>
      );
    }

    const isDeleting = deletingUserId === user.id;
    return (
      <button
        type="button"
        disabled={Boolean(deletingUserId) || isLoggingOut}
        onClick={() => setConfirmDeleteUser(user)}
        className="h-8 px-3 rounded-lg border border-red-200 bg-red-50/70 hover:bg-red-100 text-[12.5px] font-semibold text-red-700 inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {isDeleting ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : (
          <Trash2 className="w-3.5 h-3.5" />
        )}
        <span>Delete</span>
      </button>
    );
  }

  return (
                        <tr
                          key={user.id}
                          className="hover:bg-slate-50/80 transition-colors"
                        >
                          <td className="py-4 px-6">
                            <div className="flex items-center gap-2.5">
                              <span className="font-semibold text-[#0f172a]">
                                {user.email}
                              </span>
                              {isCurrent && (
                                <span className="inline-flex items-center rounded-full bg-[#622fe8]/10 px-2 py-0.5 text-[11px] font-semibold text-[#5b2ee5]">
                                  You
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-4 px-4 font-mono text-[12px] text-[#64748b]">
                            {user.id}
                          </td>
                          <td className="py-4 px-4 text-[#475569]">
                            {formatDate(user.createdAt)}
                          </td>
                          <td className="py-4 px-6 text-right">
                            {isCurrent ? (
                              <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[12px] font-medium text-[#64748b]">
                                <ShieldCheck className="w-3.5 h-3.5 text-[#5b2ee5]" />
                                <span>Active account</span>
                              </span>
                            ) : (
                              <button
                                type="button"
                                disabled={Boolean(deletingUserId) || isLoggingOut}
                                onClick={() => setConfirmDeleteUser(user)}
                                className="h-8 px-3 rounded-lg border border-red-200 bg-red-50/70 hover:bg-red-100 text-[12.5px] font-semibold text-red-700 inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                              >
                                {isDeleting ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <Trash2 className="w-3.5 h-3.5" />
                                )}
                                <span>Delete</span>
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Card List */}
              <div className="md:hidden divide-y divide-slate-100">
                {users.map((user) => {
                  const isCurrent = user.id === currentUser.id;
                  function renderUserAction(user: SafeUser) {
    const isCurrent = user.id === currentUser.id;
    if (isCurrent) {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[12px] font-medium text-[#64748b]">
          <ShieldCheck className="w-3.5 h-3.5 text-[#5b2ee5]" />
          <span>Active account</span>
        </span>
      );
    }

    const isDeleting = deletingUserId === user.id;
    return (
      <button
        type="button"
        disabled={Boolean(deletingUserId) || isLoggingOut}
        onClick={() => setConfirmDeleteUser(user)}
        className="h-8 px-3 rounded-lg border border-red-200 bg-red-50/70 hover:bg-red-100 text-[12.5px] font-semibold text-red-700 inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {isDeleting ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : (
          <Trash2 className="w-3.5 h-3.5" />
        )}
        <span>Delete</span>
      </button>
    );
  }

  return (
                    <div key={user.id} className="p-4 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-[14px] text-[#0f172a] break-all">
                              {user.email}
                            </span>
                            {isCurrent && (
                              <span className="inline-flex items-center rounded-full bg-[#622fe8]/10 px-2 py-0.5 text-[11px] font-semibold text-[#5b2ee5]">
                                You
                              </span>
                            )}
                          </div>
                          <div className="mt-1 font-mono text-[11px] text-[#64748b] break-all">
                            {user.id}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-3 pt-1">
                        <div className="inline-flex items-center gap-1.5 text-[12px] text-[#475569]">
                          <Calendar className="w-3.5 h-3.5 text-[#64748b]" />
                          <span>{formatDate(user.createdAt)}</span>
                        </div>
                        {isCurrent ? (
                          <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[12px] font-medium text-[#64748b]">
                            <ShieldCheck className="w-3.5 h-3.5 text-[#5b2ee5]" />
                            <span>Active account</span>
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={Boolean(deletingUserId) || isLoggingOut}
                            onClick={() => setConfirmDeleteUser(user)}
                            className="h-8 px-3 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-[12.5px] font-semibold text-red-700 inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </section>
      </main>

      {/* Delete User Confirmation Dialog */}
      {confirmDeleteUser && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-user-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-[2px] p-4"
          onClick={() => {
            if (!deletingUserId) setConfirmDeleteUser(null);
          }}
        >
          <div
            className="w-full max-w-[430px] rounded-2xl bg-white p-6 shadow-2xl border border-slate-200"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-red-50 text-red-600 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3
                    id="delete-user-title"
                    className="text-[17px] font-bold text-[#0f172a]"
                  >
                    Delete Registered User
                  </h3>
                  <p className="text-[12.5px] text-[#64748b]">
                    This action cannot be undone
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={Boolean(deletingUserId)}
                onClick={() => setConfirmDeleteUser(null)}
                aria-label="Cancel user deletion"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer disabled:opacity-50"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 space-y-2.5 text-[13.5px] leading-relaxed text-[#334155]">
              <p>
                Are you sure you want to permanently remove{" "}
                <span className="font-semibold text-[#0f172a] break-all">
                  {confirmDeleteUser.email}
                </span>{" "}
                from{" "}
                <code className="rounded bg-slate-100 px-1.5 py-0.5 text-[12px] font-mono text-slate-800">
                  data/users.json
                </code>
                ?
              </p>
              <p className="text-[#475569]">
                All active sessions for this user will be invalidated and they will no
                longer be able to sign in. Your current session will remain active.
              </p>
            </div>

            <div className="mt-6 flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
              <button
                type="button"
                disabled={Boolean(deletingUserId)}
                onClick={() => setConfirmDeleteUser(null)}
                className="h-[40px] px-4 rounded-lg border border-slate-200 text-[13.5px] font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={Boolean(deletingUserId)}
                onClick={handleConfirmDelete}
                className="h-[40px] px-4 rounded-lg bg-red-600 hover:bg-red-700 text-[13.5px] font-semibold text-white inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-65 disabled:cursor-not-allowed"
              >
                {deletingUserId === confirmDeleteUser.id ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-4 h-4" />
                    <span>Delete User</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
