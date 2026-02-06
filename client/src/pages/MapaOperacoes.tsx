import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { trpc } from "@/lib/trpc";
import { 
  MapPin, 
  Building2, 
  Clock,
  TrendingUp,
  TrendingDown,
  AlertTriangle
} from "lucide-react";
import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import SouthAmericaMap from "@/components/SouthAmericaMap";
import TankGauge from "@/components/TankGauge";

// Coordenadas dos portos no SVG do mapa da América do Sul (x, y)
const portoCoordinates: Record<string, { x: number; y: number }> = {
  'Porto de Santos': { x: 520, y: 560 },
  'Porto de Suape': { x: 620, y: 340 },
  'Porto de Paranaguá': { x: 480, y: 590 },
  'Porto de Itaqui': { x: 600, y: 220 },
  'Porto do Rio de Janeiro': { x: 560, y: 530 },
  'Porto de Aratu': { x: 600, y: 400 },
};

type ContratoComKPIs = {
  id: number;
  terminalId: number;
  dataInicio: Date | string;
  dataFim: Date | string;
  status: string;
  modeloComercial: string;
  produto: string;
  nomeTerminal: string;
  nomeOperador: string;
  portoId: number;
  portoNome: string;
  portoUf: string;
  latitude: string;
  longitude: string;
  detalhes: unknown;
  kpis: {
    statusSaude?: string;
    utilizacaoPercentual?: number;
    custoEfetivoPorM3?: number;
    custoOciosidade?: number;
    taxaOcupacaoPico?: number;
    margemSeguranca?: number;
    riscoGargalo?: string;
    capacidadeContratada?: number;
    volumeReal?: number;
    capacidadeMax?: number;
  } | null;
  diasAteVencimento: number;
};

function getStatusColor(contrato: ContratoComKPIs): 'green' | 'yellow' | 'red' {
  if (contrato.diasAteVencimento <= 30) return 'red';
  if (contrato.diasAteVencimento <= 60) return 'yellow';
  if (contrato.kpis?.statusSaude === 'CRITICO') return 'red';
  if (contrato.kpis?.statusSaude === 'ATENCAO') return 'yellow';
  return 'green';
}

function getStatusLabel(status: 'green' | 'yellow' | 'red'): string {
  switch (status) {
    case 'green': return 'Saudável';
    case 'yellow': return 'Atenção';
    case 'red': return 'Crítico';
  }
}

export default function MapaOperacoes() {
  const { data: dashboardData, isLoading } = trpc.dashboard.mapa.useQuery();
  const [selectedPorto, setSelectedPorto] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  };

  // Agrupar contratos por porto
  const contratosPorPorto = dashboardData?.contratos?.reduce((acc, contrato) => {
    const porto = contrato.portoNome;
    if (!acc[porto]) acc[porto] = [];
    acc[porto].push(contrato as unknown as ContratoComKPIs);
    return acc;
  }, {} as Record<string, ContratoComKPIs[]>) || {};

  // Calcular status geral de cada porto
  const getPortoStatus = (contratos: ContratoComKPIs[]): 'green' | 'yellow' | 'red' => {
    const statuses = contratos.map(getStatusColor);
    if (statuses.includes('red')) return 'red';
    if (statuses.includes('yellow')) return 'yellow';
    return 'green';
  };

  // Preparar dados para o mapa
  const portosParaMapa = Object.entries(contratosPorPorto).map(([portoNome, contratos]) => {
    const coords = portoCoordinates[portoNome] || { x: 300, y: 300 };
    return {
      id: portoNome,
      nome: portoNome,
      uf: contratos[0]?.portoUf || '',
      x: coords.x,
      y: coords.y,
      status: getPortoStatus(contratos),
      takeOrPayCount: contratos.filter(c => c.modeloComercial === 'TAKE_OR_PAY').length,
      movimentacaoCount: contratos.filter(c => c.modeloComercial === 'MOVIMENTACAO').length,
    };
  });

  const selectedContratos = selectedPorto ? contratosPorPorto[selectedPorto] || [] : [];

  const handlePortoClick = (portoNome: string) => {
    setSelectedPorto(portoNome);
    setDialogOpen(true);
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Mapa de Operações</h1>
          <p className="text-muted-foreground">
            Visualização geográfica dos terminais e status dos contratos
          </p>
        </div>

        {/* Legend */}
        <Card>
          <CardContent className="pt-4">
            <div className="flex flex-wrap gap-6 justify-center">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-green-500" />
                <span className="text-sm">Saudável</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-yellow-500" />
                <span className="text-sm">Atenção</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-red-500" />
                <span className="text-sm">Crítico</span>
              </div>
              <div className="flex items-center gap-2 border-l pl-6">
                <span className="text-lg">🧱</span>
                <span className="text-sm">Take-or-Pay</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-lg">🔁</span>
                <span className="text-sm">Movimentação</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Map Container */}
        <Card className="overflow-hidden">
          <CardHeader>
            <CardTitle>Mapa do Brasil - Portos e Terminais</CardTitle>
            <CardDescription>Clique em um porto para ver detalhes dos contratos</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="w-full h-[550px]" />
            ) : (
              <div className="w-full h-[600px] rounded-lg overflow-hidden">
                <SouthAmericaMap 
                  portos={portosParaMapa} 
                  onPortoClick={handlePortoClick}
                />
              </div>
            )}
          </CardContent>
        </Card>

        {/* Summary Cards */}
        <div className="grid gap-4 md:grid-cols-3">
          {Object.entries(contratosPorPorto).map(([portoNome, contratos]) => {
            const status = getPortoStatus(contratos);
            const takeOrPayCount = contratos.filter(c => c.modeloComercial === 'TAKE_OR_PAY').length;
            const movimentacaoCount = contratos.filter(c => c.modeloComercial === 'MOVIMENTACAO').length;
            const uf = contratos[0]?.portoUf || '';
            
            return (
              <Card 
                key={portoNome} 
                className="cursor-pointer hover:border-primary/50 transition-colors"
                onClick={() => handlePortoClick(portoNome)}
              >
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base">{portoNome}</CardTitle>
                    <Badge variant={
                      status === 'green' ? 'default' :
                      status === 'yellow' ? 'secondary' : 'destructive'
                    } className={
                      status === 'green' ? 'bg-green-500 hover:bg-green-600' :
                      status === 'yellow' ? 'bg-yellow-500 hover:bg-yellow-600 text-black' : ''
                    }>
                      {getStatusLabel(status)}
                    </Badge>
                  </div>
                  <CardDescription>{uf}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-4 text-sm">
                    <div className="flex items-center gap-1.5">
                      <span>🧱</span>
                      <span className="font-medium">{takeOrPayCount}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span>🔁</span>
                      <span className="font-medium">{movimentacaoCount}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-muted-foreground">
                      <Building2 className="h-4 w-4" />
                      <span>{contratos.length} contratos</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Detail Dialog */}
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="max-w-3xl max-h-[85vh]">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <MapPin className="h-5 w-5 text-primary" />
                {selectedPorto}
              </DialogTitle>
              <DialogDescription>
                Detalhes dos contratos e indicadores de capacidade
              </DialogDescription>
            </DialogHeader>
            <ScrollArea className="max-h-[70vh] pr-4">
              <div className="space-y-6">
                {/* Tank Gauges Summary */}
                {selectedContratos.length > 0 && (
                  <div className="p-4 rounded-lg border bg-muted/30">
                    <h3 className="text-sm font-semibold mb-4 text-center">Indicadores de Capacidade</h3>
                    <div className="flex flex-wrap justify-center gap-6">
                      {selectedContratos.map((contrato) => {
                        if (contrato.modeloComercial === 'TAKE_OR_PAY') {
                          return (
                            <TankGauge
                              key={contrato.id}
                              label={contrato.nomeTerminal.split(' ').slice(-2).join(' ')}
                              value={contrato.kpis?.utilizacaoPercentual || 0}
                              maxValue={100}
                              showPercentage={true}
                              colorScheme="utilization"
                              subtitle="🧱 Utilização"
                              size="sm"
                            />
                          );
                        } else {
                          return (
                            <TankGauge
                              key={contrato.id}
                              label={contrato.nomeTerminal.split(' ').slice(-2).join(' ')}
                              value={contrato.kpis?.taxaOcupacaoPico || 0}
                              maxValue={100}
                              showPercentage={true}
                              colorScheme="risk"
                              subtitle="🔁 Ocupação Pico"
                              size="sm"
                            />
                          );
                        }
                      })}
                    </div>
                  </div>
                )}

                {/* Contract Details */}
                {selectedContratos.map((contrato) => {
                  const status = getStatusColor(contrato);
                  
                  return (
                    <div key={contrato.id} className="p-4 rounded-lg border bg-card">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <span className="text-xl">
                            {contrato.modeloComercial === 'TAKE_OR_PAY' ? '🧱' : '🔁'}
                          </span>
                          <div>
                            <h4 className="font-semibold">{contrato.nomeTerminal}</h4>
                            <p className="text-sm text-muted-foreground">{contrato.nomeOperador}</p>
                          </div>
                        </div>
                        <Badge variant={
                          status === 'green' ? 'default' :
                          status === 'yellow' ? 'secondary' : 'destructive'
                        } className={
                          status === 'green' ? 'bg-green-500' :
                          status === 'yellow' ? 'bg-yellow-500 text-black' : ''
                        }>
                          {getStatusLabel(status)}
                        </Badge>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <span className="text-muted-foreground">Produto:</span>
                          <span className="ml-2 font-medium">{contrato.produto}</span>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Status:</span>
                          <span className="ml-2 font-medium">{contrato.status.replace('_', ' ')}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Clock className="h-4 w-4 text-muted-foreground" />
                          <span className="text-muted-foreground">Vencimento:</span>
                          <span className={`ml-1 font-medium ${
                            contrato.diasAteVencimento <= 30 ? 'text-destructive' :
                            contrato.diasAteVencimento <= 60 ? 'text-yellow-600' : ''
                          }`}>
                            {contrato.diasAteVencimento} dias
                          </span>
                        </div>
                      </div>
                      
                      <Separator className="my-3" />
                      
                      {/* KPIs */}
                      {contrato.kpis && (
                        <div className="grid grid-cols-2 gap-3 text-sm">
                          {contrato.modeloComercial === 'TAKE_OR_PAY' ? (
                            <>
                              <div className="flex items-center gap-2">
                                <TrendingUp className="h-4 w-4 text-muted-foreground" />
                                <span className="text-muted-foreground">Utilização:</span>
                                <span className="font-medium">{contrato.kpis.utilizacaoPercentual?.toFixed(1)}%</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <TrendingDown className="h-4 w-4 text-muted-foreground" />
                                <span className="text-muted-foreground">Custo/m³:</span>
                                <span className="font-medium">{formatCurrency(contrato.kpis.custoEfetivoPorM3 || 0)}</span>
                              </div>
                              {contrato.kpis.custoOciosidade && contrato.kpis.custoOciosidade > 0 && (
                                <div className="col-span-2 flex items-center gap-2 text-destructive">
                                  <AlertTriangle className="h-4 w-4" />
                                  <span>Custo de ociosidade:</span>
                                  <span className="font-medium">{formatCurrency(contrato.kpis.custoOciosidade)}/mês</span>
                                </div>
                              )}
                            </>
                          ) : (
                            <>
                              <div className="flex items-center gap-2">
                                <TrendingUp className="h-4 w-4 text-muted-foreground" />
                                <span className="text-muted-foreground">Ocupação Pico:</span>
                                <span className="font-medium">{contrato.kpis.taxaOcupacaoPico?.toFixed(1)}%</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <TrendingDown className="h-4 w-4 text-muted-foreground" />
                                <span className="text-muted-foreground">Margem:</span>
                                <span className="font-medium">{contrato.kpis.margemSeguranca?.toFixed(1)}%</span>
                              </div>
                              {contrato.kpis.riscoGargalo && contrato.kpis.riscoGargalo !== 'BAIXO' && (
                                <div className="col-span-2 flex items-center gap-2 text-yellow-600">
                                  <AlertTriangle className="h-4 w-4" />
                                  <span>Risco de gargalo:</span>
                                  <span className="font-medium">{contrato.kpis.riscoGargalo}</span>
                                </div>
                              )}
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </ScrollArea>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
