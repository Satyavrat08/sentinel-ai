"use client";

import { useLayoutEffect, useState, ReactNode, RefObject } from "react";
import { createPortal } from "react-dom";

interface DropdownPortalProps {
  open: boolean;
  anchorRef: RefObject<HTMLElement | null>;
  children: ReactNode;
  className?: string;
  align?: "left" | "right";
}

export function DropdownPortal({
  open,
  anchorRef,
  children,
  className = "",
  align = "left",
}: DropdownPortalProps) {
  const [mounted, setMounted] = useState(false);
  const [position, setPosition] = useState<React.CSSProperties>({});

  useLayoutEffect(() => {
    setMounted(true);
  }, []);

  useLayoutEffect(() => {
    if (!open || !anchorRef.current) {
      setPosition({});
      return;
    }

    const update = () => {
      const rect = anchorRef.current!.getBoundingClientRect();
      const top = rect.bottom + 8;
      if (align === "right") {
        setPosition({
          position: "fixed",
          top,
          right: Math.max(8, window.innerWidth - rect.right),
          left: "auto",
          zIndex: 99999,
        });
      } else {
        setPosition({
          position: "fixed",
          top,
          left: Math.max(8, rect.left),
          right: "auto",
          minWidth: Math.max(rect.width, 320),
          zIndex: 99999,
        });
      }
    };

    update();
    window.addEventListener("scroll", update, true);
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update, true);
      window.removeEventListener("resize", update);
    };
  }, [open, anchorRef, align]);

  if (!mounted || !open) return null;

  return createPortal(
    <div style={position} className={className}>
      {children}
    </div>,
    document.body
  );
}
