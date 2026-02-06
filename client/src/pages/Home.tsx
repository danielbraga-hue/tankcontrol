import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { trpc } from "@/lib/trpc";
import { 
  FileText, 
  AlertTriangle, 
  Gauge, 
  Building2,
  ArrowRight,
  Clock,
  BarChart3,
  TrendingDown,
  Target,
  Timer
} from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import TankGauge from "@/components/TankGauge";

export default function Home() {
  const { data: resumo, isLoading: loadingResumo } = trpc.dashboard.resumoExecutivo.useQuery();
  const { data: alertas, isLoading: loadingAlertas } = trpc.alertas.naoLidos.useQuery();
  const { data: capacidadeData, isLoading: loadingCapacidade } = trpc.dashboard.capacidade.useQuery();
  const { data: metasEscoamento, isLoading: loadingMetas } = trpc.dashboard.metaDiariaEscoamento.useQuery();

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  // Extrair todos os produtos com saldo de todos os contratos
  interface ProdutoSaldo {
    produtoId: number;
    produto: string;
    capacidade: number;
    saldo: number;
    totalEntradas: number;
    totalSaidas: number;
    utilizacaoPercentual: number;
  }

  const todosOsProdutos: Array<ProdutoSaldo & { terminal: string; modelo: string; numeroContrato?: string }> = [];

  capacidadeData?.takeOrPay?.forEach(contrato => {
    const produtos: ProdutoSaldo[] = (contrato.kpis as { produtos?: ProdutoSaldo[] })?.produtos || [];
    produtos.forEach(p => {
      todosOsProdutos.push({
        ...p,
        terminal: contrato.nomeTerminal || 'N/A',
        modelo: 'TAKE_OR_PAY',
        numeroContrato: contrato.numeroContrato || undefined,
      });
    });
  });

  capacidadeData?.movimentacao?.forEach(contrato => {
    const produtos: ProdutoSaldo[] = (contrato.kpis as { produtos?: ProdutoSaldo[] })?.produtos || [];
    produtos.forEach(p => {
      todosOsProdutos.push({
        ...p,
        terminal: contrato.nomeTerminal || 'N/A',
        modelo: 'MOVIMENTACAO',
        numeroContrato: contrato.numeroContrato || undefined,
      });
    });
  });

  const hasTakeOrPay = (capacidadeData?.takeOrPay?.length || 0) > 0;
  const hasMovimentacao = (capacidadeData?.movimentacao?.length || 0) > 0;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Visão Geral</h1>
          <p className="text-muted-foreground">
            Torre de controle executiva para gestão de contratos de tancagem
          </p>
        </div>

        {/* KPIs Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total de Contratos</CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {loadingResumo ? (
                <Skeleton className="h-8 w-20" />
              ) : (
                <>
                  <div className="text-2xl font-bold">{resumo?.totalContratos || 0}</div>
                  <p className="text-xs text-muted-foreground">
                    {resumo?.contratosAtivos || 0} ativos · {resumo?.contratosEmRenovacao || 0} em renovação
                  </p>
                </>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Modelos de Contrato</CardTitle>
              <Building2 className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {loadingResumo ? (
                <Skeleton className="h-8 w-32" />
              ) : (
                <>
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1.5">
                      <span className="text-lg">🧱</span>
                      <span className="text-xl font-bold">{resumo?.takeOrPayCount || 0}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-lg">🔁</span>
                      <span className="text-xl font-bold">{resumo?.movimentacaoCount || 0}</span>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Take-or-Pay · Movimentação
                  </p>
                </>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Alertas Ativos</CardTitle>
              <AlertTriangle className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {loadingResumo ? (
                <Skeleton className="h-8 w-20" />
              ) : (
                <>
                  <div className="text-2xl font-bold">{resumo?.alertasTotal || 0}</div>
                  <p className="text-xs text-muted-foreground">
                    <span className="text-destructive font-medium">{resumo?.alertasCriticos || 0} críticos</span> requerem atenção
                  </p>
                </>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Eficiência Média</CardTitle>
              <Gauge className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {loadingResumo ? (
                <Skeleton className="h-8 w-28" />
              ) : (
                <>
                  <div className={`text-2xl font-bold ${
                    (resumo?.eficienciaMedia || 0) >= 70 ? 'text-green-600' :
                    (resumo?.eficienciaMedia || 0) >= 40 ? 'text-yellow-600' : 'text-destructive'
                  }`}>
                    {resumo?.eficienciaMedia || 0}%
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {resumo?.contratosSuperdimensionados || 0} superdimensionados
                  </p>
                </>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Tank Gauges - Visual KPIs por Produto */}
        {(hasTakeOrPay || hasMovimentacao) && (
          <Card>
            <CardHeader>
              <CardTitle>Indicadores de Capacidade</CardTitle>
              <CardDescription>Saldo atual por produto (Entradas - Saídas)</CardDescription>
            </CardHeader>
            <CardContent>
              {loadingCapacidade ? (
                <div className="flex justify-center gap-8">
                  <Skeleton className="w-[100px] h-[150px]" />
                  <Skeleton className="w-[100px] h-[150px]" />
                </div>
              ) : todosOsProdutos.length > 0 ? (
                <div className="flex flex-wrap justify-center gap-6 py-4">
                  {todosOsProdutos.map((produto, idx) => (
                    <div key={idx} className="flex flex-col items-center gap-1">
                      <TankGauge
                        label={produto.produto}
                        value={Math.max(0, Math.min(produto.utilizacaoPercentual, 100))}
                        maxValue={100}
                        showPercentage={true}
                        colorScheme="utilization"
                        subtitle={`${new Intl.NumberFormat('pt-BR').format(produto.saldo)} / ${new Intl.NumberFormat('pt-BR').format(produto.capacidade)} m³`}
                        size="md"
                      />
                      <div className="text-center text-xs text-muted-foreground mt-1">
                        <div className="text-green-600">↓ {new Intl.NumberFormat('pt-BR').format(produto.totalEntradas)} m³</div>
                        <div className="text-red-500">↑ {new Intl.NumberFormat('pt-BR').format(produto.totalSaidas)} m³</div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-8 text-center">
                  <p className="text-sm text-muted-foreground">Nenhum produto cadastrado nos contratos</p>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Meta Diária de Escoamento */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="h-5 w-5 text-primary" />
              Meta Diária de Escoamento
            </CardTitle>
            <CardDescription>
              Volume a retirar por dia para girar o produto em até 30 dias (evitar custo de estoque envelhecido)
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loadingMetas ? (
              <div className="space-y-4">
                {[1, 2, 3].map(i => (
                  <Skeleton key={i} className="h-24 w-full" />
                ))}
              </div>
            ) : metasEscoamento && metasEscoamento.length > 0 ? (
              <div className="space-y-4">
                {metasEscoamento.filter(m => m.saldoAtual > 0).slice(0, 5).map((meta) => (
                  <div
                    key={meta.contratoId}
                    className={`p-4 rounded-lg border ${
                      meta.status === 'URGENTE' ? 'bg-destructive/10 border-destructive/30' :
                      meta.status === 'CRITICO' ? 'bg-orange-500/10 border-orange-500/30' :
                      meta.status === 'ATENCAO' ? 'bg-yellow-500/10 border-yellow-500/30' :
                      'bg-green-500/10 border-green-500/30'
                    }`}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold">{meta.terminal}</span>
                          <Badge variant={
                            meta.status === 'URGENTE' ? 'destructive' :
                            meta.status === 'CRITICO' ? 'destructive' :
                            meta.status === 'ATENCAO' ? 'secondary' :
                            'outline'
                          } className="text-xs">
                            {meta.status === 'URGENTE' ? '⚠️ URGENTE' :
                             meta.status === 'CRITICO' ? '🟠 CRÍTICO' :
                             meta.status === 'ATENCAO' ? '🟡 ATENÇÃO' :
                             '✅ OK'}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">{meta.porto}</p>
                      </div>
                      <div className="text-right">
                        <div className="text-2xl font-bold text-primary">
                          {meta.metaDiariaM3.toLocaleString('pt-BR')} m³/dia
                        </div>
                        <p className="text-xs text-muted-foreground">meta diária</p>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-3 gap-4 mb-3">
                      <div className="text-center p-2 bg-background/50 rounded">
                        <div className="text-lg font-semibold">{meta.saldoAtual.toLocaleString('pt-BR')}</div>
                        <div className="text-xs text-muted-foreground">Saldo Atual (m³)</div>
                      </div>
                      <div className="text-center p-2 bg-background/50 rounded">
                        <div className={`text-lg font-semibold ${
                          meta.diasRestantes <= 5 ? 'text-destructive' :
                          meta.diasRestantes <= 10 ? 'text-yellow-600' :
                          'text-green-600'
                        }`}>
                          {meta.diasRestantes}
                        </div>
                        <div className="text-xs text-muted-foreground">Dias Restantes</div>
                      </div>
                      <div className="text-center p-2 bg-background/50 rounded">
                        <div className="text-lg font-semibold">{meta.diasDesdeEntrada}</div>
                        <div className="text-xs text-muted-foreground">Dias no Tanque</div>
                      </div>
                    </div>
                    
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span>Prazo consumido</span>
                        <span className={meta.progressoPrazo >= 80 ? 'text-destructive font-medium' : ''}>
                          {meta.progressoPrazo}%
                        </span>
                      </div>
                      <Progress 
                        value={meta.progressoPrazo} 
                        className={`h-2 ${
                          meta.progressoPrazo >= 80 ? '[&>div]:bg-destructive' :
                          meta.progressoPrazo >= 60 ? '[&>div]:bg-yellow-500' :
                          '[&>div]:bg-green-500'
                        }`}
                      />
                    </div>
                  </div>
                ))}
                
                {metasEscoamento.filter(m => m.saldoAtual > 0).length === 0 && (
                  <div className="flex flex-col items-center justify-center py-8 text-center">
                    <div className="p-3 bg-green-500/10 rounded-full mb-3">
                      <Target className="h-6 w-6 text-green-500" />
                    </div>
                    <p className="text-sm font-medium">Todos os tanques vazios</p>
                    <p className="text-xs text-muted-foreground">Nenhum produto aguardando escoamento</p>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <div className="p-3 bg-muted rounded-full mb-3">
                  <Target className="h-6 w-6 text-muted-foreground" />
                </div>
                <p className="text-sm font-medium">Sem dados de escoamento</p>
                <p className="text-xs text-muted-foreground">Registre movimentações para ver as metas</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick Actions & Alerts */}
        <div className="grid gap-6 md:grid-cols-2">
          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle>Acesso Rápido</CardTitle>
              <CardDescription>Navegue pelos dashboards principais</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3">
              <Link href="/mapa">
                <Button variant="outline" className="w-full justify-between h-auto py-3">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-primary/10 rounded-lg">
                      <Building2 className="h-4 w-4 text-primary" />
                    </div>
                    <div className="text-left">
                      <div className="font-medium">Mapa de Operações</div>
                      <div className="text-xs text-muted-foreground">Visualização geográfica dos terminais</div>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-muted-foreground" />
                </Button>
              </Link>
              <Link href="/capacidade">
                <Button variant="outline" className="w-full justify-between h-auto py-3">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-chart-2/10 rounded-lg">
                      <BarChart3 className="h-4 w-4 text-chart-2" />
                    </div>
                    <div className="text-left">
                      <div className="font-medium">Análise de Capacidade</div>
                      <div className="text-xs text-muted-foreground">Ociosidade e gargalos operacionais</div>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-muted-foreground" />
                </Button>
              </Link>
              <Link href="/custos">
                <Button variant="outline" className="w-full justify-between h-auto py-3">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-chart-3/10 rounded-lg">
                      <FileText className="h-4 w-4 text-chart-3" />
                    </div>
                    <div className="text-left">
                      <div className="font-medium">Análise de Custos</div>
                      <div className="text-xs text-muted-foreground">Comparativo com cotações de mercado</div>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-muted-foreground" />
                </Button>
              </Link>
            </CardContent>
          </Card>

          {/* Recent Alerts */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Alertas Recentes</CardTitle>
                <CardDescription>Situações que requerem atenção</CardDescription>
              </div>
              <Link href="/alertas">
                <Button variant="ghost" size="sm">
                  Ver todos
                  <ArrowRight className="ml-1 h-4 w-4" />
                </Button>
              </Link>
            </CardHeader>
            <CardContent>
              {loadingAlertas ? (
                <div className="space-y-3">
                  {[1, 2, 3].map(i => (
                    <Skeleton key={i} className="h-16 w-full" />
                  ))}
                </div>
              ) : alertas && alertas.length > 0 ? (
                <div className="space-y-3">
                  {alertas.slice(0, 4).map((alerta) => (
                    <div
                      key={alerta.id}
                      className="flex items-start gap-3 p-3 rounded-lg border bg-card hover:bg-accent/50 transition-colors"
                    >
                      <div className={`p-1.5 rounded-full shrink-0 ${
                        alerta.severidade === 'CRITICA' ? 'bg-destructive/15 text-destructive' :
                        alerta.severidade === 'ALTA' ? 'bg-orange-500/15 text-orange-500' :
                        alerta.severidade === 'MEDIA' ? 'bg-yellow-500/15 text-yellow-500' :
                        'bg-blue-500/15 text-blue-500'
                      }`}>
                        {alerta.tipoAlerta === 'VENCIMENTO_PROXIMO' ? (
                          <Clock className="h-4 w-4" />
                        ) : (
                          <AlertTriangle className="h-4 w-4" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-sm font-medium truncate">{alerta.titulo}</span>
                          <Badge variant={
                            alerta.severidade === 'CRITICA' ? 'destructive' :
                            alerta.severidade === 'ALTA' ? 'destructive' :
                            'secondary'
                          } className="shrink-0 text-xs">
                            {alerta.severidade}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <span>{alerta.modeloComercial === 'TAKE_OR_PAY' ? '🧱' : '🔁'}</span>
                          <span>{alerta.nomeTerminal}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-8 text-center">
                  <div className="p-3 bg-success/10 rounded-full mb-3">
                    <AlertTriangle className="h-6 w-6 text-success" />
                  </div>
                  <p className="text-sm font-medium">Nenhum alerta pendente</p>
                  <p className="text-xs text-muted-foreground">Todos os contratos estão saudáveis</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Legend */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Legenda dos Modelos de Contrato</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="flex items-start gap-3 p-4 rounded-lg border bg-card">
                <span className="text-2xl">🧱</span>
                <div>
                  <h4 className="font-semibold">Take-or-Pay</h4>
                  <p className="text-sm text-muted-foreground">
                    Capacidade reservada com volume mínimo garantido. Paga-se pelo espaço contratado, 
                    independente do uso real. Risco principal: <strong>ociosidade</strong>.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 p-4 rounded-lg border bg-card">
                <span className="text-2xl">🔁</span>
                <div>
                  <h4 className="font-semibold">Movimentação (Giro)</h4>
                  <p className="text-sm text-muted-foreground">
                    Cobrança por volume movimentado. Flexibilidade operacional, mas sem garantia 
                    de capacidade. Risco principal: <strong>gargalo operacional</strong>.
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
