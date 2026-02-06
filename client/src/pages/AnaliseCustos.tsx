import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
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
  ReferenceLine,
  Cell
} from "recharts";
import { 
  DollarSign, 
  TrendingDown, 
  TrendingUp, 
  ArrowDownRight,
  Building2
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function AnaliseCustos() {
  const { data: custosData, isLoading } = trpc.dashboard.custos.useQuery();

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  };

  // Separar contratos por modelo
  const takeOrPayContratos = custosData?.contratos?.filter(c => c.modeloComercial === 'TAKE_OR_PAY') || [];
  const movimentacaoContratos = custosData?.contratos?.filter(c => c.modeloComercial === 'MOVIMENTACAO') || [];

  // Preparar dados para gráfico Take-or-Pay
  const takeOrPayChartData = takeOrPayContratos.map(contrato => {
    const melhorCotacao = contrato.melhorCotacao ? parseFloat(String(contrato.melhorCotacao.valorUnitario)) : null;
    return {
      name: contrato.nomeTerminal?.split(' ').slice(-2).join(' ') || 'N/A',
      fullName: contrato.nomeTerminal,
      custoEfetivo: contrato.custoEfetivo || 0,
      melhorCotacao: melhorCotacao,
      potencialReducao: contrato.potencialReducao || 0,
      portoNome: contrato.portoNome,
    };
  });

  // Preparar dados para gráfico Movimentação
  const movimentacaoChartData = movimentacaoContratos.map(contrato => {
    const melhorCotacao = contrato.melhorCotacao ? parseFloat(String(contrato.melhorCotacao.valorUnitario)) : null;
    return {
      name: contrato.nomeTerminal?.split(' ').slice(-2).join(' ') || 'N/A',
      fullName: contrato.nomeTerminal,
      custoEfetivo: contrato.custoEfetivo || 0,
      melhorCotacao: melhorCotacao,
      potencialReducao: contrato.potencialReducao || 0,
      portoNome: contrato.portoNome,
    };
  });

  // Calcular totais
  const totalPotencialReducao = custosData?.contratos?.reduce((sum, c) => sum + (c.potencialReducao || 0), 0) || 0;
  const contratosComOportunidade = custosData?.contratos?.filter(c => (c.potencialReducao || 0) > 0).length || 0;

  // Média de custo por modelo
  const mediaCustoTakeOrPay = takeOrPayContratos.length > 0
    ? takeOrPayContratos.reduce((sum, c) => sum + (c.custoEfetivo || 0), 0) / takeOrPayContratos.length
    : 0;
  const mediaCustoMovimentacao = movimentacaoContratos.length > 0
    ? movimentacaoContratos.reduce((sum, c) => sum + (c.custoEfetivo || 0), 0) / movimentacaoContratos.length
    : 0;

  const CustomTooltip = ({ active, payload, label }: { active?: boolean; payload?: Array<{ name: string; value: number; color: string; dataKey: string }>; label?: string }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-popover border rounded-lg shadow-lg p-3">
          <p className="font-medium mb-2">{label}</p>
          {payload.map((entry, index) => (
            <div key={index} className="flex items-center gap-2 text-sm">
              <div className="w-3 h-3 rounded-full" style={{ backgroundColor: entry.color }} />
              <span>{entry.name}:</span>
              <span className="font-medium">{formatCurrency(entry.value)}/m³</span>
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
          <h1 className="text-2xl font-bold tracking-tight">Análise de Custos</h1>
          <p className="text-muted-foreground">
            Comparativo de custo efetivo por m³ entre contratos ativos e cotações de mercado
          </p>
        </div>

        {/* KPI Summary Cards */}
        <div className="grid gap-4 md:grid-cols-4">
          {isLoading ? (
            [1, 2, 3, 4].map(i => <Skeleton key={i} className="h-32" />)
          ) : (
            <>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium flex items-center gap-2">
                    <DollarSign className="h-4 w-4 text-muted-foreground" />
                    Custo Médio Take-or-Pay
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {formatCurrency(mediaCustoTakeOrPay)}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Por m³ movimentado
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium flex items-center gap-2">
                    <DollarSign className="h-4 w-4 text-muted-foreground" />
                    Custo Médio Movimentação
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {formatCurrency(mediaCustoMovimentacao)}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Por m³ movimentado
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium flex items-center gap-2">
                    <ArrowDownRight className="h-4 w-4 text-muted-foreground" />
                    Oportunidades de Redução
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-green-600">
                    {contratosComOportunidade}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Contratos com cotações melhores
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium flex items-center gap-2">
                    <TrendingDown className="h-4 w-4 text-muted-foreground" />
                    Potencial de Economia
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-green-600">
                    {formatCurrency(totalPotencialReducao)}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Por m³ se migrar para melhores cotações
                  </p>
                </CardContent>
              </Card>
            </>
          )}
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
            {/* Chart */}
            <Card>
              <CardHeader>
                <CardTitle>Custo Efetivo vs Melhor Cotação de Mercado</CardTitle>
                <CardDescription>
                  Comparativo de custo por m³ entre contratos Take-or-Pay ativos e cotações disponíveis
                </CardDescription>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <Skeleton className="w-full h-[400px]" />
                ) : (
                  <ResponsiveContainer width="100%" height={400}>
                    <BarChart data={takeOrPayChartData} margin={{ top: 20, right: 30, left: 20, bottom: 60 }}>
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
                        tickFormatter={(value) => `R$${value}`}
                        className="fill-muted-foreground"
                      />
                      <Tooltip content={<CustomTooltip />} />
                      <Legend />
                      <Bar 
                        dataKey="custoEfetivo" 
                        fill="#3b82f6" 
                        name="Custo Efetivo Atual"
                        radius={[4, 4, 0, 0]}
                      >
                        {takeOrPayChartData.map((entry, index) => (
                          <Cell 
                            key={`cell-${index}`} 
                            fill={entry.potencialReducao > 0 ? '#ef4444' : '#3b82f6'} 
                          />
                        ))}
                      </Bar>
                      <Bar 
                        dataKey="melhorCotacao" 
                        fill="#22c55e" 
                        name="Melhor Cotação de Mercado"
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            {/* Opportunities Table */}
            <Card>
              <CardHeader>
                <CardTitle>Oportunidades de Redução de Custo</CardTitle>
                <CardDescription>Contratos com potencial de economia ao migrar para cotações de mercado</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left py-3 px-2 font-medium">Terminal</th>
                        <th className="text-left py-3 px-2 font-medium">Porto</th>
                        <th className="text-right py-3 px-2 font-medium">Custo Atual</th>
                        <th className="text-right py-3 px-2 font-medium">Melhor Cotação</th>
                        <th className="text-right py-3 px-2 font-medium">Economia/m³</th>
                        <th className="text-center py-3 px-2 font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {takeOrPayChartData.map((contrato, index) => (
                        <tr key={index} className="border-b hover:bg-muted/50">
                          <td className="py-3 px-2">
                            <div className="flex items-center gap-2">
                              <span>🧱</span>
                              <span className="font-medium">{contrato.fullName}</span>
                            </div>
                          </td>
                          <td className="py-3 px-2">{contrato.portoNome}</td>
                          <td className="text-right py-3 px-2">{formatCurrency(contrato.custoEfetivo)}</td>
                          <td className="text-right py-3 px-2">
                            {contrato.melhorCotacao ? formatCurrency(contrato.melhorCotacao) : '-'}
                          </td>
                          <td className="text-right py-3 px-2">
                            {contrato.potencialReducao > 0 ? (
                              <span className="text-green-600 font-medium flex items-center justify-end gap-1">
                                <TrendingDown className="h-4 w-4" />
                                {formatCurrency(contrato.potencialReducao)}
                              </span>
                            ) : (
                              <span className="text-muted-foreground">-</span>
                            )}
                          </td>
                          <td className="text-center py-3 px-2">
                            {contrato.potencialReducao > 0 ? (
                              <Badge variant="default" className="bg-green-500">
                                Oportunidade
                              </Badge>
                            ) : (
                              <Badge variant="secondary">
                                Competitivo
                              </Badge>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Movimentação Tab */}
          <TabsContent value="movimentacao" className="space-y-6">
            {/* Chart */}
            <Card>
              <CardHeader>
                <CardTitle>Custo por m³ vs Cotações de Mercado</CardTitle>
                <CardDescription>
                  Comparativo de custo entre contratos de Movimentação ativos e cotações disponíveis
                </CardDescription>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <Skeleton className="w-full h-[400px]" />
                ) : (
                  <ResponsiveContainer width="100%" height={400}>
                    <BarChart data={movimentacaoChartData} margin={{ top: 20, right: 30, left: 20, bottom: 60 }}>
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
                        tickFormatter={(value) => `R$${value}`}
                        className="fill-muted-foreground"
                      />
                      <Tooltip content={<CustomTooltip />} />
                      <Legend />
                      <Bar 
                        dataKey="custoEfetivo" 
                        fill="#8b5cf6" 
                        name="Custo Atual"
                        radius={[4, 4, 0, 0]}
                      >
                        {movimentacaoChartData.map((entry, index) => (
                          <Cell 
                            key={`cell-${index}`} 
                            fill={entry.potencialReducao > 0 ? '#ef4444' : '#8b5cf6'} 
                          />
                        ))}
                      </Bar>
                      <Bar 
                        dataKey="melhorCotacao" 
                        fill="#22c55e" 
                        name="Melhor Cotação de Mercado"
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            {/* Opportunities Table */}
            <Card>
              <CardHeader>
                <CardTitle>Análise de Competitividade</CardTitle>
                <CardDescription>Comparativo de custos dos contratos de Movimentação</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left py-3 px-2 font-medium">Terminal</th>
                        <th className="text-left py-3 px-2 font-medium">Porto</th>
                        <th className="text-right py-3 px-2 font-medium">Custo/m³</th>
                        <th className="text-right py-3 px-2 font-medium">Melhor Cotação</th>
                        <th className="text-right py-3 px-2 font-medium">Economia/m³</th>
                        <th className="text-center py-3 px-2 font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {movimentacaoChartData.map((contrato, index) => (
                        <tr key={index} className="border-b hover:bg-muted/50">
                          <td className="py-3 px-2">
                            <div className="flex items-center gap-2">
                              <span>🔁</span>
                              <span className="font-medium">{contrato.fullName}</span>
                            </div>
                          </td>
                          <td className="py-3 px-2">{contrato.portoNome}</td>
                          <td className="text-right py-3 px-2">{formatCurrency(contrato.custoEfetivo)}</td>
                          <td className="text-right py-3 px-2">
                            {contrato.melhorCotacao ? formatCurrency(contrato.melhorCotacao) : '-'}
                          </td>
                          <td className="text-right py-3 px-2">
                            {contrato.potencialReducao > 0 ? (
                              <span className="text-green-600 font-medium flex items-center justify-end gap-1">
                                <TrendingDown className="h-4 w-4" />
                                {formatCurrency(contrato.potencialReducao)}
                              </span>
                            ) : (
                              <span className="text-muted-foreground">-</span>
                            )}
                          </td>
                          <td className="text-center py-3 px-2">
                            {contrato.potencialReducao > 0 ? (
                              <Badge variant="default" className="bg-green-500">
                                Oportunidade
                              </Badge>
                            ) : (
                              <Badge variant="secondary">
                                Competitivo
                              </Badge>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Cotações de Mercado */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="h-5 w-5" />
              Cotações de Mercado Disponíveis
            </CardTitle>
            <CardDescription>
              Ofertas recentes de terminais para comparação
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="w-full h-48" />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left py-3 px-2 font-medium">Terminal</th>
                      <th className="text-left py-3 px-2 font-medium">Porto</th>
                      <th className="text-center py-3 px-2 font-medium">Modelo</th>
                      <th className="text-right py-3 px-2 font-medium">Capacidade</th>
                      <th className="text-right py-3 px-2 font-medium">Valor/m³</th>
                      <th className="text-right py-3 px-2 font-medium">Prazo</th>
                      <th className="text-left py-3 px-2 font-medium">Produto</th>
                    </tr>
                  </thead>
                  <tbody>
                    {custosData?.cotacoes?.map((cotacao, index) => (
                      <tr key={index} className="border-b hover:bg-muted/50">
                        <td className="py-3 px-2 font-medium">{cotacao.nomeTerminal}</td>
                        <td className="py-3 px-2">{cotacao.portoNome}</td>
                        <td className="text-center py-3 px-2">
                          <span className="text-lg">
                            {cotacao.modeloComercialOfertado === 'TAKE_OR_PAY' ? '🧱' : '🔁'}
                          </span>
                        </td>
                        <td className="text-right py-3 px-2">
                          {new Intl.NumberFormat('pt-BR').format(parseFloat(String(cotacao.capacidadeOfertadaM3)))} m³
                        </td>
                        <td className="text-right py-3 px-2 font-medium text-green-600">
                          {formatCurrency(parseFloat(String(cotacao.valorUnitario)))}
                        </td>
                        <td className="text-right py-3 px-2">{cotacao.prazoContratualMeses} meses</td>
                        <td className="py-3 px-2">{cotacao.produto}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
