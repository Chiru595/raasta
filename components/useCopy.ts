"use client";

import { useCallback, useRef, useState } from "react";

/** Copy text to the clipboard with a fallback for non-secure (http LAN) origins. */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through */
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const okCopy = document.execCommand("copy");
    document.body.removeChild(ta);
    return okCopy;
  } catch {
    return false;
  }
}

/** `copy(text, key)` plus `copy.copied` = the key copied in the last 2 s. */
export function useCopy() {
  const [copied, setCopied] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const fn = useCallback(async (text: string, key: string) => {
    if (await copyText(text)) {
      setCopied(key);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(null), 2000);
    }
  }, []);
  return Object.assign(fn, { copied });
}
