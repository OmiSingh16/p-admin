export type Batch = {
  id?: string;
  batch_number: string | null;
  expiry_month: number;
  expiry_year: number;
  quantity: number;
};

export type InventoryMedicine = {
  id: string;
  brand_name: string;
  generic_name: string | null;
  strength: string | null;
  form: string;
  manufacturer: string | null;
  unit_label: string;
  reorder_level: number;
  mrp: number | null;
  show_on_website: boolean;
  show_mrp: boolean;
  category_id: string | null;
  categories: { name_en: string; name_hi: string | null } | null;
  medicine_batches: Batch[];
};

export type StockStatus = "in_stock" | "low_stock" | "out_of_stock";

export function getSellableQty(batches: Batch[]): number {
  const now = new Date();
  const nowKey = now.getFullYear() * 12 + (now.getMonth() + 1);
  return batches
    .filter((b) => b.expiry_year * 12 + b.expiry_month >= nowKey)
    .reduce((sum, b) => sum + (b.quantity ?? 0), 0);
}

export function getStockStatus(
  sellable: number,
  reorderLevel: number
): StockStatus {
  if (sellable <= 0) return "out_of_stock";
  if (sellable <= reorderLevel) return "low_stock";
  return "in_stock";
}