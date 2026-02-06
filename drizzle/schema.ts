import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, decimal, date } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Portos - Localizações portuárias
 */
export const portos = mysqlTable("portos", {
  id: int("id").autoincrement().primaryKey(),
  nome: varchar("nome", { length: 100 }).notNull(),
  uf: varchar("uf", { length: 2 }).notNull(),
  latitude: decimal("latitude", { precision: 10, scale: 7 }).notNull(),
  longitude: decimal("longitude", { precision: 10, scale: 7 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Porto = typeof portos.$inferSelect;
export type InsertPorto = typeof portos.$inferInsert;

/**
 * Terminais - Operadores dentro de cada porto
 */
export const terminais = mysqlTable("terminais", {
  id: int("id").autoincrement().primaryKey(),
  portoId: int("portoId").notNull(),
  nomeOperador: varchar("nomeOperador", { length: 100 }).notNull(),
  nomeTerminal: varchar("nomeTerminal", { length: 150 }).notNull(),
  capacidadeTotalM3: decimal("capacidadeTotalM3", { precision: 12, scale: 2 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Terminal = typeof terminais.$inferSelect;
export type InsertTerminal = typeof terminais.$inferInsert;

/**
 * Contratos - Contratos de tancagem (base)
 * Agora sem campo produto (movido para contratoProdutos)
 */
export const contratos = mysqlTable("contratos", {
  id: int("id").autoincrement().primaryKey(),
  terminalId: int("terminalId").notNull(),
  numeroContrato: varchar("numeroContrato", { length: 100 }),
  dataInicio: date("dataInicio").notNull(),
  dataFim: date("dataFim").notNull(),
  status: mysqlEnum("status", ["ATIVO", "ENCERRADO", "EM_RENOVACAO"]).default("ATIVO").notNull(),
  modeloComercial: mysqlEnum("modeloComercial", ["MOVIMENTACAO", "TAKE_OR_PAY"]).notNull(),
  // Campo produto mantido para compatibilidade, mas será depreciado
  produto: varchar("produto", { length: 50 }),
  // Referência ao arquivo do contrato
  arquivoUrl: varchar("arquivoUrl", { length: 500 }),
  arquivoNome: varchar("arquivoNome", { length: 255 }),
  arquivoKey: varchar("arquivoKey", { length: 255 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Contrato = typeof contratos.$inferSelect;
export type InsertContrato = typeof contratos.$inferInsert;

/**
 * Produtos por Contrato - Permite múltiplos produtos em um contrato
 */
export const contratoProdutos = mysqlTable("contrato_produtos", {
  id: int("id").autoincrement().primaryKey(),
  contratoId: int("contratoId").notNull(),
  produto: varchar("produto", { length: 50 }).notNull(),
  // Campos específicos por produto para Take-or-Pay
  capacidadeContratadaM3: decimal("capacidadeContratadaM3", { precision: 12, scale: 2 }),
  volumeMinimoGarantidoM3Mes: decimal("volumeMinimoGarantidoM3Mes", { precision: 12, scale: 2 }),
  custoFixoMensal: decimal("custoFixoMensal", { precision: 12, scale: 2 }),
  custoVariavelPorM3: decimal("custoVariavelPorM3", { precision: 10, scale: 2 }),
  // Campos específicos por produto para Movimentação
  capacidadeMaxOperacionalM3: decimal("capacidadeMaxOperacionalM3", { precision: 12, scale: 2 }),
  valorCobrancaPorM3: decimal("valorCobrancaPorM3", { precision: 10, scale: 2 }),
  limiteMensalM3: decimal("limiteMensalM3", { precision: 12, scale: 2 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ContratoProduto = typeof contratoProdutos.$inferSelect;
export type InsertContratoProduto = typeof contratoProdutos.$inferInsert;

/**
 * Detalhes específicos para contratos de Movimentação (Giro)
 * Mantido para compatibilidade com contratos existentes
 */
export const contratosMovimentacaoDetalhes = mysqlTable("contratos_movimentacao_detalhes", {
  id: int("id").autoincrement().primaryKey(),
  contratoId: int("contratoId").notNull().unique(),
  tipoCobranca: mysqlEnum("tipoCobranca", ["R$/m3_movimentado", "R$/giro"]).notNull(),
  valorCobranca: decimal("valorCobranca", { precision: 10, scale: 2 }).notNull(),
  capacidadeMaxOperacionalM3: decimal("capacidadeMaxOperacionalM3", { precision: 12, scale: 2 }).notNull(),
  limiteMensalM3: decimal("limiteMensalM3", { precision: 12, scale: 2 }),
  multaExcessoValor: decimal("multaExcessoValor", { precision: 10, scale: 2 }),
});

export type ContratoMovimentacaoDetalhe = typeof contratosMovimentacaoDetalhes.$inferSelect;
export type InsertContratoMovimentacaoDetalhe = typeof contratosMovimentacaoDetalhes.$inferInsert;

/**
 * Detalhes específicos para contratos Take-or-Pay
 * Mantido para compatibilidade com contratos existentes
 */
export const contratosTakeOrPayDetalhes = mysqlTable("contratos_take_or_pay_detalhes", {
  id: int("id").autoincrement().primaryKey(),
  contratoId: int("contratoId").notNull().unique(),
  capacidadeContratadaM3: decimal("capacidadeContratadaM3", { precision: 12, scale: 2 }).notNull(),
  volumeMinimoGarantidoM3Mes: decimal("volumeMinimoGarantidoM3Mes", { precision: 12, scale: 2 }).notNull(),
  custoFixoMensal: decimal("custoFixoMensal", { precision: 12, scale: 2 }).notNull(),
  custoVariavelPorM3: decimal("custoVariavelPorM3", { precision: 10, scale: 2 }),
  regraCompensacao: varchar("regraCompensacao", { length: 200 }),
});

export type ContratoTakeOrPayDetalhe = typeof contratosTakeOrPayDetalhes.$inferSelect;
export type InsertContratoTakeOrPayDetalhe = typeof contratosTakeOrPayDetalhes.$inferInsert;

/**
 * Uso de Tancagem - Registros de movimentação
 * Agora com referência ao produto específico
 */
export const usoTancagem = mysqlTable("uso_tancagem", {
  id: int("id").autoincrement().primaryKey(),
  contratoId: int("contratoId").notNull(),
  contratoProdutoId: int("contratoProdutoId"),
  produto: varchar("produto", { length: 50 }),
  dataRegistro: date("dataRegistro").notNull(),
  volumeMovimentadoM3: decimal("volumeMovimentadoM3", { precision: 12, scale: 2 }).notNull(),
  navio: varchar("navio", { length: 100 }),
  operacao: mysqlEnum("operacao", ["ENTRADA", "SAIDA"]).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type UsoTancagem = typeof usoTancagem.$inferSelect;
export type InsertUsoTancagem = typeof usoTancagem.$inferInsert;

/**
 * Cotações - Ofertas de mercado para comparação
 */
export const cotacoes = mysqlTable("cotacoes", {
  id: int("id").autoincrement().primaryKey(),
  terminalId: int("terminalId").notNull(),
  dataCotacao: date("dataCotacao").notNull(),
  modeloComercialOfertado: mysqlEnum("modeloComercialOfertado", ["MOVIMENTACAO", "TAKE_OR_PAY"]).notNull(),
  capacidadeOfertadaM3: decimal("capacidadeOfertadaM3", { precision: 12, scale: 2 }).notNull(),
  valorUnitario: decimal("valorUnitario", { precision: 10, scale: 2 }).notNull(),
  volumeMinimoM3: decimal("volumeMinimoM3", { precision: 12, scale: 2 }),
  prazoContratualMeses: int("prazoContratualMeses").notNull(),
  produto: varchar("produto", { length: 50 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Cotacao = typeof cotacoes.$inferSelect;
export type InsertCotacao = typeof cotacoes.$inferInsert;

/**
 * Alertas - Sistema de alertas inteligentes
 */
export const alertas = mysqlTable("alertas", {
  id: int("id").autoincrement().primaryKey(),
  contratoId: int("contratoId").notNull(),
  contratoProdutoId: int("contratoProdutoId"),
  tipoAlerta: mysqlEnum("tipoAlerta", [
    "SUBUTILIZACAO",
    "RISCO_GARGALO",
    "VENCIMENTO_PROXIMO",
    "CUSTO_ELEVADO",
    "SUPERDIMENSIONAMENTO",
    "ESTOQUE_ENVELHECIDO",
    "BAIXO_GIRO"
  ]).notNull(),
  severidade: mysqlEnum("severidade", ["BAIXA", "MEDIA", "ALTA", "CRITICA"]).notNull(),
  titulo: varchar("titulo", { length: 200 }).notNull(),
  descricao: text("descricao").notNull(),
  valorImpacto: decimal("valorImpacto", { precision: 12, scale: 2 }),
  lido: int("lido").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Alerta = typeof alertas.$inferSelect;
export type InsertAlerta = typeof alertas.$inferInsert;

/**
 * Arquivos de Contrato - Armazena referências aos arquivos originais
 */
export const arquivosContrato = mysqlTable("arquivos_contrato", {
  id: int("id").autoincrement().primaryKey(),
  contratoId: int("contratoId").notNull(),
  nomeOriginal: varchar("nomeOriginal", { length: 255 }).notNull(),
  fileKey: varchar("fileKey", { length: 255 }).notNull(),
  fileUrl: varchar("fileUrl", { length: 500 }).notNull(),
  mimeType: varchar("mimeType", { length: 100 }).notNull(),
  tamanhoBytes: int("tamanhoBytes").notNull(),
  tipoDocumento: mysqlEnum("tipoDocumento", ["CONTRATO", "PROPOSTA", "ADITIVO", "OUTRO"]).default("CONTRATO").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ArquivoContrato = typeof arquivosContrato.$inferSelect;
export type InsertArquivoContrato = typeof arquivosContrato.$inferInsert;


// ========== MÓDULO PIPELINE DE IMPORTAÇÕES ==========

/**
 * Oportunidades de Importação (Deal Cards)
 * Cada registro representa uma negociação de compra de produto via navio
 */
export const oportunidadesImportacao = mysqlTable("oportunidades_importacao", {
  id: int("id").autoincrement().primaryKey(),
  codigoOportunidade: varchar("codigoOportunidade", { length: 20 }).notNull().unique(),
  
  // Identificação
  nomeNavio: varchar("nomeNavio", { length: 150 }).notNull(),
  produto: varchar("produto", { length: 100 }).notNull(),
  densidadeTempRef: varchar("densidadeTempRef", { length: 50 }),
  fornecedorTrader: varchar("fornecedorTrader", { length: 200 }),
  incotermModalidade: varchar("incotermModalidade", { length: 100 }),
  deadlineValidadeOferta: timestamp("deadlineValidadeOferta"),
  observacoesDeal: text("observacoesDeal"),
  
  // Volumes
  volumeTotalNavioM3: decimal("volumeTotalNavioM3", { precision: 12, scale: 2 }).notNull(),
  volumeAlvoNegociadoM3: decimal("volumeAlvoNegociadoM3", { precision: 12, scale: 2 }).notNull(),
  toleranciaVolumePercent: decimal("toleranciaVolumePercent", { precision: 5, scale: 2 }),
  volumeConfirmadoM3: decimal("volumeConfirmadoM3", { precision: 12, scale: 2 }),
  
  // Tancagem
  responsavelTancagem: mysqlEnum("responsavelTancagem", ["NOSSA", "FORNECEDOR"]).notNull(),
  portoDescargaPrincipalId: int("portoDescargaPrincipalId"),
  portoTerminalFornecedor: varchar("portoTerminalFornecedor", { length: 200 }),
  
  // Custos-chave
  custoEstimadoTancagemAdicional: decimal("custoEstimadoTancagemAdicional", { precision: 12, scale: 2 }),
  custoEstimadoRiscoDemurrage: decimal("custoEstimadoRiscoDemurrage", { precision: 12, scale: 2 }),
  
  // Workflow
  status: mysqlEnum("statusOportunidade", [
    "DRAFT",
    "IN_PROGRESS",
    "APPROVED",
    "FIXED_CONFIRMED",
    "CANCELLED",
    "EXECUTED",
    "CLOSED"
  ]).default("DRAFT").notNull(),
  
  // Checklist Gate de Aprovação
  chkPrecoCondicaoOk: int("chkPrecoCondicaoOk").default(0).notNull(),
  chkCreditoRiscoFornecedorOk: int("chkCreditoRiscoFornecedorOk").default(0).notNull(),
  chkLogisticaSlotOk: int("chkLogisticaSlotOk").default(0).notNull(),
  chkTancagemOk: int("chkTancagemOk").default(0).notNull(),
  chkDocumentosOk: int("chkDocumentosOk").default(0).notNull(),
  
  // Auditoria
  ownerId: int("ownerId"),
  aprovadorId: int("aprovadorId"),
  dataCriacao: timestamp("dataCriacao").defaultNow().notNull(),
  dataAprovacao: timestamp("dataAprovacao"),
  dataFechamento: timestamp("dataFechamento"),
  dataExecucao: timestamp("dataExecucao"),
  
  // Recap
  recapFileUrl: varchar("recapFileUrl", { length: 500 }),
  recapFileKey: varchar("recapFileKey", { length: 255 }),
  recapNomeOriginal: varchar("recapNomeOriginal", { length: 255 }),
  
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type OportunidadeImportacao = typeof oportunidadesImportacao.$inferSelect;
export type InsertOportunidadeImportacao = typeof oportunidadesImportacao.$inferInsert;

/**
 * Port Calls - Roteiro do navio (subtabela ligada à oportunidade)
 */
export const portCalls = mysqlTable("port_calls", {
  id: int("id").autoincrement().primaryKey(),
  oportunidadeId: int("oportunidadeId").notNull(),
  sequencia: int("sequencia").notNull(),
  portoId: int("portoId").notNull(),
  paisUf: varchar("paisUf", { length: 50 }),
  etaPrevisto: timestamp("etaPrevisto"),
  etbPrevisto: timestamp("etbPrevisto"),
  etdPrevisto: timestamp("etdPrevisto"),
  tipoOperacao: mysqlEnum("tipoOperacao", ["DESCARREGA", "PASSA", "POSSIVEL_DESCARREGA"]).notNull(),
  volumePrevistoM3: decimal("volumePrevistoM3", { precision: 12, scale: 2 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type PortCall = typeof portCalls.$inferSelect;
export type InsertPortCall = typeof portCalls.$inferInsert;

/**
 * Portos Alternativos da Oportunidade (multi seleção)
 */
export const oportunidadePortosAlternativos = mysqlTable("oportunidade_portos_alternativos", {
  id: int("id").autoincrement().primaryKey(),
  oportunidadeId: int("oportunidadeId").notNull(),
  portoId: int("portoId").notNull(),
});

/**
 * Capacidade Planejada de Tancagem (entrada manual)
 * Usada na análise quando tancagem = NOSSA
 */
export const capacidadePlanejadaTancagem = mysqlTable("capacidade_planejada_tancagem", {
  id: int("id").autoincrement().primaryKey(),
  portoId: int("portoId").notNull(),
  terminalId: int("terminalId"),
  produto: varchar("produto", { length: 100 }),
  periodoInicio: date("periodoInicio").notNull(),
  periodoFim: date("periodoFim").notNull(),
  capacidadeDisponivelM3: decimal("capacidadeDisponivelM3", { precision: 12, scale: 2 }).notNull(),
  observacoes: text("observacoes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type CapacidadePlanejadaTancagem = typeof capacidadePlanejadaTancagem.$inferSelect;
export type InsertCapacidadePlanejadaTancagem = typeof capacidadePlanejadaTancagem.$inferInsert;

/**
 * Alertas de Importação - Alertas específicos do módulo de importações
 */
export const alertasImportacao = mysqlTable("alertas_importacao", {
  id: int("id").autoincrement().primaryKey(),
  oportunidadeId: int("oportunidadeId").notNull(),
  tipoAlerta: mysqlEnum("tipoAlertaImportacao", [
    "ETA_PROXIMO",
    "NEGOCIACAO_PARADA",
    "GAP_TANCAGEM",
    "RECAP_PENDENTE"
  ]).notNull(),
  severidade: mysqlEnum("severidadeImportacao", ["BAIXA", "MEDIA", "ALTA", "CRITICA"]).notNull(),
  titulo: varchar("tituloAlertaImportacao", { length: 200 }).notNull(),
  descricao: text("descricaoAlertaImportacao").notNull(),
  lido: int("lidoAlertaImportacao").default(0).notNull(),
  createdAt: timestamp("createdAtAlertaImportacao").defaultNow().notNull(),
});

export type AlertaImportacao = typeof alertasImportacao.$inferSelect;
export type InsertAlertaImportacao = typeof alertasImportacao.$inferInsert;

/**
 * Documentos de Importação - Arquivos associados a cada oportunidade
 * Tipos: RECAP, Q88, COO, COQ_ORIGEM, COA_ORIGEM, CP, DRAFT_BL, BL, COQ_DESTINO, COA_DESTINO
 */
export const documentosImportacao = mysqlTable("documentos_importacao", {
  id: int("id").autoincrement().primaryKey(),
  oportunidadeId: int("oportunidadeId").notNull(),
  tipoDocumento: mysqlEnum("tipoDocumentoImportacao", [
    "RECAP",
    "Q88",
    "COO",
    "COQ_ORIGEM",
    "COA_ORIGEM",
    "CP",
    "DRAFT_BL",
    "BL",
    "COQ_DESTINO",
    "COA_DESTINO"
  ]).notNull(),
  nomeOriginal: varchar("nomeOriginalDoc", { length: 255 }).notNull(),
  fileKey: varchar("fileKeyDoc", { length: 255 }).notNull(),
  fileUrl: varchar("fileUrlDoc", { length: 500 }).notNull(),
  mimeType: varchar("mimeTypeDoc", { length: 100 }).notNull(),
  tamanhoBytes: int("tamanhoBytesDoc").notNull(),
  observacoes: text("observacoesDoc"),
  uploadedById: int("uploadedById"),
  createdAt: timestamp("createdAtDoc").defaultNow().notNull(),
});

export type DocumentoImportacao = typeof documentosImportacao.$inferSelect;
export type InsertDocumentoImportacao = typeof documentosImportacao.$inferInsert;
