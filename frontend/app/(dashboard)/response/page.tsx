"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Ban, UserX, Mail, Shield, Loader2, CheckCircle, XCircle, AlertTriangle } from "lucide-react";
import axios from "axios";
import { TopBar } from "@/components/layout/TopBar";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { responseService, ResponseLog } from "@/services/response.service";
import { useAuthStore } from "@/store/authStore";
import { formatRelativeTime } from "@/components/dashboard/StatCard";

function getErrorMessage(err: unknown): string {
  if (axios.isAxiosError(err)) {
    const detail = err.response?.data?.detail;
    if (typeof detail === "string") return detail;
  }
  return "Action failed. Check backend logs.";
}

export default function ResponsePage() {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  const isAdmin = user?.role === "admin";

  const [blockIp, setBlockIp] = useState({ ip: "", reason: "" });
  const [disableUser, setDisableUser] = useState({ username: "", reason: "" });
  const [email, setEmail] = useState({ subject: "", message: "", recipients: "" });
  const [feedback, setFeedback] = useState<{ type: "success" | "error" | "warning"; message: string } | null>(null);

  const { data: emailConfig } = useQuery({
    queryKey: ["email-config"],
    queryFn: async () => (await responseService.getEmailConfig()).data,
    enabled: isAdmin,
  });

  const isValidEmail = (addr: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(addr.trim());

  const parsedRecipients = email.recipients
    .split(",")
    .map((r) => r.trim())
    .filter(Boolean);

  const recipientsValid = parsedRecipients.length > 0 && parsedRecipients.every(isValidEmail);

  const { data: logs, isLoading: logsLoading } = useQuery({
    queryKey: ["response-logs"],
    queryFn: async () => (await responseService.getLogs()).data,
    enabled: isAdmin,
  });

  const { data: blockedIps } = useQuery({
    queryKey: ["blocked-ips"],
    queryFn: async () => (await responseService.getBlockedIps()).data,
    enabled: isAdmin,
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["response-logs"] });
    queryClient.invalidateQueries({ queryKey: ["blocked-ips"] });
  };

  const showResult = (result: ResponseLog, actionLabel: string) => {
    if (result.status === "success") {
      const simulated = result.details?.simulated;
      const msg = result.details?.message as string | undefined;
      if (simulated) {
        setFeedback({
          type: "warning",
          message: msg || `${actionLabel} was NOT sent — SMTP is not configured. See setup instructions below.`,
        });
      } else {
        setFeedback({
          type: "success",
          message: msg || `${actionLabel} completed successfully.`,
        });
      }
    } else {
      setFeedback({ type: "error", message: (result.details?.error as string) || `${actionLabel} failed.` });
    }
    setTimeout(() => setFeedback(null), 12000);
  };

  const blockMutation = useMutation({
    mutationFn: () => responseService.blockIp({ ip_address: blockIp.ip, reason: blockIp.reason }),
    onSuccess: (res) => { setBlockIp({ ip: "", reason: "" }); invalidate(); showResult(res.data, "IP block"); },
    onError: (err) => setFeedback({ type: "error", message: getErrorMessage(err) }),
  });

  const disableMutation = useMutation({
    mutationFn: () => responseService.disableUser({ username: disableUser.username, reason: disableUser.reason }),
    onSuccess: (res) => { setDisableUser({ username: "", reason: "" }); invalidate(); showResult(res.data, "User disable"); },
    onError: (err) => setFeedback({ type: "error", message: getErrorMessage(err) }),
  });

  const emailMutation = useMutation({
    mutationFn: () =>
      responseService.sendAlert({
        subject: email.subject,
        message: email.message,
        recipients: parsedRecipients,
      }),
    onSuccess: (res) => {
      setEmail({ subject: "", message: "", recipients: "" });
      invalidate();
      showResult(res.data, "Email alert");
    },
    onError: (err) => setFeedback({ type: "error", message: getErrorMessage(err) }),
  });

  if (!isAdmin) {
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <TopBar title="Automated Response" subtitle="Admin access required" />
        <Card className="text-center py-16">
          <Shield className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground">Only administrators can execute response actions.</p>
        </Card>
      </motion.div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <TopBar title="Automated Response" subtitle="Execute containment actions with full audit trail" />

      {feedback && (
        <div className={`mb-4 p-3 rounded-lg text-sm flex items-center gap-2 ${
          feedback.type === "success"
            ? "bg-sentinel-green/10 border border-sentinel-green/30 text-sentinel-green"
            : feedback.type === "warning"
            ? "bg-sentinel-orange/10 border border-sentinel-orange/30 text-sentinel-orange"
            : "bg-sentinel-red/10 border border-sentinel-red/30 text-sentinel-red"
        }`}>
          {feedback.type === "success" ? (
            <CheckCircle className="w-4 h-4 shrink-0" />
          ) : feedback.type === "warning" ? (
            <AlertTriangle className="w-4 h-4 shrink-0" />
          ) : (
            <XCircle className="w-4 h-4 shrink-0" />
          )}
          {feedback.message}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sentinel-red">
              <Ban className="w-4 h-4" /> Block IP
            </CardTitle>
          </CardHeader>
          <div className="space-y-3">
            <Input placeholder="IP address (e.g. 103.152.112.162)" value={blockIp.ip} onChange={(e) => setBlockIp({ ...blockIp, ip: e.target.value })} />
            <Input placeholder="Reason (optional)" value={blockIp.reason} onChange={(e) => setBlockIp({ ...blockIp, reason: e.target.value })} />
            <Button variant="danger" className="w-full" disabled={!blockIp.ip || blockMutation.isPending} onClick={() => blockMutation.mutate()}>
              {blockMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "Block IP"}
            </Button>
          </div>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sentinel-orange">
              <UserX className="w-4 h-4" /> Disable User
            </CardTitle>
          </CardHeader>
          <div className="space-y-3">
            <Input placeholder="Username" value={disableUser.username} onChange={(e) => setDisableUser({ ...disableUser, username: e.target.value })} />
            <Input placeholder="Reason (optional)" value={disableUser.reason} onChange={(e) => setDisableUser({ ...disableUser, reason: e.target.value })} />
            <Button variant="outline" className="w-full" disabled={!disableUser.username || disableMutation.isPending} onClick={() => disableMutation.mutate()}>
              {disableMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "Disable Account"}
            </Button>
          </div>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sentinel-cyan">
              <Mail className="w-4 h-4" /> Send Alert Email
            </CardTitle>
          </CardHeader>
          <div className="space-y-3">
            {emailConfig?.configured ? (
              <div className="flex items-start gap-2 p-2 rounded-lg bg-sentinel-green/5 border border-sentinel-green/20 text-xs text-sentinel-green">
                <CheckCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>SMTP configured ({emailConfig.smtp_user}). Emails will be delivered to Gmail.</span>
              </div>
            ) : (
              <div className="p-3 rounded-lg bg-sentinel-orange/5 border border-sentinel-orange/20 text-xs space-y-2">
                <div className="flex items-start gap-2 text-sentinel-orange">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span className="font-medium">SMTP not configured — emails will NOT be sent to Gmail</span>
                </div>
                <ol className="list-decimal list-inside text-muted-foreground space-y-1 pl-1">
                  <li>Enable 2FA on your Google account</li>
                  <li>Create an App Password at myaccount.google.com/apppasswords</li>
                  <li>Set <code className="text-sentinel-cyan">SMTP_USER</code>, <code className="text-sentinel-cyan">SMTP_PASSWORD</code>, and <code className="text-sentinel-cyan">SMTP_FROM</code> in <code className="text-sentinel-cyan">.env</code></li>
                  <li>Restart the backend container or server</li>
                </ol>
              </div>
            )}
            <Input placeholder="Subject *" value={email.subject} onChange={(e) => setEmail({ ...email, subject: e.target.value })} />
            <div>
              <Input
                placeholder="Recipient email * (e.g. yourname@gmail.com)"
                value={email.recipients}
                onChange={(e) => setEmail({ ...email, recipients: e.target.value })}
              />
              {email.recipients && !recipientsValid && (
                <p className="text-xs text-sentinel-red mt-1">Enter a valid email address (comma-separated for multiple)</p>
              )}
            </div>
            <textarea
              placeholder="Message *"
              value={email.message}
              onChange={(e) => setEmail({ ...email, message: e.target.value })}
              className="w-full h-20 rounded-lg border border-sentinel-border bg-sentinel-surface/50 px-3 py-2 text-sm resize-none focus:outline-none focus:ring-1 focus:ring-sentinel-cyan/40"
            />
            <Button
              className="w-full"
              disabled={!email.subject || !email.message || !recipientsValid || emailMutation.isPending}
              onClick={() => emailMutation.mutate()}
            >
              {emailMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : emailConfig?.configured ? "Send to Gmail" : "Test (simulation only)"}
            </Button>
          </div>
        </Card>
      </div>

      {blockedIps && blockedIps.length > 0 && (
        <Card className="mb-6">
          <CardHeader><CardTitle>Active IP Blocks ({blockedIps.length})</CardTitle></CardHeader>
          <div className="flex flex-wrap gap-2">
            {blockedIps.map((b) => (
              <span key={b.ip_address} className="text-xs font-mono px-2 py-1 rounded bg-sentinel-red/10 text-sentinel-red border border-sentinel-red/20">
                {b.ip_address}
              </span>
            ))}
          </div>
        </Card>
      )}

      <Card>
        <CardHeader><CardTitle>Response Audit Log</CardTitle></CardHeader>
        {logsLoading ? (
          <p className="text-sm text-muted-foreground text-center py-8">Loading audit log...</p>
        ) : !logs?.length ? (
          <p className="text-sm text-muted-foreground text-center py-8">No response actions executed yet</p>
        ) : (
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {logs.map((log: ResponseLog) => (
              <div key={log.id} className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 p-3 rounded-lg border border-sentinel-border text-sm">
                {log.status === "success" ? (
                  <CheckCircle className="w-4 h-4 text-sentinel-green shrink-0" />
                ) : (
                  <XCircle className="w-4 h-4 text-sentinel-red shrink-0" />
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs px-2 py-0.5 rounded bg-white/5 capitalize">{log.action_type.replace("_", " ")}</span>
                    <span className="font-mono truncate">{log.target}</span>
                  </div>
                  {log.details?.simulated && (
                    <p className="text-xs text-sentinel-cyan mt-0.5">Simulated (SMTP not configured)</p>
                  )}
                  <p className="text-xs text-muted-foreground mt-0.5">{formatRelativeTime(log.created_at)}</p>
                </div>
                <span className={`text-xs capitalize ${log.status === "success" ? "text-sentinel-green" : "text-sentinel-red"}`}>
                  {log.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </motion.div>
  );
}
