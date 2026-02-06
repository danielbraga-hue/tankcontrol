import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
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
  RadialBarChart,
  RadialBar,
  Cell,
  PieChart,
  Pie
} from "recharts";
import { 
  AlertTriangle, 
  TrendingDown, 
  TrendingUp, 
  RotateCcw, 
  Target, 
  Clock, 
  AlertCircle,
  CheckCircle2,
  XCircle,
  Gauge
} from "lucide-react";
import TankGauge from "@/components/TankGauge";

export default function AnaliseEficiencia() {
  const { data: eficienciaData, isLoading } = trpc.dashboard.eficiencia.useQuery();

  const formatNumber = (value: number) => {
    return new Intl.NumberFormat('pt-BR').format(value);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'SAUDAVEL': return 'bg-green-500';
      case 'ATENCAO': return 'bg-yellow-500';
      case 'CRITICO': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'SAUDAVEL': return <Badge className="bg-green-500">Saudável</Badge>;
      case 'ATENCAO': return <Badge className="bg-yellow-500">Atenção</Badge>;
      case 'CRITICO': return <Badge className="bg-red-500">Crítico</Badge>;
      default: return <Badge variant="secondary">N/A</Badge>;
    }
  };

  const getEficienciaColor = (score: number) => {
    if (score >= 70) return '#22c55e';
    if (score >= 40) return '#eab308';
    return '#ef4444';
  };

  // Dados para gráfico de eficiência por contrato
  const eficienciaChartData = eficienciaData?.contratos?.map(contrato => ({
    name: contrato.nomeTerminal?.split(' ').slice(-2).join(' ') || 'N/A',
    fullName: contrato.nomeTerminal,
    eficiencia: contrato.eficiencia?.eficienciaGlobal || 0,
    giro: contrato.eficiencia?.taxaGiro || 0,
    tetoAtingido: contrato.eficiencia?.atingiuTeto ? 100 : (contrato.eficiencia?.percentualTetoAtingido || 0),
    idadeEstoque: contrato.eficiencia?.idadeMediaEstoque || 0,
    status: contrato.eficiencia?.statusSaude || 'N/A',
    modelo: contrato.modeloComercial,
  })) || [];

  // Dados para gráfico de pizza de status
  const statusDistribution = [
    { name: 'Saudável', value: eficienciaData?.contratos?.filter(c => c.eficiencia?.statusSaude === 'SAUDAVEL').length || 0, fill: '#22c55e' },
    { name: 'Atenção', value: eficienciaData?.contratos?.filter(c => c.eficiencia?.statusSaude === 'ATENCAO').length || 0, fill: '#eab308' },
    { name: 'Crítico', value: eficienciaData?.contratos?.filter(c => c.eficiencia?.statusSaude === 'CRITICO').length || 0, fill: '#ef4444' },
  ].filter(d => d.value > 0);

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <Skeleton className="h-8 w-64" />
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map(i => (
              <Skeleton key={i} className="h-32" />
            ))}
          </div>
          <Skeleton className="h-96" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold">Análise de Eficiência</h1>
          <p className="text-muted-foreground">
            Métricas inteligentes de giro, utilização e idade do estoque
          </p>
        </div>

        {/* Cards de Resumo */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Gauge className="h-4 w-4 text-blue-500" />
                Eficiência Média
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold" style={{ color: getEficienciaColor(eficienciaData?.resumo?.eficienciaMedia || 0) }}>
                {eficienciaData?.resumo?.eficienciaMedia || 0}%
              </div>
              <Progress 
                value={eficienciaData?.resumo?.eficienciaMedia || 0} 
                className="mt-2 h-2"
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Target className="h-4 w-4 text-orange-500" />
                Superdimensionados
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-orange-500">
                {eficienciaData?.resumo?.totalSuperdimensionados || 0}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Contratos que nunca atingiram o teto
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Clock className="h-4 w-4 text-red-500" />
                Estoque Envelhecido
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-red-500">
                {eficienciaData?.resumo?.totalEstoqueEnvelhecido || 0}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Produto parado há mais de 30 dias
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <RotateCcw className="h-4 w-4 text-yellow-500" />
                Baixo Giro
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-yellow-500">
                {eficienciaData?.resumo?.totalBaixoGiro || 0}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Menos de 2 ciclos por mês
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Gráfico de Eficiência por Contrato */}
        <Card>
          <CardHeader>
            <CardTitle>Score de Eficiência por Contrato</CardTitle>
            <CardDescription>
              Pontuação baseada em: Giro (40pts) + Atingimento do Teto (30pts) + Rotatividade do Estoque (30pts)
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={eficienciaChartData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" domain={[0, 100]} />
                  <YAxis dataKey="name" type="category" width={120} />
                  <Tooltip 
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload;
                        return (
                          <div className="bg-background border rounded-lg p-3 shadow-lg">
                            <p className="font-semibold">{data.fullName}</p>
                            <p className="text-sm text-muted-foreground mb-2">
                              {data.modelo === 'TAKE_OR_PAY' ? '🧱 Take-or-Pay' : '🔁 Movimentação'}
                            </p>
                            <div className="space-y-1 text-sm">
                              <p>Eficiência: <span className="font-bold" style={{ color: getEficienciaColor(data.eficiencia) }}>{data.eficiencia}%</span></p>
                              <p>Taxa de Giro: <span className="font-bold">{data.giro} ciclos/mês</span></p>
                              <p>Teto Atingido: <span className="font-bold">{Math.round(data.tetoAtingido)}%</span></p>
                              <p>Idade Média: <span className="font-bold">{data.idadeEstoque} dias</span></p>
                            </div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Bar 
                    dataKey="eficiencia" 
                    name="Eficiência"
                    radius={[0, 4, 4, 0]}
                  >
                    {eficienciaChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={getEficienciaColor(entry.eficiencia)} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Detalhes por Contrato */}
        <Card>
          <CardHeader>
            <CardTitle>Diagnóstico Detalhado por Contrato</CardTitle>
            <CardDescription>
              Análise individual com métricas de giro, teto e idade do estoque
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {eficienciaData?.contratos?.map((contrato) => (
                <div 
                  key={contrato.id} 
                  className="border rounded-lg p-4 hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-lg">
                          {contrato.modeloComercial === 'TAKE_OR_PAY' ? '🧱' : '🔁'}
                        </span>
                        <h3 className="font-semibold">{contrato.nomeTerminal}</h3>
                        {getStatusBadge(contrato.eficiencia?.statusSaude || 'N/A')}
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {contrato.portoNome} • {contrato.nomeOperador}
                      </p>
                    </div>
                    <div className="text-right">
                      <div 
                        className="text-2xl font-bold"
                        style={{ color: getEficienciaColor(contrato.eficiencia?.eficienciaGlobal || 0) }}
                      >
                        {contrato.eficiencia?.eficienciaGlobal || 0}%
                      </div>
                      <p className="text-xs text-muted-foreground">Score de Eficiência</p>
                    </div>
                  </div>

                  {/* Métricas */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-3">
                    <div className="bg-muted/30 rounded-lg p-3">
                      <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                        <RotateCcw className="h-4 w-4" />
                        Taxa de Giro
                      </div>
                      <div className="text-xl font-bold">
                        {contrato.eficiencia?.taxaGiro || 0}
                        <span className="text-sm font-normal text-muted-foreground"> ciclos/mês</span>
                      </div>
                    </div>

                    <div className="bg-muted/30 rounded-lg p-3">
                      <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                        <Target className="h-4 w-4" />
                        Teto Atingido
                      </div>
                      <div className="flex items-center gap-2">
                        {contrato.eficiencia?.atingiuTeto ? (
                          <CheckCircle2 className="h-5 w-5 text-green-500" />
                        ) : (
                          <XCircle className="h-5 w-5 text-red-500" />
                        )}
                        <span className="text-xl font-bold">
                          {Math.round(contrato.eficiencia?.percentualTetoAtingido || 0)}%
                        </span>
                      </div>
                    </div>

                    <div className="bg-muted/30 rounded-lg p-3">
                      <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                        <Clock className="h-4 w-4" />
                        Idade Média
                      </div>
                      <div className="text-xl font-bold">
                        {contrato.eficiencia?.idadeMediaEstoque || 0}
                        <span className="text-sm font-normal text-muted-foreground"> dias</span>
                      </div>
                    </div>

                    <div className="bg-muted/30 rounded-lg p-3">
                      <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                        Saldo Atual
                      </div>
                      <div className="text-xl font-bold">
                        {formatNumber(contrato.eficiencia?.saldoAtual || 0)}
                        <span className="text-sm font-normal text-muted-foreground"> m³</span>
                      </div>
                    </div>
                  </div>

                  {/* Diagnósticos */}
                  {contrato.eficiencia?.diagnosticos && contrato.eficiencia.diagnosticos.length > 0 && (
                    <div className="border-t pt-3">
                      <p className="text-sm font-medium mb-2">Diagnóstico:</p>
                      <div className="flex flex-wrap gap-2">
                        {contrato.eficiencia.diagnosticos.map((diag, idx) => (
                          <Badge 
                            key={idx} 
                            variant="outline"
                            className={
                              diag.includes('Bom') || diag.includes('saudável') || diag.includes('bem dimensionada')
                                ? 'border-green-500 text-green-700'
                                : diag.includes('Superdimensionado') || diag.includes('envelhecido')
                                ? 'border-red-500 text-red-700'
                                : 'border-yellow-500 text-yellow-700'
                            }
                          >
                            {diag}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Barra de pontuação */}
                  <div className="border-t pt-3 mt-3">
                    <p className="text-sm font-medium mb-2">Composição do Score:</p>
                    <div className="flex gap-2 items-center">
                      <div className="flex-1">
                        <div className="flex justify-between text-xs mb-1">
                          <span>Giro</span>
                          <span>{contrato.eficiencia?.pontuacao?.giro || 0}/40</span>
                        </div>
                        <Progress value={(contrato.eficiencia?.pontuacao?.giro || 0) / 40 * 100} className="h-2" />
                      </div>
                      <div className="flex-1">
                        <div className="flex justify-between text-xs mb-1">
                          <span>Teto</span>
                          <span>{contrato.eficiencia?.pontuacao?.teto || 0}/30</span>
                        </div>
                        <Progress value={(contrato.eficiencia?.pontuacao?.teto || 0) / 30 * 100} className="h-2" />
                      </div>
                      <div className="flex-1">
                        <div className="flex justify-between text-xs mb-1">
                          <span>Idade</span>
                          <span>{contrato.eficiencia?.pontuacao?.idade || 0}/30</span>
                        </div>
                        <Progress value={(contrato.eficiencia?.pontuacao?.idade || 0) / 30 * 100} className="h-2" />
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Legenda explicativa */}
        <Card>
          <CardHeader>
            <CardTitle>Como Interpretar os Indicadores</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <h4 className="font-semibold flex items-center gap-2 mb-2">
                  <RotateCcw className="h-4 w-4 text-blue-500" />
                  Taxa de Giro
                </h4>
                <p className="text-sm text-muted-foreground">
                  Quantas vezes o tanque foi abastecido e escoado no mês. 
                  <strong> Quanto mais ciclos, melhor</strong> - significa que o produto está girando 
                  e não ficando parado.
                </p>
              </div>
              <div>
                <h4 className="font-semibold flex items-center gap-2 mb-2">
                  <Target className="h-4 w-4 text-orange-500" />
                  Atingimento do Teto
                </h4>
                <p className="text-sm text-muted-foreground">
                  Se o tanque atingiu a capacidade contratada pelo menos uma vez no mês. 
                  <strong> Se nunca atingiu, está superdimensionado</strong> - você está pagando 
                  por capacidade que não usa.
                </p>
              </div>
              <div>
                <h4 className="font-semibold flex items-center gap-2 mb-2">
                  <Clock className="h-4 w-4 text-red-500" />
                  Idade do Estoque
                </h4>
                <p className="text-sm text-muted-foreground">
                  Dias médios que o produto fica no tanque. 
                  <strong> Mais de 30 dias é crítico</strong> - indica ineficiência operacional 
                  e capital parado.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
