import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { trpc } from "@/lib/trpc";
import { useState } from "react";
import { toast } from "sonner";
import { 
  Plus, 
  Trash2, 
  FileText, 
  Calendar,
  DollarSign,
  Package,
  Building2,
  Edit,
  Check,
  X
} from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const PRODUTOS = [
  "Diesel S10",
  "Diesel S500",
  "Gasolina Comum",
  "Gasolina Aditivada",
  "Etanol Hidratado",
  "Etanol Anidro",
  "Biodiesel",
  "Óleo Combustível",
  "Querosene de Aviação (QAV)",
  "GLP",
  "Nafta",
  "Bunker",
];

export default function CadastroCotacao() {
  const utils = trpc.useUtils();
  const { data: terminais, isLoading: loadingTerminais } = trpc.terminais.list.useQuery();
  const { data: cotacoes, isLoading: loadingCotacoes } = trpc.cotacoes.list.useQuery();
  
  const createCotacao = trpc.cotacoes.create.useMutation({
    onSuccess: () => {
      toast.success("Cotação cadastrada com sucesso!");
      utils.cotacoes.list.invalidate();
      resetForm();
    },
    onError: (error) => {
      toast.error(`Erro ao cadastrar cotação: ${error.message}`);
    },
  });
  
  const updateCotacao = trpc.cotacoes.update.useMutation({
    onSuccess: () => {
      toast.success("Cotação atualizada com sucesso!");
      utils.cotacoes.list.invalidate();
      setEditingId(null);
    },
    onError: (error) => {
      toast.error(`Erro ao atualizar cotação: ${error.message}`);
    },
  });
  
  const deleteCotacao = trpc.cotacoes.delete.useMutation({
    onSuccess: () => {
      toast.success("Cotação excluída com sucesso!");
      utils.cotacoes.list.invalidate();
      setDeleteDialogOpen(false);
      setCotacaoToDelete(null);
    },
    onError: (error) => {
      toast.error(`Erro ao excluir cotação: ${error.message}`);
    },
  });
  
  // Form state
  const [terminalId, setTerminalId] = useState<string>("");
  const [dataCotacao, setDataCotacao] = useState<string>(new Date().toISOString().split('T')[0]);
  const [modeloComercial, setModeloComercial] = useState<string>("");
  const [capacidade, setCapacidade] = useState<string>("");
  const [valorUnitario, setValorUnitario] = useState<string>("");
  const [volumeMinimo, setVolumeMinimo] = useState<string>("");
  const [prazoMeses, setPrazoMeses] = useState<string>("12");
  const [produto, setProduto] = useState<string>("");
  
  // Edit state
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState<{
    terminalId: string;
    dataCotacao: string;
    modeloComercial: string;
    capacidade: string;
    valorUnitario: string;
    volumeMinimo: string;
    prazoMeses: string;
    produto: string;
  } | null>(null);
  
  // Delete dialog state
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [cotacaoToDelete, setCotacaoToDelete] = useState<number | null>(null);
  
  const resetForm = () => {
    setTerminalId("");
    setDataCotacao(new Date().toISOString().split('T')[0]);
    setModeloComercial("");
    setCapacidade("");
    setValorUnitario("");
    setVolumeMinimo("");
    setPrazoMeses("12");
    setProduto("");
  };
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!terminalId || !modeloComercial || !capacidade || !valorUnitario || !produto) {
      toast.error("Preencha todos os campos obrigatórios");
      return;
    }
    
    createCotacao.mutate({
      terminalId: parseInt(terminalId),
      dataCotacao,
      modeloComercialOfertado: modeloComercial as 'MOVIMENTACAO' | 'TAKE_OR_PAY',
      capacidadeOfertadaM3: parseFloat(capacidade),
      valorUnitario: parseFloat(valorUnitario),
      volumeMinimoM3: volumeMinimo ? parseFloat(volumeMinimo) : undefined,
      prazoContratualMeses: parseInt(prazoMeses),
      produto,
    });
  };
  
  const startEditing = (cotacao: NonNullable<typeof cotacoes>[number]) => {
    setEditingId(cotacao.id);
    setEditForm({
      terminalId: String(cotacao.terminalId),
      dataCotacao: new Date(cotacao.dataCotacao).toISOString().split('T')[0],
      modeloComercial: cotacao.modeloComercialOfertado,
      capacidade: String(cotacao.capacidadeOfertadaM3),
      valorUnitario: String(cotacao.valorUnitario),
      volumeMinimo: cotacao.volumeMinimoM3 ? String(cotacao.volumeMinimoM3) : "",
      prazoMeses: String(cotacao.prazoContratualMeses),
      produto: cotacao.produto,
    });
  };
  
  const cancelEditing = () => {
    setEditingId(null);
    setEditForm(null);
  };
  
  const saveEdit = () => {
    if (!editingId || !editForm) return;
    
    updateCotacao.mutate({
      id: editingId,
      terminalId: parseInt(editForm.terminalId),
      dataCotacao: editForm.dataCotacao,
      modeloComercialOfertado: editForm.modeloComercial as 'MOVIMENTACAO' | 'TAKE_OR_PAY',
      capacidadeOfertadaM3: parseFloat(editForm.capacidade),
      valorUnitario: parseFloat(editForm.valorUnitario),
      volumeMinimoM3: editForm.volumeMinimo ? parseFloat(editForm.volumeMinimo) : undefined,
      prazoContratualMeses: parseInt(editForm.prazoMeses),
      produto: editForm.produto,
    });
  };
  
  const confirmDelete = (id: number) => {
    setCotacaoToDelete(id);
    setDeleteDialogOpen(true);
  };
  
  const executeDelete = () => {
    if (cotacaoToDelete) {
      deleteCotacao.mutate({ id: cotacaoToDelete });
    }
  };
  
  const formatCurrency = (value: number | string) => {
    const num = typeof value === 'string' ? parseFloat(value) : value;
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(num);
  };
  
  const formatNumber = (value: number | string) => {
    const num = typeof value === 'string' ? parseFloat(value) : value;
    return new Intl.NumberFormat('pt-BR').format(num);
  };
  
  const formatDate = (date: Date | string) => {
    return new Date(date).toLocaleDateString('pt-BR');
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Cadastro de Cotações</h1>
          <p className="text-muted-foreground">
            Registre propostas e cotações de mercado para comparativo de custos
          </p>
        </div>

        {/* Form Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5" />
              Nova Cotação
            </CardTitle>
            <CardDescription>
              Cadastre uma nova proposta ou cotação recebida de um terminal
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {/* Terminal */}
                <div className="space-y-2">
                  <Label htmlFor="terminal" className="flex items-center gap-2">
                    <Building2 className="h-4 w-4" />
                    Terminal *
                  </Label>
                  <Select value={terminalId} onValueChange={setTerminalId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione o terminal" />
                    </SelectTrigger>
                    <SelectContent>
                      {terminais?.map((t) => (
                        <SelectItem key={t.id} value={String(t.id)}>
                          {t.nomeOperador} - {t.nomeTerminal} ({t.portoNome}/{t.portoUf})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                {/* Data da Cotação */}
                <div className="space-y-2">
                  <Label htmlFor="dataCotacao" className="flex items-center gap-2">
                    <Calendar className="h-4 w-4" />
                    Data da Cotação *
                  </Label>
                  <Input
                    id="dataCotacao"
                    type="date"
                    value={dataCotacao}
                    onChange={(e) => setDataCotacao(e.target.value)}
                  />
                </div>
                
                {/* Modelo Comercial */}
                <div className="space-y-2">
                  <Label htmlFor="modelo" className="flex items-center gap-2">
                    <FileText className="h-4 w-4" />
                    Modelo Comercial *
                  </Label>
                  <Select value={modeloComercial} onValueChange={setModeloComercial}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione o modelo" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="TAKE_OR_PAY">🧱 Take-or-Pay</SelectItem>
                      <SelectItem value="MOVIMENTACAO">🔁 Movimentação</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                {/* Produto */}
                <div className="space-y-2">
                  <Label htmlFor="produto" className="flex items-center gap-2">
                    <Package className="h-4 w-4" />
                    Produto *
                  </Label>
                  <Select value={produto} onValueChange={setProduto}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione o produto" />
                    </SelectTrigger>
                    <SelectContent>
                      {PRODUTOS.map((p) => (
                        <SelectItem key={p} value={p}>{p}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                {/* Capacidade */}
                <div className="space-y-2">
                  <Label htmlFor="capacidade">
                    Capacidade Ofertada (m³) *
                  </Label>
                  <Input
                    id="capacidade"
                    type="number"
                    placeholder="Ex: 15000"
                    value={capacidade}
                    onChange={(e) => setCapacidade(e.target.value)}
                  />
                </div>
                
                {/* Valor Unitário */}
                <div className="space-y-2">
                  <Label htmlFor="valor" className="flex items-center gap-2">
                    <DollarSign className="h-4 w-4" />
                    {modeloComercial === 'TAKE_OR_PAY' ? 'Custo Fixo Mensal (R$)' : 'Valor por m³ (R$)'} *
                  </Label>
                  <Input
                    id="valor"
                    type="number"
                    step="0.01"
                    placeholder={modeloComercial === 'TAKE_OR_PAY' ? "Ex: 85000" : "Ex: 12.50"}
                    value={valorUnitario}
                    onChange={(e) => setValorUnitario(e.target.value)}
                  />
                </div>
                
                {/* Volume Mínimo (opcional) */}
                {modeloComercial === 'TAKE_OR_PAY' && (
                  <div className="space-y-2">
                    <Label htmlFor="volumeMinimo">
                      Volume Mínimo Garantido (m³)
                    </Label>
                    <Input
                      id="volumeMinimo"
                      type="number"
                      placeholder="Ex: 10000"
                      value={volumeMinimo}
                      onChange={(e) => setVolumeMinimo(e.target.value)}
                    />
                  </div>
                )}
                
                {/* Prazo Contratual */}
                <div className="space-y-2">
                  <Label htmlFor="prazo">
                    Prazo Contratual (meses) *
                  </Label>
                  <Select value={prazoMeses} onValueChange={setPrazoMeses}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione o prazo" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="6">6 meses</SelectItem>
                      <SelectItem value="12">12 meses</SelectItem>
                      <SelectItem value="24">24 meses</SelectItem>
                      <SelectItem value="36">36 meses</SelectItem>
                      <SelectItem value="48">48 meses</SelectItem>
                      <SelectItem value="60">60 meses</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div className="flex justify-end">
                <Button type="submit" disabled={createCotacao.isPending}>
                  {createCotacao.isPending ? "Cadastrando..." : "Cadastrar Cotação"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Lista de Cotações */}
        <Card>
          <CardHeader>
            <CardTitle>Cotações Cadastradas</CardTitle>
            <CardDescription>
              {cotacoes?.length || 0} cotações disponíveis para comparativo
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loadingCotacoes ? (
              <div className="text-center py-8 text-muted-foreground">
                Carregando cotações...
              </div>
            ) : cotacoes && cotacoes.length > 0 ? (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Terminal</TableHead>
                      <TableHead>Produto</TableHead>
                      <TableHead>Modelo</TableHead>
                      <TableHead className="text-right">Capacidade</TableHead>
                      <TableHead className="text-right">Valor</TableHead>
                      <TableHead className="text-center">Prazo</TableHead>
                      <TableHead>Data</TableHead>
                      <TableHead className="text-center">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {cotacoes.map((cotacao) => (
                      <TableRow key={cotacao.id}>
                        {editingId === cotacao.id && editForm ? (
                          <>
                            <TableCell>
                              <Select 
                                value={editForm.terminalId} 
                                onValueChange={(v) => setEditForm({...editForm, terminalId: v})}
                              >
                                <SelectTrigger className="w-[200px]">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  {terminais?.map((t) => (
                                    <SelectItem key={t.id} value={String(t.id)}>
                                      {t.nomeOperador} - {t.nomeTerminal}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </TableCell>
                            <TableCell>
                              <Select 
                                value={editForm.produto} 
                                onValueChange={(v) => setEditForm({...editForm, produto: v})}
                              >
                                <SelectTrigger className="w-[150px]">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  {PRODUTOS.map((p) => (
                                    <SelectItem key={p} value={p}>{p}</SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </TableCell>
                            <TableCell>
                              <Select 
                                value={editForm.modeloComercial} 
                                onValueChange={(v) => setEditForm({...editForm, modeloComercial: v})}
                              >
                                <SelectTrigger className="w-[140px]">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="TAKE_OR_PAY">🧱 Take-or-Pay</SelectItem>
                                  <SelectItem value="MOVIMENTACAO">🔁 Movimentação</SelectItem>
                                </SelectContent>
                              </Select>
                            </TableCell>
                            <TableCell>
                              <Input
                                type="number"
                                className="w-[100px]"
                                value={editForm.capacidade}
                                onChange={(e) => setEditForm({...editForm, capacidade: e.target.value})}
                              />
                            </TableCell>
                            <TableCell>
                              <Input
                                type="number"
                                step="0.01"
                                className="w-[100px]"
                                value={editForm.valorUnitario}
                                onChange={(e) => setEditForm({...editForm, valorUnitario: e.target.value})}
                              />
                            </TableCell>
                            <TableCell>
                              <Select 
                                value={editForm.prazoMeses} 
                                onValueChange={(v) => setEditForm({...editForm, prazoMeses: v})}
                              >
                                <SelectTrigger className="w-[100px]">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="6">6 meses</SelectItem>
                                  <SelectItem value="12">12 meses</SelectItem>
                                  <SelectItem value="24">24 meses</SelectItem>
                                  <SelectItem value="36">36 meses</SelectItem>
                                </SelectContent>
                              </Select>
                            </TableCell>
                            <TableCell>
                              <Input
                                type="date"
                                className="w-[130px]"
                                value={editForm.dataCotacao}
                                onChange={(e) => setEditForm({...editForm, dataCotacao: e.target.value})}
                              />
                            </TableCell>
                            <TableCell>
                              <div className="flex justify-center gap-1">
                                <Button 
                                  size="icon" 
                                  variant="ghost" 
                                  className="h-8 w-8 text-green-600"
                                  onClick={saveEdit}
                                  disabled={updateCotacao.isPending}
                                >
                                  <Check className="h-4 w-4" />
                                </Button>
                                <Button 
                                  size="icon" 
                                  variant="ghost" 
                                  className="h-8 w-8 text-red-600"
                                  onClick={cancelEditing}
                                >
                                  <X className="h-4 w-4" />
                                </Button>
                              </div>
                            </TableCell>
                          </>
                        ) : (
                          <>
                            <TableCell>
                              <div className="font-medium">{cotacao.nomeOperador}</div>
                              <div className="text-xs text-muted-foreground">
                                {cotacao.nomeTerminal} • {cotacao.portoNome}/{cotacao.portoUf}
                              </div>
                            </TableCell>
                            <TableCell>{cotacao.produto}</TableCell>
                            <TableCell>
                              <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${
                                cotacao.modeloComercialOfertado === 'TAKE_OR_PAY' 
                                  ? 'bg-amber-100 text-amber-800' 
                                  : 'bg-blue-100 text-blue-800'
                              }`}>
                                {cotacao.modeloComercialOfertado === 'TAKE_OR_PAY' ? '🧱' : '🔁'}
                                {cotacao.modeloComercialOfertado === 'TAKE_OR_PAY' ? 'Take-or-Pay' : 'Movimentação'}
                              </span>
                            </TableCell>
                            <TableCell className="text-right">
                              {formatNumber(cotacao.capacidadeOfertadaM3)} m³
                            </TableCell>
                            <TableCell className="text-right font-medium">
                              {cotacao.modeloComercialOfertado === 'TAKE_OR_PAY' 
                                ? `${formatCurrency(cotacao.valorUnitario)}/mês`
                                : `${formatCurrency(cotacao.valorUnitario)}/m³`
                              }
                            </TableCell>
                            <TableCell className="text-center">
                              {cotacao.prazoContratualMeses} meses
                            </TableCell>
                            <TableCell>{formatDate(cotacao.dataCotacao)}</TableCell>
                            <TableCell>
                              <div className="flex justify-center gap-1">
                                <Button 
                                  size="icon" 
                                  variant="ghost" 
                                  className="h-8 w-8"
                                  onClick={() => startEditing(cotacao)}
                                >
                                  <Edit className="h-4 w-4" />
                                </Button>
                                <Button 
                                  size="icon" 
                                  variant="ghost" 
                                  className="h-8 w-8 text-destructive"
                                  onClick={() => confirmDelete(cotacao.id)}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            </TableCell>
                          </>
                        )}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                Nenhuma cotação cadastrada ainda. Use o formulário acima para adicionar.
              </div>
            )}
          </CardContent>
        </Card>
      </div>
      
      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirmar Exclusão</DialogTitle>
            <DialogDescription>
              Tem certeza que deseja excluir esta cotação? Esta ação não pode ser desfeita.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
              Cancelar
            </Button>
            <Button 
              variant="destructive" 
              onClick={executeDelete}
              disabled={deleteCotacao.isPending}
            >
              {deleteCotacao.isPending ? "Excluindo..." : "Excluir"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
