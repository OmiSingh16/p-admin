"use client";

import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { TriangleAlert } from "lucide-react";
import { getPublishStatus } from "@/lib/publish-utils";

export function PublishBanner() {
  const t = useTranslations("publish");
  const [dismissed, setDismissed] = useState(false);

  const { data } = useQuery({
    queryKey: ["publish-status"],
    queryFn: getPublishStatus,
    refetchInterval: 30000,
  });

  // Reset dismissed jab changeCount badle
  const prevCount = useRef(data?.changeCount ?? 0);
  useEffect(() => {
    if ((data?.changeCount ?? 0) !== prevCount.current) {
      setDismissed(false);
      prevCount.current = data?.changeCount ?? 0;
    }
  }, [data?.changeCount]);

  if (!data?.hasChanges || dismissed) return null;

  return (
    <div className="bg-amber-50/80 backdrop-blur rounded-2xl border border-amber-200/80 shadow-[0_1px_3px_rgba(16,35,31,0.04)] px-4 py-2.5 flex items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
          <TriangleAlert size={16} />
        </div>
        <p className="text-[13px] text-amber-800 font-medium truncate">
          {t("unpublishedChanges", { count: data.changeCount })}
        </p>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <Link
          href="/public-website"
          className="h-8 px-3.5 rounded-xl bg-[#0e7a53] text-white text-[13px] font-medium hover:bg-[#0c6a48] inline-flex items-center shadow-[0_4px_12px_rgba(14,122,83,0.25)] transition-colors"
        >
          {t("reviewAndPublish")}
        </Link>
        <button
          onClick={() => setDismissed(true)}
          className="text-[13px] text-amber-700/80 hover:text-amber-900 px-1"
        >
          {t("later")}
        </button>
      </div>
    </div>
  );
}