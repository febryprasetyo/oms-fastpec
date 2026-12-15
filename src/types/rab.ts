export const RAB_CATEGORIES = ["material", "jasa", "transport", "lainnya"] as const;
export type RabCategory = (typeof RAB_CATEGORIES)[number];

export const RAB_WORK_TYPES = ["instalasi", "maintenance", "kalibrasi", "lainnya"] as const;
export type RabWorkType = (typeof RAB_WORK_TYPES)[number];

export const RAB_STATUSES = ["draft", "submitted", "approved", "rejected"] as const;
export type RabStatus = (typeof RAB_STATUSES)[number];

export interface RabMasterItem {
  id: number;
  code: string | null;
  name: string;
  category: RabCategory;
  unit: string;
  unit_price: number;
  description: string | null;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export const RAB_ROUNDING_UNITS = [0, 1000, 10000, 100000, 1000000] as const;

export interface RabItem {
  id?: number;
  master_item_id: number | null;
  section: string;
  category: RabCategory;
  description: string;
  volume: number;
  unit: string;
  unit_price: number;
  total_price?: number;
  sort_order?: number;
}

export interface Rab {
  id: string;
  rab_no: string;
  title: string;
  work_type: RabWorkType;
  station_id: number | null;
  station_name: string | null;
  client_name: string | null;
  location: string | null;
  rab_date: string;
  notes: string | null;
  overhead_percent: number;
  discount_amount: number;
  tax_percent: number;
  subtotal: number;
  overhead_amount: number;
  tax_amount: number;
  grand_total: number;
  rounding_unit: number;
  rounded_total: number;
  location_count: number;
  final_total: number;
  status: RabStatus;
  created_by: number;
  created_by_name: string | null;
  created_by_username: string | null;
  approved_by: number | null;
  approved_by_name: string | null;
  approved_by_username: string | null;
  approved_at: string | null;
  reject_note: string | null;
  created_at: string;
  updated_at: string;
  items?: RabItem[];
}

export interface RabPayload {
  title: string;
  work_type: RabWorkType;
  station_id: number | null;
  client_name: string | null;
  location: string | null;
  rab_date: string;
  notes: string | null;
  overhead_percent: number;
  discount_amount: number;
  tax_percent: number;
  rounding_unit: number;
  location_count: number;
  items: Omit<RabItem, "id" | "total_price" | "sort_order">[];
}

export interface RabMasterItemPayload {
  code: string | null;
  name: string;
  category: RabCategory;
  unit: string;
  unit_price: number;
  description: string | null;
  is_active: boolean;
}

export interface RabListResult {
  items: Rab[];
  total: number;
}
