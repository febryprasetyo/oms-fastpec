import React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Rab } from "@/types/rab";
import { RabForm } from "./RabForm";

const { useStations, useRabMasterItems } = vi.hoisted(() => ({ useStations: vi.fn(), useRabMasterItems: vi.fn() }));
vi.mock("@/hook/useCalibration", () => ({ useStations }));
vi.mock("@/hook/useRab", () => ({ useRabMasterItems }));

const existing: Rab = {
  id: "rab-1",
  rab_no: "001/RAB/CMC/XII/2026",
  title: "Instalasi Stasiun 315",
  work_type: "instalasi",
  station_id: null,
  station_name: null,
  client_name: "KLHK",
  location: "Bali",
  rab_date: "2026-12-15",
  notes: null,
  overhead_percent: 10,
  discount_amount: 0,
  tax_percent: 11,
  rounding_unit: 0,
  rounded_total: 3_052_500,
  location_count: 1,
  final_total: 3_052_500,
  subtotal: 2_500_000,
  overhead_amount: 250_000,
  tax_amount: 302_500,
  grand_total: 3_052_500,
  status: "draft",
  created_by: 2,
  created_by_name: "Budi",
  created_by_username: "budi",
  approved_by: null,
  approved_by_name: null,
  approved_by_username: null,
  approved_at: null,
  reject_note: null,
  created_at: "2026-12-15T00:00:00Z",
  updated_at: "2026-12-15T00:00:00Z",
  items: [
    { id: 1, master_item_id: 5, section: "Peralatan", category: "material", description: "Sensor pH", volume: 2, unit: "unit", unit_price: 1_000_000, total_price: 2_000_000 },
    { id: 2, master_item_id: null, section: "Jasa", category: "jasa", description: "Teknisi", volume: 1, unit: "OH", unit_price: 500_000, total_price: 500_000 },
  ],
};

describe("RabForm", () => {
  beforeEach(() => {
    useStations.mockReturnValue({ data: [] });
    useRabMasterItems.mockReturnValue({
      data: [{ id: 9, code: "TR-01", name: "Tiket pesawat", category: "transport", unit: "org", unit_price: 3_000_000, description: null, is_active: true }],
    });
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("menampilkan total langsung dan mengirim payload bersih", async () => {
    const onSubmit = vi.fn();
    render(<RabForm initial={existing} submitLabel="Simpan" onSubmit={onSubmit} onCancel={vi.fn()} />);

    expect(screen.getByText("Rp 3.052.500")).toBeInTheDocument();

    expect(screen.getByLabelText("Judul bagian A")).toHaveValue("Peralatan");
    expect(screen.getByLabelText("Judul bagian B")).toHaveValue("Jasa");

    fireEvent.change(screen.getByLabelText("Cari master harga bagian B"), { target: { value: "tiket" } });
    fireEvent.click(screen.getByRole("button", { name: /Tiket pesawat/ }));
    expect(screen.getByLabelText("Uraian item B2")).toHaveValue("Tiket pesawat");
    // 2.5jt + 3jt = 5.5jt; overhead 550rb; PPN 11% dari 6.05jt = 665.5rb
    expect(screen.getByText("Rp 6.715.500")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Jumlah Lokasi"), { target: { value: "17" } });
    expect(screen.getByText("Total 17 Lokasi")).toBeInTheDocument();
    expect(screen.getByText("Rp 114.163.500")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Simpan" }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(onSubmit.mock.calls[0][0]).toEqual({
      title: "Instalasi Stasiun 315",
      work_type: "instalasi",
      station_id: null,
      client_name: "KLHK",
      location: "Bali",
      rab_date: "2026-12-15",
      notes: null,
      overhead_percent: 10,
      discount_amount: 0,
      tax_percent: 11,
      rounding_unit: 0,
      location_count: 17,
      items: [
        { master_item_id: 5, section: "Peralatan", category: "material", description: "Sensor pH", volume: 2, unit: "unit", unit_price: 1_000_000 },
        { master_item_id: null, section: "Jasa", category: "jasa", description: "Teknisi", volume: 1, unit: "OH", unit_price: 500_000 },
        { master_item_id: 9, section: "Jasa", category: "transport", description: "Tiket pesawat", volume: 1, unit: "org", unit_price: 3_000_000 },
      ],
    });
  });

  it("menolak kirim jika judul kosong dan item tidak lengkap", async () => {
    const onSubmit = vi.fn();
    render(<RabForm submitLabel="Simpan Draf" onSubmit={onSubmit} onCancel={vi.fn()} />);

    fireEvent.click(screen.getByRole("button", { name: "Simpan Draf" }));

    expect(await screen.findByText("Judul pekerjaan wajib diisi")).toBeInTheDocument();
    expect(screen.getByText("Judul bagian wajib diisi")).toBeInTheDocument();
    expect(screen.getByText("Uraian wajib diisi")).toBeInTheDocument();
    expect(screen.getByText("Satuan wajib diisi")).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
