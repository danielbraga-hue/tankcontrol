import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { trpc } from "@/lib/trpc";
import { 
  AlertTriangle, 
  Clock, 
  TrendingDown, 
  AlertCircle,
  CheckCircle2,
  Bell,
  BellOff
} from "lucide-react";
import { toast } from "sonner";

type Alerta = {
  id: number;
  contratoId: number;
  tipoAlerta: string;
  severidade: string;
  titulo: string;
  descricao: string;
  valorImpacto: string | null;
  lido: number;
  createdAt: Date;
  nomeTerminal: string;
  nomeOperador: string;
  portoNome: string;
  modeloComercial: string;
};

function getAlertIcon(tipoAlerta: string) {
  switch (tipoAlerta) {
    case 'SUBUTILIZACAO':
      return <TrendingDown className="h-5 w-5" />;
    case 'RISCO_GARGALO':
      return <AlertTriangle className="h-5 w-5" />;
    case 'VENCIMENTO_PROXIMO':
      return <Clock className="h-5 w-5" />;
    case 'CUSTO_ELEVADO':
      return <AlertCircle className="h-5 w-5" />;
    default:
      return <AlertTriangle className="h-5 w-5" />;
  }
}

function getAlertTypeLabel(tipoAlerta: string) {
  switch (tipoAlerta) {
    case 'SUBUTILIZACAO':
      return 'Subutilização';
    case 'RISCO_GARGALO':
      return 'Risco de Gargalo';
    case 'VENCIMENTO_PROXIMO':
      return 'Vencimento Próximo';
    case 'CUSTO_ELEVADO':
      return 'Custo Elevado';
    default:
      return tipoAlerta;
  }
}

function getSeverityColor(severidade: string) {
  switch (severidade) {
    case 'CRITICA':
      return 'bg-red-500/15 text-red-600 border-red-500/30';
    case 'ALTA':
      return 'bg-orange-500/15 text-orange-600 border-orange-500/30';
    case 'MEDIA':
      return 'bg-yellow-500/15 text-yellow-600 border-yellow-500/30';
    case 'BAIXA':
      return 'bg-blue-500/15 text-blue-600 border-blue-500/30';
    default:
      return 'bg-gray-500/15 text-gray-600 border-gray-500/30';
  }
}

export default function Alertas() {
  const { data: alertas, isLoading, refetch } = trpc.alertas.list.useQuery();
  const marcarLido = trpc.alertas.marcarLido.useMutation({
    onSuccess: () => {
      refetch();
      toast.success('Alerta marcado como lido');
    },
    onError: () => {
      toast.error('Erro ao marcar alerta como lido');
    }
  });

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(date));
  };

  const alertasNaoLidos = alertas?.filter(a => a.lido === 0) || [];
  const alertasLidos = alertas?.filter(a => a.lido === 1) || [];

  const alertasCriticos = alertasNaoLidos.filter(a => a.severidade === 'CRITICA' || a.severidade === 'ALTA');
  const alertasAtencao = alertasNaoLidos.filter(a => a.severidade === 'MEDIA' || a.severidade === 'BAIXA');

  const handleMarcarLido = (id: number) => {
    marcarLido.mutate({ id });
  };

  const AlertCard = ({ alerta, showMarkAsRead = true }: { alerta: Alerta; showMarkAsRead?: boolean }) => (
    <Card className={`transition-all ${alerta.lido === 0 ? 'border-l-4' : 'opacity-70'} ${
      alerta.severidade === 'CRITICA' ? 'border-l-red-500' :
      alerta.severidade === 'ALTA' ? 'border-l-orange-500' :
      alerta.severidade === 'MEDIA' ? 'border-l-yellow-500' :
      'border-l-blue-500'
    }`}>
      <CardContent className="pt-4">
        <div className="flex items-start gap-4">
          {/* Icon */}
          <div className={`p-2 rounded-full shrink-0 ${getSeverityColor(alerta.severidade)}`}>
            {getAlertIcon(alerta.tipoAlerta)}
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2 mb-2">
              <div>
                <h3 className="font-semibold text-base">{alerta.titulo}</h3>
                <div className="flex items-center gap-2 mt-1 text-sm text-muted-foreground">
                  <span>{alerta.modeloComercial === 'TAKE_OR_PAY' ? '🧱' : '🔁'}</span>
                  <span>{alerta.nomeTerminal}</span>
                  <span>•</span>
                  <span>{alerta.portoNome}</span>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Badge variant="outline" className={getSeverityColor(alerta.severidade)}>
                  {alerta.severidade}
                </Badge>
                <Badge variant="secondary">
                  {getAlertTypeLabel(alerta.tipoAlerta)}
                </Badge>
              </div>
            </div>

            <p className="text-sm text-muted-foreground mb-3">
              {alerta.descricao}
            </p>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4 text-sm">
                {alerta.valorImpacto && (
                  <div className="flex items-center gap-1 text-destructive font-medium">
                    <TrendingDown className="h-4 w-4" />
                    Impacto: {formatCurrency(parseFloat(alerta.valorImpacto))}
                  </div>
                )}
                <div className="text-muted-foreground">
                  {formatDate(alerta.createdAt)}
                </div>
              </div>

              {showMarkAsRead && alerta.lido === 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleMarcarLido(alerta.id)}
                  disabled={marcarLido.isPending}
                >
                  <CheckCircle2 className="h-4 w-4 mr-1" />
                  Marcar como lido
                </Button>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Alertas</h1>
            <p className="text-muted-foreground">
              Sistema de alertas inteligentes para gestão proativa de contratos
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="destructive" className="h-8 px-3">
              <Bell className="h-4 w-4 mr-1" />
              {alertasNaoLidos.length} não lidos
            </Badge>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid gap-4 md:grid-cols-4">
          {isLoading ? (
            [1, 2, 3, 4].map(i => <Skeleton key={i} className="h-24" />)
          ) : (
            <>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-destructive flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4" />
                    Críticos / Altos
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{alertasCriticos.length}</div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-yellow-600 flex items-center gap-2">
                    <AlertCircle className="h-4 w-4" />
                    Atenção
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{alertasAtencao.length}</div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium flex items-center gap-2">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    Vencimentos
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {alertasNaoLidos.filter(a => a.tipoAlerta === 'VENCIMENTO_PROXIMO').length}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium flex items-center gap-2">
                    <TrendingDown className="h-4 w-4 text-muted-foreground" />
                    Subutilização
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {alertasNaoLidos.filter(a => a.tipoAlerta === 'SUBUTILIZACAO').length}
                  </div>
                </CardContent>
              </Card>
            </>
          )}
        </div>

        {/* Alerts List */}
        <Tabs defaultValue="naoLidos" className="space-y-4">
          <TabsList>
            <TabsTrigger value="naoLidos" className="gap-2">
              <Bell className="h-4 w-4" />
              Não Lidos ({alertasNaoLidos.length})
            </TabsTrigger>
            <TabsTrigger value="lidos" className="gap-2">
              <BellOff className="h-4 w-4" />
              Lidos ({alertasLidos.length})
            </TabsTrigger>
            <TabsTrigger value="todos" className="gap-2">
              Todos ({alertas?.length || 0})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="naoLidos" className="space-y-4">
            {isLoading ? (
              [1, 2, 3].map(i => <Skeleton key={i} className="h-40" />)
            ) : alertasNaoLidos.length > 0 ? (
              <>
                {/* Critical Alerts */}
                {alertasCriticos.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="text-sm font-semibold text-destructive flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4" />
                      Alertas Críticos e Altos
                    </h3>
                    {alertasCriticos.map(alerta => (
                      <AlertCard key={alerta.id} alerta={alerta} />
                    ))}
                  </div>
                )}

                {/* Attention Alerts */}
                {alertasAtencao.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="text-sm font-semibold text-yellow-600 flex items-center gap-2">
                      <AlertCircle className="h-4 w-4" />
                      Alertas de Atenção
                    </h3>
                    {alertasAtencao.map(alerta => (
                      <AlertCard key={alerta.id} alerta={alerta} />
                    ))}
                  </div>
                )}
              </>
            ) : (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <div className="p-4 bg-green-500/10 rounded-full mb-4">
                    <CheckCircle2 className="h-8 w-8 text-green-600" />
                  </div>
                  <h3 className="text-lg font-semibold mb-1">Nenhum alerta pendente</h3>
                  <p className="text-sm text-muted-foreground text-center max-w-md">
                    Todos os contratos estão operando dentro dos parâmetros esperados. 
                    Continue monitorando para manter a saúde operacional.
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="lidos" className="space-y-4">
            {isLoading ? (
              [1, 2, 3].map(i => <Skeleton key={i} className="h-40" />)
            ) : alertasLidos.length > 0 ? (
              alertasLidos.map(alerta => (
                <AlertCard key={alerta.id} alerta={alerta} showMarkAsRead={false} />
              ))
            ) : (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <div className="p-4 bg-muted rounded-full mb-4">
                    <BellOff className="h-8 w-8 text-muted-foreground" />
                  </div>
                  <h3 className="text-lg font-semibold mb-1">Nenhum alerta lido</h3>
                  <p className="text-sm text-muted-foreground">
                    Os alertas marcados como lidos aparecerão aqui.
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="todos" className="space-y-4">
            {isLoading ? (
              [1, 2, 3].map(i => <Skeleton key={i} className="h-40" />)
            ) : alertas && alertas.length > 0 ? (
              alertas.map(alerta => (
                <AlertCard key={alerta.id} alerta={alerta} />
              ))
            ) : (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <div className="p-4 bg-muted rounded-full mb-4">
                    <Bell className="h-8 w-8 text-muted-foreground" />
                  </div>
                  <h3 className="text-lg font-semibold mb-1">Nenhum alerta registrado</h3>
                  <p className="text-sm text-muted-foreground">
                    Os alertas do sistema aparecerão aqui quando forem gerados.
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>

        {/* Alert Types Legend */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Tipos de Alertas</CardTitle>
            <CardDescription>Entenda os diferentes tipos de alertas do sistema</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="flex items-start gap-3 p-3 rounded-lg border">
                <div className="p-2 bg-red-500/15 rounded-full text-red-600">
                  <TrendingDown className="h-4 w-4" />
                </div>
                <div>
                  <h4 className="font-medium">Subutilização</h4>
                  <p className="text-sm text-muted-foreground">
                    Contratos Take-or-Pay operando abaixo do volume mínimo garantido, gerando custo de ociosidade.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 p-3 rounded-lg border">
                <div className="p-2 bg-orange-500/15 rounded-full text-orange-600">
                  <AlertTriangle className="h-4 w-4" />
                </div>
                <div>
                  <h4 className="font-medium">Risco de Gargalo</h4>
                  <p className="text-sm text-muted-foreground">
                    Contratos de Movimentação com taxa de ocupação de pico elevada, indicando possível limitação operacional.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 p-3 rounded-lg border">
                <div className="p-2 bg-yellow-500/15 rounded-full text-yellow-600">
                  <Clock className="h-4 w-4" />
                </div>
                <div>
                  <h4 className="font-medium">Vencimento Próximo</h4>
                  <p className="text-sm text-muted-foreground">
                    Contratos com data de vencimento nos próximos 30-60 dias, requerendo ação de renovação ou substituição.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 p-3 rounded-lg border">
                <div className="p-2 bg-blue-500/15 rounded-full text-blue-600">
                  <AlertCircle className="h-4 w-4" />
                </div>
                <div>
                  <h4 className="font-medium">Custo Elevado</h4>
                  <p className="text-sm text-muted-foreground">
                    Contratos com custo efetivo por m³ significativamente acima das cotações de mercado disponíveis.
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
