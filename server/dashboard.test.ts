import { describe, expect, it, vi, beforeEach } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

// Mock user for context
const mockUser = {
  id: 1,
  openId: "test-user",
  email: "test@example.com",
  name: "Test User",
  loginMethod: "manus",
  role: "user" as const,
  createdAt: new Date(),
  updatedAt: new Date(),
  lastSignedIn: new Date(),
};

function createTestContext(authenticated = true): TrpcContext {
  return {
    user: authenticated ? mockUser : null,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: vi.fn(),
    } as unknown as TrpcContext["res"],
  };
}

describe("Dashboard APIs", () => {
  describe("dashboard.resumoExecutivo", () => {
    it("returns executive summary with contract counts", async () => {
      const ctx = createTestContext();
      const caller = appRouter.createCaller(ctx);

      const result = await caller.dashboard.resumoExecutivo();

      expect(result).toBeDefined();
      expect(typeof result.totalContratos).toBe("number");
      expect(typeof result.contratosAtivos).toBe("number");
      expect(typeof result.takeOrPayCount).toBe("number");
      expect(typeof result.movimentacaoCount).toBe("number");
      expect(typeof result.alertasTotal).toBe("number");
      expect(typeof result.eficienciaMedia).toBe("number");
      expect(typeof result.contratosSuperdimensionados).toBe("number");
    });

    it("has correct contract model counts", async () => {
      const ctx = createTestContext();
      const caller = appRouter.createCaller(ctx);

      const result = await caller.dashboard.resumoExecutivo();

      // Total should equal sum of models
      expect(result.totalContratos).toBe(result.takeOrPayCount + result.movimentacaoCount);
    });
  });

  describe("dashboard.mapa", () => {
    it("returns map data with ports and contracts", async () => {
      const ctx = createTestContext();
      const caller = appRouter.createCaller(ctx);

      const result = await caller.dashboard.mapa();

      expect(result).toBeDefined();
      expect(Array.isArray(result.portos)).toBe(true);
      expect(Array.isArray(result.contratos)).toBe(true);
    });

    it("contracts have required fields for map display", async () => {
      const ctx = createTestContext();
      const caller = appRouter.createCaller(ctx);

      const result = await caller.dashboard.mapa();

      if (result.contratos.length > 0) {
        const contrato = result.contratos[0];
        expect(contrato).toHaveProperty("portoNome");
        expect(contrato).toHaveProperty("modeloComercial");
        expect(contrato).toHaveProperty("diasAteVencimento");
        expect(contrato).toHaveProperty("kpis");
      }
    });
  });

  describe("dashboard.capacidade", () => {
    it("returns capacity data separated by contract model", async () => {
      const ctx = createTestContext();
      const caller = appRouter.createCaller(ctx);

      const result = await caller.dashboard.capacidade();

      expect(result).toBeDefined();
      expect(Array.isArray(result.takeOrPay)).toBe(true);
      expect(Array.isArray(result.movimentacao)).toBe(true);
    });

    it("Take-or-Pay contracts have utilization KPIs", async () => {
      const ctx = createTestContext();
      const caller = appRouter.createCaller(ctx);

      const result = await caller.dashboard.capacidade();

      if (result.takeOrPay.length > 0) {
        const contrato = result.takeOrPay[0];
        expect(contrato).toHaveProperty("kpis");
        if (contrato.kpis) {
          expect(contrato.kpis).toHaveProperty("utilizacaoPercentual");
          expect(contrato.kpis).toHaveProperty("volumeOcioso");
          expect(contrato.kpis).toHaveProperty("custoOciosidade");
        }
      }
    });

    it("Movimentacao contracts have peak usage KPIs", async () => {
      const ctx = createTestContext();
      const caller = appRouter.createCaller(ctx);

      const result = await caller.dashboard.capacidade();

      if (result.movimentacao.length > 0) {
        const contrato = result.movimentacao[0];
        expect(contrato).toHaveProperty("kpis");
        if (contrato.kpis) {
          expect(contrato.kpis).toHaveProperty("taxaOcupacaoPico");
          expect(contrato.kpis).toHaveProperty("margemSeguranca");
          expect(contrato.kpis).toHaveProperty("riscoGargalo");
        }
      }
    });
  });

  describe("dashboard.custos", () => {
    it("returns cost data with contracts and quotes", async () => {
      const ctx = createTestContext();
      const caller = appRouter.createCaller(ctx);

      const result = await caller.dashboard.custos();

      expect(result).toBeDefined();
      expect(Array.isArray(result.contratos)).toBe(true);
      expect(Array.isArray(result.cotacoes)).toBe(true);
    });

    it("contracts have effective cost and reduction potential", async () => {
      const ctx = createTestContext();
      const caller = appRouter.createCaller(ctx);

      const result = await caller.dashboard.custos();

      if (result.contratos.length > 0) {
        const contrato = result.contratos[0];
        expect(contrato).toHaveProperty("custoEfetivo");
        expect(contrato).toHaveProperty("potencialReducao");
        expect(typeof contrato.custoEfetivo).toBe("number");
        expect(typeof contrato.potencialReducao).toBe("number");
      }
    });
  });
});

describe("Portos API", () => {
  it("returns list of ports", async () => {
    const ctx = createTestContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.portos.list();

    expect(Array.isArray(result)).toBe(true);
    if (result.length > 0) {
      expect(result[0]).toHaveProperty("nome");
      expect(result[0]).toHaveProperty("uf");
      expect(result[0]).toHaveProperty("latitude");
      expect(result[0]).toHaveProperty("longitude");
    }
  });
});

describe("Terminais API", () => {
  it("returns list of terminals with port info", async () => {
    const ctx = createTestContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.terminais.list();

    expect(Array.isArray(result)).toBe(true);
    if (result.length > 0) {
      expect(result[0]).toHaveProperty("nomeTerminal");
      expect(result[0]).toHaveProperty("nomeOperador");
      expect(result[0]).toHaveProperty("portoNome");
    }
  });
});

describe("Contratos API", () => {
  it("returns list of contracts", async () => {
    const ctx = createTestContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.contratos.list();

    expect(Array.isArray(result)).toBe(true);
    if (result.length > 0) {
      expect(result[0]).toHaveProperty("modeloComercial");
      expect(["MOVIMENTACAO", "TAKE_OR_PAY"]).toContain(result[0].modeloComercial);
    }
  });

  it("returns contracts with details", async () => {
    const ctx = createTestContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.contratos.listComDetalhes();

    expect(Array.isArray(result)).toBe(true);
    if (result.length > 0) {
      // Contratos agora têm takeOrPayDetalhes ou movimentacaoDetalhes em vez de detalhes
      const contrato = result[0];
      if (contrato.modeloComercial === 'TAKE_OR_PAY') {
        expect(contrato).toHaveProperty("takeOrPayDetalhes");
      } else {
        expect(contrato).toHaveProperty("movimentacaoDetalhes");
      }
    }
  });
});

describe("Alertas API", () => {
  it("returns list of alerts", async () => {
    const ctx = createTestContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.alertas.list();

    expect(Array.isArray(result)).toBe(true);
    if (result.length > 0) {
      expect(result[0]).toHaveProperty("tipoAlerta");
      expect(result[0]).toHaveProperty("severidade");
      expect(result[0]).toHaveProperty("titulo");
      expect(result[0]).toHaveProperty("descricao");
    }
  });

  it("returns unread alerts", async () => {
    const ctx = createTestContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.alertas.naoLidos();

    expect(Array.isArray(result)).toBe(true);
  });
});

describe("Cotacoes API", () => {
  it("returns list of market quotes", async () => {
    const ctx = createTestContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.cotacoes.list();

    expect(Array.isArray(result)).toBe(true);
    if (result.length > 0) {
      expect(result[0]).toHaveProperty("valorUnitario");
      expect(result[0]).toHaveProperty("modeloComercialOfertado");
      expect(result[0]).toHaveProperty("capacidadeOfertadaM3");
    }
  });
});
