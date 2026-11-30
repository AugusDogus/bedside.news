"use client";

import { useEffect } from "react";
import { PageDraftStore } from "@/components/page-draft-store";

// The draft from /new became this page, so this browser can forget it.
export function ClearDraft() {
  useEffect(() => {
    PageDraftStore.clear();
  }, []);
  return null;
}
