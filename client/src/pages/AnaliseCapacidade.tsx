import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { trpc } from "@/lib/trpc";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer,
} from "recharts";
import { AlertTriangle, TrendingDown, TrendingUp, Droplets } from "lucide-react";
import TankGauge from "@/components/TankGauge";

interface ProdutoSaldo {
  produtoId: number;
  produto: string;
  capacidade: number;
  saldo: number;
  totalEntradas: number;
  totalSaidas: number;
  utilizacaoPercentual: number;
}

export default function AnaliseCapacidade() {
  const { data: capacidadeData, isLoading } = trpc.dashboard.capacidade.useQuery();

  const formatNumber = (value: number) => {
    return new Intl.NumberFormat('pt-BR').format(value);
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  // Preparar dados para Take-or-Pay com produtos individuais
  const takeOrPayContratos = capacidadeData?.takeOrPay?.map(contrato => {
    const produtos: ProdutoSaldo[] = (contrato.kpis as { produtos?: ProdutoSaldo[] })?.produtos || [];
    return {
      name: contrato.nomeTerminal?.split(' ').slice(-2).join(' ') || 'N/A',
      fullName: contrato.nomeTerminal,
      numeroContrato: contrato.numeroContrato || '',
      capacidadeContratada: contrato.kpis?.capacidadeContratada || 0,
      saldoTotal: contrato.kpis?.volumeReal || 0,
      ociosidade: contrato.kpis?.volumeOcioso || 0,
      volumeMinimo: contrato.kpis?.volumeMinimo || 0,
      utilizacao: contrato.kpis?.utilizacaoPercentual || 0,
      custoOciosidade: contrato.kpis?.custoOciosidade || 0,
      statusSaude: contrato.kpis?.statusSaude || 'N/A',
      produtos,
    };
  }) || [];

  // Preparar dados para Movimentação com produtos individuais
  const movimentacaoContratos = capacidadeData?.movimentacao?.map(contrato => {
    const produtos: ProdutoSaldo[] = (contrato.kpis as { produtos?: ProdutoSaldo[] })?.produtos || [];
    return {
      name: contrato.nomeTerminal?.split(' ').slice(-2).join(' ') || 'N/A',
      fullName: contrato.nomeTerminal,
      numeroContrato: contrato.numeroContrato || '',
      capacidadeMax: contrato.kpis?.capacidadeMax || 0,
      saldoTotal: contrato.kpis?.volumeReal || 0,
      taxaOcupacao: contrato.kpis?.taxaOcupacaoPico || 0,
      margemSeguranca: contrato.kpis?.margemSeguranca || 0,
      riscoGargalo: contrato.kpis?.riscoGargalo || 'BAIXO',
      statusSaude: contrato.kpis?.statusSaude || 'N/A',
      produtos,
    };
  }) || [];

  // Preparar dados para gráfico de barras por produto (Take-or-Pay)
  const takeOrPayBarData: Array<Record<string, string | number>> = [];
  takeOrPayContratos.forEach(contrato => {
    contrato.produtos.forEach(produto => {
      takeOrPayBarData.push({
        name: `${produto.produto}`,
        terminal: contrato.name,
        capacidade: produto.capacidade,
        saldo: produto.saldo,
        entradas: produto.totalEntradas,
        saidas: produto.totalSaidas,
        utilizacao: produto.utilizacaoPercentual,
      });
    });
  });

  // Preparar dados para gráfico de barras por produto (Movimentação)
  const movimentacaoBarData: Array<Record<string, string | number>> = [];
  movimentacaoContratos.forEach(contrato => {
    contrato.produtos.forEach(produto => {
      movimentacaoBarData.push({
        name: `${produto.produto}`,
        terminal: contrato.name,
        capacidade: produto.capacidade,
        saldo: produto.saldo,
        entradas: produto.totalEntradas,
        saidas: produto.totalSaidas,
        utilizacao: produto.utilizacaoPercentual,
      });
    });
  });

  const CustomTooltip = ({ active, payload, label }: { active?: boolean; payload?: Array<{ name: string; value: number; color: string }>; label?: string }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-popover border rounded-lg shadow-lg p-3">
          <p className="font-medium mb-2">{label}</p>
          {payload.map((entry, index) => (
            <div key={index} className="flex items-center gap-2 text-sm">
              <div className="w-3 h-3 rounded-full" style={{ backgroundColor: entry.color }} />
              <span>{entry.name}:</span>
              <span className="font-medium">{formatNumber(entry.value)} m³</span>
            </div>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Análise de Capacidade</h1>
          <p className="text-muted-foreground">
            Saldo atual por produto (Entradas - Saídas) vs Capacidade Contratada
          </p>
        </div>

        <Tabs defaultValue="takeOrPay" className="space-y-6">
          <TabsList className="grid w-full grid-cols-2 max-w-md">
            <TabsTrigger value="takeOrPay" className="gap-2">
              <span>🧱</span> Take-or-Pay
            </TabsTrigger>
            <TabsTrigger value="movimentacao" className="gap-2">
              <span>🔁</span> Movimentação
            </TabsTrigger>
          </TabsList>

          {/* Take-or-Pay Tab */}
          <TabsContent value="takeOrPay" className="space-y-6">
            {/* KPI Summary Cards */}
            <div className="grid gap-4 md:grid-cols-3">
              {isLoading ? (
                [1, 2, 3].map(i => <Skeleton key={i} className="h-32" />)
              ) : (
                <>
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-medium flex items-center gap-2">
                        <TrendingDown className="h-4 w-4 text-muted-foreground" />
                        Contratos Subutilizados
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold text-destructive">
                        {takeOrPayContratos.filter(c => c.statusSaude === 'CRITICO').length}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Utilização abaixo de 70%
                      </p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-medium flex items-center gap-2">
                        <AlertTriangle className="h-4 w-4 text-muted-foreground" />
                        Custo Total de Ociosidade
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold text-destructive">
                        {formatCurrency(takeOrPayContratos.reduce((sum, c) => sum + c.custoOciosidade, 0))}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Perda mensal estimada
                      </p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-medium flex items-center gap-2">
                        <TrendingUp className="h-4 w-4 text-muted-foreground" />
                        Utilização Média
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">
                        {(takeOrPayContratos.reduce((sum, c) => sum + c.utilizacao, 0) / (takeOrPayContratos.length || 1)).toFixed(1)}%
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Saldo / Capacidade (todos os contratos)
                      </p>
                    </CardContent>
                  </Card>
                </>
              )}
            </div>

            {/* Tanques por Produto - Take-or-Pay */}
            {takeOrPayContratos.map((contrato, contratoIdx) => (
              <Card key={contratoIdx}>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Droplets className="h-5 w-5 text-blue-500" />
                    {contrato.fullName}
                    {contrato.numeroContrato && (
                      <Badge variant="outline" className="ml-2 text-xs">
                        {contrato.numeroContrato}
                      </Badge>
                    )}
                  </CardTitle>
                  <CardDescription>
                    Saldo atual por produto (Entradas - Saídas)
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {contrato.produtos.length === 0 ? (
                    <p className="text-muted-foreground text-center py-8">
                      Nenhum produto cadastrado neste contrato. Cadastre produtos para ver os tanques.
                    </p>
                  ) : (
                    <div className="space-y-6">
                      {/* Tank Gauges por produto */}
                      <div className="flex flex-wrap justify-center gap-6 py-4">
                        {contrato.produtos.map((produto, prodIdx) => (
                          <div key={prodIdx} className="flex flex-col items-center gap-2">
                            <TankGauge
                              label={produto.produto}
                              value={Math.max(0, Math.min(produto.utilizacaoPercentual, 100))}
                              maxValue={100}
                              showPercentage={true}
                              colorScheme="utilization"
                              subtitle={`${formatNumber(produto.saldo)} / ${formatNumber(produto.capacidade)} m³`}
                              size="md"
                            />
                            <div className="text-center text-xs text-muted-foreground space-y-0.5">
                              <div className="text-green-600">↓ Entradas: {formatNumber(produto.totalEntradas)} m³</div>
                              <div className="text-red-500">↑ Saídas: {formatNumber(produto.totalSaidas)} m³</div>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Tabela detalhada por produto */}
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="border-b">
                              <th className="text-left py-2 px-2 font-medium">Produto</th>
                              <th className="text-right py-2 px-2 font-medium">Capacidade</th>
                              <th className="text-right py-2 px-2 font-medium">Entradas</th>
                              <th className="text-right py-2 px-2 font-medium">Saídas</th>
                              <th className="text-right py-2 px-2 font-medium">Saldo Atual</th>
                              <th className="text-right py-2 px-2 font-medium">Utilização</th>
                            </tr>
                          </thead>
                          <tbody>
                            {contrato.produtos.map((produto, prodIdx) => (
                              <tr key={prodIdx} className="border-b hover:bg-muted/50">
                                <td className="py-2 px-2 font-medium">{produto.produto}</td>
                                <td className="text-right py-2 px-2">{formatNumber(produto.capacidade)} m³</td>
                                <td className="text-right py-2 px-2 text-green-600">{formatNumber(produto.totalEntradas)} m³</td>
                                <td className="text-right py-2 px-2 text-red-500">{formatNumber(produto.totalSaidas)} m³</td>
                                <td className="text-right py-2 px-2 font-medium">{formatNumber(produto.saldo)} m³</td>
                                <td className="text-right py-2 px-2">
                                  <span className={
                                    produto.utilizacaoPercentual < 70 ? 'text-destructive font-medium' :
                                    produto.utilizacaoPercentual < 90 ? 'text-yellow-600 font-medium' :
                                    produto.utilizacaoPercentual > 100 ? 'text-destructive font-bold' :
                                    'text-green-600 font-medium'
                                  }>
                                    {produto.utilizacaoPercentual.toFixed(1)}%
                                  </span>
                                </td>
                              </tr>
                            ))}
                            {/* Linha de total */}
                            <tr className="border-t-2 font-bold">
                              <td className="py-2 px-2">TOTAL</td>
                              <td className="text-right py-2 px-2">{formatNumber(contrato.capacidadeContratada)} m³</td>
                              <td className="text-right py-2 px-2 text-green-600">
                                {formatNumber(contrato.produtos.reduce((s, p) => s + p.totalEntradas, 0))} m³
                              </td>
                              <td className="text-right py-2 px-2 text-red-500">
                                {formatNumber(contrato.produtos.reduce((s, p) => s + p.totalSaidas, 0))} m³
                              </td>
                              <td className="text-right py-2 px-2">{formatNumber(contrato.saldoTotal)} m³</td>
                              <td className="text-right py-2 px-2">
                                <span className={
                                  contrato.utilizacao < 70 ? 'text-destructive' :
                                  contrato.utilizacao < 90 ? 'text-yellow-600' :
                                  contrato.utilizacao > 100 ? 'text-destructive' :
                                  'text-green-600'
                                }>
                                  {contrato.utilizacao.toFixed(1)}%
                                </span>
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}

            {/* Gráfico Comparativo por Produto */}
            {takeOrPayBarData.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Capacidade vs Saldo por Produto</CardTitle>
                  <CardDescription>Comparativo entre capacidade contratada e saldo atual de cada produto</CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={400}>
                    <BarChart data={takeOrPayBarData} margin={{ top: 20, right: 30, left: 20, bottom: 60 }}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis 
                        dataKey="name" 
                        angle={-45} 
                        textAnchor="end" 
                        height={80}
                        tick={{ fontSize: 12 }}
                        className="fill-muted-foreground"
                      />
                      <YAxis 
                        tickFormatter={(value) => `${(value / 1000).toFixed(0)}k`}
                        className="fill-muted-foreground"
                      />
                      <Tooltip content={<CustomTooltip />} />
                      <Legend />
                      <Bar 
                        dataKey="capacidade" 
                        fill="#94a3b8" 
                        name="Capacidade (m³)"
                        radius={[4, 4, 0, 0]}
                      />
                      <Bar 
                        dataKey="saldo" 
                        fill="#3b82f6" 
                        name="Saldo Atual (m³)"
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            )}

            {isLoading && (
              <div className="space-y-4">
                <Skeleton className="h-64" />
                <Skeleton className="h-96" />
              </div>
            )}

            {!isLoading && takeOrPayContratos.length === 0 && (
              <Card>
                <CardContent className="py-12 text-center text-muted-foreground">
                  Nenhum contrato Take-or-Pay cadastrado.
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Movimentação Tab */}
          <TabsContent value="movimentacao" className="space-y-6">
            {/* KPI Summary Cards */}
            <div className="grid gap-4 md:grid-cols-3">
              {isLoading ? (
                [1, 2, 3].map(i => <Skeleton key={i} className="h-32" />)
              ) : (
                <>
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-medium flex items-center gap-2">
                        <AlertTriangle className="h-4 w-4 text-muted-foreground" />
                        Risco de Gargalo
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold text-yellow-600">
                        {movimentacaoContratos.filter(c => c.riscoGargalo !== 'BAIXO').length}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Contratos com ocupação elevada
                      </p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-medium flex items-center gap-2">
                        <TrendingUp className="h-4 w-4 text-muted-foreground" />
                        Taxa Média de Ocupação
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">
                        {(movimentacaoContratos.reduce((sum, c) => sum + c.taxaOcupacao, 0) / (movimentacaoContratos.length || 1)).toFixed(1)}%
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Saldo / Capacidade média
                      </p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-medium flex items-center gap-2">
                        <TrendingDown className="h-4 w-4 text-muted-foreground" />
                        Margem de Segurança Média
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">
                        {(movimentacaoContratos.reduce((sum, c) => sum + c.margemSeguranca, 0) / (movimentacaoContratos.length || 1)).toFixed(1)}%
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Capacidade disponível
                      </p>
                    </CardContent>
                  </Card>
                </>
              )}
            </div>

            {/* Tanques por Produto - Movimentação */}
            {movimentacaoContratos.map((contrato, contratoIdx) => (
              <Card key={contratoIdx}>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Droplets className="h-5 w-5 text-blue-500" />
                    {contrato.fullName}
                    {contrato.numeroContrato && (
                      <Badge variant="outline" className="ml-2 text-xs">
                        {contrato.numeroContrato}
                      </Badge>
                    )}
                  </CardTitle>
                  <CardDescription>
                    Saldo atual por produto (Entradas - Saídas)
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {contrato.produtos.length === 0 ? (
                    <p className="text-muted-foreground text-center py-8">
                      Nenhum produto cadastrado neste contrato. Cadastre produtos para ver os tanques.
                    </p>
                  ) : (
                    <div className="space-y-6">
                      {/* Tank Gauges por produto */}
                      <div className="flex flex-wrap justify-center gap-6 py-4">
                        {contrato.produtos.map((produto, prodIdx) => (
                          <div key={prodIdx} className="flex flex-col items-center gap-2">
                            <TankGauge
                              label={produto.produto}
                              value={Math.max(0, Math.min(produto.utilizacaoPercentual, 100))}
                              maxValue={100}
                              showPercentage={true}
                              colorScheme="risk"
                              subtitle={`${formatNumber(produto.saldo)} / ${formatNumber(produto.capacidade)} m³`}
                              size="md"
                            />
                            <div className="text-center text-xs text-muted-foreground space-y-0.5">
                              <div className="text-green-600">↓ Entradas: {formatNumber(produto.totalEntradas)} m³</div>
                              <div className="text-red-500">↑ Saídas: {formatNumber(produto.totalSaidas)} m³</div>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Tabela detalhada por produto */}
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="border-b">
                              <th className="text-left py-2 px-2 font-medium">Produto</th>
                              <th className="text-right py-2 px-2 font-medium">Capacidade</th>
                              <th className="text-right py-2 px-2 font-medium">Entradas</th>
                              <th className="text-right py-2 px-2 font-medium">Saídas</th>
                              <th className="text-right py-2 px-2 font-medium">Saldo Atual</th>
                              <th className="text-right py-2 px-2 font-medium">Utilização</th>
                            </tr>
                          </thead>
                          <tbody>
                            {contrato.produtos.map((produto, prodIdx) => (
                              <tr key={prodIdx} className="border-b hover:bg-muted/50">
                                <td className="py-2 px-2 font-medium">{produto.produto}</td>
                                <td className="text-right py-2 px-2">{formatNumber(produto.capacidade)} m³</td>
                                <td className="text-right py-2 px-2 text-green-600">{formatNumber(produto.totalEntradas)} m³</td>
                                <td className="text-right py-2 px-2 text-red-500">{formatNumber(produto.totalSaidas)} m³</td>
                                <td className="text-right py-2 px-2 font-medium">{formatNumber(produto.saldo)} m³</td>
                                <td className="text-right py-2 px-2">
                                  <span className={
                                    produto.utilizacaoPercentual > 90 ? 'text-destructive font-medium' :
                                    produto.utilizacaoPercentual > 80 ? 'text-yellow-600 font-medium' :
                                    'text-green-600 font-medium'
                                  }>
                                    {produto.utilizacaoPercentual.toFixed(1)}%
                                  </span>
                                </td>
                              </tr>
                            ))}
                            {/* Linha de total */}
                            <tr className="border-t-2 font-bold">
                              <td className="py-2 px-2">TOTAL</td>
                              <td className="text-right py-2 px-2">{formatNumber(contrato.capacidadeMax)} m³</td>
                              <td className="text-right py-2 px-2 text-green-600">
                                {formatNumber(contrato.produtos.reduce((s, p) => s + p.totalEntradas, 0))} m³
                              </td>
                              <td className="text-right py-2 px-2 text-red-500">
                                {formatNumber(contrato.produtos.reduce((s, p) => s + p.totalSaidas, 0))} m³
                              </td>
                              <td className="text-right py-2 px-2">{formatNumber(contrato.saldoTotal)} m³</td>
                              <td className="text-right py-2 px-2">
                                <span className={
                                  contrato.taxaOcupacao > 90 ? 'text-destructive' :
                                  contrato.taxaOcupacao > 80 ? 'text-yellow-600' :
                                  'text-green-600'
                                }>
                                  {contrato.taxaOcupacao.toFixed(1)}%
                                </span>
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}

            {/* Gráfico Comparativo por Produto */}
            {movimentacaoBarData.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Capacidade vs Saldo por Produto</CardTitle>
                  <CardDescription>Comparativo entre capacidade operacional e saldo atual de cada produto</CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={400}>
                    <BarChart data={movimentacaoBarData} margin={{ top: 20, right: 30, left: 20, bottom: 60 }}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis 
                        dataKey="name" 
                        angle={-45} 
                        textAnchor="end" 
                        height={80}
                        tick={{ fontSize: 12 }}
                        className="fill-muted-foreground"
                      />
                      <YAxis 
                        tickFormatter={(value) => `${(value / 1000).toFixed(0)}k`}
                        className="fill-muted-foreground"
                      />
                      <Tooltip content={<CustomTooltip />} />
                      <Legend />
                      <Bar 
                        dataKey="capacidade" 
                        fill="#94a3b8" 
                        name="Capacidade (m³)"
                        radius={[4, 4, 0, 0]}
                      />
                      <Bar 
                        dataKey="saldo" 
                        fill="#3b82f6" 
                        name="Saldo Atual (m³)"
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            )}

            {isLoading && (
              <div className="space-y-4">
                <Skeleton className="h-64" />
                <Skeleton className="h-96" />
              </div>
            )}

            {!isLoading && movimentacaoContratos.length === 0 && (
              <Card>
                <CardContent className="py-12 text-center text-muted-foreground">
                  Nenhum contrato de Movimentação cadastrado.
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
