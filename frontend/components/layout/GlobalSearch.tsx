"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Search, Loader2, AlertTriangle, ShieldAlert, ScrollText } from "lucide-react";
import { Input } from "@/components/ui/input";
import { DropdownPortal } from "@/components/layout/DropdownPortal";
import { searchService, SearchResult } from "@/services/search.service";

const TYPE_ICONS = {
  alert: AlertTriangle,
  incident: ShieldAlert,
  log: ScrollText,
};

interface GlobalSearchProps {
  className?: string;
  placeholder?: string;
}

export function GlobalSearch({ className = "", placeholder = "Search threats, IPs, incidents..." }: GlobalSearchProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<NodeJS.Timeout>();

  const runSearch = useCallback(async (q: string) => {
    if (q.trim().length < 2) {
      setResults([]);
      setError(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const { data } = await searchService.search(q.trim());
      setResults(data.results || []);
      setOpen(true);
    } catch {
      setResults([]);
      setError("Search failed — check that the backend is running.");
      setOpen(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (!query.trim()) {
      setResults([]);
      setError(null);
      setOpen(false);
      return;
    }
    debounceRef.current = setTimeout(() => runSearch(query), 300);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query, runSearch]);

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (!wrapperRef.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  const handleSelect = (result: SearchResult) => {
    setOpen(false);
    setQuery("");
    router.push(result.path);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && results.length > 0) {
      e.preventDefault();
      handleSelect(results[0]);
    }
    if (e.key === "Escape") {
      setOpen(false);
    }
  };

  const showDropdown = open && query.trim().length >= 2;

  return (
    <div ref={wrapperRef} className={`relative z-[200] ${className}`}>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
        <Input
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            if (e.target.value.trim().length >= 2) setOpen(true);
          }}
          onFocus={() => {
            if (query.trim().length >= 2) setOpen(true);
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="pl-9 pr-9 w-full sm:w-64 lg:w-80 bg-sentinel-surface/30"
          aria-label="Global search"
          aria-expanded={showDropdown}
          autoComplete="off"
        />
        {loading && (
          <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 animate-spin text-muted-foreground" />
        )}
      </div>

      <DropdownPortal open={showDropdown} anchorRef={wrapperRef} align="left">
        <div
          id="search-dropdown-portal"
          className="rounded-xl border border-sentinel-border bg-[#111827] shadow-2xl max-h-80 overflow-y-auto text-foreground"
        >
          {loading && results.length === 0 && !error ? (
            <p className="text-sm text-muted-foreground text-center py-6">Searching...</p>
          ) : error ? (
            <p className="text-sm text-sentinel-red text-center py-6 px-4">{error}</p>
          ) : results.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6 px-4">
              No results for &quot;{query}&quot;. Try an IP or keyword like &quot;brute&quot;.
            </p>
          ) : (
            <>
              <p className="text-xs text-muted-foreground px-4 py-2 border-b border-sentinel-border">
                {results.length} result{results.length !== 1 ? "s" : ""}
              </p>
              {results.map((r) => {
                const Icon = TYPE_ICONS[r.type];
                return (
                  <button
                    key={`${r.type}-${r.id}`}
                    type="button"
                    onClick={() => handleSelect(r)}
                    className="w-full flex items-start gap-3 px-4 py-3 text-left hover:bg-white/10 border-b border-sentinel-border/50 last:border-0 transition-colors"
                  >
                    <Icon className="w-4 h-4 text-sentinel-cyan shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{r.title}</p>
                      <p className="text-xs text-muted-foreground truncate">{r.subtitle}</p>
                      <span className="text-[10px] uppercase text-sentinel-cyan/70">{r.type}</span>
                    </div>
                  </button>
                );
              })}
            </>
          )}
        </div>
      </DropdownPortal>
    </div>
  );
}
