"use client";

import { useTranslations } from "next-intl";
import { getSellableQty, getStockStatus, type InventoryMedicine } from "@/types/inventory";

type Props = {
  medicines: InventoryMedicine[];
  value: string;
  onChange: (v: string) => void;
};

const DOT_STYLE: Record<string, string> = {
  all: "bg-slate-400",
  in_stock: "bg-emerald-500",
  low_stock: "bg-amber-500",
  out_of_stock: "bg-rose-500",
};

export function StatusChips({ medicines, value, onChange }: Props) {
  const t = useTranslations("inventory");

  const counts = {
    all: medicines.length,
    in_stock: 0,
    low_stock: 0,
    out_of_stock: 0,
  };

  for (const m of medicines) {
    const sellable = getSellableQty(m.medicine_batches);
    const status = getStockStatus(sellable, m.reorder_level);
    counts[status]++;
  }

  const chips = [
    { key: "all", label: t("chips.all"), count: counts.all },
    { key: "in_stock", label: t("chips.inStock"), count: counts.in_stock },
    { key: "low_stock", label: t("chips.lowStock"), count: counts.low_stock },
    { key: "out_of_stock", label: t("chips.outOfStock"), count: counts.out_of_stock },
  ];

  return (
    <div className="flex flex-wrap gap-2">
      {chips.map((c) => {
        const active = value === c.key;
        return (
          <button
            key={c.key}
            onClick={() => onChange(c.key)}
            className={`h-9 px-3.5 rounded-xl text-[13px] font-medium border inline-flex items-center gap-2 transition-all ${
              active
                ? "bg-[#0e7a53] text-white border-[#0e7a53] shadow-[0_4px_12px_rgba(14,122,83,0.25)]"
                : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
            }`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${DOT_STYLE[c.key]}`} />
            {c.label}
            <span
              className={`px-1.5 py-0.5 rounded-md text-[11px] font-semibold ${
                active ? "bg-white/20 text-white" : "bg-slate-100 text-slate-500"
              }`}
            >
              {c.count}
            </span>
          </button>
        );
      })}
    </div>
  );
}