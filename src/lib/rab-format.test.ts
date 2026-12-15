import { describe, expect, it } from "vitest";
import { calculateRabTotals, formatRabDate, formatRupiah, groupRabItemsBySection, sectionLetter } from "./rab-format";

describe("rab-format", () => {
  it("menghitung total sama seperti backend", () => {
    expect(
      calculateRabTotals(
        [
          { volume: 2, unit_price: 1_000_000 },
          { volume: 1, unit_price: 500_000 },
        ],
        10,
        50_000,
        11,
      ),
    ).toEqual({ subtotal: 2_500_000, overhead_amount: 250_000, tax_amount: 297_000, grand_total: 2_997_000, rounded_total: 2_997_000, final_total: 2_997_000 });
  });

  it("membulatkan ke bawah dan mengalikan jumlah lokasi seperti RAB KLHK 17 lokasi", () => {
    const totals = calculateRabTotals([{ volume: 1, unit_price: 819_861_344 }], 0, 0, 11, 1_000_000, 17);
    expect(totals.rounded_total).toBe(910_000_000);
    expect(totals.final_total).toBe(15_470_000_000);
  });

  it("mengelompokkan item per bagian sesuai urutan", () => {
    expect(groupRabItemsBySection([{ section: "X" }, { section: "Y" }, { section: "X" }]).map((g) => g.title)).toEqual(["X", "Y"]);
    expect([0, 25, 26].map(sectionLetter)).toEqual(["A", "Z", "AA"]);
  });

  it("tidak menghasilkan total negatif saat diskon melebihi jumlah", () => {
    expect(calculateRabTotals([{ volume: 1, unit_price: 100 }], 0, 1_000, 11).grand_total).toBe(0);
  });

  it("memformat rupiah dan tanggal Indonesia", () => {
    expect(formatRupiah(1_250_000)).toBe("Rp 1.250.000");
    expect(formatRabDate("2026-12-15")).toBe("15 Desember 2026");
  });
});
