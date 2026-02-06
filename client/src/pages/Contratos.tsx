import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { trpc } from "@/lib/trpc";
import { useState, useMemo } from "react";
import { 
  FileText, 
  Building2, 
  Calendar,
  Package,
  Search,
  Filter,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Pencil,
  Trash2,
  X,
  Check
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export default function Contratos() {
  const utils = trpc.useUtils();
  const { data: contratos, isLoading } = trpc.contratos.listComDetalhes.useQuery();
  const { data: terminais } = trpc.terminais.list.useQuery();
  
  // Filtros
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("todos");
  const [modeloFilter, setModeloFilter] = useState<string>("todos");
  
  // Estado de expansão dos contratos
  const [expandedContratos, setExpandedContratos] = useState<Set<number>>(new Set());
  
  // Estado para exclusão
  const [deleteContratoId, setDeleteContratoId] = useState<number | null>(null);
  
  // Estado para edição
  const [editingContrato, setEditingContrato] = useState<any | null>(null);
  const [editForm, setEditForm] = useState({
    terminalId: "",
    dataInicio: "",
    dataFim: "",
    status: "",
    // Take-or-Pay
    capacidadeContratadaM3: "",
    volumeMinimoGarantidoM3Mes: "",
    custoFixoMensal: "",
    custoVariavelPorM3: "",
    // Movimentação
    tipoCobranca: "",
    valorCobranca: "",
    capacidadeMaxOperacionalM3: "",
    limiteMensalM3: "",
  });
  
  const deleteContrato = trpc.contratos.delete.useMutation({
    onSuccess: () => {
      toast.success("Contrato excluído com sucesso!");
      utils.contratos.listComDetalhes.invalidate();
      setDeleteContratoId(null);
    },
    onError: (error) => {
      toast.error("Erro ao excluir contrato: " + error.message);
    },
  });
  
  const updateContrato = trpc.contratos.update.useMutation({
    onSuccess: () => {
      toast.success("Contrato atualizado com sucesso!");
      utils.contratos.listComDetalhes.invalidate();
    },
    onError: (error) => {
      toast.error("Erro ao atualizar contrato: " + error.message);
    },
  });
  
  const updateTakeOrPayDetalhes = trpc.contratos.updateTakeOrPayDetalhes.useMutation({
    onSuccess: () => {
      setEditingContrato(null);
    },
    onError: (error) => {
      toast.error("Erro ao atualizar detalhes: " + error.message);
    },
  });
  
  const updateMovimentacaoDetalhes = trpc.contratos.updateMovimentacaoDetalhes.useMutation({
    onSuccess: () => {
      setEditingContrato(null);
    },
    onError: (error) => {
      toast.error("Erro ao atualizar detalhes: " + error.message);
    },
  });
  
  const toggleExpanded = (id: number) => {
    const newExpanded = new Set(expandedContratos);
    if (newExpanded.has(id)) {
      newExpanded.delete(id);
    } else {
      newExpanded.add(id);
    }
    setExpandedContratos(newExpanded);
  };
  
  const handleEditClick = (contrato: any) => {
    setEditingContrato(contrato);
    setEditForm({
      terminalId: contrato.terminalId?.toString() || "",
      dataInicio: contrato.dataInicio ? new Date(contrato.dataInicio).toISOString().split('T')[0] : "",
      dataFim: contrato.dataFim ? new Date(contrato.dataFim).toISOString().split('T')[0] : "",
      status: contrato.status || "ATIVO",
      // Take-or-Pay
      capacidadeContratadaM3: contrato.takeOrPayDetalhes?.capacidadeContratadaM3?.toString() || "",
      volumeMinimoGarantidoM3Mes: contrato.takeOrPayDetalhes?.volumeMinimoGarantidoM3Mes?.toString() || "",
      custoFixoMensal: contrato.takeOrPayDetalhes?.custoFixoMensal?.toString() || "",
      custoVariavelPorM3: contrato.takeOrPayDetalhes?.custoVariavelPorM3?.toString() || "",
      // Movimentação
      tipoCobranca: contrato.movimentacaoDetalhes?.tipoCobranca || "R$/m3_movimentado",
      valorCobranca: contrato.movimentacaoDetalhes?.valorCobranca?.toString() || "",
      capacidadeMaxOperacionalM3: contrato.movimentacaoDetalhes?.capacidadeMaxOperacionalM3?.toString() || "",
      limiteMensalM3: contrato.movimentacaoDetalhes?.limiteMensalM3?.toString() || "",
    });
  };
  
  const handleSaveEdit = async () => {
    if (!editingContrato) return;
    
    // Atualizar contrato principal
    await updateContrato.mutateAsync({
      id: editingContrato.id,
      terminalId: editForm.terminalId ? parseInt(editForm.terminalId) : undefined,
      dataInicio: editForm.dataInicio || undefined,
      dataFim: editForm.dataFim || undefined,
      status: editForm.status as 'ATIVO' | 'ENCERRADO' | 'EM_RENOVACAO' || undefined,
    });
    
    // Atualizar detalhes específicos do modelo
    if (editingContrato.modeloComercial === 'TAKE_OR_PAY') {
      await updateTakeOrPayDetalhes.mutateAsync({
        contratoId: editingContrato.id,
        capacidadeContratadaM3: editForm.capacidadeContratadaM3 ? parseFloat(editForm.capacidadeContratadaM3) : undefined,
        volumeMinimoGarantidoM3Mes: editForm.volumeMinimoGarantidoM3Mes ? parseFloat(editForm.volumeMinimoGarantidoM3Mes) : undefined,
        custoFixoMensal: editForm.custoFixoMensal ? parseFloat(editForm.custoFixoMensal) : undefined,
        custoVariavelPorM3: editForm.custoVariavelPorM3 ? parseFloat(editForm.custoVariavelPorM3) : undefined,
      });
    } else {
      await updateMovimentacaoDetalhes.mutateAsync({
        contratoId: editingContrato.id,
        tipoCobranca: editForm.tipoCobranca as 'R$/m3_movimentado' | 'R$/giro' || undefined,
        valorCobranca: editForm.valorCobranca ? parseFloat(editForm.valorCobranca) : undefined,
        capacidadeMaxOperacionalM3: editForm.capacidadeMaxOperacionalM3 ? parseFloat(editForm.capacidadeMaxOperacionalM3) : undefined,
        limiteMensalM3: editForm.limiteMensalM3 ? parseFloat(editForm.limiteMensalM3) : undefined,
      });
    }
  };
  
  // Filtrar contratos
  const contratosFiltrados = useMemo(() => {
    if (!contratos) return [];
    
    return contratos.filter((contrato) => {
      // Filtro de busca
      const searchLower = searchTerm.toLowerCase();
      const matchSearch = 
        contrato.nomeTerminal?.toLowerCase().includes(searchLower) ||
        contrato.nomeOperador?.toLowerCase().includes(searchLower) ||
        contrato.portoNome?.toLowerCase().includes(searchLower) ||
        String(contrato.id).includes(searchLower);
      
      // Filtro de status
      const matchStatus = statusFilter === "todos" || contrato.status === statusFilter;
      
      // Filtro de modelo
      const matchModelo = modeloFilter === "todos" || contrato.modeloComercial === modeloFilter;
      
      return matchSearch && matchStatus && matchModelo;
    });
  }, [contratos, searchTerm, statusFilter, modeloFilter]);
  
  const formatCurrency = (value: number | string | null | undefined) => {
    if (value === null || value === undefined) return "-";
    const num = typeof value === 'string' ? parseFloat(value) : value;
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(num);
  };
  
  const formatNumber = (value: number | string | null | undefined) => {
    if (value === null || value === undefined) return "-";
    const num = typeof value === 'string' ? parseFloat(value) : value;
    return new Intl.NumberFormat('pt-BR').format(num);
  };
  
  const formatDate = (date: Date | string | null | undefined) => {
    if (!date) return "-";
    return new Date(date).toLocaleDateString('pt-BR');
  };
  
  const getStatusBadge = (status: string, dataFim: Date | string) => {
    const hoje = new Date();
    const fim = new Date(dataFim);
    const diasRestantes = Math.ceil((fim.getTime() - hoje.getTime()) / (1000 * 60 * 60 * 24));
    
    if (status === "ENCERRADO" || diasRestantes < 0) {
      return <Badge variant="destructive">Expirado</Badge>;
    }
    if (status === "EM_RENOVACAO") {
      return <Badge variant="secondary" className="bg-amber-100 text-amber-800">Em Renovação</Badge>;
    }
    if (diasRestantes <= 30) {
      return <Badge variant="secondary" className="bg-orange-100 text-orange-800">Vence em {diasRestantes} dias</Badge>;
    }
    return <Badge variant="secondary" className="bg-green-100 text-green-800">Ativo</Badge>;
  };
  
  const getModeloBadge = (modelo: string) => {
    if (modelo === "TAKE_OR_PAY") {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-800">
          🧱 Take-or-Pay
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
        🔁 Movimentação
      </span>
    );
  };
  
  // Estatísticas
  const stats = useMemo(() => {
    if (!contratos) return { total: 0, ativos: 0, expirados: 0, renovacao: 0 };
    
    const hoje = new Date();
    let ativos = 0, expirados = 0, renovacao = 0;
    
    contratos.forEach((c) => {
      const fim = new Date(c.dataFim);
      if (c.status === "ENCERRADO" || fim < hoje) {
        expirados++;
      } else if (c.status === "EM_RENOVACAO") {
        renovacao++;
      } else {
        ativos++;
      }
    });
    
    return { total: contratos.length, ativos, expirados, renovacao };
  }, [contratos]);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Contratos de Tancagem</h1>
          <p className="text-muted-foreground">
            Visualize e gerencie todos os contratos de armazenagem
          </p>
        </div>

        {/* Estatísticas */}
        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold">{stats.total}</div>
              <p className="text-xs text-muted-foreground">Total de Contratos</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-green-600">{stats.ativos}</div>
              <p className="text-xs text-muted-foreground">Contratos Ativos</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-amber-600">{stats.renovacao}</div>
              <p className="text-xs text-muted-foreground">Em Renovação</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-red-600">{stats.expirados}</div>
              <p className="text-xs text-muted-foreground">Expirados</p>
            </CardContent>
          </Card>
        </div>

        {/* Filtros */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Buscar por terminal, operador ou nº do contrato..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
              <div className="flex gap-2">
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-[150px]">
                    <Filter className="h-4 w-4 mr-2" />
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todos">Todos Status</SelectItem>
                    <SelectItem value="ATIVO">Ativos</SelectItem>
                    <SelectItem value="EM_RENOVACAO">Em Renovação</SelectItem>
                    <SelectItem value="ENCERRADO">Encerrados</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={modeloFilter} onValueChange={setModeloFilter}>
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Modelo" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todos">Todos Modelos</SelectItem>
                    <SelectItem value="TAKE_OR_PAY">🧱 Take-or-Pay</SelectItem>
                    <SelectItem value="MOVIMENTACAO">🔁 Movimentação</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Lista de Contratos */}
        <Card>
          <CardHeader>
            <CardTitle>Lista de Contratos</CardTitle>
            <CardDescription>
              {contratosFiltrados.length} contrato(s) encontrado(s)
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="text-center py-8 text-muted-foreground">
                Carregando contratos...
              </div>
            ) : contratosFiltrados.length > 0 ? (
              <div className="space-y-4">
                {contratosFiltrados.map((contrato) => (
                  <Collapsible
                    key={contrato.id}
                    open={expandedContratos.has(contrato.id)}
                    onOpenChange={() => toggleExpanded(contrato.id)}
                  >
                    <div className="border rounded-lg">
                      <CollapsibleTrigger asChild>
                        <div className="p-4 cursor-pointer hover:bg-muted/50 transition-colors">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-4">
                              <div className="flex items-center justify-center w-10 h-10 rounded-full bg-primary/10">
                                <FileText className="h-5 w-5 text-primary" />
                              </div>
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="font-semibold">Contrato #{contrato.id}</span>
                                  {getModeloBadge(contrato.modeloComercial)}
                                </div>
                                <div className="text-sm text-muted-foreground flex items-center gap-2">
                                  <Building2 className="h-3 w-3" />
                                  {contrato.nomeOperador} - {contrato.nomeTerminal}
                                  <span className="text-xs">({contrato.portoNome}/{contrato.portoUf})</span>
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-4">
                              <div className="text-right hidden md:block">
                                <div className="text-sm font-medium">
                                  {formatDate(contrato.dataInicio)} - {formatDate(contrato.dataFim)}
                                </div>
                                <div className="text-xs text-muted-foreground">Vigência</div>
                              </div>
                              {getStatusBadge(contrato.status, contrato.dataFim)}
                              {expandedContratos.has(contrato.id) ? (
                                <ChevronUp className="h-5 w-5 text-muted-foreground" />
                              ) : (
                                <ChevronDown className="h-5 w-5 text-muted-foreground" />
                              )}
                            </div>
                          </div>
                        </div>
                      </CollapsibleTrigger>
                      
                      <CollapsibleContent>
                        <div className="border-t p-4 bg-muted/30">
                          {/* Botões de ação */}
                          <div className="flex justify-end gap-2 mb-4">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleEditClick(contrato);
                              }}
                            >
                              <Pencil className="h-4 w-4 mr-1" />
                              Editar
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-red-600 hover:text-red-700 hover:bg-red-50"
                              onClick={(e) => {
                                e.stopPropagation();
                                setDeleteContratoId(contrato.id);
                              }}
                            >
                              <Trash2 className="h-4 w-4 mr-1" />
                              Excluir
                            </Button>
                          </div>
                          
                          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                            {/* Informações do Terminal */}
                            <div>
                              <h4 className="font-medium mb-2 flex items-center gap-2">
                                <Building2 className="h-4 w-4" />
                                Terminal
                              </h4>
                              <div className="space-y-1 text-sm">
                                <div><span className="text-muted-foreground">Operador:</span> {contrato.nomeOperador}</div>
                                <div><span className="text-muted-foreground">Terminal:</span> {contrato.nomeTerminal}</div>
                                <div><span className="text-muted-foreground">Porto:</span> {contrato.portoNome}/{contrato.portoUf}</div>
                              </div>
                            </div>
                            
                            {/* Vigência */}
                            <div>
                              <h4 className="font-medium mb-2 flex items-center gap-2">
                                <Calendar className="h-4 w-4" />
                                Vigência
                              </h4>
                              <div className="space-y-1 text-sm">
                                <div><span className="text-muted-foreground">Início:</span> {formatDate(contrato.dataInicio)}</div>
                                <div><span className="text-muted-foreground">Fim:</span> {formatDate(contrato.dataFim)}</div>
                                <div><span className="text-muted-foreground">Status:</span> {getStatusBadge(contrato.status, contrato.dataFim)}</div>
                              </div>
                            </div>
                            
                            {/* Valores */}
                            <div>
                              <h4 className="font-medium mb-2 flex items-center gap-2">
                                <Package className="h-4 w-4" />
                                Valores
                              </h4>
                              <div className="space-y-1 text-sm">
                                {contrato.modeloComercial === 'TAKE_OR_PAY' ? (
                                  <>
                                    <div>
                                      <span className="text-muted-foreground">Capacidade:</span>{' '}
                                      {formatNumber(contrato.takeOrPayDetalhes?.capacidadeContratadaM3)} m³
                                    </div>
                                    <div>
                                      <span className="text-muted-foreground">Custo Fixo:</span>{' '}
                                      {formatCurrency(contrato.takeOrPayDetalhes?.custoFixoMensal)}/mês
                                    </div>
                                    <div>
                                      <span className="text-muted-foreground">Vol. Mínimo:</span>{' '}
                                      {formatNumber(contrato.takeOrPayDetalhes?.volumeMinimoGarantidoM3Mes)} m³
                                    </div>
                                  </>
                                ) : (
                                  <>
                                    <div>
                                      <span className="text-muted-foreground">Cap. Máxima:</span>{' '}
                                      {formatNumber(contrato.movimentacaoDetalhes?.capacidadeMaxOperacionalM3)} m³
                                    </div>
                                    <div>
                                      <span className="text-muted-foreground">Tipo Cobrança:</span>{' '}
                                      {contrato.movimentacaoDetalhes?.tipoCobranca}
                                    </div>
                                    <div>
                                      <span className="text-muted-foreground">Valor:</span>{' '}
                                      {formatCurrency(contrato.movimentacaoDetalhes?.valorCobranca)}
                                    </div>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>
                          
                          {/* Produtos */}
                          {contrato.produtos && contrato.produtos.length > 0 && (
                            <div className="mt-4 pt-4 border-t">
                              <h4 className="font-medium mb-2">Produtos Contratados</h4>
                              <div className="flex flex-wrap gap-2">
                                {contrato.produtos.map((produto, idx) => (
                                  <Badge key={idx} variant="outline" className="text-sm">
                                    {produto.produto} - {formatNumber(produto.capacidadeContratadaM3 || produto.capacidadeMaxOperacionalM3)} m³
                                  </Badge>
                                ))}
                              </div>
                            </div>
                          )}
                          
                          {/* Produto legado (se não tiver produtos na nova estrutura) */}
                          {(!contrato.produtos || contrato.produtos.length === 0) && contrato.produto && (
                            <div className="mt-4 pt-4 border-t">
                              <h4 className="font-medium mb-2">Produto</h4>
                              <Badge variant="outline" className="text-sm">
                                {contrato.produto}
                              </Badge>
                            </div>
                          )}
                          
                          {/* Arquivos do contrato */}
                          {contrato.arquivos && contrato.arquivos.length > 0 && (
                            <div className="mt-4 pt-4 border-t">
                              <h4 className="font-medium mb-2 flex items-center gap-2">
                                <FileText className="h-4 w-4" />
                                Arquivos Anexados
                              </h4>
                              <div className="space-y-2">
                                {contrato.arquivos.map((arquivo, idx) => (
                                  <Button
                                    key={idx}
                                    variant="link"
                                    size="sm"
                                    className="h-auto p-0"
                                    onClick={() => window.open(arquivo.fileUrl, '_blank')}
                                  >
                                    {arquivo.nomeOriginal || 'Visualizar documento'}
                                    <ExternalLink className="h-3 w-3 ml-1" />
                                  </Button>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </CollapsibleContent>
                    </div>
                  </Collapsible>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                Nenhum contrato encontrado com os filtros aplicados.
              </div>
            )}
          </CardContent>
        </Card>
      </div>
      
      {/* Dialog de confirmação de exclusão */}
      <AlertDialog open={deleteContratoId !== null} onOpenChange={() => setDeleteContratoId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir Contrato</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir este contrato? Esta ação não pode ser desfeita.
              Todos os dados relacionados (registros de uso, produtos, arquivos) também serão excluídos.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction 
              onClick={() => deleteContratoId && deleteContrato.mutate({ id: deleteContratoId })}
              className="bg-red-600 hover:bg-red-700"
            >
              {deleteContrato.isPending ? "Excluindo..." : "Excluir"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      
      {/* Dialog de edição */}
      <Dialog open={editingContrato !== null} onOpenChange={() => setEditingContrato(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Editar Contrato #{editingContrato?.id}</DialogTitle>
            <DialogDescription>
              Altere os dados do contrato conforme necessário
            </DialogDescription>
          </DialogHeader>
          
          {editingContrato && (
            <div className="space-y-6 py-4">
              {/* Dados básicos */}
              <div className="space-y-4">
                <h4 className="font-medium">Dados Básicos</h4>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Terminal</Label>
                    <Select 
                      value={editForm.terminalId} 
                      onValueChange={(v) => setEditForm({...editForm, terminalId: v})}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione o terminal" />
                      </SelectTrigger>
                      <SelectContent>
                        {terminais?.map((t) => (
                          <SelectItem key={t.id} value={t.id.toString()}>
                            {t.nomeOperador} - {t.nomeTerminal}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="space-y-2">
                    <Label>Status</Label>
                    <Select 
                      value={editForm.status} 
                      onValueChange={(v) => setEditForm({...editForm, status: v})}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ATIVO">Ativo</SelectItem>
                        <SelectItem value="EM_RENOVACAO">Em Renovação</SelectItem>
                        <SelectItem value="ENCERRADO">Encerrado</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Data Início</Label>
                    <Input
                      type="date"
                      value={editForm.dataInicio}
                      onChange={(e) => setEditForm({...editForm, dataInicio: e.target.value})}
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label>Data Fim</Label>
                    <Input
                      type="date"
                      value={editForm.dataFim}
                      onChange={(e) => setEditForm({...editForm, dataFim: e.target.value})}
                    />
                  </div>
                </div>
              </div>
              
              {/* Detalhes específicos do modelo */}
              <div className="space-y-4">
                <h4 className="font-medium">
                  {editingContrato.modeloComercial === 'TAKE_OR_PAY' ? '🧱 Detalhes Take-or-Pay' : '🔁 Detalhes Movimentação'}
                </h4>
                
                {editingContrato.modeloComercial === 'TAKE_OR_PAY' ? (
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Capacidade Contratada (m³)</Label>
                      <Input
                        type="number"
                        value={editForm.capacidadeContratadaM3}
                        onChange={(e) => setEditForm({...editForm, capacidadeContratadaM3: e.target.value})}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Volume Mínimo Garantido (m³/mês)</Label>
                      <Input
                        type="number"
                        value={editForm.volumeMinimoGarantidoM3Mes}
                        onChange={(e) => setEditForm({...editForm, volumeMinimoGarantidoM3Mes: e.target.value})}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Custo Fixo Mensal (R$)</Label>
                      <Input
                        type="number"
                        value={editForm.custoFixoMensal}
                        onChange={(e) => setEditForm({...editForm, custoFixoMensal: e.target.value})}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Custo Variável por m³ (R$)</Label>
                      <Input
                        type="number"
                        value={editForm.custoVariavelPorM3}
                        onChange={(e) => setEditForm({...editForm, custoVariavelPorM3: e.target.value})}
                      />
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Capacidade Máxima Operacional (m³)</Label>
                      <Input
                        type="number"
                        value={editForm.capacidadeMaxOperacionalM3}
                        onChange={(e) => setEditForm({...editForm, capacidadeMaxOperacionalM3: e.target.value})}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Tipo de Cobrança</Label>
                      <Select 
                        value={editForm.tipoCobranca} 
                        onValueChange={(v) => setEditForm({...editForm, tipoCobranca: v})}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="R$/m3_movimentado">R$/m³ movimentado</SelectItem>
                          <SelectItem value="R$/giro">R$/giro</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Valor da Cobrança (R$)</Label>
                      <Input
                        type="number"
                        value={editForm.valorCobranca}
                        onChange={(e) => setEditForm({...editForm, valorCobranca: e.target.value})}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Limite Mensal (m³)</Label>
                      <Input
                        type="number"
                        value={editForm.limiteMensalM3}
                        onChange={(e) => setEditForm({...editForm, limiteMensalM3: e.target.value})}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingContrato(null)}>
              Cancelar
            </Button>
            <Button 
              onClick={handleSaveEdit}
              disabled={updateContrato.isPending || updateTakeOrPayDetalhes.isPending || updateMovimentacaoDetalhes.isPending}
            >
              {(updateContrato.isPending || updateTakeOrPayDetalhes.isPending || updateMovimentacaoDetalhes.isPending) 
                ? "Salvando..." 
                : "Salvar Alterações"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
