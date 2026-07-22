"use client";

import { Search, Filter, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export interface FilterField {
  key: string;
  label: string;
  type: "text" | "select" | "date";
  options?: { value: string; label: string }[];
  placeholder?: string;
}

interface FilterBarProps {
  search: string;
  onSearchChange: (v: string) => void;
  fields: FilterField[];
  values: Record<string, string>;
  onChange: (key: string, value: string) => void;
  onClear: () => void;
  searchPlaceholder?: string;
}

export function FilterBar({
  search,
  onSearchChange,
  fields,
  values,
  onChange,
  onClear,
  searchPlaceholder = "Search...",
}: FilterBarProps) {
  const hasFilters = search || Object.values(values).some(Boolean);

  return (
    <div className="space-y-3 mb-5">
      <div className="flex flex-col lg:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder={searchPlaceholder}
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-9"
          />
        </div>
        {hasFilters && (
          <Button variant="outline" size="sm" onClick={onClear} className="shrink-0">
            <X className="w-4 h-4 mr-1" /> Clear
          </Button>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Filter className="w-4 h-4 text-muted-foreground" />
        {fields.map((field) =>
          field.type === "select" ? (
            <select
              key={field.key}
              value={values[field.key] || ""}
              onChange={(e) => onChange(field.key, e.target.value)}
              className="h-9 px-3 rounded-lg text-sm bg-sentinel-surface/50 border border-sentinel-border text-foreground"
            >
              <option value="">{field.label}</option>
              {field.options?.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          ) : field.type === "date" ? (
            <input
              key={field.key}
              type="date"
              value={values[field.key] || ""}
              onChange={(e) => onChange(field.key, e.target.value)}
              className="h-9 px-3 rounded-lg text-sm bg-sentinel-surface/50 border border-sentinel-border text-foreground"
              title={field.label}
            />
          ) : (
            <Input
              key={field.key}
              placeholder={field.placeholder || field.label}
              value={values[field.key] || ""}
              onChange={(e) => onChange(field.key, e.target.value)}
              className="w-40 h-9 text-sm"
            />
          )
        )}
      </div>
    </div>
  );
}
