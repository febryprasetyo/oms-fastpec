import React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Rab } from "@/types/rab";
import { RabForm } from "./RabForm";

const { useStations, useRabMasterItems, getReports } = vi.hoisted(() => ({ useStations: vi.fn(), useRabMasterItems: vi.fn(), getReports: vi.fn() }));
vi.mock("@/hook/useCalibration", () => ({ useStations }));
vi.mock("@/hook/useRab", () => ({ useRabMasterItems, useRabAuth: () => ({ token: "tok", role: "adm", isAdmin: true, userName: "Admin" }) }));
vi.mock("@/services/api/reports", () => ({ getReports }));

// Radix Select butuh API pointer & scroll yang tidak ada di jsdom.
Object.assign(window.HTMLElement.prototype, {
  hasPointerCapture: () => false,
  releasePointerCapture: () => undefined,
  scrollIntoView: () => undefined,
});
const pick = async (combobox: string, option: string | RegExp) => {
  fireEvent.keyDown(screen.getByRole("combobox", { name: combobox }), { key: "Enter" });
  fireEvent.keyDown(await screen.findByRole("option", { name: option }), { key: "Enter" });
};

const createClient = () => new QueryClient({ defaultOptions: { queries: { retry: false } } });
const renderForm = (ui: React.ReactElement) => render(<QueryClientProvider client={createClient()}>{ui}</QueryClientProvider>);

const noDocument = {
  company: "cmc",
  document_type: "rab",
  letter_no: null,
  letter_subject: null,
  recipient: null,
  letter_place: null,
  letter_intro: null,
  letter_terms: null,
  report_id: null,
  ba_enabled: false,
  ba_no: null,
  ba_date: null,
  ba_station_name: null,
  ba_location: null,
  ba_damages: null,
  ba_chronology: null,
  ba_impact: null,
} as const;

const existing: Rab = {
  ...noDocument,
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
    renderForm(<RabForm initial={existing} submitLabel="Simpan" onSubmit={onSubmit} onCancel={vi.fn()} />);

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
      ...noDocument,
      items: [
        { master_item_id: 5, section: "Peralatan", category: "material", description: "Sensor pH", volume: 2, unit: "unit", unit_price: 1_000_000 },
        { master_item_id: null, section: "Jasa", category: "jasa", description: "Teknisi", volume: 1, unit: "OH", unit_price: 500_000 },
        { master_item_id: 9, section: "Jasa", category: "transport", description: "Tiket pesawat", volume: 1, unit: "org", unit_price: 3_000_000 },
      ],
    });
  });

  it("menolak kirim jika judul kosong dan item tidak lengkap", async () => {
    const onSubmit = vi.fn();
    renderForm(<RabForm submitLabel="Simpan Draf" onSubmit={onSubmit} onCancel={vi.fn()} />);

    fireEvent.click(screen.getByRole("button", { name: "Simpan Draf" }));

    expect(await screen.findByText("Judul pekerjaan wajib diisi")).toBeInTheDocument();
    expect(screen.getByText("Judul bagian wajib diisi")).toBeInTheDocument();
    expect(screen.getByText("Uraian wajib diisi")).toBeInTheDocument();
    expect(screen.getByText("Satuan wajib diisi")).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("surat penawaran LBL dengan BA dari laporan", async () => {
    useStations.mockReturnValue({ data: [{ id: "315", name: "KLHK301", address: "Sungai Ciliwung" }] });
    getReports.mockResolvedValue({ data: [{ id: 7, title: "PSU mati", description: "Tersambar petir", status: "Open", station_uuid: "x" }] });
    const onSubmit = vi.fn();
    renderForm(<RabForm initial={{ ...existing, station_id: 315 }} submitLabel="Simpan" onSubmit={onSubmit} onCancel={vi.fn()} />);

    await pick("Jenis dokumen", "Surat Penawaran Harga");
    expect(screen.getByLabelText("Perihal")).toHaveValue("Surat Penawaran Harga");
    expect((screen.getByLabelText("Kalimat pembuka") as HTMLTextAreaElement).value).toContain("PT. CAHAYA MAS CEMERLANG");

    await pick("Perusahaan penerbit", /Laut Bumi Langit/);
    expect((screen.getByLabelText("Kalimat pembuka") as HTMLTextAreaElement).value).toContain("PT. LAUT BUMI LANGIT");

    fireEvent.click(screen.getByRole("button", { name: "Simpan" }));
    expect(await screen.findByText("Tujuan surat (Kepada Yth) wajib diisi")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Kepada Yth"), { target: { value: "Kepala Pusdatin KLH" } });

    fireEvent.click(screen.getByLabelText("Lampirkan Berita Acara Kerusakan"));
    expect(screen.getByLabelText("Nama stasiun")).toHaveValue("KLHK301");
    expect(screen.getByLabelText("Tanggal BA")).toHaveValue("2026-12-15");
    await pick("Laporan terkait", /#7 PSU mati/);
    expect(screen.getByLabelText("Kronologi kejadian (opsional)")).toHaveValue("Tersambar petir");
    fireEvent.change(screen.getByLabelText("Jenis peralatan 1"), { target: { value: "Panel" } });
    fireEvent.change(screen.getByLabelText("Nama alat 1"), { target: { value: "PSU 24 V" } });

    fireEvent.click(screen.getByRole("button", { name: "Simpan" }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(onSubmit.mock.calls[0][0]).toMatchObject({
      company: "lbl",
      document_type: "penawaran",
      recipient: "Kepala Pusdatin KLH",
      letter_subject: "Surat Penawaran Harga",
      letter_place: "Jakarta",
      report_id: 7,
      ba_enabled: true,
      ba_date: "2026-12-15",
      ba_station_name: "KLHK301",
      ba_location: "Bali",
      ba_damages: [{ equipment: "Panel", tool_name: "PSU 24 V", status: "Mati Total" }],
      ba_chronology: "Tersambar petir",
    });
  });
});
