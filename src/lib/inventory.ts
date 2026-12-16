import type { Section, Warehouse } from '../types/types';

export type BatchWithLocation = {
  id: string;
  lot: string;
  expiry_date: string;
  quantity: number;
  products: { id: string; name: string; dci: string };
  warehouseId: string;
  warehouseName: string;
  sectionId: string;
  sectionName: string;
  floorId: string;
  floorName: string;
};

/** Formats ISO date `YYYY-MM-DD` to `MM/YYYY` for display. */
export function formatMonthYear(isoDate?: string | null): string {
  if (!isoDate) return '';
  const [year, month] = isoDate.split('-');
  if (!year || !month) return isoDate;
  return `${month}/${year}`;
}

/** Formats ISO timestamp to `MM/YYYY` for transfer history cards. */
export function formatMovementDate(isoDate?: string | null): string {
  if (!isoDate) return '';
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return '';
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${month}/${year}`;
}

/** Formats distinct medicine count in natural Arabic. */
export function formatMedicineCount(count: number): string {
  if (count === 0) return 'فارغ';
  if (count === 1) return 'دواء واحد';
  if (count === 2) return 'دواءان';
  if (count <= 10) return `${count} أدوية`;
  return `${count} دواء`;
}

/** Flattens all stock batches in a warehouse with warehouse, section & floor metadata. */
export function getWarehouseBatches(warehouse?: Warehouse | null): BatchWithLocation[] {
  const warehouseId = warehouse?.id ?? '';
  const warehouseName = warehouse?.name ?? '';
  const sections = warehouse?.sections ?? [];
  return sections.flatMap((section) =>
    (section.floors ?? []).flatMap((floor) =>
      (floor.stock_batches ?? []).map((batch) => ({
        ...batch,
        warehouseId,
        warehouseName,
        sectionId: section.id,
        sectionName: section.name,
        floorId: floor.id,
        floorName: floor.name,
      }))
    )
  );
}

/** Flattens all stock batches across every warehouse. */
export function getAllWarehousesBatches(warehouses: Warehouse[]): BatchWithLocation[] {
  return warehouses.flatMap((warehouse) => getWarehouseBatches(warehouse));
}

/** Counts distinct product names across an array of sections. */
export function countDistinctProductsInSections(sections: Section[]): number {
  return new Set(
    sections.flatMap((section) =>
      (section.floors ?? []).flatMap((floor) =>
        (floor.stock_batches ?? []).map((batch) => batch.products?.name).filter(Boolean)
      )
    )
  ).size;
}

/** Counts distinct product names in a single section. */
export function countDistinctProductsInSection(section: Section): number {
  return countDistinctProductsInSections([section]);
}

/** Resolves the product name for a stock movement history record. */
export function getHistoryProductName(item: any): string {
  return item?.product_name ?? item?.stock_batches?.products?.name ?? 'دواء غير معروف';
}

/** Formats sync time as `HH:MM`. */
export function formatSyncTime(date: Date | null): string {
  if (!date) return '--:--';
  return date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}
