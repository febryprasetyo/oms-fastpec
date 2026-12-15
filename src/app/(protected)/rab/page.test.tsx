import React from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Rab, RabStatus } from "@/types/rab";
import RabListPage from "./page";

const hooks = vi.hoisted(() => ({
  useRabs: vi.fn(),
  useRabAuth: vi.fn(),
  useApproveRab: vi.fn(),
  useDeleteRab: vi.fn(),
  useDuplicateRab: vi.fn(),
  useRejectRab: vi.fn(),
}));
vi.mock("@/hook/useRab", () => hooks);
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

const makeRab = (id: string, status: RabStatus): Rab =>
  ({
    id,
    rab_no: `00${id}/RAB/CMC/XII/2026`,
    title: `Pekerjaan ${id}`,
    work_type: "maintenance",
    client_name: "KLHK",
    station_name: null,
    rab_date: "2026-12-15",
    grand_total: 1_250_000,
    final_total: 1_250_000,
    location_count: 1,
    status,
    created_by_name: "Budi",
  }) as Rab;

describe("RabListPage", () => {
  beforeEach(() => {
    hooks.useRabs.mockReturnValue({
      data: { items: [makeRab("1", "draft"), makeRab("2", "submitted"), makeRab("3", "approved"), makeRab("4", "rejected")], total: 4 },
      isLoading: false,
    });
    for (const key of ["useApproveRab", "useDeleteRab", "useDuplicateRab", "useRejectRab"] as const) {
      hooks[key].mockReturnValue({ mutateAsync: vi.fn(), isPending: false });
    }
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("menampilkan status, total rupiah, dan tindakan sesuai status untuk admin", () => {
    hooks.useRabAuth.mockReturnValue({ isAdmin: true });
    render(<RabListPage />);

    expect(screen.getByText("Draf")).toBeInTheDocument();
    expect(screen.getByText("Diajukan")).toBeInTheDocument();
    expect(screen.getByText("Disetujui")).toBeInTheDocument();
    expect(screen.getByText("Ditolak")).toBeInTheDocument();
    expect(screen.getAllByText("Rp 1.250.000")).toHaveLength(4);
    expect(screen.getAllByRole("link", { name: "Edit RAB" }).map((link) => link.getAttribute("href"))).toEqual(["/rab/edit/1", "/rab/edit/4"]);
    expect(screen.getAllByRole("button", { name: "Hapus RAB" })).toHaveLength(2);
    expect(screen.getByRole("button", { name: "Setujui RAB" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Tolak RAB" })).toBeInTheDocument();
  });

  it("menyembunyikan tombol setujui/tolak untuk engineering", () => {
    hooks.useRabAuth.mockReturnValue({ isAdmin: false });
    render(<RabListPage />);

    expect(screen.queryByRole("button", { name: "Setujui RAB" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Tolak RAB" })).not.toBeInTheDocument();
  });
});
