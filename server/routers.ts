import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";
import * as db from "./db";
import { invokeLLM } from "./_core/llm";

export const appRouter = router({
  system: systemRouter,
  
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),

  // ========== PORTOS ==========
  portos: router({
    list: publicProcedure.query(async () => {
      return db.getAllPortos();
    }),
    
    byId: publicProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        return db.getPortoById(input.id);
      }),
    
    create: protectedProcedure
      .input(z.object({
        nome: z.string(),
        uf: z.string(),
        latitude: z.string().optional(),
        longitude: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        return db.createPorto({
          nome: input.nome,
          uf: input.uf,
          latitude: input.latitude || '-23.0000',
          longitude: input.longitude || '-46.0000',
        });
      }),
    
    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        nome: z.string().optional(),
        uf: z.string().optional(),
        latitude: z.string().optional(),
        longitude: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        return db.updatePorto(input.id, {
          nome: input.nome,
          uf: input.uf,
          latitude: input.latitude,
          longitude: input.longitude,
        });
      }),
    
    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        return db.deletePorto(input.id);
      }),
  }),

  // ========== TERMINAIS ==========
  terminais: router({
    list: publicProcedure.query(async () => {
      return db.getAllTerminais();
    }),
    
    byPorto: publicProcedure
      .input(z.object({ portoId: z.number() }))
      .query(async ({ input }) => {
        return db.getTerminaisByPorto(input.portoId);
      }),
    
    create: protectedProcedure
      .input(z.object({
        portoId: z.number(),
        nomeOperador: z.string(),
        nomeTerminal: z.string(),
        capacidadeTotalM3: z.number().optional(),
      }))
      .mutation(async ({ input }) => {
        return db.createTerminal(input);
      }),
    
    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        nomeTerminal: z.string().optional(),
        nomeOperador: z.string().optional(),
        portoId: z.number().optional(),
        capacidadeTotalM3: z.number().optional(),
      }))
      .mutation(async ({ input }) => {
        return db.updateTerminal(input.id, {
          nomeTerminal: input.nomeTerminal,
          nomeOperador: input.nomeOperador,
          portoId: input.portoId,
          capacidadeTotalM3: input.capacidadeTotalM3,
        });
      }),
    
    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        return db.deleteTerminal(input.id);
      }),
  }),

  // ========== CONTRATOS ==========
  contratos: router({
    list: publicProcedure.query(async () => {
      return db.getAllContratos();
    }),
    
    listComDetalhes: publicProcedure.query(async () => {
      return db.getContratosComDetalhes();
    }),
    
    listComProdutos: publicProcedure.query(async () => {
      return db.getContratosComProdutos();
    }),
    
    byId: publicProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        return db.getContratoById(input.id);
      }),
    
    comDetalhes: publicProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        return db.getContratoComDetalhes(input.id);
      }),
    
    create: protectedProcedure
      .input(z.object({
        terminalId: z.number(),
        numeroContrato: z.string().optional(),
        dataInicio: z.string(),
        dataFim: z.string(),
        modeloComercial: z.enum(['MOVIMENTACAO', 'TAKE_OR_PAY']),
        produto: z.string(),
        status: z.enum(['ATIVO', 'ENCERRADO', 'EM_RENOVACAO']).optional(),
      }))
      .mutation(async ({ input }) => {
        return db.createContrato(input);
      }),
    
    createTakeOrPayDetalhes: protectedProcedure
      .input(z.object({
        contratoId: z.number(),
        capacidadeContratadaM3: z.number(),
        volumeMinimoGarantidoM3Mes: z.number(),
        custoFixoMensal: z.number(),
        custoVariavelPorM3: z.number().optional(),
        regraCompensacao: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        return db.createContratoTakeOrPayDetalhes(input);
      }),
    
    createMovimentacaoDetalhes: protectedProcedure
      .input(z.object({
        contratoId: z.number(),
        tipoCobranca: z.enum(['R$/m3_movimentado', 'R$/giro']),
        valorCobranca: z.number(),
        capacidadeMaxOperacionalM3: z.number(),
        limiteMensalM3: z.number().optional(),
        multaExcessoValor: z.number().optional(),
      }))
      .mutation(async ({ input }) => {
        return db.createContratoMovimentacaoDetalhes(input);
      }),
    
    // Produtos por contrato
    produtos: publicProcedure
      .input(z.object({ contratoId: z.number() }))
      .query(async ({ input }) => {
        return db.getProdutosByContrato(input.contratoId);
      }),
    
    addProduto: protectedProcedure
      .input(z.object({
        contratoId: z.number(),
        produto: z.string(),
        capacidadeContratadaM3: z.number().optional(),
        volumeMinimoGarantidoM3Mes: z.number().optional(),
        custoFixoMensal: z.number().optional(),
        custoVariavelPorM3: z.number().optional(),
        capacidadeMaxOperacionalM3: z.number().optional(),
        valorCobrancaPorM3: z.number().optional(),
        limiteMensalM3: z.number().optional(),
      }))
      .mutation(async ({ input }) => {
        return db.createContratoProduto(input);
      }),
    
    // Arquivos de contrato
    arquivos: publicProcedure
      .input(z.object({ contratoId: z.number() }))
      .query(async ({ input }) => {
        return db.getArquivosByContrato(input.contratoId);
      }),
    
    addArquivo: protectedProcedure
      .input(z.object({
        contratoId: z.number(),
        nomeOriginal: z.string(),
        fileKey: z.string(),
        fileUrl: z.string(),
        mimeType: z.string(),
        tamanhoBytes: z.number(),
        tipoDocumento: z.enum(['CONTRATO', 'PROPOSTA', 'ADITIVO', 'OUTRO']).optional(),
      }))
      .mutation(async ({ input }) => {
        return db.createArquivoContrato(input);
      }),
    
    updateArquivo: protectedProcedure
      .input(z.object({
        contratoId: z.number(),
        arquivoUrl: z.string(),
        arquivoNome: z.string(),
        arquivoKey: z.string(),
      }))
      .mutation(async ({ input }) => {
        return db.updateContratoArquivo(input.contratoId, input);
      }),
    
    // Atualizar contrato
    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        terminalId: z.number().optional(),
        dataInicio: z.string().optional(),
        dataFim: z.string().optional(),
        modeloComercial: z.enum(['MOVIMENTACAO', 'TAKE_OR_PAY']).optional(),
        produto: z.string().optional(),
        status: z.enum(['ATIVO', 'ENCERRADO', 'EM_RENOVACAO']).optional(),
      }))
      .mutation(async ({ input }) => {
        return db.updateContrato(input.id, {
          terminalId: input.terminalId,
          dataInicio: input.dataInicio,
          dataFim: input.dataFim,
          modeloComercial: input.modeloComercial,
          produto: input.produto,
          status: input.status,
        });
      }),
    
    // Atualizar detalhes Take-or-Pay
    updateTakeOrPayDetalhes: protectedProcedure
      .input(z.object({
        contratoId: z.number(),
        capacidadeContratadaM3: z.number().optional(),
        volumeMinimoGarantidoM3Mes: z.number().optional(),
        custoFixoMensal: z.number().optional(),
        custoVariavelPorM3: z.number().optional(),
        regraCompensacao: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        return db.updateContratoTakeOrPayDetalhes(input.contratoId, {
          capacidadeContratadaM3: input.capacidadeContratadaM3,
          volumeMinimoGarantidoM3Mes: input.volumeMinimoGarantidoM3Mes,
          custoFixoMensal: input.custoFixoMensal,
          custoVariavelPorM3: input.custoVariavelPorM3,
          regraCompensacao: input.regraCompensacao,
        });
      }),
    
    // Atualizar detalhes Movimentação
    updateMovimentacaoDetalhes: protectedProcedure
      .input(z.object({
        contratoId: z.number(),
        tipoCobranca: z.enum(['R$/m3_movimentado', 'R$/giro']).optional(),
        valorCobranca: z.number().optional(),
        capacidadeMaxOperacionalM3: z.number().optional(),
        limiteMensalM3: z.number().optional(),
        multaExcessoValor: z.number().optional(),
      }))
      .mutation(async ({ input }) => {
        return db.updateContratoMovimentacaoDetalhes(input.contratoId, {
          tipoCobranca: input.tipoCobranca,
          valorCobranca: input.valorCobranca,
          capacidadeMaxOperacionalM3: input.capacidadeMaxOperacionalM3,
          limiteMensalM3: input.limiteMensalM3,
          multaExcessoValor: input.multaExcessoValor,
        });
      }),
    
    // Excluir contrato (e todos os dados relacionados)
    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        return db.deleteContrato(input.id);
      }),
    
    // Excluir produto do contrato
    deleteProduto: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        return db.deleteProdutoContrato(input.id);
      }),
  }),

  // ========== USO DE TANCAGEM ==========
  usoTancagem: router({
    byContrato: publicProcedure
      .input(z.object({ contratoId: z.number(), meses: z.number().optional() }))
      .query(async ({ input }) => {
        return db.getUsoByContrato(input.contratoId, input.meses || 6);
      }),
    
    mensalByContrato: publicProcedure
      .input(z.object({ contratoId: z.number() }))
      .query(async ({ input }) => {
        return db.getUsoMensalByContrato(input.contratoId);
      }),
    
    registros: publicProcedure
      .input(z.object({ contratoId: z.number() }))
      .query(async ({ input }) => {
        return db.getUsoTancagemByContrato(input.contratoId);
      }),
    
    saldoAtual: publicProcedure
      .input(z.object({ contratoId: z.number() }))
      .query(async ({ input }) => {
        return db.getSaldoAtualByContrato(input.contratoId);
      }),
    
    saldoPorProduto: publicProcedure
      .input(z.object({ contratoId: z.number(), produtoId: z.number() }))
      .query(async ({ input }) => {
        return db.getSaldoPorProduto(input.contratoId, input.produtoId);
      }),
    
    create: protectedProcedure
      .input(z.object({
        contratoId: z.number(),
        produtoId: z.number().optional(),
        dataRegistro: z.string(),
        volumeMovimentadoM3: z.number(),
        operacao: z.enum(['ENTRADA', 'SAIDA']),
        navio: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        return db.createUsoTancagem(input);
      }),
  }),

  // ========== COTAÇÕES ==========
  cotacoes: router({
    list: publicProcedure.query(async () => {
      return db.getAllCotacoes();
    }),
    
    byId: publicProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        return db.getCotacaoById(input.id);
      }),
    
    byPorto: publicProcedure
      .input(z.object({ portoId: z.number() }))
      .query(async ({ input }) => {
        return db.getCotacoesByPorto(input.portoId);
      }),
    
    create: protectedProcedure
      .input(z.object({
        terminalId: z.number(),
        dataCotacao: z.string(),
        modeloComercialOfertado: z.enum(['MOVIMENTACAO', 'TAKE_OR_PAY']),
        capacidadeOfertadaM3: z.number(),
        valorUnitario: z.number(),
        volumeMinimoM3: z.number().optional(),
        prazoContratualMeses: z.number(),
        produto: z.string(),
      }))
      .mutation(async ({ input }) => {
        return db.createCotacao(input);
      }),
    
    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        terminalId: z.number().optional(),
        dataCotacao: z.string().optional(),
        modeloComercialOfertado: z.enum(['MOVIMENTACAO', 'TAKE_OR_PAY']).optional(),
        capacidadeOfertadaM3: z.number().optional(),
        valorUnitario: z.number().optional(),
        volumeMinimoM3: z.number().optional(),
        prazoContratualMeses: z.number().optional(),
        produto: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        return db.updateCotacao(id, data);
      }),
    
    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        return db.deleteCotacao(input.id);
      }),
  }),

  // ========== ALERTAS ==========
  alertas: router({
    list: publicProcedure.query(async () => {
      return db.getAllAlertas();
    }),
    
    naoLidos: publicProcedure.query(async () => {
      return db.getAlertasNaoLidos();
    }),
    
    marcarLido: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        return db.marcarAlertaComoLido(input.id);
      }),
  }),

  // ========== KPIs ==========
  kpis: router({
    takeOrPay: publicProcedure
      .input(z.object({ contratoId: z.number() }))
      .query(async ({ input }) => {
        return db.calcularKPIsTakeOrPay(input.contratoId);
      }),
    
    movimentacao: publicProcedure
      .input(z.object({ contratoId: z.number() }))
      .query(async ({ input }) => {
        return db.calcularKPIsMovimentacao(input.contratoId);
      }),
  }),

  // ========== DASHBOARDS ==========
  dashboard: router({
    mapa: publicProcedure.query(async () => {
      return db.getDashboardMapaData();
    }),
    
    capacidade: publicProcedure.query(async () => {
      return db.getDashboardCapacidadeData();
    }),
    
    custos: publicProcedure.query(async () => {
      return db.getDashboardCustosData();
    }),
    
    resumoExecutivo: publicProcedure.query(async () => {
      return db.getResumoExecutivo();
    }),
    
    eficiencia: publicProcedure.query(async () => {
      return db.getDashboardEficienciaData();
    }),
    
    eficienciaContrato: publicProcedure
      .input(z.object({ 
        contratoId: z.number(),
        mesReferencia: z.string().optional(),
      }))
      .query(async ({ input }) => {
        return db.calcularEficienciaTancagem(input.contratoId, input.mesReferencia);
      }),
    
    metaDiariaEscoamento: publicProcedure.query(async () => {
      return db.calcularMetaDiariaEscoamento();
    }),
  }),

  // ========== EXTRAÇÃO DE DADOS COM IA ==========
  extracao: router({
    extrairDadosContrato: protectedProcedure
      .input(z.object({
        fileUrl: z.string(),
        mimeType: z.string(),
      }))
      .mutation(async ({ input }) => {
        const systemPrompt = `Você é um especialista em análise de contratos e propostas comerciais de tancagem de combustíveis no Brasil.

ANALISE CUIDADOSAMENTE o documento e extraia TODAS as informações disponíveis. Preste atenção especial a:

1. TERMINAL/OPERADOR: Procure por nomes como Ultracargo, Transpetro, Temmar, Granel Química, Cattalini, Tequimar, Brasterminais, ou qualquer empresa de armazenagem/logística.

2. PORTO/LOCALIZAÇÃO: Procure por Santos, Suape, Paranaguá, Itaqui, Rio de Janeiro, Aratu, São Sebastião, Madre de Deus, etc.

3. MODELO COMERCIAL - MUITO IMPORTANTE:
   - "TAKE_OR_PAY" (ou Take-or-Pay, ToP): Contrato com CUSTO FIXO MENSAL obrigatório, independente do uso. Geralmente menciona "volume mínimo garantido", "capacidade reservada", "pagamento fixo".
   - "MOVIMENTACAO" (ou Giro): Contrato baseado em VOLUME MOVIMENTADO. Cobra por m³ movimentado ou por giro. Geralmente menciona "R$/m³", "tarifa de movimentação", "custo variável".

4. DATAS: Procure por "vigência", "prazo", "início", "término", "validade".

5. VALORES FINANCEIROS:
   - Custo fixo mensal (R$/mês)
   - Custo por m³ (R$/m³)
   - Tarifa de movimentação
   - Volume mínimo garantido

6. PRODUTOS: Diesel S10, Diesel S500, Gasolina A, Gasolina C, Etanol Anidro, Etanol Hidratado, Biodiesel, Óleo Combustível, QAV (querosene de aviação), Nafta, GLP, etc.

7. CAPACIDADES: Volume em m³ (metros cúbicos).

Retorne um JSON com esta estrutura EXATA:

{
  "terminal": "Nome exato do terminal ou operador encontrado no documento",
  "porto": "Nome do porto (Santos, Suape, Paranaguá, etc.)",
  "dataInicio": "YYYY-MM-DD (formato ISO)",
  "dataFim": "YYYY-MM-DD (formato ISO)",
  "modeloComercial": "TAKE_OR_PAY" ou "MOVIMENTACAO" (escolha um baseado no conteúdo),
  "custoFixoMensalTotal": numero (valor total do custo fixo mensal em R$, se aplicável),
  "custoVariavelPorM3": numero (valor por m³ em R$, se aplicável),
  "capacidadeTotalM3": numero (capacidade total contratada em m³),
  "volumeMinimoM3": numero (volume mínimo garantido por mês em m³, se aplicável),
  "produtos": [
    {
      "nome": "Nome do produto",
      "capacidadeM3": numero,
      "custoFixoMensal": numero,
      "custoVariavelPorM3": numero,
      "volumeMinimoM3": numero
    }
  ],
  "observacoes": "Outras informações relevantes encontradas"
}

REGRAS IMPORTANTES:
- Se não encontrar uma informação, use null (não invente dados)
- Converta valores para números (sem "R$", sem pontos de milhar, use ponto para decimal)
- Datas devem estar no formato YYYY-MM-DD
- modeloComercial DEVE ser exatamente "TAKE_OR_PAY" ou "MOVIMENTACAO"
- Retorne APENAS o JSON, sem texto antes ou depois`;

        try {
          const response = await invokeLLM({
            messages: [
              { role: "system", content: systemPrompt },
              { 
                role: "user", 
                content: [
                  {
                    type: "file_url",
                    file_url: {
                      url: input.fileUrl,
                      mime_type: input.mimeType as "application/pdf" | "audio/mpeg" | "audio/wav" | "audio/mp4" | "video/mp4",
                    }
                  },
                  {
                    type: "text",
                    text: "Por favor, extraia os dados deste contrato/proposta de tancagem."
                  }
                ]
              }
            ],
          });

          const rawContent = response.choices[0]?.message?.content || '{}';
          const content = typeof rawContent === 'string' ? rawContent : JSON.stringify(rawContent);
          
          // Tentar fazer parse do JSON
          try {
            const dados = JSON.parse(content.replace(/```json\n?|```\n?/g, '').trim());
            return { success: true, dados };
          } catch {
            // Se não conseguir fazer parse, retornar o conteúdo como texto
            return { success: false, error: 'Não foi possível extrair dados estruturados', rawContent: content };
          }
        } catch (error) {
          console.error('Erro ao extrair dados:', error);
          return { success: false, error: 'Erro ao processar documento' };
        }
      }),
  }),

  // ========== PIPELINE DE IMPORTAÇÕES ==========
  importacoes: router({
    list: protectedProcedure.query(async () => {
      return db.getAllOportunidades();
    }),

    byId: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        return db.getOportunidadeById(input.id);
      }),

    create: protectedProcedure
      .input(z.object({
        nomeNavio: z.string().min(1),
        produto: z.string().min(1),
        volumeTotalNavioM3: z.string(),
        volumeAlvoNegociadoM3: z.string(),
        responsavelTancagem: z.enum(['NOSSA', 'FORNECEDOR']),
        fornecedorTrader: z.string().optional(),
        densidadeTempRef: z.string().optional(),
        incotermModalidade: z.string().optional(),
        deadlineValidadeOferta: z.date().optional(),
        observacoesDeal: z.string().optional(),
        toleranciaVolumePercent: z.string().optional(),
        portoDescargaPrincipalId: z.number().optional(),
        portoTerminalFornecedor: z.string().optional(),
        custoEstimadoTancagemAdicional: z.string().optional(),
        custoEstimadoRiscoDemurrage: z.string().optional(),
        portosAlternativos: z.array(z.number()).optional(),
        status: z.enum(['DRAFT', 'IN_PROGRESS', 'APPROVED', 'FIXED_CONFIRMED']).optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        return db.createOportunidade({ ...input, ownerId: ctx.user?.id });
      }),

    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        nomeNavio: z.string().optional(),
        produto: z.string().optional(),
        volumeTotalNavioM3: z.string().optional(),
        volumeAlvoNegociadoM3: z.string().optional(),
        volumeConfirmadoM3: z.string().optional(),
        responsavelTancagem: z.enum(['NOSSA', 'FORNECEDOR']).optional(),
        fornecedorTrader: z.string().optional(),
        densidadeTempRef: z.string().optional(),
        incotermModalidade: z.string().optional(),
        deadlineValidadeOferta: z.date().nullable().optional(),
        observacoesDeal: z.string().optional(),
        toleranciaVolumePercent: z.string().optional(),
        portoDescargaPrincipalId: z.number().nullable().optional(),
        portoTerminalFornecedor: z.string().optional(),
        custoEstimadoTancagemAdicional: z.string().optional(),
        custoEstimadoRiscoDemurrage: z.string().optional(),
        status: z.enum(['DRAFT', 'IN_PROGRESS', 'APPROVED', 'FIXED_CONFIRMED', 'CANCELLED', 'EXECUTED', 'CLOSED']).optional(),
        chkPrecoCondicaoOk: z.number().optional(),
        chkCreditoRiscoFornecedorOk: z.number().optional(),
        chkLogisticaSlotOk: z.number().optional(),
        chkTancagemOk: z.number().optional(),
        chkDocumentosOk: z.number().optional(),
        aprovadorId: z.number().optional(),
        dataAprovacao: z.date().optional(),
        dataFechamento: z.date().optional(),
        dataExecucao: z.date().optional(),
        recapFileUrl: z.string().optional(),
        recapFileKey: z.string().optional(),
        recapNomeOriginal: z.string().optional(),
        portosAlternativos: z.array(z.number()).optional(),
      }))
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        await db.updateOportunidade(id, data);
        return { success: true };
      }),

    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.deleteOportunidade(input.id);
        return { success: true };
      }),

    analiseTancagem: protectedProcedure
      .input(z.object({ oportunidadeId: z.number() }))
      .query(async ({ input }) => {
        return db.analisarTancagemOportunidade(input.oportunidadeId);
      }),

    conflitoDatas: protectedProcedure
      .input(z.object({ oportunidadeId: z.number() }))
      .query(async ({ input }) => {
        return db.detectarConflitoDatas(input.oportunidadeId);
      }),

    validarAprovacao: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        const op = await db.getOportunidadeById(input.id);
        if (!op) throw new Error('Oportunidade não encontrada');
        return db.validarOportunidadeParaAprovacao(op);
      }),

    updateStatus: protectedProcedure
      .input(z.object({
        id: z.number(),
        status: z.enum(['DRAFT', 'IN_PROGRESS', 'APPROVED', 'FIXED_CONFIRMED', 'CANCELLED', 'EXECUTED', 'CLOSED']),
      }))
      .mutation(async ({ input }) => {
        const op = await db.getOportunidadeById(input.id);
        if (!op) throw new Error('Oportunidade não encontrada');
        
        // Validar se pode avançar para APPROVED ou superior
        if (['APPROVED', 'FIXED_CONFIRMED', 'EXECUTED'].includes(input.status)) {
          const validacao = db.validarOportunidadeParaAprovacao(op);
          if (!validacao.valido) {
            throw new Error(`Validação falhou: ${validacao.erros.join('; ')}`);
          }
        }
        
        const updateData: Record<string, unknown> = { status: input.status };
        
        if (input.status === 'APPROVED') {
          updateData.dataAprovacao = new Date();
        } else if (input.status === 'FIXED_CONFIRMED') {
          updateData.dataFechamento = new Date();
        } else if (input.status === 'EXECUTED') {
          updateData.dataExecucao = new Date();
        }
        
        await db.updateOportunidade(input.id, updateData as any);
        return { success: true };
      }),
  }),

  portCalls: router({
    create: protectedProcedure
      .input(z.object({
        oportunidadeId: z.number(),
        sequencia: z.number(),
        portoId: z.number(),
        paisUf: z.string().optional(),
        etaPrevisto: z.date().optional(),
        etbPrevisto: z.date().optional(),
        etdPrevisto: z.date().optional(),
        tipoOperacao: z.enum(['DESCARREGA', 'PASSA', 'POSSIVEL_DESCARREGA']),
        volumePrevistoM3: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        return db.createPortCall(input);
      }),

    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        sequencia: z.number().optional(),
        portoId: z.number().optional(),
        paisUf: z.string().optional(),
        etaPrevisto: z.date().nullable().optional(),
        etbPrevisto: z.date().nullable().optional(),
        etdPrevisto: z.date().nullable().optional(),
        tipoOperacao: z.enum(['DESCARREGA', 'PASSA', 'POSSIVEL_DESCARREGA']).optional(),
        volumePrevistoM3: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        await db.updatePortCall(id, data);
        return { success: true };
      }),

    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.deletePortCall(input.id);
        return { success: true };
      }),
  }),

  capacidadePlanejada: router({
    list: protectedProcedure.query(async () => {
      return db.getAllCapacidadePlanejada();
    }),

    create: protectedProcedure
      .input(z.object({
        portoId: z.number(),
        terminalId: z.number().optional(),
        produto: z.string().optional(),
        periodoInicio: z.string(),
        periodoFim: z.string(),
        capacidadeDisponivelM3: z.string(),
        observacoes: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        return db.createCapacidadePlanejada(input);
      }),

    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.deleteCapacidadePlanejada(input.id);
        return { success: true };
      }),
  }),

  alertasImportacao: router({
    naoLidos: protectedProcedure.query(async () => {
      return db.getAlertasImportacaoNaoLidos();
    }),
  }),

  documentosImportacao: router({
    list: protectedProcedure
      .input(z.object({ oportunidadeId: z.number() }))
      .query(async ({ input }) => {
        return db.getDocumentosImportacao(input.oportunidadeId);
      }),

    add: protectedProcedure
      .input(z.object({
        oportunidadeId: z.number(),
        tipoDocumento: z.enum(['RECAP', 'Q88', 'COO', 'COQ_ORIGEM', 'COA_ORIGEM', 'CP', 'DRAFT_BL', 'BL', 'COQ_DESTINO', 'COA_DESTINO']),
        nomeOriginal: z.string(),
        fileKey: z.string(),
        fileUrl: z.string(),
        mimeType: z.string(),
        tamanhoBytes: z.number(),
        observacoes: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        return db.addDocumentoImportacao({ ...input, uploadedById: ctx.user?.id });
      }),

    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.deleteDocumentoImportacao(input.id);
        return { success: true };
      }),
  }),
});

export type AppRouter = typeof appRouter;
