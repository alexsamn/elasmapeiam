import { describe, expect, it, vi } from "vitest";
import { copyPlace, directionsUrl } from "@/lib/place-actions";

const place = { title: "Paraciclo Largo da Batata", address: "Largo da Batata, Pinheiros", position: [-23.5668, -46.6936] as [number, number] };
const url = "https://www.google.com/maps/dir/?api=1&destination=-23.5668,-46.6936&travelmode=bicycling";

describe("Map place actions", () => {
  it("opens cycling directions to the place coordinates", () => {
    expect(directionsUrl(place)).toBe(url);
  });
  it("Copiar copia nome, endereço e link de rota", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    expect(await copyPlace(place, { writeText })).toBe(true);
    expect(writeText).toHaveBeenCalledWith(`Paraciclo Largo da Batata\nLargo da Batata, Pinheiros\n${url}`);
  });
  it("Copiar avisa quando o navegador não deixa copiar", async () => {
    expect(await copyPlace(place, undefined)).toBe(false);
    expect(await copyPlace(place, { writeText: vi.fn().mockRejectedValue(new Error("Denied")) })).toBe(false);
  });
});
