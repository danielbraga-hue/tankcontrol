import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { trpc } from "@/lib/trpc";
import { useState, useMemo } from "react";
import { toast } from "sonner";
import { 
  Fuel, 
  Plus, 
  ArrowDownToLine, 
  ArrowUpFromLine,
  Ship,
  Calendar,
  History,
  Package
} from "lucide-react";
import TankGauge from "@/components/TankGauge";

export default function RegistroSaldo() {
  const { data: contratos, isLoading: loadingContratos } = trpc.contratos.listComDetalhes.useQuery();
  const { data: terminais } = trpc.terminais.list.useQuery();
  
  const utils = trpc.useUtils();
  
  const createUso = trpc.usoTancagem.create.useMutation({
    onSuccess: () => {
      utils.usoTancagem.registros.invalidate();
      utils.usoTancagem.saldoAtual.invalidate();
      utils.usoTancagem.saldoPorProduto.invalidate();
      utils.dashboard.capacidade.invalidate();
    },
  });
  
  // Estado do formulário
  const [terminalId, setTerminalId] = useState<string>('');
  const [contratoId, setContratoId] = useState<string>('');
  const [produtoId, setProdutoId] = useState<string>('');
  const [dataRegistro, setDataRegistro] = useState(new Date().toISOString().split('T')[0]);
  const [volumeMovimentado, setVolumeMovimentado] = useState('');
  const [operacao, setOperacao] = useState<'ENTRADA' | 'SAIDA'>('ENTRADA');
  const [navio, setNavio] = useState('');
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Filtrar contratos pelo terminal selecionado
  const contratosFiltrados = useMemo(() => {
    if (!contratos) return [];
    return contratos.filter(c => !terminalId || c.terminalId === parseInt(terminalId));
  }, [contratos, terminalId]);
  
  // Contrato selecionado
  const contratoSelecionado = useMemo(() => {
    return contratos?.find(c => c.id === parseInt(contratoId));
  }, [contratos, contratoId]);
  
  // Produtos do contrato selecionado
  const produtosContrato = useMemo(() => {
    return contratoSelecionado?.produtos || [];
  }, [contratoSelecionado]);
  
  // Produto selecionado
  const produtoSelecionado = useMemo(() => {
    return produtosContrato.find(p => p.id === parseInt(produtoId));
  }, [produtosContrato, produtoId]);
  
  // Query para saldo por produto
  const { data: saldoPorProduto } = trpc.usoTancagem.saldoPorProduto.useQuery(
    { contratoId: parseInt(contratoId), produtoId: parseInt(produtoId) },
    { enabled: !!contratoId && !!produtoId }
  );
  
  // Query para histórico de registros
  const { data: registros } = trpc.usoTancagem.registros.useQuery(
    { contratoId: parseInt(contratoId) },
    { enabled: !!contratoId }
  );
  
  const resetForm = () => {
    setVolumeMovimentado('');
    setNavio('');
    setDataRegistro(new Date().toISOString().split('T')[0]);
  };
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!contratoId || !produtoId || !dataRegistro || !volumeMovimentado) {
      toast.error('Preencha todos os campos obrigatórios');
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      await createUso.mutateAsync({
        contratoId: parseInt(contratoId),
        produtoId: parseInt(produtoId),
        dataRegistro,
        volumeMovimentadoM3: parseFloat(volumeMovimentado),
        operacao,
        navio: navio || undefined,
      });
      
      toast.success(`${operacao === 'ENTRADA' ? 'Entrada' : 'Saída'} registrada com sucesso!`);
      resetForm();
      
    } catch (error) {
      console.error('Erro ao registrar movimentação:', error);
      toast.error('Erro ao registrar movimentação. Tente novamente.');
    } finally {
      setIsSubmitting(false);
    }
  };
  
  const formatNumber = (value: number) => {
    return new Intl.NumberFormat('pt-BR').format(value);
  };
  
  const formatDate = (date: Date | string) => {
    return new Date(date).toLocaleDateString('pt-BR');
  };
  
  // Calcular capacidade do produto selecionado
  const getCapacidadeProduto = () => {
    if (!produtoSelecionado) return 0;
    return parseFloat(String(produtoSelecionado.capacidadeContratadaM3 || produtoSelecionado.capacidadeMaxOperacionalM3 || 0));
  };
  
  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Fuel className="h-6 w-6" />
            Registro de Saldo em Tanque
          </h1>
          <p className="text-muted-foreground">
            Registre entradas e saídas de produto para acompanhar o saldo em cada contrato
          </p>
        </div>
        
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Formulário de Registro */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Plus className="h-5 w-5" />
                Nova Movimentação
              </CardTitle>
              <CardDescription>Registre uma entrada ou saída de produto</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Linha 1: Terminal e Contrato */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Terminal *</Label>
                    <Select 
                      value={terminalId} 
                      onValueChange={(v) => {
                        setTerminalId(v);
                        setContratoId('');
                        setProdutoId('');
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione o terminal" />
                      </SelectTrigger>
                      <SelectContent>
                        {terminais?.map((terminal) => (
                          <SelectItem key={terminal.id} value={String(terminal.id)}>
                            {terminal.nomeTerminal} - {terminal.portoNome} ({terminal.portoUf})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="space-y-2">
                    <Label>Contrato *</Label>
                    <Select 
                      value={contratoId} 
                      onValueChange={(v) => {
                        setContratoId(v);
                        setProdutoId('');
                      }}
                      disabled={!terminalId}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder={terminalId ? "Selecione o contrato" : "Selecione o terminal primeiro"} />
                      </SelectTrigger>
                      <SelectContent>
                        {contratosFiltrados?.map((contrato) => (
                          <SelectItem key={contrato.id} value={String(contrato.id)}>
                            <div className="flex items-center gap-2">
                              <span>{contrato.modeloComercial === 'TAKE_OR_PAY' ? '🧱' : '🔁'}</span>
                              <span>{contrato.numeroContrato || `Contrato #${contrato.id}`}</span>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                
                {/* Linha 2: Produto */}
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <Package className="h-4 w-4" />
                    Produto *
                  </Label>
                  <Select 
                    value={produtoId} 
                    onValueChange={setProdutoId}
                    disabled={!contratoId || produtosContrato.length === 0}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder={
                        !contratoId 
                          ? "Selecione o contrato primeiro" 
                          : produtosContrato.length === 0 
                            ? "Nenhum produto cadastrado" 
                            : "Selecione o produto"
                      } />
                    </SelectTrigger>
                    <SelectContent>
                      {produtosContrato.map((produto) => (
                        <SelectItem key={produto.id} value={String(produto.id)}>
                          <div className="flex items-center gap-2">
                            <span>{produto.produto}</span>
                            {produto.capacidadeContratadaM3 && (
                              <span className="text-muted-foreground">
                                ({formatNumber(parseFloat(String(produto.capacidadeContratadaM3)))} m³)
                              </span>
                            )}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                {/* Linha 3: Operação e Data */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Tipo de Operação *</Label>
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        variant={operacao === 'ENTRADA' ? 'default' : 'outline'}
                        className="flex-1 gap-2"
                        onClick={() => setOperacao('ENTRADA')}
                      >
                        <ArrowDownToLine className="h-4 w-4" />
                        Entrada
                      </Button>
                      <Button
                        type="button"
                        variant={operacao === 'SAIDA' ? 'default' : 'outline'}
                        className="flex-1 gap-2"
                        onClick={() => setOperacao('SAIDA')}
                      >
                        <ArrowUpFromLine className="h-4 w-4" />
                        Saída
                      </Button>
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="dataRegistro" className="flex items-center gap-2">
                      <Calendar className="h-4 w-4" />
                      Data *
                    </Label>
                    <Input
                      id="dataRegistro"
                      type="date"
                      value={dataRegistro}
                      onChange={(e) => setDataRegistro(e.target.value)}
                    />
                  </div>
                </div>
                
                {/* Linha 4: Volume e Navio */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="volume">Volume (m³) *</Label>
                    <Input
                      id="volume"
                      type="number"
                      placeholder="Ex: 5000"
                      value={volumeMovimentado}
                      onChange={(e) => setVolumeMovimentado(e.target.value)}
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="navio" className="flex items-center gap-2">
                      <Ship className="h-4 w-4" />
                      Navio (opcional)
                    </Label>
                    <Input
                      id="navio"
                      placeholder="Ex: MT Petrobras 67"
                      value={navio}
                      onChange={(e) => setNavio(e.target.value)}
                    />
                  </div>
                </div>
                
                <Button type="submit" className="w-full gap-2" disabled={isSubmitting || !produtoId}>
                  <Plus className="h-5 w-5" />
                  {isSubmitting ? 'Registrando...' : 'Registrar Movimentação'}
                </Button>
              </form>
            </CardContent>
          </Card>
          
          {/* Saldo Atual */}
          <Card>
            <CardHeader>
              <CardTitle>Saldo Atual</CardTitle>
              <CardDescription>
                {produtoSelecionado 
                  ? `${produtoSelecionado.produto}`
                  : contratoSelecionado
                    ? 'Selecione um produto'
                    : 'Selecione um contrato'}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col items-center justify-center min-h-[250px]">
              {!contratoId || !produtoId ? (
                <p className="text-muted-foreground text-center">
                  {!contratoId 
                    ? 'Selecione um contrato para ver o saldo' 
                    : 'Selecione um produto para ver o saldo'}
                </p>
              ) : (
                <div className="text-center space-y-4">
                  <TankGauge
                    label="Saldo"
                    value={saldoPorProduto?.saldo || 0}
                    maxValue={getCapacidadeProduto() || 100}
                    showPercentage={true}
                    colorScheme="utilization"
                    size="lg"
                  />
                  <div className="space-y-1">
                    <p className="text-2xl font-bold">
                      {formatNumber(saldoPorProduto?.saldo || 0)} m³
                    </p>
                    <p className="text-sm text-muted-foreground">
                      de {formatNumber(getCapacidadeProduto())} m³
                    </p>
                  </div>
                  <div className="flex justify-center gap-4 text-sm">
                    <div className="text-center">
                      <p className="text-green-600 font-medium">
                        +{formatNumber(saldoPorProduto?.totalEntradas || 0)}
                      </p>
                      <p className="text-muted-foreground">Entradas</p>
                    </div>
                    <div className="text-center">
                      <p className="text-red-600 font-medium">
                        -{formatNumber(saldoPorProduto?.totalSaidas || 0)}
                      </p>
                      <p className="text-muted-foreground">Saídas</p>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
        
        {/* Histórico de Movimentações */}
        {contratoId && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <History className="h-5 w-5" />
                Histórico de Movimentações
              </CardTitle>
              <CardDescription>
                Últimas movimentações registradas para este contrato
                {contratoSelecionado?.numeroContrato && ` (${contratoSelecionado.numeroContrato})`}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {!registros || registros.length === 0 ? (
                <p className="text-muted-foreground text-center py-8">
                  Nenhuma movimentação registrada ainda
                </p>
              ) : (
                <div className="space-y-3">
                  {registros.slice(0, 10).map((registro) => (
                    <div 
                      key={registro.id} 
                      className="flex items-center justify-between p-3 rounded-lg border bg-card"
                    >
                      <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-full ${
                          registro.operacao === 'ENTRADA' 
                            ? 'bg-green-100 text-green-600' 
                            : 'bg-red-100 text-red-600'
                        }`}>
                          {registro.operacao === 'ENTRADA' 
                            ? <ArrowDownToLine className="h-4 w-4" />
                            : <ArrowUpFromLine className="h-4 w-4" />
                          }
                        </div>
                        <div>
                          <p className="font-medium">
                            {registro.operacao === 'ENTRADA' ? '+' : '-'}
                            {formatNumber(parseFloat(String(registro.volumeMovimentadoM3)))} m³
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {formatDate(registro.dataRegistro)}
                            {registro.navio && ` • ${registro.navio}`}
                          </p>
                        </div>
                      </div>
                      <Badge variant={registro.operacao === 'ENTRADA' ? 'default' : 'secondary'}>
                        {registro.operacao === 'ENTRADA' ? 'Entrada' : 'Saída'}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
}
