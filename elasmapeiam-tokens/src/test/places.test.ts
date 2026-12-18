import { describe, expect, it } from "vitest";
import { confirmedAgo, rowToPlace } from "@/data/places";

const base = {
  id: "1",
  nome: "Shopping Light",
  tipo: "bicicletario" as const,
  bairro: "República",
  endereco: "R. Cel. Xavier de Toledo, 23",
  lat: -23.5467,
  lng: -46.6386,
  criterios: {},
  status: "desconhecido" as const,
  confirmacoes: 0,
  ultima_confirmacao: null,
};

describe("tipo de vaga no card", () => {
  it("mostra o tipo informado no subtítulo", () => {
    expect(rowToPlace({ ...base, tipo_vaga: "estacionamento" }).subtitle).toBe(
      "Estacionamento · República",
    );
    expect(rowToPlace({ ...base, tipo_vaga: "paraciclo" }).subtitle).toBe("Paraciclo · República");
  });

  it("usa um rótulo genérico quando o tipo não foi informado", () => {
    expect(rowToPlace({ ...base, tipo_vaga: null }).subtitle).toBe("Vaga para bike · República");
  });

  it("lugar importado sem confirmação aparece como não confirmado", () => {
    const place = rowToPlace({ ...base, tipo_vaga: "estacionamento" });
    expect(place.statusLabel).toBe("Não confirmado");
    expect(place.lastConfirmed).toBeUndefined();
  });
});

describe("tempo desde a última confirmação", () => {
  const now = new Date("2026-12-03T12:00:00-03:00");
  it("mostra em meses", () => {
    expect(confirmedAgo("2026-10-20T12:00:00-03:00", now)).toBe("Confirmado há 1 mês");
    expect(confirmedAgo("2026-09-03T12:00:00-03:00", now)).toBe("Confirmado há 3 meses");
    expect(confirmedAgo("2025-10-01T12:00:00-03:00", now)).toBe("Confirmado há mais de 1 ano");
  });

  it("lugar confirmado aparece como funcionando, com o tempo em meses", () => {
    const place = rowToPlace({ ...base, status: "funcionando", confirmacoes: 1, ultima_confirmacao: "2026-09-03T12:00:00-03:00" as never });
    expect(place.statusLabel).toBe("Funcionando");
    expect(place.lastConfirmed).toMatch(/^Confirmado há/);
  });
});

describe("como chegar e subtítulo", () => {
  it("a dica de acesso sai das pílulas e vai para o campo access", () => {
    const place = rowToPlace({ ...base, criterios: { dica_de_acesso: "Entrada pela rampa da R. Augusta", custo: "gratuito" } });
    expect(place.access).toBe("Entrada pela rampa da R. Augusta");
    expect(place.criteria.some(c => c.startsWith("Acesso"))).toBe(false);
    expect(place.criteria).toContain("Gratuito");
  });

  it("subtítulo mostra só o tipo, sem bairro", async () => {
    const { placeSubtitle } = await import("@/data/mock-places");
    const place = rowToPlace({ ...base, tipo_vaga: "estacionamento" });
    expect(placeSubtitle(place, null)).toBe("Estacionamento");
  });
});

describe("o que levar", () => {
  it("vira a linha Leve, fora das pílulas de critério", () => {
    const p = rowToPlace({ ...base, criterios: { o_que_levar: ["ulock"], coberto: "sim" } });
    expect(p.bring).toBe("cadeado");
    expect(p.criteria.some(c => c.startsWith("Leve"))).toBe(false);
  });
  it("tudo de travar a bike vira só cadeado; outros itens continuam", () => {
    expect(rowToPlace({ ...base, criterios: { o_que_levar: ["próprio cadeado", "u-lock", "U lock", "trava pro quadro"] } }).bring).toBe("cadeado");
    expect(rowToPlace({ ...base, criterios: { o_que_levar: ["documento de identidade", "RG", "cadeado"] } }).bring).toBe("cadeado, documento com foto");
  });
  it("sem itens, não mostra a linha", () => {
    expect(rowToPlace({ ...base, criterios: { o_que_levar: [] } }).bring).toBeUndefined();
  });
});

describe("confirmação recente (menos de 1 mês)", () => {
  const now = new Date("2026-12-08T10:00:00-03:00");
  it("usa hoje, ontem, dias e semanas", () => {
    expect(confirmedAgo("2026-12-08T08:00:00-03:00", now)).toBe("Confirmado hoje");
    expect(confirmedAgo("2026-12-07T23:30:00-03:00", now)).toBe("Confirmado ontem");
    expect(confirmedAgo("2026-12-05T12:00:00-03:00", now)).toBe("Confirmado há 3 dias");
    expect(confirmedAgo("2026-12-01T12:00:00-03:00", now)).toBe("Confirmado há 1 semana");
    expect(confirmedAgo("2026-11-20T12:00:00-03:00", now)).toBe("Confirmado há 2 semanas");
  });
  it("segue o dia de São Paulo, não o UTC", () => {
    // 07/12 às 23h30 em SP já é 08/12 em UTC; continua sendo "ontem" para a ciclista.
    expect(confirmedAgo("2026-12-08T02:30:00Z", now)).toBe("Confirmado ontem");
  });
});

describe("ícones dos critérios", () => {
  it("cada pílula tem o ícone do critério; custo usa cifrão", async () => {
    const { criterionIconFor } = await import("@/design-system/elasmapeiam-library-4342f4/lib/criteria");
    expect(criterionIconFor("Coberto")).toBe("Umbrella");
    expect(criterionIconFor("Prende o quadro")).toBe("KeyRound");
    expect(criterionIconFor("Cadastro na entrada")).toBe("IdCard");
    expect(criterionIconFor("Gratuito")).toBe("CircleDollarSign");
    expect(criterionIconFor("Pago: R$ 5")).toBe("CircleDollarSign");
    expect(criterionIconFor("Algo desconhecido")).toBeUndefined();
  });
});

describe("horário de funcionamento (09/12)", () => {
  it("vira linha própria e não entra em 'Costuma lotar'", async () => {
    const { describeCriteria } = await import("@/design-system/elasmapeiam-library-4342f4/lib/criteria");
    const d = describeCriteria({ horario: "10h às 20h", costuma_lotar: "sim" });
    expect(d.hours).toBe("10h às 20h");
    expect(d.attention).toContain("Costuma lotar");
    expect(describeCriteria({ horario: "  " }).hours).toBeUndefined();
  });
});

describe("o que levar: documento com um nome só (09/12)", () => {
  it("RG, documento de identidade e CNH viram 'documento com foto'", async () => {
    const { describeCriteria } = await import("@/design-system/elasmapeiam-library-4342f4/lib/criteria");
    expect(describeCriteria({ o_que_levar: ["documento de identidade", "RG"] }).bring).toBe("documento com foto");
    expect(describeCriteria({ o_que_levar: ["u-lock", "CNH"] }).bring).toBe("cadeado, documento com foto");
  });
});

describe("linha de status do card (09/12)", () => {
  it("(17/12) status + há quanto tempo, sem 'confirmado'; não confirmado só o status; tipo vai no fim", async () => {
    const { renderToStaticMarkup } = await import("react-dom/server");
    const { createElement } = await import("react");
    const { StatusLine } = await import("@/design-system/elasmapeiam-library-4342f4/components/ui/place-card");
    const html = (p: Record<string, unknown>) => renderToStaticMarkup(createElement(StatusLine, p)).replace(/<[^>]+>/g, "");
    expect(html({ status: "safe", statusLabel: "Funcionando", lastConfirmed: "Confirmado há 3 meses" })).toBe("Funcionando · há 3 meses");
    expect(html({ status: "unconfirmed", statusLabel: "Não confirmado", lastConfirmed: "Confirmado há 3 meses" })).toBe("Não confirmado");
    expect(html({ status: "closed", statusLabel: "Fechado", lastConfirmed: "Confirmado há 2 dias" })).toBe("Fechado · há 2 dias");
    expect(html({ status: "safe", statusLabel: "Funcionando", lastConfirmed: "Confirmado há 1 semana", extra: "Estacionamento" })).toBe("Funcionando · há 1 semana · Estacionamento");
  });
});
