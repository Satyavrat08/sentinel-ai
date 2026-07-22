"use client";

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MessageSquare, X, Send, Bot, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { chatService, getChatErrorMessage } from "@/services/chat.service";

interface Message {
  role: "user" | "assistant";
  content: string;
}

const SUGGESTIONS = [
  "Show critical incidents from last 24 hours",
  "Which IP is most suspicious?",
  "Summarize current threats",
  "Explain brute force attacks",
];

export function Chatbot() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content: "I'm SENTINEL AI Security Assistant. Ask me about threats, incidents, or attack patterns.",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [sessionId, setSessionId] = useState<string | undefined>();
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const send = async (text: string) => {
    if (!text.trim() || loading) return;
    setMessages((m) => [...m, { role: "user", content: text }]);
    setInput("");
    setLoading(true);
    try {
      const { data } = await chatService.sendMessage(text, sessionId);
      setSessionId(data.session_id);
      setMessages((m) => [...m, { role: "assistant", content: data.response }]);
    } catch (err) {
      setMessages((m) => [
        ...m,
        { role: "assistant", content: getChatErrorMessage(err) },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed bottom-20 sm:bottom-24 right-3 sm:right-6 left-3 sm:left-auto w-auto sm:w-96 max-w-[calc(100vw-1.5rem)] h-[min(500px,70vh)] glass-card flex flex-col z-50 neon-border shadow-2xl"
          >
            <div className="flex items-center justify-between p-4 border-b border-sentinel-border">
              <div className="flex items-center gap-2">
                <Bot className="w-5 h-5 text-sentinel-cyan" />
                <span className="font-semibold text-sm">Security Assistant</span>
              </div>
              <button onClick={() => setOpen(false)} className="text-muted-foreground hover:text-foreground">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.map((msg, i) => (
                <div key={i} className={`flex gap-2 ${msg.role === "user" ? "flex-row-reverse" : ""}`}>
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                    msg.role === "user" ? "bg-sentinel-purple/20" : "bg-sentinel-cyan/20"
                  }`}>
                    {msg.role === "user" ? (
                      <User className="w-3.5 h-3.5 text-sentinel-purple" />
                    ) : (
                      <Bot className="w-3.5 h-3.5 text-sentinel-cyan" />
                    )}
                  </div>
                  <div className={`max-w-[80%] p-3 rounded-lg text-sm ${
                    msg.role === "user"
                      ? "bg-sentinel-purple/10 border border-sentinel-purple/20"
                      : "bg-white/5 border border-sentinel-border"
                  }`}>
                    {msg.content}
                  </div>
                </div>
              ))}
              {loading && (
                <div className="flex gap-2">
                  <div className="w-7 h-7 rounded-full bg-sentinel-cyan/20 flex items-center justify-center">
                    <Bot className="w-3.5 h-3.5 text-sentinel-cyan" />
                  </div>
                  <div className="p-3 rounded-lg bg-white/5 text-sm text-muted-foreground animate-pulse">
                    Analyzing...
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            {messages.length <= 1 && (
              <div className="px-4 pb-2 flex flex-wrap gap-1.5">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    onClick={() => send(s)}
                    className="text-xs px-2 py-1 rounded-full border border-sentinel-border text-muted-foreground hover:text-sentinel-cyan hover:border-sentinel-cyan/30 transition-colors"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}

            <div className="p-4 border-t border-sentinel-border flex gap-2">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && send(input)}
                placeholder="Ask about threats..."
                className="flex-1 h-9 px-3 rounded-lg bg-sentinel-surface/50 border border-sentinel-border text-sm focus:outline-none focus:ring-1 focus:ring-sentinel-cyan/40"
              />
              <Button size="sm" onClick={() => send(input)} disabled={loading}>
                <Send className="w-4 h-4" />
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setOpen(!open)}
        className="fixed bottom-4 sm:bottom-6 right-4 sm:right-6 w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-sentinel-cyan text-sentinel-bg flex items-center justify-center shadow-lg z-50 neon-border"
      >
        {open ? <X className="w-6 h-6" /> : <MessageSquare className="w-6 h-6" />}
      </motion.button>
    </>
  );
}
