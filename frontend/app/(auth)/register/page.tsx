"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Shield, Mail, Lock, User, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authService } from "@/services/auth.service";

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({ email: "", username: "", password: "", confirm: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.password !== form.confirm) {
      setError("Passwords do not match");
      return;
    }
    setError("");
    setLoading(true);
    try {
      await authService.register({
        email: form.email,
        username: form.username,
        password: form.password,
      });
      router.push("/login");
    } catch {
      setError("Registration failed. Email or username may already exist.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card p-8 w-full max-w-md neon-border"
      >
        <div className="flex flex-col items-center mb-8">
          <Shield className="w-10 h-10 text-sentinel-cyan mb-3" />
          <h1 className="text-xl font-bold">Create Account</h1>
          <p className="text-sm text-muted-foreground">Join the SOC team</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="flex items-center gap-2 p-3 rounded-lg bg-sentinel-red/10 border border-sentinel-red/30 text-sentinel-red text-sm">
              <AlertCircle className="w-4 h-4" />
              {error}
            </div>
          )}

          {[
            { key: "email", label: "Email", icon: Mail, type: "email" },
            { key: "username", label: "Username", icon: User, type: "text" },
            { key: "password", label: "Password", icon: Lock, type: "password" },
            { key: "confirm", label: "Confirm Password", icon: Lock, type: "password" },
          ].map(({ key, label, icon: Icon, type }) => (
            <div key={key} className="space-y-1.5">
              <label className="text-xs text-muted-foreground uppercase tracking-wider">{label}</label>
              <div className="relative">
                <Icon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  type={type}
                  value={form[key as keyof typeof form]}
                  onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                  className="pl-9"
                  required
                  minLength={key.includes("password") ? 8 : undefined}
                />
              </div>
            </div>
          ))}

          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Creating..." : "Create Account"}
          </Button>
        </form>

        <p className="text-center text-sm text-muted-foreground mt-6">
          Already have an account?{" "}
          <Link href="/login" className="text-sentinel-cyan hover:underline">
            Sign in
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
