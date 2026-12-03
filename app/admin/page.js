"use client";

import { useState, useEffect, useCallback, useMemo } from "react";

const STATUS_BADGE = {
  open: "bg-rose-500/15 text-rose-400 border-rose-500/30",
  in_progress: "bg-amber-500/15 text-amber-400 border-amber-500/30",
  fixed: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
};

const STATUS_LABEL = {
  open: "Open",
  in_progress: "In Progress",
  fixed: "Fixed",
};

export default function AdminPage() {
  const [authChecking, setAuthChecking] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [passcode, setPasscode] = useState("");
  const [authError, setAuthError] = useState("");

  const [activeTab, setActiveTab] = useState("reports"); // reports | users

  // Users & Reports
  const [users, setUsers] = useState([]);
  const [userSearch, setUserSearch] = useState("");
  const [reports, setReports] = useState([]);
  const [reportFilter, setReportFilter] = useState("all");
  const [noteDrafts, setNoteDrafts] = useState({});
  const [loadingAdminData, setLoadingAdminData] = useState(false);

  const loadAdminData = useCallback(async () => {
    setLoadingAdminData(true);
    try {
      const [usersRes, reportsRes] = await Promise.all([
        fetch("/api/admin/users"),
        fetch("/api/admin/reports"),
      ]);
      if (usersRes.ok) {
        const uData = await usersRes.json();
        setUsers(uData.users || []);
      }
      if (reportsRes.ok) {
        const rData = await reportsRes.json();
        setReports(rData.reports || []);
      }
    } finally {
      setLoadingAdminData(false);
    }
  }, []);

  useEffect(() => {
    fetch("/api/admin/auth")
      .then((r) => r.json())
      .then((d) => {
        const ok = Boolean(d.authenticated);
        setAuthenticated(ok);
        if (ok) {
          loadAdminData();
        }
      })
      .finally(() => setAuthChecking(false));
  }, [loadAdminData]);

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    setAuthError("");
    const res = await fetch("/api/admin/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ passcode }),
    });
    const data = await res.json();
    if (!res.ok) {
      setAuthError(data.error || "Invalid passcode.");
    } else {
      setAuthenticated(true);
      setPasscode("");
      loadAdminData();
    }
  };

  const handleAdminLogout = async () => {
    await fetch("/api/admin/auth", { method: "DELETE" });
    setAuthenticated(false);
    setUsers([]);
    setReports([]);
  };

  const handleDeleteUser = async (user) => {
    if (!confirm(`Delete user "${user.email}"? They will no longer be able to log in.`)) return;
    const res = await fetch("/api/admin/users", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: user.id }),
    });
    if (res.ok) {
      setUsers((prev) => prev.filter((u) => u.id !== user.id));
    } else {
      alert("Failed to delete user.");
    }
  };

  const handleUpdateReport = async (reportId, status) => {
    const adminNote = noteDrafts[reportId];
    const res = await fetch("/api/admin/reports", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        reportId,
        status,
        ...(adminNote !== undefined ? { adminNote } : {}),
      }),
    });
    if (res.ok) {
      const { report } = await res.json();
      setReports((prev) => prev.map((r) => (r.id === reportId ? report : r)));
    }
  };

  const handleDeleteReport = async (reportId) => {
    if (!confirm("Delete this report permanently?")) return;
    const res = await fetch("/api/admin/reports", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reportId }),
    });
    if (res.ok) {
      setReports((prev) => prev.filter((r) => r.id !== reportId));
    }
  };

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) => u.email?.toLowerCase().includes(q) || u.id?.toLowerCase().includes(q)
    );
  }, [users, userSearch]);

  const filteredReports = useMemo(() => {
    if (reportFilter === "all") return reports;
    return reports.filter((r) => r.status === reportFilter);
  }, [reports, reportFilter]);

  const openCount = reports.filter((r) => r.status === "open").length;
  const inProgressCount = reports.filter((r) => r.status === "in_progress").length;
  const fixedCount = reports.filter((r) => r.status === "fixed").length;

  if (authChecking) {
    return (
      <div className="container mx-auto px-4 py-20 max-w-md text-center text-zinc-400 text-sm">
        Checking admin access...
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="container mx-auto px-4 py-20 max-w-md">
        <div className="bg-card border border-border rounded-2xl p-6 space-y-5 shadow-2xl">
          <div>
            <h1 className="text-xl font-extrabold tracking-tight">Admin Dashboard Login</h1>
            <p className="text-xs text-zinc-400 mt-1">
              Enter your admin passcode to manage users and bug reports.
            </p>
          </div>
          <form onSubmit={handleAdminLogin} className="space-y-4">
            <input
              type="password"
              required
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder="Admin passcode"
              className="w-full bg-background border border-border rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-primary"
            />
            {authError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs">
                {authError}
              </div>
            )}
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-sm font-bold transition-colors cursor-pointer"
            >
              Unlock Admin Dashboard
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen container mx-auto px-4 py-8 max-w-6xl space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">Admin Dashboard</h1>
          <p className="text-xs text-zinc-400 mt-1">
            Manage registered users and review &amp; fix user bug reports.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadAdminData}
            disabled={loadingAdminData}
            className="px-4 py-2 rounded-xl bg-card border border-border hover:border-primary text-xs font-bold text-zinc-200 transition-colors cursor-pointer"
          >
            {loadingAdminData ? "Refreshing..." : "Refresh"}
          </button>
          <button
            type="button"
            onClick={handleAdminLogout}
            className="px-4 py-2 rounded-xl bg-rose-500/10 border border-rose-500/30 hover:bg-rose-500/20 text-xs font-bold text-rose-400 transition-colors cursor-pointer"
          >
            Lock Admin
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-card border border-border">
          <p className="text-[11px] uppercase tracking-wider text-zinc-400 font-bold">Total Users</p>
          <p className="text-2xl font-extrabold mt-1 text-white">{users.length}</p>
        </div>
        <div className="p-4 rounded-2xl bg-card border border-border">
          <p className="text-[11px] uppercase tracking-wider text-rose-400 font-bold">Open Reports</p>
          <p className="text-2xl font-extrabold mt-1 text-rose-400">{openCount}</p>
        </div>
        <div className="p-4 rounded-2xl bg-card border border-border">
          <p className="text-[11px] uppercase tracking-wider text-amber-400 font-bold">In Progress</p>
          <p className="text-2xl font-extrabold mt-1 text-amber-400">{inProgressCount}</p>
        </div>
        <div className="p-4 rounded-2xl bg-card border border-border">
          <p className="text-[11px] uppercase tracking-wider text-emerald-400 font-bold">Fixed Issues</p>
          <p className="text-2xl font-extrabold mt-1 text-emerald-400">{fixedCount}</p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-border pb-3">
        <button
          type="button"
          onClick={() => setActiveTab("reports")}
          className={`px-4 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
            activeTab === "reports"
              ? "bg-primary border-primary text-white"
              : "bg-card border-border text-zinc-400 hover:text-white"
          }`}
        >
          Bug Reports &amp; Messages ({reports.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("users")}
          className={`px-4 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
            activeTab === "users"
              ? "bg-primary border-primary text-white"
              : "bg-card border-border text-zinc-400 hover:text-white"
          }`}
        >
          Users ({users.length})
        </button>
      </div>

      {/* TAB 1: Bug Reports & User Messages */}
      {activeTab === "reports" && (
        <section className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {[
              { value: "all", label: `All (${reports.length})` },
              { value: "open", label: `Open (${openCount})` },
              { value: "in_progress", label: `In Progress (${inProgressCount})` },
              { value: "fixed", label: `Fixed (${fixedCount})` },
            ].map((f) => (
              <button
                key={f.value}
                type="button"
                onClick={() => setReportFilter(f.value)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                  reportFilter === f.value
                    ? "bg-zinc-100 text-black border-zinc-100"
                    : "bg-card border-border text-zinc-400 hover:text-white"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {filteredReports.length === 0 ? (
            <div className="rounded-2xl bg-card border border-border p-10 text-center text-zinc-400 text-sm">
              No bug reports or messages in this category.
            </div>
          ) : (
            <div className="space-y-4">
              {filteredReports.map((rep) => (
                <div key={rep.id} className="p-5 rounded-2xl bg-card border border-border space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                            STATUS_BADGE[rep.status] || STATUS_BADGE.open
                          }`}
                        >
                          {STATUS_LABEL[rep.status] || "Open"}
                        </span>
                        <span className="text-xs font-bold text-zinc-200">{rep.userEmail}</span>
                        <span className="text-[11px] text-zinc-500">
                          {new Date(rep.createdAt).toLocaleString()}
                        </span>
                      </div>
                      {rep.pageUrl && (
                        <a
                          href={rep.pageUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[11px] text-primary hover:underline block truncate max-w-xl"
                        >
                          {rep.pageUrl}
                        </a>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDeleteReport(rep.id)}
                      className="text-xs text-rose-400 hover:text-rose-300 font-semibold cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>

                  {/* Selected issue options */}
                  {rep.categories?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {rep.categories.map((cat) => (
                        <span
                          key={cat}
                          className="text-[11px] px-2.5 py-0.5 rounded-lg bg-background border border-border text-zinc-300 font-medium"
                        >
                          {cat}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* User message */}
                  <p className="text-sm text-zinc-200 whitespace-pre-wrap bg-background/60 p-3.5 rounded-xl border border-border/70">
                    {rep.message}
                  </p>

                  {/* Admin resolution controls */}
                  <div className="flex flex-col sm:flex-row gap-2 pt-1">
                    <input
                      type="text"
                      value={noteDrafts[rep.id] ?? rep.adminNote ?? ""}
                      onChange={(e) =>
                        setNoteDrafts((prev) => ({ ...prev, [rep.id]: e.target.value }))
                      }
                      placeholder="Add admin fix note (optional)..."
                      className="flex-1 bg-background border border-border rounded-xl px-3 py-2 text-xs text-zinc-200 placeholder:text-zinc-500 focus:outline-none focus:border-primary"
                    />
                    <div className="flex flex-wrap gap-2">
                      {rep.status !== "in_progress" && (
                        <button
                          type="button"
                          onClick={() => handleUpdateReport(rep.id, "in_progress")}
                          className="px-3.5 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-400 text-xs font-bold cursor-pointer"
                        >
                          Mark In Progress
                        </button>
                      )}
                      {rep.status !== "fixed" ? (
                        <button
                          type="button"
                          onClick={() => handleUpdateReport(rep.id, "fixed")}
                          className="px-3.5 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-400 text-xs font-bold cursor-pointer"
                        >
                          ✓ Mark Fixed
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleUpdateReport(rep.id, "open")}
                          className="px-3.5 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-bold cursor-pointer"
                        >
                          Reopen
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB 2: Users Management */}
      {activeTab === "users" && (
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <input
              type="text"
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              placeholder="Search users by email or ID..."
              className="w-full sm:max-w-sm bg-card border border-border rounded-xl px-3.5 py-2 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-primary"
            />
            <span className="text-xs text-zinc-400">
              Showing {filteredUsers.length} of {users.length} users
            </span>
          </div>

          {filteredUsers.length === 0 ? (
            <div className="rounded-2xl bg-card border border-border p-10 text-center text-zinc-400 text-sm">
              No users found yet. Users appear here as soon as they register or sign in.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-border bg-card">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-border text-zinc-400 uppercase tracking-wider bg-background/50">
                  <tr>
                    <th className="px-4 py-3">Email</th>
                    <th className="px-4 py-3">User ID</th>
                    <th className="px-4 py-3">Source</th>
                    <th className="px-4 py-3">Joined</th>
                    <th className="px-4 py-3">Last Active</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredUsers.map((u) => (
                    <tr key={u.id} className="hover:bg-zinc-800/40">
                      <td className="px-4 py-3 font-semibold text-zinc-100">{u.email}</td>
                      <td className="px-4 py-3 text-zinc-400 font-mono text-[11px]">{u.id}</td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-zinc-800 text-zinc-300">
                          {u.source || "supabase"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-zinc-400">
                        {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : "—"}
                      </td>
                      <td className="px-4 py-3 text-zinc-400">
                        {u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString() : "—"}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteUser(u)}
                          className="px-3 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-400 font-bold transition-colors cursor-pointer"
                        >
                          Delete User
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
