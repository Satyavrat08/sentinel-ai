"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  Monitor, RefreshCw, Shield, Users, KeyRound, Palette, Bell, Mail,
  Globe, CheckCircle, Volume2, VolumeX, Info, UserCircle, Lock, Server,
} from "lucide-react";
import { TopBar } from "@/components/layout/TopBar";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuthStore } from "@/store/authStore";
import { useDesktop } from "@/hooks/useDesktop";
import { useNotificationStore } from "@/store/notificationStore";
import { hasPermission } from "@/lib/permissions";
import { authService } from "@/services/auth.service";
import { usersService } from "@/services/users.service";
import { User, UserRole } from "@/types";
import { ThemeSwitch } from "@/components/settings/ThemeSwitch";
import { NetworkAccessCard } from "@/components/settings/NetworkAccessCard";
import { cn } from "@/lib/utils";

type SettingsTab = "general" | "account" | "security" | "system";

const TABS: { id: SettingsTab; label: string; icon: typeof Palette }[] = [
  { id: "general", label: "General", icon: Palette },
  { id: "account", label: "Account", icon: UserCircle },
  { id: "security", label: "Security", icon: Lock },
  { id: "system", label: "System", icon: Server },
];

export default function SettingsPage() {
  const { user, setAuth } = useAuthStore();
  const { isDesktop, config, health, refreshHealth } = useDesktop();
  const { muted, toggleMute } = useNotificationStore();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<SettingsTab>("general");
  const [apiUrl, setApiUrl] = useState("");
  const [mfaQr, setMfaQr] = useState<string | null>(null);
  const [mfaCode, setMfaCode] = useState("");
  const [mfaError, setMfaError] = useState("");
  const [mfaSuccess, setMfaSuccess] = useState("");
  const [newUser, setNewUser] = useState({ email: "", username: "", password: "", role: "viewer" as UserRole });
  const [userError, setUserError] = useState("");

  const isAdmin = hasPermission(user?.role, "manage_users");

  const { data: users, isLoading: usersLoading } = useQuery({
    queryKey: ["users"],
    queryFn: async () => (await usersService.list()).data,
    enabled: isAdmin,
  });

  const createUser = useMutation({
    mutationFn: () => usersService.create(newUser),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      setNewUser({ email: "", username: "", password: "", role: "viewer" });
      setUserError("");
    },
    onError: (err: unknown) => {
      const msg = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      setUserError(typeof msg === "string" ? msg : "Failed to create user");
    },
  });

  const setupMfa = async () => {
    setMfaError("");
    try {
      const { data } = await authService.setupMfa();
      setMfaQr(data.qr_code_base64);
    } catch {
      setMfaError("Failed to start MFA setup");
    }
  };

  const enableMfa = async () => {
    setMfaError("");
    try {
      await authService.enableMfa(mfaCode);
      setMfaQr(null);
      setMfaCode("");
      setMfaSuccess("MFA enabled successfully");
      const token = localStorage.getItem("access_token");
      if (token) {
        const { data: me } = await authService.getMe();
        setAuth(me, token);
      }
    } catch {
      setMfaError("Invalid MFA code. Try again.");
    }
  };

  const saveApiUrl = async () => {
    if (window.sentinel && apiUrl) {
      await window.sentinel.setConfig("apiUrl", apiUrl);
      await refreshHealth();
    }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4 max-w-5xl">
      <TopBar title="Settings" subtitle="Customize appearance, notifications, account, and platform options" showSearch={false} />

      {/* Tab navigation */}
      <div className="flex flex-wrap gap-2 p-1 rounded-xl bg-black/5 dark:bg-white/5 border border-sentinel-border">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={cn(
              "flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all",
              activeTab === id
                ? "bg-sentinel-cyan/15 text-sentinel-cyan border border-sentinel-cyan/30 shadow-sm"
                : "text-muted-foreground hover:text-foreground hover:bg-black/5 dark:hover:bg-white/5"
            )}
          >
            <Icon className="w-4 h-4" />
            {label}
          </button>
        ))}
      </div>

      {/* General */}
      {activeTab === "general" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card className="md:col-span-2">
            <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider mb-4 flex items-center gap-2">
              <Palette className="w-4 h-4" /> Appearance
            </h3>
            <ThemeSwitch />
            <p className="text-xs text-muted-foreground mt-4">
              Your theme choice is saved automatically on this device. You can also use the sun/moon icon in the top bar for a quick toggle.
            </p>
          </Card>

          <Card>
            <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider mb-4 flex items-center gap-2">
              <Bell className="w-4 h-4" /> Notifications
            </h3>
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium">Alert sounds</p>
                <p className="text-xs text-muted-foreground mt-0.5">Play sound for high and critical alerts</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={!muted}
                onClick={toggleMute}
                className={cn(
                  "relative w-14 h-7 rounded-full transition-colors duration-300 shrink-0",
                  !muted ? "bg-sentinel-cyan/30" : "bg-muted"
                )}
              >
                <span
                  className={cn(
                    "absolute top-0.5 left-0.5 w-6 h-6 rounded-full bg-white shadow-md flex items-center justify-center transition-transform duration-300",
                    !muted ? "translate-x-7" : "translate-x-0"
                  )}
                >
                  {!muted ? (
                    <Volume2 className="w-3.5 h-3.5 text-sentinel-cyan" />
                  ) : (
                    <VolumeX className="w-3.5 h-3.5 text-muted-foreground" />
                  )}
                </span>
              </button>
            </div>
            <p className="text-xs text-muted-foreground mt-4">
              Status: <span className={muted ? "text-sentinel-orange" : "text-sentinel-green"}>{muted ? "Muted" : "Enabled"}</span>
              {" · "}Click the bell icon in the top bar to view notification history.
            </p>
          </Card>

          <Card>
            <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider mb-4 flex items-center gap-2">
              <Globe className="w-4 h-4" /> Session
            </h3>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-muted-foreground">Idle timeout</dt><dd>30 minutes</dd></div>
              <div className="flex justify-between"><dt className="text-muted-foreground">Device</dt><dd>{isDesktop ? "Desktop app" : "Web browser"}</dd></div>
            </dl>
          </Card>
        </div>
      )}

      {/* Account */}
      {activeTab === "account" && (
        <Card>
          <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider mb-4 flex items-center gap-2">
            <Shield className="w-4 h-4" /> Account Details
          </h3>
          {user ? (
            <dl className="space-y-4 text-sm">
              <div className="flex flex-col sm:flex-row sm:justify-between gap-1 p-3 rounded-lg bg-black/5 dark:bg-white/5">
                <dt className="text-muted-foreground">Email</dt>
                <dd className="font-mono">{user.email}</dd>
              </div>
              <div className="flex flex-col sm:flex-row sm:justify-between gap-1 p-3 rounded-lg bg-black/5 dark:bg-white/5">
                <dt className="text-muted-foreground">Username</dt>
                <dd>{user.username}</dd>
              </div>
              <div className="flex flex-col sm:flex-row sm:justify-between gap-1 p-3 rounded-lg bg-black/5 dark:bg-white/5">
                <dt className="text-muted-foreground">Role</dt>
                <dd className="capitalize text-sentinel-cyan">{user.role}</dd>
              </div>
              <div className="flex flex-col sm:flex-row sm:justify-between gap-1 p-3 rounded-lg bg-black/5 dark:bg-white/5">
                <dt className="text-muted-foreground">Multi-factor auth</dt>
                <dd className={user.mfa_enabled ? "text-sentinel-green" : "text-muted-foreground"}>
                  {user.mfa_enabled ? "Enabled" : "Not enabled"}
                </dd>
              </div>
              <div className="flex flex-col sm:flex-row sm:justify-between gap-1 p-3 rounded-lg bg-black/5 dark:bg-white/5">
                <dt className="text-muted-foreground">Account status</dt>
                <dd className="text-sentinel-green">Active</dd>
              </div>
            </dl>
          ) : (
            <p className="text-sm text-muted-foreground">Loading account information...</p>
          )}
        </Card>
      )}

      {/* Security */}
      {activeTab === "security" && (
        <Card>
          <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider mb-4 flex items-center gap-2">
            <KeyRound className="w-4 h-4" /> Multi-Factor Authentication
          </h3>
          {mfaSuccess && (
            <p className="text-sm text-sentinel-green mb-3 flex items-center gap-1"><CheckCircle className="w-4 h-4" />{mfaSuccess}</p>
          )}
          {mfaError && <p className="text-sm text-sentinel-red mb-3">{mfaError}</p>}
          {!user?.mfa_enabled ? (
            <div className="space-y-3 max-w-md">
              <p className="text-sm text-muted-foreground">
                Add an extra layer of security by linking Google Authenticator or a similar TOTP app.
              </p>
              {!mfaQr ? (
                <Button size="sm" variant="outline" onClick={setupMfa}>
                  <KeyRound className="w-4 h-4 mr-1.5" /> Setup MFA
                </Button>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs text-muted-foreground">Scan this QR code with your authenticator app:</p>
                  <img src={`data:image/png;base64,${mfaQr}`} alt="MFA QR" className="w-40 h-40 rounded-lg border border-sentinel-border" />
                  <Input value={mfaCode} onChange={(e) => setMfaCode(e.target.value)} placeholder="Enter 6-digit code" maxLength={6} />
                  <Button size="sm" onClick={enableMfa} disabled={mfaCode.length !== 6}>Enable MFA</Button>
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm text-sentinel-green flex items-center gap-1"><CheckCircle className="w-4 h-4" /> MFA is active on your account</p>
          )}
        </Card>
      )}

      {/* System */}
      {activeTab === "system" && (
        <div className="space-y-4">
          <NetworkAccessCard />

          {isAdmin && (
            <Card>
              <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider mb-4 flex items-center gap-2">
                <Mail className="w-4 h-4" /> Email Alerts (SMTP)
              </h3>
              <div className="flex items-start gap-2 text-sm text-muted-foreground">
                <Info className="w-4 h-4 shrink-0 mt-0.5 text-sentinel-cyan" />
                <p>
                  To send real alert emails from the Response page, configure{" "}
                  <code className="text-sentinel-cyan">SMTP_USER</code>,{" "}
                  <code className="text-sentinel-cyan">SMTP_PASSWORD</code>, and{" "}
                  <code className="text-sentinel-cyan">SMTP_FROM</code> in your{" "}
                  <code className="text-sentinel-cyan">.env</code> file, then restart the backend.
                </p>
              </div>
            </Card>
          )}

          {isAdmin && (
            <Card>
              <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider mb-4 flex items-center gap-2">
                <Users className="w-4 h-4" /> User Management
              </h3>
              {userError && <p className="text-sm text-sentinel-red mb-3">{userError}</p>}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 mb-4">
                <Input placeholder="Email" value={newUser.email} onChange={(e) => setNewUser({ ...newUser, email: e.target.value })} />
                <Input placeholder="Username" value={newUser.username} onChange={(e) => setNewUser({ ...newUser, username: e.target.value })} />
                <Input placeholder="Password" type="password" value={newUser.password} onChange={(e) => setNewUser({ ...newUser, password: e.target.value })} />
                <div className="flex gap-2">
                  <select value={newUser.role} onChange={(e) => setNewUser({ ...newUser, role: e.target.value as UserRole })} className="flex-1 h-10 px-3 rounded-lg text-sm bg-sentinel-surface/50 border border-sentinel-border">
                    <option value="viewer">Viewer</option>
                    <option value="analyst">Analyst</option>
                    <option value="admin">Admin</option>
                  </select>
                  <Button size="sm" onClick={() => createUser.mutate()} disabled={createUser.isPending}>Add</Button>
                </div>
              </div>
              {usersLoading ? (
                <p className="text-sm text-muted-foreground">Loading users...</p>
              ) : (
                <div className="space-y-2">
                  {users?.map((u: User) => (
                    <div key={u.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 p-3 rounded-lg bg-black/5 dark:bg-white/5 text-sm">
                      <div>
                        <span className="font-medium">{u.username}</span>
                        <span className="text-muted-foreground ml-2">{u.email}</span>
                      </div>
                      <span className="capitalize text-sentinel-cyan">{u.role}</span>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}

          {isDesktop && config && (
            <Card>
              <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider mb-4 flex items-center gap-2">
                <Monitor className="w-4 h-4" /> Desktop Client
              </h3>
              <div className="flex flex-col sm:flex-row gap-2">
                <Input placeholder="New API URL..." value={apiUrl} onChange={(e) => setApiUrl(e.target.value)} className="text-xs flex-1" />
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={saveApiUrl}>Save</Button>
                  <Button size="sm" variant="ghost" onClick={refreshHealth}><RefreshCw className="w-3.5 h-3.5" /></Button>
                </div>
              </div>
              {health && (
                <p className="text-xs text-muted-foreground mt-2">
                  API status: {health.ok ? <span className="text-sentinel-green">Online</span> : <span className="text-sentinel-red">Offline</span>}
                </p>
              )}
            </Card>
          )}

          {!isAdmin && !isDesktop && (
            <Card>
              <p className="text-sm text-muted-foreground">
                Network access settings are shown above. Admin-only options (user management, SMTP) require an administrator account.
              </p>
            </Card>
          )}
        </div>
      )}
    </motion.div>
  );
}
