"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Shield, Mail, Lock, AlertCircle, KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authService } from "@/services/auth.service";
import { useAuthStore } from "@/store/authStore";

export default function LoginPage() {
  const router = useRouter();
  const setAuth = useAuthStore((s) => s.setAuth);
  const [email, setEmail] = useState("admin@sentinel.ai");
  const [password, setPassword] = useState("Admin@123");
  const [mfaCode, setMfaCode] = useState("");
  const [tempToken, setTempToken] = useState("");
  const [mfaStep, setMfaStep] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const completeLogin = (data: { access_token: string; refresh_token: string; user: Parameters<typeof setAuth>[0] }) => {
    localStorage.setItem("refresh_token", data.refresh_token);
    localStorage.setItem("last_activity", String(Date.now()));
    setAuth(data.user, data.access_token);
    router.push("/dashboard");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const { data } = await authService.login(email, password);
      if (data.mfa_required && data.temp_token) {
        setTempToken(data.temp_token);
        setMfaStep(true);
      } else if (data.access_token && data.refresh_token && data.user) {
        completeLogin({ access_token: data.access_token, refresh_token: data.refresh_token, user: data.user });
      }
    } catch {
      setError("Invalid email or password");
    } finally {
      setLoading(false);
    }
  };

  const handleMfaSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const { data } = await authService.loginMfa(tempToken, mfaCode);
      completeLogin(data);
    } catch {
      setError("Invalid MFA code");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-sentinel-cyan/5 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-sentinel-purple/5 rounded-full blur-3xl" />
      </div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-card p-8 w-full max-w-md relative neon-border">
        <div className="flex flex-col items-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-sentinel-cyan/10 flex items-center justify-center mb-4">
            <Shield className="w-7 h-7 text-sentinel-cyan" />
          </div>
          <h1 className="text-2xl font-bold neon-text">SENTINEL AI</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {mfaStep ? "Two-Factor Authentication" : "Autonomous Security Agent"}
          </p>
        </div>

        {mfaStep ? (
          <form onSubmit={handleMfaSubmit} className="space-y-4">
            {error && (
              <div className="flex items-center gap-2 p-3 rounded-lg bg-sentinel-red/10 border border-sentinel-red/30 text-sentinel-red text-sm">
                <AlertCircle className="w-4 h-4 shrink-0" />{error}
              </div>
            )}
            <div className="space-y-1.5">
              <label className="text-xs text-muted-foreground uppercase tracking-wider">Authenticator Code</label>
              <div className="relative">
                <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input value={mfaCode} onChange={(e) => setMfaCode(e.target.value)} className="pl-9 text-center tracking-widest" placeholder="000000" maxLength={6} required />
              </div>
            </div>
            <Button type="submit" className="w-full" disabled={loading}>{loading ? "Verifying..." : "Verify"}</Button>
            <button type="button" onClick={() => setMfaStep(false)} className="w-full text-sm text-muted-foreground hover:text-foreground">Back to login</button>
          </form>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="flex items-center gap-2 p-3 rounded-lg bg-sentinel-red/10 border border-sentinel-red/30 text-sentinel-red text-sm">
                <AlertCircle className="w-4 h-4 shrink-0" />{error}
              </div>
            )}
            <div className="space-y-1.5">
              <label className="text-xs text-muted-foreground uppercase tracking-wider">Email</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="pl-9" required />
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs text-muted-foreground uppercase tracking-wider">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="pl-9" required />
              </div>
            </div>
            <Button type="submit" className="w-full" disabled={loading}>{loading ? "Authenticating..." : "Sign In"}</Button>
          </form>
        )}

        {!mfaStep && (
          <p className="text-center text-sm text-muted-foreground mt-6">
            No account? <Link href="/register" className="text-sentinel-cyan hover:underline">Register</Link>
          </p>
        )}
      </motion.div>
    </div>
  );
}
