import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

const connection = await mysql.createConnection(process.env.DATABASE_URL);

console.log('🚀 Iniciando seed do banco de dados TankControl...\n');

// Limpar tabelas existentes (ordem reversa por dependências)
await connection.execute('DELETE FROM alertas');
await connection.execute('DELETE FROM uso_tancagem');
await connection.execute('DELETE FROM cotacoes');
await connection.execute('DELETE FROM contratos_movimentacao_detalhes');
await connection.execute('DELETE FROM contratos_take_or_pay_detalhes');
await connection.execute('DELETE FROM contratos');
await connection.execute('DELETE FROM terminais');
await connection.execute('DELETE FROM portos');

console.log('✓ Tabelas limpas\n');

// ========== PORTOS ==========
const portos = [
  { nome: 'Porto de Santos', uf: 'SP', latitude: -23.9618, longitude: -46.3322 },
  { nome: 'Porto de Suape', uf: 'PE', latitude: -8.3833, longitude: -34.9500 },
  { nome: 'Porto de Paranaguá', uf: 'PR', latitude: -25.5200, longitude: -48.5200 },
  { nome: 'Porto de Itaqui', uf: 'MA', latitude: -2.5650, longitude: -44.3550 },
  { nome: 'Porto do Rio de Janeiro', uf: 'RJ', latitude: -22.8900, longitude: -43.2300 },
  { nome: 'Porto de Aratu', uf: 'BA', latitude: -12.7800, longitude: -38.4900 },
];

for (const porto of portos) {
  await connection.execute(
    'INSERT INTO portos (nome, uf, latitude, longitude) VALUES (?, ?, ?, ?)',
    [porto.nome, porto.uf, porto.latitude, porto.longitude]
  );
}
console.log(`✓ ${portos.length} portos inseridos`);

// Buscar IDs dos portos
const [portosDb] = await connection.execute('SELECT id, nome FROM portos');
const portoMap = Object.fromEntries(portosDb.map(p => [p.nome, p.id]));

// ========== TERMINAIS ==========
const terminais = [
  // Santos
  { portoId: portoMap['Porto de Santos'], nomeOperador: 'Ultracargo', nomeTerminal: 'Terminal Ultracargo Santos', capacidadeTotalM3: 350000 },
  { portoId: portoMap['Porto de Santos'], nomeOperador: 'Transpetro', nomeTerminal: 'Terminal Transpetro Alemoa', capacidadeTotalM3: 520000 },
  { portoId: portoMap['Porto de Santos'], nomeOperador: 'Granel Química', nomeTerminal: 'Terminal Granel Santos', capacidadeTotalM3: 180000 },
  // Suape
  { portoId: portoMap['Porto de Suape'], nomeOperador: 'Temmar', nomeTerminal: 'Terminal Temmar Suape', capacidadeTotalM3: 280000 },
  { portoId: portoMap['Porto de Suape'], nomeOperador: 'Transpetro', nomeTerminal: 'Terminal Transpetro Suape', capacidadeTotalM3: 420000 },
  // Paranaguá
  { portoId: portoMap['Porto de Paranaguá'], nomeOperador: 'Cattalini', nomeTerminal: 'Terminal Cattalini', capacidadeTotalM3: 250000 },
  { portoId: portoMap['Porto de Paranaguá'], nomeOperador: 'Transpetro', nomeTerminal: 'Terminal Transpetro Paranaguá', capacidadeTotalM3: 380000 },
  // Itaqui
  { portoId: portoMap['Porto de Itaqui'], nomeOperador: 'Granel Química', nomeTerminal: 'Terminal Granel Itaqui', capacidadeTotalM3: 150000 },
  // Rio de Janeiro
  { portoId: portoMap['Porto do Rio de Janeiro'], nomeOperador: 'Brasco', nomeTerminal: 'Terminal Brasco Ilha Redonda', capacidadeTotalM3: 200000 },
  // Aratu
  { portoId: portoMap['Porto de Aratu'], nomeOperador: 'Temmar', nomeTerminal: 'Terminal Temmar Aratu', capacidadeTotalM3: 220000 },
];

for (const terminal of terminais) {
  await connection.execute(
    'INSERT INTO terminais (portoId, nomeOperador, nomeTerminal, capacidadeTotalM3) VALUES (?, ?, ?, ?)',
    [terminal.portoId, terminal.nomeOperador, terminal.nomeTerminal, terminal.capacidadeTotalM3]
  );
}
console.log(`✓ ${terminais.length} terminais inseridos`);

// Buscar IDs dos terminais
const [terminaisDb] = await connection.execute('SELECT id, nomeTerminal FROM terminais');
const terminalMap = Object.fromEntries(terminaisDb.map(t => [t.nomeTerminal, t.id]));

// ========== CONTRATOS ==========
const hoje = new Date();
const umAnoAtras = new Date(hoje.getFullYear() - 1, hoje.getMonth(), hoje.getDate());
const seisAtras = new Date(hoje.getFullYear(), hoje.getMonth() - 6, hoje.getDate());
const umAnoFrente = new Date(hoje.getFullYear() + 1, hoje.getMonth(), hoje.getDate());
const doisAnosFrente = new Date(hoje.getFullYear() + 2, hoje.getMonth(), hoje.getDate());
const trintaDias = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + 30);
const sessentaDias = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + 60);

const formatDate = (d) => d.toISOString().split('T')[0];

const contratos = [
  // Take-or-Pay (🧱)
  { terminalId: terminalMap['Terminal Ultracargo Santos'], dataInicio: formatDate(umAnoAtras), dataFim: formatDate(umAnoFrente), status: 'ATIVO', modeloComercial: 'TAKE_OR_PAY', produto: 'Diesel S10' },
  { terminalId: terminalMap['Terminal Transpetro Alemoa'], dataInicio: formatDate(seisAtras), dataFim: formatDate(trintaDias), status: 'EM_RENOVACAO', modeloComercial: 'TAKE_OR_PAY', produto: 'Gasolina A' },
  { terminalId: terminalMap['Terminal Temmar Suape'], dataInicio: formatDate(umAnoAtras), dataFim: formatDate(doisAnosFrente), status: 'ATIVO', modeloComercial: 'TAKE_OR_PAY', produto: 'Etanol Hidratado' },
  { terminalId: terminalMap['Terminal Cattalini'], dataInicio: formatDate(umAnoAtras), dataFim: formatDate(sessentaDias), status: 'ATIVO', modeloComercial: 'TAKE_OR_PAY', produto: 'Diesel S500' },
  
  // Movimentação (🔁)
  { terminalId: terminalMap['Terminal Granel Santos'], dataInicio: formatDate(umAnoAtras), dataFim: formatDate(umAnoFrente), status: 'ATIVO', modeloComercial: 'MOVIMENTACAO', produto: 'Metanol' },
  { terminalId: terminalMap['Terminal Transpetro Suape'], dataInicio: formatDate(seisAtras), dataFim: formatDate(doisAnosFrente), status: 'ATIVO', modeloComercial: 'MOVIMENTACAO', produto: 'Diesel S10' },
  { terminalId: terminalMap['Terminal Transpetro Paranaguá'], dataInicio: formatDate(umAnoAtras), dataFim: formatDate(umAnoFrente), status: 'ATIVO', modeloComercial: 'MOVIMENTACAO', produto: 'Gasolina A' },
  { terminalId: terminalMap['Terminal Granel Itaqui'], dataInicio: formatDate(umAnoAtras), dataFim: formatDate(trintaDias), status: 'EM_RENOVACAO', modeloComercial: 'MOVIMENTACAO', produto: 'Etanol Anidro' },
  { terminalId: terminalMap['Terminal Brasco Ilha Redonda'], dataInicio: formatDate(umAnoAtras), dataFim: formatDate(umAnoFrente), status: 'ATIVO', modeloComercial: 'MOVIMENTACAO', produto: 'Diesel S10' },
  { terminalId: terminalMap['Terminal Temmar Aratu'], dataInicio: formatDate(seisAtras), dataFim: formatDate(doisAnosFrente), status: 'ATIVO', modeloComercial: 'MOVIMENTACAO', produto: 'Nafta' },
];

for (const contrato of contratos) {
  await connection.execute(
    'INSERT INTO contratos (terminalId, dataInicio, dataFim, status, modeloComercial, produto) VALUES (?, ?, ?, ?, ?, ?)',
    [contrato.terminalId, contrato.dataInicio, contrato.dataFim, contrato.status, contrato.modeloComercial, contrato.produto]
  );
}
console.log(`✓ ${contratos.length} contratos inseridos`);

// Buscar IDs dos contratos
const [contratosDb] = await connection.execute('SELECT c.id, c.modeloComercial, t.nomeTerminal FROM contratos c JOIN terminais t ON c.terminalId = t.id');
const contratoMap = Object.fromEntries(contratosDb.map(c => [c.nomeTerminal, { id: c.id, modelo: c.modeloComercial }]));

// ========== DETALHES TAKE-OR-PAY ==========
const takeOrPayDetalhes = [
  { contratoId: contratoMap['Terminal Ultracargo Santos'].id, capacidadeContratadaM3: 20000, volumeMinimoGarantidoM3Mes: 15000, custoFixoMensal: 450000, custoVariavelPorM3: 8.50, regraCompensacao: 'Carry over 3 meses' },
  { contratoId: contratoMap['Terminal Transpetro Alemoa'].id, capacidadeContratadaM3: 35000, volumeMinimoGarantidoM3Mes: 28000, custoFixoMensal: 780000, custoVariavelPorM3: 7.20, regraCompensacao: 'Sem compensação' },
  { contratoId: contratoMap['Terminal Temmar Suape'].id, capacidadeContratadaM3: 18000, volumeMinimoGarantidoM3Mes: 14000, custoFixoMensal: 380000, custoVariavelPorM3: 9.00, regraCompensacao: 'Carry over 6 meses' },
  { contratoId: contratoMap['Terminal Cattalini'].id, capacidadeContratadaM3: 15000, volumeMinimoGarantidoM3Mes: 12000, custoFixoMensal: 320000, custoVariavelPorM3: 8.00, regraCompensacao: 'Carry over 3 meses' },
];

for (const detalhe of takeOrPayDetalhes) {
  await connection.execute(
    'INSERT INTO contratos_take_or_pay_detalhes (contratoId, capacidadeContratadaM3, volumeMinimoGarantidoM3Mes, custoFixoMensal, custoVariavelPorM3, regraCompensacao) VALUES (?, ?, ?, ?, ?, ?)',
    [detalhe.contratoId, detalhe.capacidadeContratadaM3, detalhe.volumeMinimoGarantidoM3Mes, detalhe.custoFixoMensal, detalhe.custoVariavelPorM3, detalhe.regraCompensacao]
  );
}
console.log(`✓ ${takeOrPayDetalhes.length} detalhes Take-or-Pay inseridos`);

// ========== DETALHES MOVIMENTAÇÃO ==========
const movimentacaoDetalhes = [
  { contratoId: contratoMap['Terminal Granel Santos'].id, tipoCobranca: 'R$/m3_movimentado', valorCobranca: 12.50, capacidadeMaxOperacionalM3: 25000, limiteMensalM3: 50000, multaExcessoValor: 15.00 },
  { contratoId: contratoMap['Terminal Transpetro Suape'].id, tipoCobranca: 'R$/m3_movimentado', valorCobranca: 10.80, capacidadeMaxOperacionalM3: 40000, limiteMensalM3: 80000, multaExcessoValor: null },
  { contratoId: contratoMap['Terminal Transpetro Paranaguá'].id, tipoCobranca: 'R$/giro', valorCobranca: 11.20, capacidadeMaxOperacionalM3: 30000, limiteMensalM3: 60000, multaExcessoValor: 13.50 },
  { contratoId: contratoMap['Terminal Granel Itaqui'].id, tipoCobranca: 'R$/m3_movimentado', valorCobranca: 14.00, capacidadeMaxOperacionalM3: 15000, limiteMensalM3: 30000, multaExcessoValor: 17.00 },
  { contratoId: contratoMap['Terminal Brasco Ilha Redonda'].id, tipoCobranca: 'R$/m3_movimentado', valorCobranca: 13.00, capacidadeMaxOperacionalM3: 20000, limiteMensalM3: 40000, multaExcessoValor: 15.50 },
  { contratoId: contratoMap['Terminal Temmar Aratu'].id, tipoCobranca: 'R$/giro', valorCobranca: 11.50, capacidadeMaxOperacionalM3: 22000, limiteMensalM3: 44000, multaExcessoValor: null },
];

for (const detalhe of movimentacaoDetalhes) {
  await connection.execute(
    'INSERT INTO contratos_movimentacao_detalhes (contratoId, tipoCobranca, valorCobranca, capacidadeMaxOperacionalM3, limiteMensalM3, multaExcessoValor) VALUES (?, ?, ?, ?, ?, ?)',
    [detalhe.contratoId, detalhe.tipoCobranca, detalhe.valorCobranca, detalhe.capacidadeMaxOperacionalM3, detalhe.limiteMensalM3, detalhe.multaExcessoValor]
  );
}
console.log(`✓ ${movimentacaoDetalhes.length} detalhes Movimentação inseridos`);

// ========== USO DE TANCAGEM (últimos 6 meses) ==========
const usoTancagemData = [];
const navios = ['MT Petrobras 67', 'MT Transpetro I', 'MT Elka Athina', 'MT Suezmax Star', 'MT Aframax Glory', 'MT Handysize II'];

// Gerar dados de uso para cada contrato
for (const [terminalNome, contratoInfo] of Object.entries(contratoMap)) {
  const contratoId = contratoInfo.id;
  
  // Gerar 6 meses de dados
  for (let mes = 5; mes >= 0; mes--) {
    const dataBase = new Date(hoje.getFullYear(), hoje.getMonth() - mes, 1);
    const diasNoMes = new Date(dataBase.getFullYear(), dataBase.getMonth() + 1, 0).getDate();
    
    // Gerar entre 4 e 12 operações por mês
    const numOperacoes = Math.floor(Math.random() * 9) + 4;
    
    for (let op = 0; op < numOperacoes; op++) {
      const dia = Math.floor(Math.random() * diasNoMes) + 1;
      const dataRegistro = new Date(dataBase.getFullYear(), dataBase.getMonth(), dia);
      
      // Volume varia conforme o modelo
      let volumeBase;
      if (contratoInfo.modelo === 'TAKE_OR_PAY') {
        volumeBase = Math.floor(Math.random() * 3000) + 1500; // 1500-4500 m³
      } else {
        volumeBase = Math.floor(Math.random() * 4000) + 2000; // 2000-6000 m³
      }
      
      // Simular subutilização em alguns contratos
      if (terminalNome === 'Terminal Ultracargo Santos' && mes < 3) {
        volumeBase = Math.floor(volumeBase * 0.6); // 60% do normal - subutilização
      }
      if (terminalNome === 'Terminal Transpetro Paranaguá' && mes < 2) {
        volumeBase = Math.floor(volumeBase * 1.4); // 140% do normal - alto uso
      }
      
      usoTancagemData.push({
        contratoId,
        dataRegistro: formatDate(dataRegistro),
        volumeMovimentadoM3: volumeBase,
        navio: navios[Math.floor(Math.random() * navios.length)],
        operacao: Math.random() > 0.5 ? 'ENTRADA' : 'SAIDA'
      });
    }
  }
}

for (const uso of usoTancagemData) {
  await connection.execute(
    'INSERT INTO uso_tancagem (contratoId, dataRegistro, volumeMovimentadoM3, navio, operacao) VALUES (?, ?, ?, ?, ?)',
    [uso.contratoId, uso.dataRegistro, uso.volumeMovimentadoM3, uso.navio, uso.operacao]
  );
}
console.log(`✓ ${usoTancagemData.length} registros de uso inseridos`);

// ========== COTAÇÕES ==========
const cotacoes = [
  // Santos
  { terminalId: terminalMap['Terminal Ultracargo Santos'], dataCotacao: formatDate(hoje), modeloComercialOfertado: 'TAKE_OR_PAY', capacidadeOfertadaM3: 25000, valorUnitario: 20.00, volumeMinimoM3: 18000, prazoContratualMeses: 24, produto: 'Diesel S10' },
  { terminalId: terminalMap['Terminal Granel Santos'], dataCotacao: formatDate(hoje), modeloComercialOfertado: 'MOVIMENTACAO', capacidadeOfertadaM3: 30000, valorUnitario: 11.00, volumeMinimoM3: null, prazoContratualMeses: 12, produto: 'Metanol' },
  // Suape
  { terminalId: terminalMap['Terminal Temmar Suape'], dataCotacao: formatDate(hoje), modeloComercialOfertado: 'TAKE_OR_PAY', capacidadeOfertadaM3: 20000, valorUnitario: 19.50, volumeMinimoM3: 15000, prazoContratualMeses: 36, produto: 'Etanol Hidratado' },
  { terminalId: terminalMap['Terminal Transpetro Suape'], dataCotacao: formatDate(hoje), modeloComercialOfertado: 'MOVIMENTACAO', capacidadeOfertadaM3: 45000, valorUnitario: 9.80, volumeMinimoM3: null, prazoContratualMeses: 24, produto: 'Diesel S10' },
  // Paranaguá
  { terminalId: terminalMap['Terminal Cattalini'], dataCotacao: formatDate(hoje), modeloComercialOfertado: 'TAKE_OR_PAY', capacidadeOfertadaM3: 18000, valorUnitario: 19.00, volumeMinimoM3: 14000, prazoContratualMeses: 24, produto: 'Diesel S500' },
  { terminalId: terminalMap['Terminal Transpetro Paranaguá'], dataCotacao: formatDate(hoje), modeloComercialOfertado: 'MOVIMENTACAO', capacidadeOfertadaM3: 35000, valorUnitario: 10.50, volumeMinimoM3: null, prazoContratualMeses: 18, produto: 'Gasolina A' },
];

for (const cotacao of cotacoes) {
  await connection.execute(
    'INSERT INTO cotacoes (terminalId, dataCotacao, modeloComercialOfertado, capacidadeOfertadaM3, valorUnitario, volumeMinimoM3, prazoContratualMeses, produto) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [cotacao.terminalId, cotacao.dataCotacao, cotacao.modeloComercialOfertado, cotacao.capacidadeOfertadaM3, cotacao.valorUnitario, cotacao.volumeMinimoM3, cotacao.prazoContratualMeses, cotacao.produto]
  );
}
console.log(`✓ ${cotacoes.length} cotações inseridas`);

// ========== ALERTAS ==========
const alertas = [
  { contratoId: contratoMap['Terminal Ultracargo Santos'].id, tipoAlerta: 'SUBUTILIZACAO', severidade: 'ALTA', titulo: 'Subutilização crítica - Ultracargo Santos', descricao: 'O contrato Take-or-Pay está operando com apenas 57% da capacidade contratada nos últimos 3 meses. Custo de ociosidade estimado em R$ 120.000/mês.', valorImpacto: 120000 },
  { contratoId: contratoMap['Terminal Transpetro Alemoa'].id, tipoAlerta: 'VENCIMENTO_PROXIMO', severidade: 'CRITICA', titulo: 'Contrato vencendo em 30 dias - Transpetro Alemoa', descricao: 'O contrato Take-or-Pay com a Transpetro Alemoa vence em 30 dias. Iniciar negociação de renovação ou buscar alternativas.', valorImpacto: null },
  { contratoId: contratoMap['Terminal Transpetro Paranaguá'].id, tipoAlerta: 'RISCO_GARGALO', severidade: 'MEDIA', titulo: 'Risco de gargalo operacional - Paranaguá', descricao: 'Taxa de ocupação de pico atingiu 92% no último mês. Considerar expansão de capacidade ou redistribuição de volume.', valorImpacto: null },
  { contratoId: contratoMap['Terminal Granel Itaqui'].id, tipoAlerta: 'VENCIMENTO_PROXIMO', severidade: 'ALTA', titulo: 'Contrato vencendo em 30 dias - Granel Itaqui', descricao: 'O contrato de Movimentação com a Granel Itaqui vence em 30 dias. Avaliar renovação ou migração para outro terminal.', valorImpacto: null },
  { contratoId: contratoMap['Terminal Cattalini'].id, tipoAlerta: 'VENCIMENTO_PROXIMO', severidade: 'MEDIA', titulo: 'Contrato vencendo em 60 dias - Cattalini', descricao: 'O contrato Take-or-Pay com a Cattalini vence em 60 dias. Prazo adequado para negociação de renovação.', valorImpacto: null },
];

for (const alerta of alertas) {
  await connection.execute(
    'INSERT INTO alertas (contratoId, tipoAlerta, severidade, titulo, descricao, valorImpacto) VALUES (?, ?, ?, ?, ?, ?)',
    [alerta.contratoId, alerta.tipoAlerta, alerta.severidade, alerta.titulo, alerta.descricao, alerta.valorImpacto]
  );
}
console.log(`✓ ${alertas.length} alertas inseridos`);

console.log('\n✅ Seed concluído com sucesso!');
console.log(`
Resumo:
- ${portos.length} portos
- ${terminais.length} terminais
- ${contratos.length} contratos (${takeOrPayDetalhes.length} Take-or-Pay, ${movimentacaoDetalhes.length} Movimentação)
- ${usoTancagemData.length} registros de uso
- ${cotacoes.length} cotações
- ${alertas.length} alertas
`);

await connection.end();
