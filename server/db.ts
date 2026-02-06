import { eq, sql, and, desc } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { 
  InsertUser, users, 
  portos, terminais, contratos,
  contratosMovimentacaoDetalhes, contratosTakeOrPayDetalhes,
  usoTancagem, cotacoes, alertas,
  contratoProdutos, arquivosContrato,
  oportunidadesImportacao, portCalls, oportunidadePortosAlternativos,
  capacidadePlanejadaTancagem, alertasImportacao, documentosImportacao
} from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

// ========== USER FUNCTIONS ==========
export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// ========== PORTOS ==========
export async function createPorto(data: { nome: string; uf: string; latitude: string; longitude: string }) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  
  const result = await db.insert(portos).values({
    nome: data.nome,
    uf: data.uf,
    latitude: data.latitude,
    longitude: data.longitude,
  });
  
  return { id: Number(result[0].insertId) };
}

export async function getAllPortos() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(portos);
}

export async function getPortoById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(portos).where(eq(portos.id, id)).limit(1);
  return result[0] || null;
}

export async function updatePorto(id: number, data: { nome?: string; uf?: string; latitude?: string; longitude?: string }) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  
  const updateData: Record<string, string> = {};
  if (data.nome) updateData.nome = data.nome;
  if (data.uf) updateData.uf = data.uf;
  if (data.latitude) updateData.latitude = data.latitude;
  if (data.longitude) updateData.longitude = data.longitude;
  
  await db.update(portos).set(updateData).where(eq(portos.id, id));
  return { success: true };
}

export async function deletePorto(id: number) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  
  // Verificar se há terminais vinculados
  const terminaisVinculados = await db.select().from(terminais).where(eq(terminais.portoId, id));
  if (terminaisVinculados.length > 0) {
    throw new Error('Não é possível excluir o porto pois há terminais vinculados');
  }
  
  await db.delete(portos).where(eq(portos.id, id));
  return { success: true };
}

// ========== TERMINAIS ==========
export async function getAllTerminais() {
  const db = await getDb();
  if (!db) return [];
  return db.select({
    id: terminais.id,
    portoId: terminais.portoId,
    nomeOperador: terminais.nomeOperador,
    nomeTerminal: terminais.nomeTerminal,
    capacidadeTotalM3: terminais.capacidadeTotalM3,
    portoNome: portos.nome,
    portoUf: portos.uf,
    latitude: portos.latitude,
    longitude: portos.longitude,
  })
  .from(terminais)
  .innerJoin(portos, eq(terminais.portoId, portos.id));
}

export async function getTerminaisByPorto(portoId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(terminais).where(eq(terminais.portoId, portoId));
}

export async function updateTerminal(id: number, data: { nomeTerminal?: string; nomeOperador?: string; portoId?: number; capacidadeTotalM3?: number }) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  
  const updateData: Record<string, unknown> = {};
  if (data.nomeTerminal) updateData.nomeTerminal = data.nomeTerminal;
  if (data.nomeOperador) updateData.nomeOperador = data.nomeOperador;
  if (data.portoId) updateData.portoId = data.portoId;
  if (data.capacidadeTotalM3 !== undefined) updateData.capacidadeTotalM3 = data.capacidadeTotalM3;
  
  await db.update(terminais).set(updateData).where(eq(terminais.id, id));
  return { success: true };
}

export async function deleteTerminal(id: number) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  
  // Verificar se há contratos vinculados
  const contratosVinculados = await db.select().from(contratos).where(eq(contratos.terminalId, id));
  if (contratosVinculados.length > 0) {
    throw new Error('Não é possível excluir o terminal pois há contratos vinculados');
  }
  
  await db.delete(terminais).where(eq(terminais.id, id));
  return { success: true };
}

// ========== CONTRATOS ==========
export async function getAllContratos() {
  const db = await getDb();
  if (!db) return [];
  return db.select({
    id: contratos.id,
    terminalId: contratos.terminalId,
    numeroContrato: contratos.numeroContrato,
    dataInicio: contratos.dataInicio,
    dataFim: contratos.dataFim,
    status: contratos.status,
    modeloComercial: contratos.modeloComercial,
    produto: contratos.produto,
    nomeTerminal: terminais.nomeTerminal,
    nomeOperador: terminais.nomeOperador,
    portoId: terminais.portoId,
    portoNome: portos.nome,
    portoUf: portos.uf,
    latitude: portos.latitude,
    longitude: portos.longitude,
  })
  .from(contratos)
  .innerJoin(terminais, eq(contratos.terminalId, terminais.id))
  .innerJoin(portos, eq(terminais.portoId, portos.id));
}

export async function getContratoById(id: number) {
  const db = await getDb();
  if (!db) return null;
  
  const result = await db.select({
    id: contratos.id,
    terminalId: contratos.terminalId,
    dataInicio: contratos.dataInicio,
    dataFim: contratos.dataFim,
    status: contratos.status,
    modeloComercial: contratos.modeloComercial,
    produto: contratos.produto,
    nomeTerminal: terminais.nomeTerminal,
    nomeOperador: terminais.nomeOperador,
    portoId: terminais.portoId,
    portoNome: portos.nome,
    portoUf: portos.uf,
  })
  .from(contratos)
  .innerJoin(terminais, eq(contratos.terminalId, terminais.id))
  .innerJoin(portos, eq(terminais.portoId, portos.id))
  .where(eq(contratos.id, id))
  .limit(1);
  
  return result[0] || null;
}

export async function getContratoComDetalhes(id: number) {
  const db = await getDb();
  if (!db) return null;
  
  const contrato = await getContratoById(id);
  if (!contrato) return null;
  
  let detalhes = null;
  
  if (contrato.modeloComercial === 'TAKE_OR_PAY') {
    const result = await db.select()
      .from(contratosTakeOrPayDetalhes)
      .where(eq(contratosTakeOrPayDetalhes.contratoId, id))
      .limit(1);
    detalhes = result[0] || null;
  } else {
    const result = await db.select()
      .from(contratosMovimentacaoDetalhes)
      .where(eq(contratosMovimentacaoDetalhes.contratoId, id))
      .limit(1);
    detalhes = result[0] || null;
  }
  
  return { ...contrato, detalhes };
}

// ========== CONTRATOS COM DETALHES COMPLETOS ==========
export async function getContratosComDetalhes() {
  const db = await getDb();
  if (!db) return [];
  
  const contratosBase = await getAllContratos();
  const result = [];
  
  for (const contrato of contratosBase) {
    let takeOrPayDetalhes = null;
    let movimentacaoDetalhes = null;
    
    if (contrato.modeloComercial === 'TAKE_OR_PAY') {
      const det = await db.select()
        .from(contratosTakeOrPayDetalhes)
        .where(eq(contratosTakeOrPayDetalhes.contratoId, contrato.id))
        .limit(1);
      takeOrPayDetalhes = det[0] || null;
    } else {
      const det = await db.select()
        .from(contratosMovimentacaoDetalhes)
        .where(eq(contratosMovimentacaoDetalhes.contratoId, contrato.id))
        .limit(1);
      movimentacaoDetalhes = det[0] || null;
    }
    
    // Buscar produtos do contrato
    const produtos = await db.select()
      .from(contratoProdutos)
      .where(eq(contratoProdutos.contratoId, contrato.id));
    
    // Buscar arquivos do contrato
    const arquivos = await db.select()
      .from(arquivosContrato)
      .where(eq(arquivosContrato.contratoId, contrato.id));
    
    result.push({ 
      ...contrato, 
      takeOrPayDetalhes, 
      movimentacaoDetalhes,
      produtos,
      arquivos,
    });
  }
  
  return result;
}

// ========== USO DE TANCAGEM ==========
export async function getUsoByContrato(contratoId: number, meses: number = 6) {
  const db = await getDb();
  if (!db) return [];
  
  const result = await db.execute(sql`
    SELECT * FROM uso_tancagem
    WHERE contratoId = ${contratoId}
      AND dataRegistro >= DATE_SUB(CURDATE(), INTERVAL ${meses} MONTH)
    ORDER BY dataRegistro DESC
  `);
  
  return (result as unknown as [Array<{
    id: number;
    contratoId: number;
    dataRegistro: string;
    volumeMovimentadoM3: string;
    navio: string | null;
    operacao: string;
    createdAt: Date;
  }>, unknown])[0];
}

export async function getUsoMensalByContrato(contratoId: number) {
  const db = await getDb();
  if (!db) return [];
  
  const result = await db.execute(sql`
    SELECT 
      DATE_FORMAT(dataRegistro, '%Y-%m') as mes,
      SUM(CASE WHEN operacao = 'ENTRADA' THEN volumeMovimentadoM3 ELSE 0 END) as totalEntradas,
      SUM(CASE WHEN operacao = 'SAIDA' THEN volumeMovimentadoM3 ELSE 0 END) as totalSaidas,
      SUM(CASE WHEN operacao = 'ENTRADA' THEN volumeMovimentadoM3 ELSE 0 END) - SUM(CASE WHEN operacao = 'SAIDA' THEN volumeMovimentadoM3 ELSE 0 END) as saldoMes,
      SUM(volumeMovimentadoM3) as volumeTotal,
      COUNT(*) as numOperacoes,
      MAX(volumeMovimentadoM3) as volumeMaxDiario
    FROM uso_tancagem
    WHERE contratoId = ${contratoId}
      AND dataRegistro >= DATE_SUB(CURDATE(), INTERVAL 6 MONTH)
    GROUP BY DATE_FORMAT(dataRegistro, '%Y-%m')
    ORDER BY mes DESC
  `);
  
  return (result as unknown as [Array<{
    mes: string;
    totalEntradas: string;
    totalSaidas: string;
    saldoMes: string;
    volumeTotal: string;
    numOperacoes: number;
    volumeMaxDiario: string;
  }>, unknown])[0];
}

/**
 * Buscar uso mensal por produto específico de um contrato
 */
export async function getUsoMensalByProduto(contratoId: number, produtoId: number) {
  const db = await getDb();
  if (!db) return [];
  
  const result = await db.execute(sql`
    SELECT 
      DATE_FORMAT(dataRegistro, '%Y-%m') as mes,
      SUM(CASE WHEN operacao = 'ENTRADA' THEN volumeMovimentadoM3 ELSE 0 END) as totalEntradas,
      SUM(CASE WHEN operacao = 'SAIDA' THEN volumeMovimentadoM3 ELSE 0 END) as totalSaidas,
      SUM(CASE WHEN operacao = 'ENTRADA' THEN volumeMovimentadoM3 ELSE 0 END) - SUM(CASE WHEN operacao = 'SAIDA' THEN volumeMovimentadoM3 ELSE 0 END) as saldoMes,
      COUNT(*) as numOperacoes
    FROM uso_tancagem
    WHERE contratoId = ${contratoId}
      AND contratoProdutoId = ${produtoId}
      AND dataRegistro >= DATE_SUB(CURDATE(), INTERVAL 6 MONTH)
    GROUP BY DATE_FORMAT(dataRegistro, '%Y-%m')
    ORDER BY mes DESC
  `);
  
  return (result as unknown as [Array<{
    mes: string;
    totalEntradas: string;
    totalSaidas: string;
    saldoMes: string;
    numOperacoes: number;
  }>, unknown])[0];
}

/**
 * Calcular saldo acumulado de um produto (todas as entradas - todas as saídas)
 */
export async function getSaldoAcumuladoProduto(contratoId: number, produtoId: number) {
  const db = await getDb();
  if (!db) return { saldo: 0, totalEntradas: 0, totalSaidas: 0 };
  
  const result = await db.execute(sql`
    SELECT 
      COALESCE(SUM(CASE WHEN operacao = 'ENTRADA' THEN volumeMovimentadoM3 ELSE 0 END), 0) as totalEntradas,
      COALESCE(SUM(CASE WHEN operacao = 'SAIDA' THEN volumeMovimentadoM3 ELSE 0 END), 0) as totalSaidas
    FROM uso_tancagem
    WHERE contratoId = ${contratoId}
      AND contratoProdutoId = ${produtoId}
  `);
  
  const rows = (result as unknown as [Array<{ totalEntradas: string; totalSaidas: string }>, unknown])[0];
  const entradas = parseFloat(rows[0]?.totalEntradas || '0');
  const saidas = parseFloat(rows[0]?.totalSaidas || '0');
  
  return {
    saldo: entradas - saidas,
    totalEntradas: entradas,
    totalSaidas: saidas,
  };
}

// ========== COTAÇÕES ==========
export async function getAllCotacoes() {
  const db = await getDb();
  if (!db) return [];
  
  return db.select({
    id: cotacoes.id,
    terminalId: cotacoes.terminalId,
    dataCotacao: cotacoes.dataCotacao,
    modeloComercialOfertado: cotacoes.modeloComercialOfertado,
    capacidadeOfertadaM3: cotacoes.capacidadeOfertadaM3,
    valorUnitario: cotacoes.valorUnitario,
    volumeMinimoM3: cotacoes.volumeMinimoM3,
    prazoContratualMeses: cotacoes.prazoContratualMeses,
    produto: cotacoes.produto,
    nomeTerminal: terminais.nomeTerminal,
    nomeOperador: terminais.nomeOperador,
    portoNome: portos.nome,
    portoUf: portos.uf,
  })
  .from(cotacoes)
  .innerJoin(terminais, eq(cotacoes.terminalId, terminais.id))
  .innerJoin(portos, eq(terminais.portoId, portos.id));
}

export async function getCotacoesByPorto(portoId: number) {
  const db = await getDb();
  if (!db) return [];
  
  return db.select({
    id: cotacoes.id,
    terminalId: cotacoes.terminalId,
    dataCotacao: cotacoes.dataCotacao,
    modeloComercialOfertado: cotacoes.modeloComercialOfertado,
    capacidadeOfertadaM3: cotacoes.capacidadeOfertadaM3,
    valorUnitario: cotacoes.valorUnitario,
    volumeMinimoM3: cotacoes.volumeMinimoM3,
    prazoContratualMeses: cotacoes.prazoContratualMeses,
    produto: cotacoes.produto,
    nomeTerminal: terminais.nomeTerminal,
    nomeOperador: terminais.nomeOperador,
  })
  .from(cotacoes)
  .innerJoin(terminais, eq(cotacoes.terminalId, terminais.id))
  .where(eq(terminais.portoId, portoId));
}

// ========== ALERTAS ==========
export async function getAllAlertas() {
  const db = await getDb();
  if (!db) return [];
  
  return db.select({
    id: alertas.id,
    contratoId: alertas.contratoId,
    tipoAlerta: alertas.tipoAlerta,
    severidade: alertas.severidade,
    titulo: alertas.titulo,
    descricao: alertas.descricao,
    valorImpacto: alertas.valorImpacto,
    lido: alertas.lido,
    createdAt: alertas.createdAt,
    nomeTerminal: terminais.nomeTerminal,
    nomeOperador: terminais.nomeOperador,
    portoNome: portos.nome,
    modeloComercial: contratos.modeloComercial,
  })
  .from(alertas)
  .innerJoin(contratos, eq(alertas.contratoId, contratos.id))
  .innerJoin(terminais, eq(contratos.terminalId, terminais.id))
  .innerJoin(portos, eq(terminais.portoId, portos.id))
  .orderBy(desc(alertas.createdAt));
}

export async function getAlertasNaoLidos() {
  const db = await getDb();
  if (!db) return [];
  
  return db.select({
    id: alertas.id,
    contratoId: alertas.contratoId,
    tipoAlerta: alertas.tipoAlerta,
    severidade: alertas.severidade,
    titulo: alertas.titulo,
    descricao: alertas.descricao,
    valorImpacto: alertas.valorImpacto,
    createdAt: alertas.createdAt,
    nomeTerminal: terminais.nomeTerminal,
    modeloComercial: contratos.modeloComercial,
  })
  .from(alertas)
  .innerJoin(contratos, eq(alertas.contratoId, contratos.id))
  .innerJoin(terminais, eq(contratos.terminalId, terminais.id))
  .where(eq(alertas.lido, 0))
  .orderBy(desc(alertas.createdAt));
}

export async function marcarAlertaComoLido(id: number) {
  const db = await getDb();
  if (!db) return false;
  
  await db.update(alertas).set({ lido: 1 }).where(eq(alertas.id, id));
  return true;
}

// ========== CÁLCULOS DE KPIs ==========

/**
 * Calcula KPIs para contratos Take-or-Pay
 * Agora calcula por produto individual usando saldo (entradas - saídas)
 */
export async function calcularKPIsTakeOrPay(contratoId: number) {
  const db = await getDb();
  if (!db) return null;
  
  // Buscar detalhes do contrato
  const detalhesResult = await db.select()
    .from(contratosTakeOrPayDetalhes)
    .where(eq(contratosTakeOrPayDetalhes.contratoId, contratoId))
    .limit(1);
  
  if (!detalhesResult[0]) return null;
  const detalhes = detalhesResult[0];
  
  // Buscar produtos do contrato
  const produtos = await getProdutosByContrato(contratoId);
  
  const capacidadeContratada = parseFloat(String(detalhes.capacidadeContratadaM3));
  const volumeMinimo = parseFloat(String(detalhes.volumeMinimoGarantidoM3Mes));
  const custoFixo = parseFloat(String(detalhes.custoFixoMensal));
  const custoVariavel = detalhes.custoVariavelPorM3 ? parseFloat(String(detalhes.custoVariavelPorM3)) : 0;
  
  // Calcular saldo por produto
  const produtosComSaldo = await Promise.all(
    produtos.map(async (produto) => {
      const saldoData = await getSaldoAcumuladoProduto(contratoId, produto.id);
      const capProduto = parseFloat(String(produto.capacidadeContratadaM3 || 0)) || capacidadeContratada;
      const utilizacao = capProduto > 0 ? (saldoData.saldo / capProduto) * 100 : 0;
      return {
        produtoId: produto.id,
        produto: produto.produto,
        capacidade: capProduto,
        saldo: saldoData.saldo,
        totalEntradas: saldoData.totalEntradas,
        totalSaidas: saldoData.totalSaidas,
        utilizacaoPercentual: Math.round(utilizacao * 100) / 100,
      };
    })
  );
  
  // Calcular totais consolidados
  const saldoTotal = produtosComSaldo.reduce((sum, p) => sum + p.saldo, 0);
  const capacidadeTotal = produtosComSaldo.reduce((sum, p) => sum + p.capacidade, 0) || capacidadeContratada;
  const utilizacaoPercentual = capacidadeTotal > 0 ? (saldoTotal / capacidadeTotal) * 100 : 0;
  const volumeOcioso = Math.max(0, capacidadeTotal - saldoTotal);
  
  // Custo da ociosidade (se abaixo do mínimo)
  let custoOciosidade = 0;
  if (saldoTotal < volumeMinimo) {
    custoOciosidade = ((volumeMinimo - saldoTotal) / volumeMinimo) * custoFixo;
  }
  
  // Custo total e efetivo
  const custoTotal = custoFixo + (saldoTotal * custoVariavel);
  const custoEfetivoPorM3 = saldoTotal > 0 ? custoTotal / saldoTotal : custoFixo / (volumeMinimo || 1);
  
  // Status de saúde
  let statusSaude: 'SAUDAVEL' | 'ATENCAO' | 'CRITICO' = 'SAUDAVEL';
  if (utilizacaoPercentual < 70) statusSaude = 'CRITICO';
  else if (utilizacaoPercentual < 90) statusSaude = 'ATENCAO';
  
  return {
    contratoId,
    capacidadeContratada: capacidadeTotal,
    volumeMinimo,
    volumeReal: saldoTotal,
    utilizacaoPercentual: Math.round(utilizacaoPercentual * 100) / 100,
    volumeOcioso,
    custoFixo,
    custoVariavel,
    custoTotal,
    custoOciosidade: Math.round(custoOciosidade * 100) / 100,
    custoEfetivoPorM3: Math.round(custoEfetivoPorM3 * 100) / 100,
    statusSaude,
    mesReferencia: new Date().toISOString().slice(0, 7),
    // Detalhes por produto
    produtos: produtosComSaldo,
  };
}

/**
 * Calcula KPIs para contratos de Movimentação
 * Agora calcula por produto individual usando saldo (entradas - saídas)
 */
export async function calcularKPIsMovimentacao(contratoId: number) {
  const db = await getDb();
  if (!db) return null;
  
  // Buscar detalhes do contrato
  const detalhesResult = await db.select()
    .from(contratosMovimentacaoDetalhes)
    .where(eq(contratosMovimentacaoDetalhes.contratoId, contratoId))
    .limit(1);
  
  if (!detalhesResult[0]) return null;
  const detalhes = detalhesResult[0];
  
  // Buscar produtos do contrato
  const produtos = await getProdutosByContrato(contratoId);
  
  const capacidadeMax = parseFloat(String(detalhes.capacidadeMaxOperacionalM3));
  const limiteMensal = detalhes.limiteMensalM3 ? parseFloat(String(detalhes.limiteMensalM3)) : null;
  const valorCobranca = parseFloat(String(detalhes.valorCobranca));
  
  // Calcular saldo por produto
  const produtosComSaldo = await Promise.all(
    produtos.map(async (produto) => {
      const saldoData = await getSaldoAcumuladoProduto(contratoId, produto.id);
      const capProduto = parseFloat(String(produto.capacidadeMaxOperacionalM3 || 0)) || capacidadeMax;
      const utilizacao = capProduto > 0 ? (saldoData.saldo / capProduto) * 100 : 0;
      return {
        produtoId: produto.id,
        produto: produto.produto,
        capacidade: capProduto,
        saldo: saldoData.saldo,
        totalEntradas: saldoData.totalEntradas,
        totalSaidas: saldoData.totalSaidas,
        utilizacaoPercentual: Math.round(utilizacao * 100) / 100,
      };
    })
  );
  
  // Calcular totais consolidados
  const saldoTotal = produtosComSaldo.reduce((sum, p) => sum + p.saldo, 0);
  const capacidadeTotal = produtosComSaldo.reduce((sum, p) => sum + p.capacidade, 0) || capacidadeMax;
  const taxaOcupacaoPico = capacidadeTotal > 0 ? (saldoTotal / capacidadeTotal) * 100 : 0;
  const margemSeguranca = 100 - taxaOcupacaoPico;
  const custoTotal = saldoTotal * valorCobranca;
  const custoPorM3 = valorCobranca;
  
  // Verificar se excedeu limite
  let excedeulimite = false;
  let volumeExcesso = 0;
  if (limiteMensal && saldoTotal > limiteMensal) {
    excedeulimite = true;
    volumeExcesso = saldoTotal - limiteMensal;
  }
  
  // Status de saúde
  let statusSaude: 'SAUDAVEL' | 'ATENCAO' | 'CRITICO' = 'SAUDAVEL';
  if (taxaOcupacaoPico > 90) statusSaude = 'CRITICO';
  else if (taxaOcupacaoPico > 80) statusSaude = 'ATENCAO';
  
  // Risco de gargalo
  let riscoGargalo: 'BAIXO' | 'MEDIO' | 'ALTO' = 'BAIXO';
  if (margemSeguranca < 10) riscoGargalo = 'ALTO';
  else if (margemSeguranca < 20) riscoGargalo = 'MEDIO';
  
  return {
    contratoId,
    capacidadeMax: capacidadeTotal,
    limiteMensal,
    volumeReal: saldoTotal,
    volumeMaxDiario: 0,
    taxaOcupacaoPico: Math.round(taxaOcupacaoPico * 100) / 100,
    margemSeguranca: Math.round(margemSeguranca * 100) / 100,
    custoTotal,
    custoPorM3,
    excedeulimite,
    volumeExcesso,
    riscoGargalo,
    statusSaude,
    mesReferencia: new Date().toISOString().slice(0, 7),
    // Detalhes por produto
    produtos: produtosComSaldo,
  };
}

// ========== DASHBOARD DATA ==========

/**
 * Dados consolidados para o Dashboard de Mapa
 */
export async function getDashboardMapaData() {
  const db = await getDb();
  if (!db) return { portos: [], terminais: [], contratos: [] };
  
  const portosData = await getAllPortos();
  const contratosData = await getContratosComDetalhes();
  
  // Calcular KPIs para cada contrato
  const contratosComKPIs = await Promise.all(
    contratosData.map(async (contrato) => {
      let kpis = null;
      if (contrato.modeloComercial === 'TAKE_OR_PAY') {
        kpis = await calcularKPIsTakeOrPay(contrato.id);
      } else {
        kpis = await calcularKPIsMovimentacao(contrato.id);
      }
      return { ...contrato, kpis };
    })
  );
  
  // Calcular dias até vencimento
  const hoje = new Date();
  const contratosComVencimento = contratosComKPIs.map(contrato => {
    const dataFim = new Date(contrato.dataFim);
    const diasAteVencimento = Math.ceil((dataFim.getTime() - hoje.getTime()) / (1000 * 60 * 60 * 24));
    return { ...contrato, diasAteVencimento };
  });
  
  return {
    portos: portosData,
    contratos: contratosComVencimento,
  };
}

/**
 * Dados para Dashboard de Capacidade
 */
export async function getDashboardCapacidadeData() {
  const contratosData = await getContratosComDetalhes();
  
  const takeOrPay = [];
  const movimentacao = [];
  
  for (const contrato of contratosData) {
    if (contrato.modeloComercial === 'TAKE_OR_PAY') {
      const kpis = await calcularKPIsTakeOrPay(contrato.id);
      const usoMensal = await getUsoMensalByContrato(contrato.id);
      takeOrPay.push({ ...contrato, kpis, usoMensal });
    } else {
      const kpis = await calcularKPIsMovimentacao(contrato.id);
      const usoMensal = await getUsoMensalByContrato(contrato.id);
      movimentacao.push({ ...contrato, kpis, usoMensal });
    }
  }
  
  return { takeOrPay, movimentacao };
}

/**
 * Dados para Dashboard de Custos
 */
export async function getDashboardCustosData() {
  const contratosData = await getContratosComDetalhes();
  const cotacoesData = await getAllCotacoes();
  
  const contratosComCustos = await Promise.all(
    contratosData.map(async (contrato) => {
      let custoEfetivo = 0;
      let kpis = null;
      
      if (contrato.modeloComercial === 'TAKE_OR_PAY') {
        kpis = await calcularKPIsTakeOrPay(contrato.id);
        custoEfetivo = kpis?.custoEfetivoPorM3 || 0;
      } else {
        kpis = await calcularKPIsMovimentacao(contrato.id);
        custoEfetivo = kpis?.custoPorM3 || 0;
      }
      
      // Encontrar melhor cotação para o mesmo porto e modelo
      const cotacoesCompativeis = cotacoesData.filter(
        c => c.portoNome === contrato.portoNome && 
             c.modeloComercialOfertado === contrato.modeloComercial
      );
      
      const melhorCotacao = cotacoesCompativeis.length > 0
        ? cotacoesCompativeis.reduce((min, c) => 
            parseFloat(String(c.valorUnitario)) < parseFloat(String(min.valorUnitario)) ? c : min
          )
        : null;
      
      const potencialReducao = melhorCotacao 
        ? custoEfetivo - parseFloat(String(melhorCotacao.valorUnitario))
        : 0;
      
      return {
        ...contrato,
        kpis,
        custoEfetivo,
        melhorCotacao,
        potencialReducao: potencialReducao > 0 ? potencialReducao : 0,
      };
    })
  );
  
  return {
    contratos: contratosComCustos,
    cotacoes: cotacoesData,
  };
}

/**
 * Resumo executivo para header do dashboard
 * Agora focado em métricas de eficiência operacional
 */
export async function getResumoExecutivo() {
  const contratosData = await getContratosComDetalhes();
  const alertasData = await getAlertasNaoLidos();
  
  let totalContratos = contratosData.length;
  let contratosAtivos = contratosData.filter(c => c.status === 'ATIVO').length;
  let contratosEmRenovacao = contratosData.filter(c => c.status === 'EM_RENOVACAO').length;
  let takeOrPayCount = contratosData.filter(c => c.modeloComercial === 'TAKE_OR_PAY').length;
  let movimentacaoCount = contratosData.filter(c => c.modeloComercial === 'MOVIMENTACAO').length;
  
  let alertasCriticos = alertasData.filter(a => a.severidade === 'CRITICA' || a.severidade === 'ALTA').length;
  let alertasTotal = alertasData.length;
  
  // Calcular métricas de eficiência (nova lógica)
  let eficienciaMedia = 0;
  let contratosSuperdimensionados = 0;
  let contratosBaixoGiro = 0;
  let contratosEstoqueEnvelhecido = 0;
  
  for (const contrato of contratosData) {
    const eficiencia = await calcularEficienciaTancagem(contrato.id);
    if (eficiencia) {
      eficienciaMedia += eficiencia.eficienciaGlobal;
      if (eficiencia.superdimensionado) contratosSuperdimensionados++;
      if (eficiencia.taxaGiro < 2) contratosBaixoGiro++;
      if (eficiencia.temEstoqueEnvelhecido) contratosEstoqueEnvelhecido++;
    }
  }
  
  eficienciaMedia = contratosData.length > 0 
    ? Math.round(eficienciaMedia / contratosData.length) 
    : 0;
  
  return {
    totalContratos,
    contratosAtivos,
    contratosEmRenovacao,
    takeOrPayCount,
    movimentacaoCount,
    alertasCriticos,
    alertasTotal,
    // Novas métricas de eficiência
    eficienciaMedia,
    contratosSuperdimensionados,
    contratosBaixoGiro,
    contratosEstoqueEnvelhecido,
  };
}


// ========== CRIAÇÃO DE CONTRATOS ==========

export async function createContrato(data: {
  terminalId: number;
  numeroContrato?: string;
  dataInicio: string;
  dataFim: string;
  modeloComercial: 'MOVIMENTACAO' | 'TAKE_OR_PAY';
  produto: string;
  status?: 'ATIVO' | 'ENCERRADO' | 'EM_RENOVACAO';
}) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  
  const result = await db.insert(contratos).values({
    terminalId: data.terminalId,
    numeroContrato: data.numeroContrato || null,
    dataInicio: new Date(data.dataInicio),
    dataFim: new Date(data.dataFim),
    modeloComercial: data.modeloComercial,
    produto: data.produto,
    status: data.status || 'ATIVO',
  });
  
  return { id: Number(result[0].insertId) };
}

export async function createContratoTakeOrPayDetalhes(data: {
  contratoId: number;
  capacidadeContratadaM3: number;
  volumeMinimoGarantidoM3Mes: number;
  custoFixoMensal: number;
  custoVariavelPorM3?: number;
  regraCompensacao?: string;
}) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  
  await db.insert(contratosTakeOrPayDetalhes).values({
    contratoId: data.contratoId,
    capacidadeContratadaM3: String(data.capacidadeContratadaM3),
    volumeMinimoGarantidoM3Mes: String(data.volumeMinimoGarantidoM3Mes),
    custoFixoMensal: String(data.custoFixoMensal),
    custoVariavelPorM3: data.custoVariavelPorM3 ? String(data.custoVariavelPorM3) : null,
    regraCompensacao: data.regraCompensacao || null,
  });
  
  return { success: true };
}

export async function createContratoMovimentacaoDetalhes(data: {
  contratoId: number;
  tipoCobranca: 'R$/m3_movimentado' | 'R$/giro';
  valorCobranca: number;
  capacidadeMaxOperacionalM3: number;
  limiteMensalM3?: number;
  multaExcessoValor?: number;
}) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  
  await db.insert(contratosMovimentacaoDetalhes).values({
    contratoId: data.contratoId,
    tipoCobranca: data.tipoCobranca,
    valorCobranca: String(data.valorCobranca),
    capacidadeMaxOperacionalM3: String(data.capacidadeMaxOperacionalM3),
    limiteMensalM3: data.limiteMensalM3 ? String(data.limiteMensalM3) : null,
    multaExcessoValor: data.multaExcessoValor ? String(data.multaExcessoValor) : null,
  });
  
  return { success: true };
}

// ========== REGISTRO DE USO DE TANCAGEM ==========

export async function createUsoTancagem(data: {
  contratoId: number;
  produtoId?: number;
  dataRegistro: string;
  volumeMovimentadoM3: number;
  operacao: 'ENTRADA' | 'SAIDA';
  navio?: string;
}) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  
  const result = await db.insert(usoTancagem).values({
    contratoId: data.contratoId,
    contratoProdutoId: data.produtoId || null,
    dataRegistro: new Date(data.dataRegistro),
    volumeMovimentadoM3: String(data.volumeMovimentadoM3),
    operacao: data.operacao,
    navio: data.navio || null,
  });
  
  return { id: Number(result[0].insertId) };
}

export async function getUsoTancagemByContrato(contratoId: number) {
  const db = await getDb();
  if (!db) return [];
  
  return db.select()
    .from(usoTancagem)
    .where(eq(usoTancagem.contratoId, contratoId))
    .orderBy(sql`${usoTancagem.dataRegistro} DESC`);
}

export async function getSaldoAtualByContrato(contratoId: number) {
  const db = await getDb();
  if (!db) return { saldo: 0 };
  
  // Calcular saldo: soma das entradas - soma das saídas
  const result = await db.select({
    totalEntradas: sql<string>`COALESCE(SUM(CASE WHEN operacao = 'ENTRADA' THEN volumeMovimentadoM3 ELSE 0 END), 0)`,
    totalSaidas: sql<string>`COALESCE(SUM(CASE WHEN operacao = 'SAIDA' THEN volumeMovimentadoM3 ELSE 0 END), 0)`,
  })
  .from(usoTancagem)
  .where(eq(usoTancagem.contratoId, contratoId));
  
  const entradas = parseFloat(result[0]?.totalEntradas || '0');
  const saidas = parseFloat(result[0]?.totalSaidas || '0');
  
  return { 
    saldo: entradas - saidas,
    totalEntradas: entradas,
    totalSaidas: saidas,
  };
}

export async function getSaldoPorProduto(contratoId: number, produtoId: number) {
  const db = await getDb();
  if (!db) return { saldo: 0, totalEntradas: 0, totalSaidas: 0 };
  
  // Calcular saldo por produto específico
  const result = await db.select({
    totalEntradas: sql<string>`COALESCE(SUM(CASE WHEN operacao = 'ENTRADA' THEN volumeMovimentadoM3 ELSE 0 END), 0)`,
    totalSaidas: sql<string>`COALESCE(SUM(CASE WHEN operacao = 'SAIDA' THEN volumeMovimentadoM3 ELSE 0 END), 0)`,
  })
  .from(usoTancagem)
  .where(and(
    eq(usoTancagem.contratoId, contratoId),
    eq(usoTancagem.contratoProdutoId, produtoId)
  ));
  
  const entradas = parseFloat(result[0]?.totalEntradas || '0');
  const saidas = parseFloat(result[0]?.totalSaidas || '0');
  
  return { 
    saldo: entradas - saidas,
    totalEntradas: entradas,
    totalSaidas: saidas,
  };
}

// ========== TERMINAIS ==========

export async function createTerminal(data: {
  portoId: number;
  nomeOperador: string;
  nomeTerminal: string;
  capacidadeTotalM3?: number;
}) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  
  const result = await db.insert(terminais).values({
    portoId: data.portoId,
    nomeOperador: data.nomeOperador,
    nomeTerminal: data.nomeTerminal,
    capacidadeTotalM3: data.capacidadeTotalM3 ? String(data.capacidadeTotalM3) : null,
  });
  
  return { id: Number(result[0].insertId) };
}


// ========== PRODUTOS POR CONTRATO ==========

export async function createContratoProduto(data: {
  contratoId: number;
  produto: string;
  capacidadeContratadaM3?: number;
  volumeMinimoGarantidoM3Mes?: number;
  custoFixoMensal?: number;
  custoVariavelPorM3?: number;
  capacidadeMaxOperacionalM3?: number;
  valorCobrancaPorM3?: number;
  limiteMensalM3?: number;
}) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  
  const result = await db.insert(contratoProdutos).values({
    contratoId: data.contratoId,
    produto: data.produto,
    capacidadeContratadaM3: data.capacidadeContratadaM3 ? String(data.capacidadeContratadaM3) : null,
    volumeMinimoGarantidoM3Mes: data.volumeMinimoGarantidoM3Mes ? String(data.volumeMinimoGarantidoM3Mes) : null,
    custoFixoMensal: data.custoFixoMensal ? String(data.custoFixoMensal) : null,
    custoVariavelPorM3: data.custoVariavelPorM3 ? String(data.custoVariavelPorM3) : null,
    capacidadeMaxOperacionalM3: data.capacidadeMaxOperacionalM3 ? String(data.capacidadeMaxOperacionalM3) : null,
    valorCobrancaPorM3: data.valorCobrancaPorM3 ? String(data.valorCobrancaPorM3) : null,
    limiteMensalM3: data.limiteMensalM3 ? String(data.limiteMensalM3) : null,
  });
  
  return { id: Number(result[0].insertId) };
}

export async function getProdutosByContrato(contratoId: number) {
  const db = await getDb();
  if (!db) return [];
  
  return db.select()
    .from(contratoProdutos)
    .where(eq(contratoProdutos.contratoId, contratoId));
}

export async function getContratosComProdutos() {
  const db = await getDb();
  if (!db) return [];
  
  const contratosData = await getAllContratos();
  
  const result = await Promise.all(
    contratosData.map(async (contrato) => {
      const produtos = await getProdutosByContrato(contrato.id);
      return { ...contrato, produtos };
    })
  );
  
  return result;
}

// ========== ARQUIVOS DE CONTRATO ==========

export async function createArquivoContrato(data: {
  contratoId: number;
  nomeOriginal: string;
  fileKey: string;
  fileUrl: string;
  mimeType: string;
  tamanhoBytes: number;
  tipoDocumento?: 'CONTRATO' | 'PROPOSTA' | 'ADITIVO' | 'OUTRO';
}) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  
  const result = await db.insert(arquivosContrato).values({
    contratoId: data.contratoId,
    nomeOriginal: data.nomeOriginal,
    fileKey: data.fileKey,
    fileUrl: data.fileUrl,
    mimeType: data.mimeType,
    tamanhoBytes: data.tamanhoBytes,
    tipoDocumento: data.tipoDocumento || 'CONTRATO',
  });
  
  return { id: Number(result[0].insertId) };
}

export async function getArquivosByContrato(contratoId: number) {
  const db = await getDb();
  if (!db) return [];
  
  return db.select()
    .from(arquivosContrato)
    .where(eq(arquivosContrato.contratoId, contratoId))
    .orderBy(desc(arquivosContrato.createdAt));
}

export async function updateContratoArquivo(contratoId: number, data: {
  arquivoUrl: string;
  arquivoNome: string;
  arquivoKey: string;
}) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  
  await db.update(contratos)
    .set({
      arquivoUrl: data.arquivoUrl,
      arquivoNome: data.arquivoNome,
      arquivoKey: data.arquivoKey,
    })
    .where(eq(contratos.id, contratoId));
  
  return { success: true };
}

// ========== SALDO POR PRODUTO ==========

export async function getSaldoAtualByProduto(contratoId: number, produto: string) {
  const db = await getDb();
  if (!db) return { saldo: 0 };
  
  const result = await db.select({
    totalEntradas: sql<string>`COALESCE(SUM(CASE WHEN operacao = 'ENTRADA' THEN volumeMovimentadoM3 ELSE 0 END), 0)`,
    totalSaidas: sql<string>`COALESCE(SUM(CASE WHEN operacao = 'SAIDA' THEN volumeMovimentadoM3 ELSE 0 END), 0)`,
  })
  .from(usoTancagem)
  .where(and(
    eq(usoTancagem.contratoId, contratoId),
    eq(usoTancagem.produto, produto)
  ));
  
  const entradas = parseFloat(result[0]?.totalEntradas || '0');
  const saidas = parseFloat(result[0]?.totalSaidas || '0');
  
  return { 
    saldo: entradas - saidas,
    totalEntradas: entradas,
    totalSaidas: saidas,
    produto,
  };
}

export async function createUsoTancagemComProduto(data: {
  contratoId: number;
  contratoProdutoId?: number;
  produto?: string;
  dataRegistro: string;
  volumeMovimentadoM3: number;
  operacao: 'ENTRADA' | 'SAIDA';
  navio?: string;
}) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  
  const result = await db.insert(usoTancagem).values({
    contratoId: data.contratoId,
    contratoProdutoId: data.contratoProdutoId || null,
    produto: data.produto || null,
    dataRegistro: new Date(data.dataRegistro),
    volumeMovimentadoM3: String(data.volumeMovimentadoM3),
    operacao: data.operacao,
    navio: data.navio || null,
  });
  
  return { id: Number(result[0].insertId) };
}


// ========== NOVA LÓGICA DE EFICIÊNCIA DE TANCAGEM ==========

/**
 * Calcula métricas de eficiência baseadas na lógica real de tancagem:
 * - Taxa de Giro: quantas vezes o tanque foi abastecido e escoado no mês
 * - Atingimento do Teto: se atingiu a capacidade contratada pelo menos 1x no mês
 * - Idade do Estoque: dias médios que o produto fica no tanque
 * - Estoque Envelhecido: volume parado há mais de 30 dias
 */
export async function calcularEficienciaTancagem(contratoId: number, mesReferencia?: string) {
  const db = await getDb();
  if (!db) return null;
  
  // Definir período de análise (mês atual ou especificado)
  const hoje = new Date();
  const mes = mesReferencia || `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}`;
  const [ano, mesNum] = mes.split('-').map(Number);
  const inicioMes = new Date(ano, mesNum - 1, 1);
  const fimMes = new Date(ano, mesNum, 0);
  
  // Buscar detalhes do contrato para obter capacidade
  const contrato = await getContratoComDetalhes(contratoId);
  if (!contrato) return null;
  
  let capacidadeContratada = 0;
  if (contrato.modeloComercial === 'TAKE_OR_PAY' && contrato.detalhes) {
    const detalhesToP = contrato.detalhes as { capacidadeContratadaM3?: string };
    capacidadeContratada = parseFloat(String(detalhesToP.capacidadeContratadaM3 || 0));
  } else if (contrato.detalhes) {
    const detalhesMov = contrato.detalhes as { capacidadeMaxOperacionalM3?: string };
    capacidadeContratada = parseFloat(String(detalhesMov.capacidadeMaxOperacionalM3 || 0));
  }
  
  // Buscar todas as movimentações do mês
  const movimentacoes = await db.execute(sql`
    SELECT 
      id, dataRegistro, volumeMovimentadoM3, operacao,
      DATEDIFF(CURDATE(), dataRegistro) as diasDesdeOperacao
    FROM uso_tancagem
    WHERE contratoId = ${contratoId}
      AND dataRegistro >= ${inicioMes.toISOString().split('T')[0]}
      AND dataRegistro <= ${fimMes.toISOString().split('T')[0]}
    ORDER BY dataRegistro ASC
  `);
  
  const ops = (movimentacoes as unknown as [Array<{
    id: number;
    dataRegistro: string;
    volumeMovimentadoM3: string;
    operacao: 'ENTRADA' | 'SAIDA';
    diasDesdeOperacao: number;
  }>, unknown])[0];
  
  // Calcular métricas
  let entradas = 0;
  let saidas = 0;
  let numEntradas = 0;
  let numSaidas = 0;
  let volumeMaxAtingido = 0;
  let saldoAtual = 0;
  let diasTotalComEstoque = 0;
  let volumeDiasPonderado = 0;
  
  // Simular evolução do saldo para calcular pico e idade
  const saldoInicial = await getSaldoInicialMes(contratoId, inicioMes);
  saldoAtual = saldoInicial;
  
  let ultimaData = inicioMes;
  
  for (const op of ops) {
    const dataOp = new Date(op.dataRegistro);
    const volume = parseFloat(op.volumeMovimentadoM3);
    
    // Calcular dias com estoque entre operações
    const diasEntre = Math.max(0, Math.ceil((dataOp.getTime() - ultimaData.getTime()) / (1000 * 60 * 60 * 24)));
    if (saldoAtual > 0) {
      diasTotalComEstoque += diasEntre;
      volumeDiasPonderado += saldoAtual * diasEntre;
    }
    
    if (op.operacao === 'ENTRADA') {
      entradas += volume;
      numEntradas++;
      saldoAtual += volume;
    } else {
      saidas += volume;
      numSaidas++;
      saldoAtual = Math.max(0, saldoAtual - volume);
    }
    
    // Verificar se atingiu o teto
    if (saldoAtual > volumeMaxAtingido) {
      volumeMaxAtingido = saldoAtual;
    }
    
    ultimaData = dataOp;
  }
  
  // Calcular dias até hoje (se ainda no mês corrente)
  const diasAteFim = Math.ceil((Math.min(fimMes.getTime(), hoje.getTime()) - ultimaData.getTime()) / (1000 * 60 * 60 * 24));
  if (saldoAtual > 0 && diasAteFim > 0) {
    diasTotalComEstoque += diasAteFim;
    volumeDiasPonderado += saldoAtual * diasAteFim;
  }
  
  // Calcular KPIs de eficiência
  
  // 1. Taxa de Giro: número de ciclos completos (entrada seguida de saída)
  const taxaGiro = Math.min(numEntradas, numSaidas);
  
  // 2. Atingimento do Teto: se o volume máximo atingiu pelo menos 90% da capacidade
  const percentualTetoAtingido = capacidadeContratada > 0 
    ? (volumeMaxAtingido / capacidadeContratada) * 100 
    : 0;
  const atingiuTeto = percentualTetoAtingido >= 90;
  
  // 3. Idade Média do Estoque (dias)
  const volumeTotalMovimentado = entradas + saidas;
  const idadeMediaEstoque = volumeTotalMovimentado > 0 
    ? volumeDiasPonderado / volumeTotalMovimentado 
    : (saldoAtual > 0 ? diasTotalComEstoque : 0);
  
  // 4. Estoque Envelhecido (produto parado > 30 dias)
  const estoqueEnvelhecido = idadeMediaEstoque > 30 ? saldoAtual : 0;
  const temEstoqueEnvelhecido = idadeMediaEstoque > 30 && saldoAtual > 0;
  
  // 5. Superdimensionamento: nunca atingiu o teto
  const superdimensionado = !atingiuTeto && numEntradas > 0;
  
  // 6. Eficiência Global (0-100)
  let eficienciaGlobal = 0;
  
  // Pontuação por giro (até 40 pontos)
  const pontuacaoGiro = Math.min(40, taxaGiro * 10);
  
  // Pontuação por atingimento do teto (até 30 pontos)
  const pontuacaoTeto = atingiuTeto ? 30 : (percentualTetoAtingido / 100) * 30;
  
  // Pontuação por idade do estoque (até 30 pontos)
  // Quanto menor a idade, melhor
  const pontuacaoIdade = idadeMediaEstoque <= 7 ? 30 
    : idadeMediaEstoque <= 15 ? 25 
    : idadeMediaEstoque <= 30 ? 15 
    : 0;
  
  eficienciaGlobal = Math.round(pontuacaoGiro + pontuacaoTeto + pontuacaoIdade);
  
  // Status de saúde baseado na nova lógica
  let statusSaude: 'SAUDAVEL' | 'ATENCAO' | 'CRITICO' = 'SAUDAVEL';
  if (eficienciaGlobal < 40 || temEstoqueEnvelhecido) {
    statusSaude = 'CRITICO';
  } else if (eficienciaGlobal < 70 || superdimensionado) {
    statusSaude = 'ATENCAO';
  }
  
  // Diagnóstico textual
  const diagnosticos: string[] = [];
  
  if (taxaGiro === 0 && numEntradas > 0) {
    diagnosticos.push('Nenhum ciclo completo no mês - produto entrou mas não saiu');
  } else if (taxaGiro < 2) {
    diagnosticos.push(`Baixo giro: apenas ${taxaGiro} ciclo(s) no mês`);
  } else {
    diagnosticos.push(`Bom giro: ${taxaGiro} ciclos completos no mês`);
  }
  
  if (!atingiuTeto && numEntradas > 0) {
    diagnosticos.push(`Superdimensionado: pico de ${Math.round(percentualTetoAtingido)}% da capacidade contratada`);
  } else if (atingiuTeto) {
    diagnosticos.push('Capacidade bem dimensionada: teto atingido no mês');
  }
  
  if (temEstoqueEnvelhecido) {
    diagnosticos.push(`Estoque envelhecido: ${Math.round(idadeMediaEstoque)} dias em média`);
  } else if (idadeMediaEstoque > 0) {
    diagnosticos.push(`Rotatividade saudável: ${Math.round(idadeMediaEstoque)} dias em média`);
  }
  
  return {
    contratoId,
    mesReferencia: mes,
    capacidadeContratada,
    
    // Métricas de movimentação
    totalEntradas: entradas,
    totalSaidas: saidas,
    numCiclosEntrada: numEntradas,
    numCiclosSaida: numSaidas,
    saldoAtual,
    
    // KPIs de eficiência
    taxaGiro,
    volumeMaxAtingido,
    percentualTetoAtingido: Math.round(percentualTetoAtingido * 100) / 100,
    atingiuTeto,
    idadeMediaEstoque: Math.round(idadeMediaEstoque * 10) / 10,
    estoqueEnvelhecido,
    temEstoqueEnvelhecido,
    superdimensionado,
    
    // Score global
    eficienciaGlobal,
    statusSaude,
    diagnosticos,
    
    // Detalhes da pontuação
    pontuacao: {
      giro: Math.round(pontuacaoGiro),
      teto: Math.round(pontuacaoTeto),
      idade: Math.round(pontuacaoIdade),
    },
  };
}

/**
 * Busca o saldo inicial do mês (soma de todas as operações anteriores)
 */
async function getSaldoInicialMes(contratoId: number, inicioMes: Date) {
  const db = await getDb();
  if (!db) return 0;
  
  const result = await db.execute(sql`
    SELECT 
      COALESCE(SUM(CASE WHEN operacao = 'ENTRADA' THEN volumeMovimentadoM3 ELSE 0 END), 0) as entradas,
      COALESCE(SUM(CASE WHEN operacao = 'SAIDA' THEN volumeMovimentadoM3 ELSE 0 END), 0) as saidas
    FROM uso_tancagem
    WHERE contratoId = ${contratoId}
      AND dataRegistro < ${inicioMes.toISOString().split('T')[0]}
  `);
  
  const dados = (result as unknown as [Array<{ entradas: string; saidas: string }>, unknown])[0][0];
  return parseFloat(dados?.entradas || '0') - parseFloat(dados?.saidas || '0');
}

/**
 * Dashboard de Eficiência - Dados consolidados com nova lógica
 */
export async function getDashboardEficienciaData() {
  const contratosData = await getContratosComDetalhes();
  
  const contratosComEficiencia = await Promise.all(
    contratosData.map(async (contrato) => {
      const eficiencia = await calcularEficienciaTancagem(contrato.id);
      return { ...contrato, eficiencia };
    })
  );
  
  // Calcular totais
  let totalSuperdimensionados = 0;
  let totalEstoqueEnvelhecido = 0;
  let totalBaixoGiro = 0;
  let eficienciaMedia = 0;
  
  for (const c of contratosComEficiencia) {
    if (c.eficiencia) {
      if (c.eficiencia.superdimensionado) totalSuperdimensionados++;
      if (c.eficiencia.temEstoqueEnvelhecido) totalEstoqueEnvelhecido++;
      if (c.eficiencia.taxaGiro < 2) totalBaixoGiro++;
      eficienciaMedia += c.eficiencia.eficienciaGlobal;
    }
  }
  
  eficienciaMedia = contratosComEficiencia.length > 0 
    ? Math.round(eficienciaMedia / contratosComEficiencia.length) 
    : 0;
  
  return {
    contratos: contratosComEficiencia,
    resumo: {
      totalContratos: contratosComEficiencia.length,
      totalSuperdimensionados,
      totalEstoqueEnvelhecido,
      totalBaixoGiro,
      eficienciaMedia,
    },
  };
}


// ========== CRUD DE COTAÇÕES ==========

export async function createCotacao(data: {
  terminalId: number;
  dataCotacao: string;
  modeloComercialOfertado: 'MOVIMENTACAO' | 'TAKE_OR_PAY';
  capacidadeOfertadaM3: number;
  valorUnitario: number;
  volumeMinimoM3?: number;
  prazoContratualMeses: number;
  produto: string;
}) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  
  const result = await db.insert(cotacoes).values({
    terminalId: data.terminalId,
    dataCotacao: new Date(data.dataCotacao),
    modeloComercialOfertado: data.modeloComercialOfertado,
    capacidadeOfertadaM3: String(data.capacidadeOfertadaM3),
    valorUnitario: String(data.valorUnitario),
    volumeMinimoM3: data.volumeMinimoM3 ? String(data.volumeMinimoM3) : null,
    prazoContratualMeses: data.prazoContratualMeses,
    produto: data.produto,
  });
  
  return { id: Number(result[0].insertId) };
}

export async function updateCotacao(id: number, data: {
  terminalId?: number;
  dataCotacao?: string;
  modeloComercialOfertado?: 'MOVIMENTACAO' | 'TAKE_OR_PAY';
  capacidadeOfertadaM3?: number;
  valorUnitario?: number;
  volumeMinimoM3?: number;
  prazoContratualMeses?: number;
  produto?: string;
}) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  
  const updateData: Record<string, unknown> = {};
  
  if (data.terminalId !== undefined) updateData.terminalId = data.terminalId;
  if (data.dataCotacao !== undefined) updateData.dataCotacao = new Date(data.dataCotacao);
  if (data.modeloComercialOfertado !== undefined) updateData.modeloComercialOfertado = data.modeloComercialOfertado;
  if (data.capacidadeOfertadaM3 !== undefined) updateData.capacidadeOfertadaM3 = String(data.capacidadeOfertadaM3);
  if (data.valorUnitario !== undefined) updateData.valorUnitario = String(data.valorUnitario);
  if (data.volumeMinimoM3 !== undefined) updateData.volumeMinimoM3 = String(data.volumeMinimoM3);
  if (data.prazoContratualMeses !== undefined) updateData.prazoContratualMeses = data.prazoContratualMeses;
  if (data.produto !== undefined) updateData.produto = data.produto;
  
  await db.update(cotacoes)
    .set(updateData)
    .where(eq(cotacoes.id, id));
  
  return { success: true };
}

export async function deleteCotacao(id: number) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  
  await db.delete(cotacoes).where(eq(cotacoes.id, id));
  
  return { success: true };
}

export async function getCotacaoById(id: number) {
  const db = await getDb();
  if (!db) return null;
  
  const result = await db.select({
    id: cotacoes.id,
    terminalId: cotacoes.terminalId,
    dataCotacao: cotacoes.dataCotacao,
    modeloComercialOfertado: cotacoes.modeloComercialOfertado,
    capacidadeOfertadaM3: cotacoes.capacidadeOfertadaM3,
    valorUnitario: cotacoes.valorUnitario,
    volumeMinimoM3: cotacoes.volumeMinimoM3,
    prazoContratualMeses: cotacoes.prazoContratualMeses,
    produto: cotacoes.produto,
    nomeTerminal: terminais.nomeTerminal,
    nomeOperador: terminais.nomeOperador,
    portoNome: portos.nome,
    portoUf: portos.uf,
  })
  .from(cotacoes)
  .innerJoin(terminais, eq(cotacoes.terminalId, terminais.id))
  .innerJoin(portos, eq(terminais.portoId, portos.id))
  .where(eq(cotacoes.id, id))
  .limit(1);
  
  return result[0] || null;
}


// ========== META DIÁRIA DE ESCOAMENTO ==========
export async function calcularMetaDiariaEscoamento() {
  const db = await getDb();
  if (!db) return [];
  
  // Buscar todos os contratos ativos com seus saldos atuais
  const contratosAtivos = await db.select({
    contratoId: contratos.id,
    terminalId: contratos.terminalId,
    modeloComercial: contratos.modeloComercial,
    dataInicio: contratos.dataInicio,
    dataFim: contratos.dataFim,
    status: contratos.status,
    nomeTerminal: terminais.nomeTerminal,
    nomeOperador: terminais.nomeOperador,
    portoNome: portos.nome,
    portoUf: portos.uf,
  })
  .from(contratos)
  .innerJoin(terminais, eq(contratos.terminalId, terminais.id))
  .innerJoin(portos, eq(terminais.portoId, portos.id))
  .where(eq(contratos.status, 'ATIVO'));
  
  const resultado = [];
  
  for (const contrato of contratosAtivos) {
    // Buscar capacidade contratada
    let capacidadeContratada = 0;
    if (contrato.modeloComercial === 'TAKE_OR_PAY') {
      const detalhes = await db.select()
        .from(contratosTakeOrPayDetalhes)
        .where(eq(contratosTakeOrPayDetalhes.contratoId, contrato.contratoId))
        .limit(1);
      if (detalhes[0]) {
        capacidadeContratada = Number(detalhes[0].capacidadeContratadaM3) || 0;
      }
    } else {
      const detalhes = await db.select()
        .from(contratosMovimentacaoDetalhes)
        .where(eq(contratosMovimentacaoDetalhes.contratoId, contrato.contratoId))
        .limit(1);
      if (detalhes[0]) {
        capacidadeContratada = Number(detalhes[0].capacidadeMaxOperacionalM3) || 0;
      }
    }
    
    // Buscar todos os registros de uso para calcular saldo atual
    const registrosUso = await db.select()
      .from(usoTancagem)
      .where(eq(usoTancagem.contratoId, contrato.contratoId))
      .orderBy(desc(usoTancagem.dataRegistro));
    
    // Calcular saldo atual somando entradas e subtraindo saídas
    let saldoAtual = 0;
    for (const registro of registrosUso) {
      const volume = Number(registro.volumeMovimentadoM3) || 0;
      if (registro.operacao === 'ENTRADA') {
        saldoAtual += volume;
      } else {
        saldoAtual -= volume;
      }
    }
    saldoAtual = Math.max(0, saldoAtual); // Não pode ser negativo
    
    // Buscar data da última entrada para calcular idade do estoque
    const ultimaEntrada = await db.select()
      .from(usoTancagem)
      .where(
        and(
          eq(usoTancagem.contratoId, contrato.contratoId),
          eq(usoTancagem.operacao, 'ENTRADA')
        )
      )
      .orderBy(desc(usoTancagem.dataRegistro))
      .limit(1);
    
    const hoje = new Date();
    let dataUltimaEntrada = hoje;
    if (ultimaEntrada[0] && ultimaEntrada[0].dataRegistro) {
      dataUltimaEntrada = new Date(ultimaEntrada[0].dataRegistro);
    }
    
    // Calcular dias desde a última entrada
    const diasDesdeEntrada = Math.floor((hoje.getTime() - dataUltimaEntrada.getTime()) / (1000 * 60 * 60 * 24));
    
    // Prazo ideal é 30 dias para girar o produto
    const prazoIdealDias = 30;
    const diasRestantes = Math.max(0, prazoIdealDias - diasDesdeEntrada);
    
    // Calcular meta diária de escoamento
    let metaDiariaM3 = 0;
    if (diasRestantes > 0 && saldoAtual > 0) {
      metaDiariaM3 = Math.ceil(saldoAtual / diasRestantes);
    } else if (diasRestantes === 0 && saldoAtual > 0) {
      // Prazo esgotado, precisa escoar urgentemente
      metaDiariaM3 = saldoAtual; // Precisa escoar tudo hoje
    }
    
    // Determinar status
    let status: 'OK' | 'ATENCAO' | 'CRITICO' | 'URGENTE' = 'OK';
    if (saldoAtual === 0) {
      status = 'OK'; // Tanque vazio, sem necessidade de escoamento
    } else if (diasRestantes === 0) {
      status = 'URGENTE'; // Prazo esgotado
    } else if (diasRestantes <= 5) {
      status = 'CRITICO'; // Menos de 5 dias
    } else if (diasRestantes <= 10) {
      status = 'ATENCAO'; // Menos de 10 dias
    }
    
    // Calcular progresso (% do prazo já consumido)
    const progressoPrazo = Math.min(100, Math.round((diasDesdeEntrada / prazoIdealDias) * 100));
    
    resultado.push({
      contratoId: contrato.contratoId,
      terminal: `${contrato.nomeOperador} - ${contrato.nomeTerminal}`,
      porto: `${contrato.portoNome} (${contrato.portoUf})`,
      modeloComercial: contrato.modeloComercial,
      capacidadeContratada,
      saldoAtual,
      diasDesdeEntrada,
      diasRestantes,
      metaDiariaM3,
      status,
      progressoPrazo,
      dataUltimaEntrada: dataUltimaEntrada.toISOString().split('T')[0],
    });
  }
  
  // Ordenar por urgência (mais críticos primeiro)
  const ordemStatus = { 'URGENTE': 0, 'CRITICO': 1, 'ATENCAO': 2, 'OK': 3 };
  resultado.sort((a, b) => ordemStatus[a.status] - ordemStatus[b.status]);
  
  return resultado;
}


// ========== EDIÇÃO E EXCLUSÃO DE CONTRATOS ==========

export async function updateContrato(id: number, data: {
  terminalId?: number;
  dataInicio?: string;
  dataFim?: string;
  modeloComercial?: 'MOVIMENTACAO' | 'TAKE_OR_PAY';
  produto?: string;
  status?: 'ATIVO' | 'ENCERRADO' | 'EM_RENOVACAO';
}) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  
  const updateData: Record<string, unknown> = {};
  
  if (data.terminalId !== undefined) updateData.terminalId = data.terminalId;
  if (data.dataInicio !== undefined) updateData.dataInicio = new Date(data.dataInicio);
  if (data.dataFim !== undefined) updateData.dataFim = new Date(data.dataFim);
  if (data.modeloComercial !== undefined) updateData.modeloComercial = data.modeloComercial;
  if (data.produto !== undefined) updateData.produto = data.produto;
  if (data.status !== undefined) updateData.status = data.status;
  
  await db.update(contratos)
    .set(updateData)
    .where(eq(contratos.id, id));
  
  return { success: true };
}

export async function updateContratoTakeOrPayDetalhes(contratoId: number, data: {
  capacidadeContratadaM3?: number;
  volumeMinimoGarantidoM3Mes?: number;
  custoFixoMensal?: number;
  custoVariavelPorM3?: number;
  regraCompensacao?: string;
}) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  
  const updateData: Record<string, unknown> = {};
  
  if (data.capacidadeContratadaM3 !== undefined) updateData.capacidadeContratadaM3 = String(data.capacidadeContratadaM3);
  if (data.volumeMinimoGarantidoM3Mes !== undefined) updateData.volumeMinimoGarantidoM3Mes = String(data.volumeMinimoGarantidoM3Mes);
  if (data.custoFixoMensal !== undefined) updateData.custoFixoMensal = String(data.custoFixoMensal);
  if (data.custoVariavelPorM3 !== undefined) updateData.custoVariavelPorM3 = String(data.custoVariavelPorM3);
  if (data.regraCompensacao !== undefined) updateData.regraCompensacao = data.regraCompensacao;
  
  await db.update(contratosTakeOrPayDetalhes)
    .set(updateData)
    .where(eq(contratosTakeOrPayDetalhes.contratoId, contratoId));
  
  return { success: true };
}

export async function updateContratoMovimentacaoDetalhes(contratoId: number, data: {
  tipoCobranca?: 'R$/m3_movimentado' | 'R$/giro';
  valorCobranca?: number;
  capacidadeMaxOperacionalM3?: number;
  limiteMensalM3?: number;
  multaExcessoValor?: number;
}) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  
  const updateData: Record<string, unknown> = {};
  
  if (data.tipoCobranca !== undefined) updateData.tipoCobranca = data.tipoCobranca;
  if (data.valorCobranca !== undefined) updateData.valorCobranca = String(data.valorCobranca);
  if (data.capacidadeMaxOperacionalM3 !== undefined) updateData.capacidadeMaxOperacionalM3 = String(data.capacidadeMaxOperacionalM3);
  if (data.limiteMensalM3 !== undefined) updateData.limiteMensalM3 = String(data.limiteMensalM3);
  if (data.multaExcessoValor !== undefined) updateData.multaExcessoValor = String(data.multaExcessoValor);
  
  await db.update(contratosMovimentacaoDetalhes)
    .set(updateData)
    .where(eq(contratosMovimentacaoDetalhes.contratoId, contratoId));
  
  return { success: true };
}

export async function deleteContrato(id: number) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  
  // Excluir em cascata: primeiro os dados relacionados, depois o contrato
  
  // 1. Excluir alertas relacionados
  await db.delete(alertas).where(eq(alertas.contratoId, id));
  
  // 2. Excluir uso de tancagem
  await db.delete(usoTancagem).where(eq(usoTancagem.contratoId, id));
  
  // 3. Excluir produtos do contrato
  await db.delete(contratoProdutos).where(eq(contratoProdutos.contratoId, id));
  
  // 4. Excluir arquivos do contrato
  await db.delete(arquivosContrato).where(eq(arquivosContrato.contratoId, id));
  
  // 5. Excluir detalhes Take-or-Pay
  await db.delete(contratosTakeOrPayDetalhes).where(eq(contratosTakeOrPayDetalhes.contratoId, id));
  
  // 6. Excluir detalhes Movimentação
  await db.delete(contratosMovimentacaoDetalhes).where(eq(contratosMovimentacaoDetalhes.contratoId, id));
  
  // 7. Finalmente, excluir o contrato
  await db.delete(contratos).where(eq(contratos.id, id));
  
  return { success: true };
}

export async function deleteProdutoContrato(id: number) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  
  await db.delete(contratoProdutos).where(eq(contratoProdutos.id, id));
  
  return { success: true };
}


// ========== MÓDULO PIPELINE DE IMPORTAÇÕES ==========

// Parâmetros configuráveis de alertas de importação
export const ALERTA_CONFIG = {
  ETA_DIAS_ANTECEDENCIA: 7,
  ETA_DIAS_CRITICO: 3,
  NEGOCIACAO_PARADA_DIAS: 5,
  NEGOCIACAO_PARADA_DIAS_ALTA: 10,
  CONFLITO_DATAS_DIAS: 7,
  CONFLITO_DATAS_DIAS_ALTO: 3,
};

// Gerar código sequencial para oportunidade
async function gerarCodigoOportunidade(): Promise<string> {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  const result = await db.select({ count: sql<number>`COUNT(*)` }).from(oportunidadesImportacao);
  const num = (result[0]?.count || 0) + 1;
  return `IMP-${String(num).padStart(6, '0')}`;
}

// ========== OPORTUNIDADES ==========

export async function createOportunidade(data: {
  nomeNavio: string;
  produto: string;
  volumeTotalNavioM3: string;
  volumeAlvoNegociadoM3: string;
  responsavelTancagem: 'NOSSA' | 'FORNECEDOR';
  fornecedorTrader?: string;
  densidadeTempRef?: string;
  incotermModalidade?: string;
  deadlineValidadeOferta?: Date;
  observacoesDeal?: string;
  toleranciaVolumePercent?: string;
  portoDescargaPrincipalId?: number;
  portoTerminalFornecedor?: string;
  custoEstimadoTancagemAdicional?: string;
  custoEstimadoRiscoDemurrage?: string;
  ownerId?: number;
  portosAlternativos?: number[];
  status?: 'DRAFT' | 'IN_PROGRESS' | 'APPROVED' | 'FIXED_CONFIRMED';
}) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  
  const codigo = await gerarCodigoOportunidade();
  
  const result = await db.insert(oportunidadesImportacao).values({
    codigoOportunidade: codigo,
    nomeNavio: data.nomeNavio,
    produto: data.produto,
    volumeTotalNavioM3: data.volumeTotalNavioM3,
    volumeAlvoNegociadoM3: data.volumeAlvoNegociadoM3,
    responsavelTancagem: data.responsavelTancagem,
    fornecedorTrader: data.fornecedorTrader || null,
    densidadeTempRef: data.densidadeTempRef || null,
    incotermModalidade: data.incotermModalidade || null,
    deadlineValidadeOferta: data.deadlineValidadeOferta || null,
    observacoesDeal: data.observacoesDeal || null,
    toleranciaVolumePercent: data.toleranciaVolumePercent || null,
    portoDescargaPrincipalId: data.portoDescargaPrincipalId || null,
    portoTerminalFornecedor: data.portoTerminalFornecedor || null,
    custoEstimadoTancagemAdicional: data.custoEstimadoTancagemAdicional || null,
    custoEstimadoRiscoDemurrage: data.custoEstimadoRiscoDemurrage || null,
    ownerId: data.ownerId || null,
    status: data.status || 'DRAFT',
  });
  
  const oportunidadeId = result[0].insertId;
  
  // Inserir portos alternativos
  if (data.portosAlternativos && data.portosAlternativos.length > 0) {
    for (const portoId of data.portosAlternativos) {
      await db.insert(oportunidadePortosAlternativos).values({
        oportunidadeId,
        portoId,
      });
    }
  }
  
  return { id: oportunidadeId, codigoOportunidade: codigo };
}

export async function updateOportunidade(id: number, data: Partial<{
  nomeNavio: string;
  produto: string;
  volumeTotalNavioM3: string;
  volumeAlvoNegociadoM3: string;
  responsavelTancagem: 'NOSSA' | 'FORNECEDOR';
  fornecedorTrader: string;
  densidadeTempRef: string;
  incotermModalidade: string;
  deadlineValidadeOferta: Date | null;
  observacoesDeal: string;
  toleranciaVolumePercent: string;
  volumeConfirmadoM3: string;
  portoDescargaPrincipalId: number | null;
  portoTerminalFornecedor: string;
  custoEstimadoTancagemAdicional: string;
  custoEstimadoRiscoDemurrage: string;
  status: 'DRAFT' | 'IN_PROGRESS' | 'APPROVED' | 'FIXED_CONFIRMED' | 'CANCELLED' | 'EXECUTED' | 'CLOSED';
  chkPrecoCondicaoOk: number;
  chkCreditoRiscoFornecedorOk: number;
  chkLogisticaSlotOk: number;
  chkTancagemOk: number;
  chkDocumentosOk: number;
  aprovadorId: number;
  dataAprovacao: Date;
  dataFechamento: Date;
  dataExecucao: Date;
  recapFileUrl: string;
  recapFileKey: string;
  recapNomeOriginal: string;
  portosAlternativos: number[];
}>) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  
  const { portosAlternativos, ...updateData } = data;
  
  // Filtrar campos undefined
  const cleanData: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(updateData)) {
    if (value !== undefined) {
      cleanData[key] = value;
    }
  }
  
  if (Object.keys(cleanData).length > 0) {
    await db.update(oportunidadesImportacao).set(cleanData).where(eq(oportunidadesImportacao.id, id));
  }
  
  // Atualizar portos alternativos se fornecidos
  if (portosAlternativos !== undefined) {
    await db.delete(oportunidadePortosAlternativos).where(eq(oportunidadePortosAlternativos.oportunidadeId, id));
    for (const portoId of portosAlternativos) {
      await db.insert(oportunidadePortosAlternativos).values({ oportunidadeId: id, portoId });
    }
  }
}

export async function deleteOportunidade(id: number) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  
  await db.delete(portCalls).where(eq(portCalls.oportunidadeId, id));
  await db.delete(oportunidadePortosAlternativos).where(eq(oportunidadePortosAlternativos.oportunidadeId, id));
  await db.delete(alertasImportacao).where(eq(alertasImportacao.oportunidadeId, id));
  await db.delete(oportunidadesImportacao).where(eq(oportunidadesImportacao.id, id));
}

export async function getAllOportunidades() {
  const db = await getDb();
  if (!db) return [];
  
  const result = await db.select({
    id: oportunidadesImportacao.id,
    codigoOportunidade: oportunidadesImportacao.codigoOportunidade,
    nomeNavio: oportunidadesImportacao.nomeNavio,
    produto: oportunidadesImportacao.produto,
    volumeTotalNavioM3: oportunidadesImportacao.volumeTotalNavioM3,
    volumeAlvoNegociadoM3: oportunidadesImportacao.volumeAlvoNegociadoM3,
    volumeConfirmadoM3: oportunidadesImportacao.volumeConfirmadoM3,
    responsavelTancagem: oportunidadesImportacao.responsavelTancagem,
    fornecedorTrader: oportunidadesImportacao.fornecedorTrader,
    status: oportunidadesImportacao.status,
    deadlineValidadeOferta: oportunidadesImportacao.deadlineValidadeOferta,
    dataCriacao: oportunidadesImportacao.dataCriacao,
    updatedAt: oportunidadesImportacao.updatedAt,
    ownerId: oportunidadesImportacao.ownerId,
  }).from(oportunidadesImportacao).orderBy(desc(oportunidadesImportacao.dataCriacao));
  
  // Buscar port calls de descarga para cada oportunidade
  const oportunidadeIds = result.map(r => r.id);
  if (oportunidadeIds.length === 0) return result.map(r => ({ ...r, portosDescarga: [] as { portoNome: string; portoUf: string; etaPrevisto: Date | null }[], primeiraEta: null as Date | null }));
  
  const allPortCalls = await db.select({
    oportunidadeId: portCalls.oportunidadeId,
    portoNome: portos.nome,
    portoUf: portos.uf,
    etaPrevisto: portCalls.etaPrevisto,
    tipoOperacao: portCalls.tipoOperacao,
    sequencia: portCalls.sequencia,
  }).from(portCalls)
    .innerJoin(portos, eq(portCalls.portoId, portos.id))
    .where(sql`${portCalls.oportunidadeId} IN (${sql.join(oportunidadeIds.map(id => sql`${id}`), sql`, `)})`)
    .orderBy(portCalls.sequencia);
  
  return result.map(r => ({
    ...r,
    portosDescarga: allPortCalls
      .filter(pc => pc.oportunidadeId === r.id && (pc.tipoOperacao === 'DESCARREGA' || pc.tipoOperacao === 'POSSIVEL_DESCARREGA'))
      .map(pc => ({ portoNome: pc.portoNome, portoUf: pc.portoUf, etaPrevisto: pc.etaPrevisto })),
    primeiraEta: allPortCalls
      .filter(pc => pc.oportunidadeId === r.id && pc.etaPrevisto)
      .sort((a, b) => new Date(a.etaPrevisto!).getTime() - new Date(b.etaPrevisto!).getTime())[0]?.etaPrevisto || null,
  }));
}

export async function getOportunidadeById(id: number) {
  const db = await getDb();
  if (!db) return null;
  
  const result = await db.select().from(oportunidadesImportacao).where(eq(oportunidadesImportacao.id, id)).limit(1);
  if (!result[0]) return null;
  
  const oportunidade = result[0];
  
  // Buscar port calls
  const calls = await db.select({
    id: portCalls.id,
    oportunidadeId: portCalls.oportunidadeId,
    sequencia: portCalls.sequencia,
    portoId: portCalls.portoId,
    portoNome: portos.nome,
    portoUf: portos.uf,
    paisUf: portCalls.paisUf,
    etaPrevisto: portCalls.etaPrevisto,
    etbPrevisto: portCalls.etbPrevisto,
    etdPrevisto: portCalls.etdPrevisto,
    tipoOperacao: portCalls.tipoOperacao,
    volumePrevistoM3: portCalls.volumePrevistoM3,
  }).from(portCalls)
    .innerJoin(portos, eq(portCalls.portoId, portos.id))
    .where(eq(portCalls.oportunidadeId, id))
    .orderBy(portCalls.sequencia);
  
  // Buscar portos alternativos
  const altPortos = await db.select({
    portoId: oportunidadePortosAlternativos.portoId,
    portoNome: portos.nome,
    portoUf: portos.uf,
  }).from(oportunidadePortosAlternativos)
    .innerJoin(portos, eq(oportunidadePortosAlternativos.portoId, portos.id))
    .where(eq(oportunidadePortosAlternativos.oportunidadeId, id));
  
  // Buscar alertas
  const alertasOp = await db.select().from(alertasImportacao)
    .where(eq(alertasImportacao.oportunidadeId, id))
    .orderBy(desc(alertasImportacao.createdAt));
  
  return {
    ...oportunidade,
    portCalls: calls,
    portosAlternativos: altPortos,
    alertas: alertasOp,
  };
}

// ========== PORT CALLS ==========

export async function createPortCall(data: {
  oportunidadeId: number;
  sequencia: number;
  portoId: number;
  paisUf?: string;
  etaPrevisto?: Date;
  etbPrevisto?: Date;
  etdPrevisto?: Date;
  tipoOperacao: 'DESCARREGA' | 'PASSA' | 'POSSIVEL_DESCARREGA';
  volumePrevistoM3?: string;
}) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  
  const result = await db.insert(portCalls).values({
    oportunidadeId: data.oportunidadeId,
    sequencia: data.sequencia,
    portoId: data.portoId,
    paisUf: data.paisUf || null,
    etaPrevisto: data.etaPrevisto || null,
    etbPrevisto: data.etbPrevisto || null,
    etdPrevisto: data.etdPrevisto || null,
    tipoOperacao: data.tipoOperacao,
    volumePrevistoM3: data.volumePrevistoM3 || null,
  });
  
  return { id: result[0].insertId };
}

export async function updatePortCall(id: number, data: Partial<{
  sequencia: number;
  portoId: number;
  paisUf: string;
  etaPrevisto: Date | null;
  etbPrevisto: Date | null;
  etdPrevisto: Date | null;
  tipoOperacao: 'DESCARREGA' | 'PASSA' | 'POSSIVEL_DESCARREGA';
  volumePrevistoM3: string;
}>) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  
  const cleanData: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(data)) {
    if (value !== undefined) cleanData[key] = value;
  }
  
  if (Object.keys(cleanData).length > 0) {
    await db.update(portCalls).set(cleanData).where(eq(portCalls.id, id));
  }
}

export async function deletePortCall(id: number) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  await db.delete(portCalls).where(eq(portCalls.id, id));
}

// ========== CAPACIDADE PLANEJADA ==========

export async function createCapacidadePlanejada(data: {
  portoId: number;
  terminalId?: number;
  produto?: string;
  periodoInicio: string;
  periodoFim: string;
  capacidadeDisponivelM3: string;
  observacoes?: string;
}) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  
  const result = await db.insert(capacidadePlanejadaTancagem).values({
    portoId: data.portoId,
    terminalId: data.terminalId || null,
    produto: data.produto || null,
    periodoInicio: new Date(data.periodoInicio),
    periodoFim: new Date(data.periodoFim),
    capacidadeDisponivelM3: data.capacidadeDisponivelM3,
    observacoes: data.observacoes || null,
  });
  
  return { id: result[0].insertId };
}

export async function getAllCapacidadePlanejada() {
  const db = await getDb();
  if (!db) return [];
  
  return db.select({
    id: capacidadePlanejadaTancagem.id,
    portoId: capacidadePlanejadaTancagem.portoId,
    portoNome: portos.nome,
    portoUf: portos.uf,
    terminalId: capacidadePlanejadaTancagem.terminalId,
    produto: capacidadePlanejadaTancagem.produto,
    periodoInicio: capacidadePlanejadaTancagem.periodoInicio,
    periodoFim: capacidadePlanejadaTancagem.periodoFim,
    capacidadeDisponivelM3: capacidadePlanejadaTancagem.capacidadeDisponivelM3,
    observacoes: capacidadePlanejadaTancagem.observacoes,
  }).from(capacidadePlanejadaTancagem)
    .innerJoin(portos, eq(capacidadePlanejadaTancagem.portoId, portos.id));
}

export async function deleteCapacidadePlanejada(id: number) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  await db.delete(capacidadePlanejadaTancagem).where(eq(capacidadePlanejadaTancagem.id, id));
}

// ========== ANÁLISE DE TANCAGEM ==========

export async function analisarTancagemOportunidade(oportunidadeId: number) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  
  const oportunidade = await getOportunidadeById(oportunidadeId);
  if (!oportunidade) throw new Error('Oportunidade não encontrada');
  
  if (oportunidade.responsavelTancagem === 'FORNECEDOR') {
    return { tipo: 'FORNECEDOR' as const, mensagem: 'Tancagem do fornecedor — análise não aplicável', portos: [] };
  }
  
  // Buscar port calls com descarga
  const portCallsDescarga = oportunidade.portCalls.filter(
    pc => pc.tipoOperacao === 'DESCARREGA' || pc.tipoOperacao === 'POSSIVEL_DESCARREGA'
  );
  
  const analise = [];
  let totalOk = 0;
  let totalGap = 0;
  
  for (const pc of portCallsDescarga) {
    // Volume necessário neste porto
    const volumeNecessario = pc.volumePrevistoM3 
      ? parseFloat(String(pc.volumePrevistoM3))
      : parseFloat(String(oportunidade.volumeAlvoNegociadoM3));
    
    // Buscar capacidade disponível no porto para o período
    const capacidades = await db.select()
      .from(capacidadePlanejadaTancagem)
      .where(eq(capacidadePlanejadaTancagem.portoId, pc.portoId));
    
    // Também buscar contratos ativos no porto para calcular capacidade contratada
    const contratosPorto = await db.select({
      id: contratos.id,
      terminalId: contratos.terminalId,
      status: contratos.status,
    }).from(contratos)
      .innerJoin(terminais, eq(contratos.terminalId, terminais.id))
      .where(and(
        eq(terminais.portoId, pc.portoId),
        eq(contratos.status, 'ATIVO')
      ));
    
    // Calcular capacidade total dos contratos ativos no porto
    let capacidadeContratada = 0;
    for (const contrato of contratosPorto) {
      const produtos = await db.select().from(contratoProdutos)
        .where(eq(contratoProdutos.contratoId, contrato.id));
      for (const p of produtos) {
        if (p.capacidadeContratadaM3) {
          capacidadeContratada += parseFloat(String(p.capacidadeContratadaM3));
        }
        if (p.capacidadeMaxOperacionalM3) {
          capacidadeContratada += parseFloat(String(p.capacidadeMaxOperacionalM3));
        }
      }
    }
    
    // Somar capacidade planejada
    let capacidadePlanejadaTotal = 0;
    for (const cap of capacidades) {
      capacidadePlanejadaTotal += parseFloat(String(cap.capacidadeDisponivelM3));
    }
    
    const capacidadeDisponivel = capacidadeContratada + capacidadePlanejadaTotal;
    const resultado = capacidadeDisponivel >= volumeNecessario ? 'OK' : 'GAP';
    const gap = resultado === 'GAP' ? volumeNecessario - capacidadeDisponivel : 0;
    
    if (resultado === 'OK') totalOk++;
    else totalGap++;
    
    analise.push({
      portCallId: pc.id,
      portoNome: pc.portoNome,
      portoUf: pc.portoUf,
      tipoOperacao: pc.tipoOperacao,
      etaPrevisto: pc.etaPrevisto,
      volumeNecessarioM3: volumeNecessario,
      capacidadeContratadaM3: capacidadeContratada,
      capacidadePlanejadaM3: capacidadePlanejadaTotal,
      capacidadeDisponivelM3: capacidadeDisponivel,
      resultado,
      gapM3: gap,
      risco: gap > volumeNecessario * 0.5 ? 'ALTO' : gap > 0 ? 'MEDIO' : 'BAIXO',
    });
  }
  
  return {
    tipo: 'NOSSA' as const,
    resumo: { totalPortos: analise.length, ok: totalOk, gap: totalGap, acaoPendente: totalGap > 0 },
    portos: analise,
  };
}

// ========== ALERTAS DE IMPORTAÇÃO ==========

export async function gerarAlertasImportacao() {
  const db = await getDb();
  if (!db) return;
  
  const oportunidades = await getAllOportunidades();
  const hoje = new Date();
  
  for (const op of oportunidades) {
    if (op.status === 'CANCELLED' || op.status === 'CLOSED') continue;
    
    // Buscar port calls
    const calls = await db.select().from(portCalls)
      .where(eq(portCalls.oportunidadeId, op.id));
    
    // Alerta: ETA em X dias
    for (const pc of calls) {
      if (pc.etaPrevisto) {
        const eta = new Date(pc.etaPrevisto);
        const diasAteEta = Math.ceil((eta.getTime() - hoje.getTime()) / (1000 * 60 * 60 * 24));
        if (diasAteEta <= ALERTA_CONFIG.ETA_DIAS_ANTECEDENCIA && diasAteEta > 0) {
          await db.insert(alertasImportacao).values({
            oportunidadeId: op.id,
            tipoAlerta: 'ETA_PROXIMO',
            severidade: diasAteEta <= ALERTA_CONFIG.ETA_DIAS_CRITICO ? 'CRITICA' : 'ALTA',
            titulo: `ETA em ${diasAteEta} dias - ${op.nomeNavio}`,
            descricao: `O navio ${op.nomeNavio} (${op.codigoOportunidade}) tem ETA previsto em ${diasAteEta} dias.`,
          });
        }
      }
    }
    
    // Alerta: Negociação parada (IN_PROGRESS sem atualização há X dias)
    if (op.status === 'IN_PROGRESS') {
      const diasSemAtualizar = Math.ceil((hoje.getTime() - new Date(op.updatedAt).getTime()) / (1000 * 60 * 60 * 24));
      if (diasSemAtualizar >= ALERTA_CONFIG.NEGOCIACAO_PARADA_DIAS) {
        await db.insert(alertasImportacao).values({
          oportunidadeId: op.id,
          tipoAlerta: 'NEGOCIACAO_PARADA',
          severidade: diasSemAtualizar >= ALERTA_CONFIG.NEGOCIACAO_PARADA_DIAS_ALTA ? 'ALTA' : 'MEDIA',
          titulo: `Negociação parada há ${diasSemAtualizar} dias - ${op.nomeNavio}`,
          descricao: `A oportunidade ${op.codigoOportunidade} está em IN_PROGRESS sem atualização há ${diasSemAtualizar} dias.`,
        });
      }
    }
    
    // Alerta: GAP de tancagem (tancagem=NOSSA e existe GAP)
    if (op.responsavelTancagem === 'NOSSA' && !['DRAFT'].includes(op.status)) {
      try {
        const analise = await analisarTancagemOportunidade(op.id);
        if (analise.tipo === 'NOSSA' && analise.resumo.acaoPendente) {
          await db.insert(alertasImportacao).values({
            oportunidadeId: op.id,
            tipoAlerta: 'GAP_TANCAGEM',
            severidade: analise.resumo.gap > 1 ? 'CRITICA' : 'ALTA',
            titulo: `GAP de tancagem - ${op.nomeNavio}`,
            descricao: `A oportunidade ${op.codigoOportunidade} possui ${analise.resumo.gap} porto(s) com GAP de capacidade. Ação necessária: contratar/cotar tancagem adicional.`,
          });
        }
      } catch {
        // Ignorar erros na análise (ex: sem port calls)
      }
    }
    
    // Alerta: Recap pendente
    const opFull = await getOportunidadeById(op.id);
    if (opFull && op.status === 'FIXED_CONFIRMED' && !opFull.recapFileUrl) {
      await db.insert(alertasImportacao).values({
        oportunidadeId: op.id,
        tipoAlerta: 'RECAP_PENDENTE',
        severidade: 'MEDIA',
        titulo: `Recap pendente - ${op.nomeNavio}`,
        descricao: `A oportunidade ${op.codigoOportunidade} está confirmada mas o recap ainda não foi anexado.`,
      });
    }
  }
}

export async function getAlertasImportacaoNaoLidos() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(alertasImportacao)
    .where(eq(alertasImportacao.lido, 0))
    .orderBy(desc(alertasImportacao.createdAt));
}


// ========== CONFLITO DE DATAS ENTRE OPORTUNIDADES ==========

export async function detectarConflitoDatas(oportunidadeId: number) {
  const db = await getDb();
  if (!db) return [];
  
  // Buscar port calls da oportunidade atual
  const meusPortCalls = await db.select().from(portCalls)
    .where(eq(portCalls.oportunidadeId, oportunidadeId));
  
  if (meusPortCalls.length === 0) return [];
  
  // Buscar todas as outras oportunidades ativas
  const todasOportunidades = await db.select().from(oportunidadesImportacao)
    .where(and(
      sql`${oportunidadesImportacao.id} != ${oportunidadeId}`,
      sql`${oportunidadesImportacao.status} NOT IN ('CANCELLED', 'CLOSED')`
    ));
  
  const conflitos = [];
  
  for (const outraOp of todasOportunidades) {
    const outrosPortCalls = await db.select().from(portCalls)
      .where(eq(portCalls.oportunidadeId, outraOp.id));
    
    for (const meuPc of meusPortCalls) {
      if (!meuPc.etaPrevisto) continue;
      
      for (const outroPc of outrosPortCalls) {
        if (!outroPc.etaPrevisto) continue;
        if (meuPc.portoId !== outroPc.portoId) continue;
        
        // Verificar se as datas estão próximas (dentro de 7 dias)
        const diff = Math.abs(
          new Date(meuPc.etaPrevisto).getTime() - new Date(outroPc.etaPrevisto).getTime()
        ) / (1000 * 60 * 60 * 24);
        
        if (diff <= 7) {
          // Buscar nome do porto
          const porto = await db.select().from(portos).where(eq(portos.id, meuPc.portoId));
          conflitos.push({
            portoId: meuPc.portoId,
            portoNome: porto[0]?.nome || 'Desconhecido',
            oportunidadeConflitante: outraOp.codigoOportunidade,
            navioConflitante: outraOp.nomeNavio,
            minhaEta: meuPc.etaPrevisto,
            outraEta: outroPc.etaPrevisto,
            diasDiferenca: Math.round(diff),
            risco: diff <= 3 ? 'ALTO' : 'MEDIO',
          });
        }
      }
    }
  }
  
  return conflitos;
}

// ========== VALIDAÇÕES DE CONSISTÊNCIA ==========

export function validarOportunidadeParaAprovacao(oportunidade: {
  fornecedorTrader: string | null;
  produto: string;
  volumeAlvoNegociadoM3: string;
  volumeTotalNavioM3: string;
  responsavelTancagem: string;
  portoDescargaPrincipalId: number | null;
  portCalls: Array<{ tipoOperacao: string }>;
}): { valido: boolean; erros: string[] } {
  const erros: string[] = [];
  
  // Volume total >= volume alvo
  const volTotal = parseFloat(oportunidade.volumeTotalNavioM3);
  const volAlvo = parseFloat(oportunidade.volumeAlvoNegociadoM3);
  if (volTotal < volAlvo) {
    erros.push('Volume total do navio deve ser maior ou igual ao volume alvo negociado');
  }
  
  // Exigir fornecedor
  if (!oportunidade.fornecedorTrader) {
    erros.push('Fornecedor/Trader é obrigatório para aprovação');
  }
  
  // Exigir produto
  if (!oportunidade.produto) {
    erros.push('Produto é obrigatório para aprovação');
  }
  
  // Exigir volume alvo
  if (!volAlvo || volAlvo <= 0) {
    erros.push('Volume alvo negociado é obrigatório para aprovação');
  }
  
  // Exigir port calls
  if (!oportunidade.portCalls || oportunidade.portCalls.length === 0) {
    erros.push('É necessário pelo menos um port call definido');
  }
  
  // Se tancagem NOSSA, exigir porto de descarga
  if (oportunidade.responsavelTancagem === 'NOSSA') {
    const temDescarga = oportunidade.portCalls?.some(
      pc => pc.tipoOperacao === 'DESCARREGA' || pc.tipoOperacao === 'POSSIVEL_DESCARREGA'
    );
    if (!temDescarga && !oportunidade.portoDescargaPrincipalId) {
      erros.push('Tancagem NOSSA requer pelo menos um porto de descarga definido');
    }
  }
  
  return { valido: erros.length === 0, erros };
}

// ========== DOCUMENTOS DE IMPORTAÇÃO ==========

export async function getDocumentosImportacao(oportunidadeId: number) {
  const db = await getDb();
  if (!db) return [];
  
  return db.select().from(documentosImportacao)
    .where(eq(documentosImportacao.oportunidadeId, oportunidadeId))
    .orderBy(documentosImportacao.createdAt);
}

export async function addDocumentoImportacao(data: {
  oportunidadeId: number;
  tipoDocumento: 'RECAP' | 'Q88' | 'COO' | 'COQ_ORIGEM' | 'COA_ORIGEM' | 'CP' | 'DRAFT_BL' | 'BL' | 'COQ_DESTINO' | 'COA_DESTINO';
  nomeOriginal: string;
  fileKey: string;
  fileUrl: string;
  mimeType: string;
  tamanhoBytes: number;
  observacoes?: string;
  uploadedById?: number;
}) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  
  const result = await db.insert(documentosImportacao).values({
    oportunidadeId: data.oportunidadeId,
    tipoDocumento: data.tipoDocumento,
    nomeOriginal: data.nomeOriginal,
    fileKey: data.fileKey,
    fileUrl: data.fileUrl,
    mimeType: data.mimeType,
    tamanhoBytes: data.tamanhoBytes,
    observacoes: data.observacoes || null,
    uploadedById: data.uploadedById || null,
  });
  
  return { id: result[0].insertId };
}

export async function deleteDocumentoImportacao(id: number) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  
  await db.delete(documentosImportacao).where(eq(documentosImportacao.id, id));
}
