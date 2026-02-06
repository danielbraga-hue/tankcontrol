import { useState } from "react";
import { trpc } from "@/lib/trpc";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Building2, MapPin, Plus, Trash2, Pencil, X, Check } from "lucide-react";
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

const UF_OPTIONS = [
  "AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA",
  "MT", "MS", "MG", "PA", "PB", "PR", "PE", "PI", "RJ", "RN",
  "RS", "RO", "RR", "SC", "SP", "SE", "TO"
];

export default function CadastroTerminal() {
  const [novoPortoNome, setNovoPortoNome] = useState("");
  const [novoPortoUf, setNovoPortoUf] = useState("");
  const [showNovoPorto, setShowNovoPorto] = useState(false);
  
  // Estados para edição de porto
  const [editingPortoId, setEditingPortoId] = useState<number | null>(null);
  const [editPortoNome, setEditPortoNome] = useState("");
  const [editPortoUf, setEditPortoUf] = useState("");
  
  // Estados para exclusão
  const [deletePortoId, setDeletePortoId] = useState<number | null>(null);
  const [deleteTerminalId, setDeleteTerminalId] = useState<number | null>(null);
  
  // Estados para edição de terminal
  const [editingTerminalId, setEditingTerminalId] = useState<number | null>(null);
  const [editTerminalForm, setEditTerminalForm] = useState({
    nomeTerminal: "",
    nomeOperador: "",
    portoId: "",
    capacidadeTotalM3: "",
  });
  
  const [terminalForm, setTerminalForm] = useState({
    portoId: "",
    nomeOperador: "",
    nomeTerminal: "",
    capacidadeTotalM3: "",
  });

  const utils = trpc.useUtils();
  const { data: portos, isLoading: loadingPortos } = trpc.portos.list.useQuery();
  const { data: terminais, isLoading: loadingTerminais } = trpc.terminais.list.useQuery();

  const createPorto = trpc.portos.create.useMutation({
    onSuccess: () => {
      toast.success("Porto cadastrado com sucesso!");
      utils.portos.list.invalidate();
      setNovoPortoNome("");
      setNovoPortoUf("");
      setShowNovoPorto(false);
    },
    onError: (error) => {
      toast.error("Erro ao cadastrar porto: " + error.message);
    },
  });

  const updatePorto = trpc.portos.update.useMutation({
    onSuccess: () => {
      toast.success("Porto atualizado com sucesso!");
      utils.portos.list.invalidate();
      setEditingPortoId(null);
    },
    onError: (error) => {
      toast.error("Erro ao atualizar porto: " + error.message);
    },
  });

  const deletePorto = trpc.portos.delete.useMutation({
    onSuccess: () => {
      toast.success("Porto excluído com sucesso!");
      utils.portos.list.invalidate();
      setDeletePortoId(null);
    },
    onError: (error) => {
      toast.error("Erro ao excluir porto: " + error.message);
    },
  });

  const createTerminal = trpc.terminais.create.useMutation({
    onSuccess: () => {
      toast.success("Terminal cadastrado com sucesso!");
      utils.terminais.list.invalidate();
      setTerminalForm({
        portoId: "",
        nomeOperador: "",
        nomeTerminal: "",
        capacidadeTotalM3: "",
      });
    },
    onError: (error) => {
      toast.error("Erro ao cadastrar terminal: " + error.message);
    },
  });

  const updateTerminal = trpc.terminais.update.useMutation({
    onSuccess: () => {
      toast.success("Terminal atualizado com sucesso!");
      utils.terminais.list.invalidate();
      setEditingTerminalId(null);
    },
    onError: (error) => {
      toast.error("Erro ao atualizar terminal: " + error.message);
    },
  });

  const deleteTerminal = trpc.terminais.delete.useMutation({
    onSuccess: () => {
      toast.success("Terminal excluído com sucesso!");
      utils.terminais.list.invalidate();
      setDeleteTerminalId(null);
    },
    onError: (error) => {
      toast.error("Erro ao excluir terminal: " + error.message);
    },
  });

  const handleCriarPorto = () => {
    if (!novoPortoNome || !novoPortoUf) {
      toast.error("Preencha o nome e UF do porto");
      return;
    }
    createPorto.mutate({
      nome: novoPortoNome,
      uf: novoPortoUf,
    });
  };

  const handleEditarPorto = (porto: { id: number; nome: string; uf: string }) => {
    setEditingPortoId(porto.id);
    setEditPortoNome(porto.nome);
    setEditPortoUf(porto.uf);
  };

  const handleSalvarPorto = () => {
    if (!editingPortoId || !editPortoNome || !editPortoUf) return;
    updatePorto.mutate({
      id: editingPortoId,
      nome: editPortoNome,
      uf: editPortoUf,
    });
  };

  const handleCriarTerminal = () => {
    if (!terminalForm.portoId || !terminalForm.nomeOperador || !terminalForm.nomeTerminal) {
      toast.error("Preencha todos os campos obrigatórios");
      return;
    }
    createTerminal.mutate({
      portoId: parseInt(terminalForm.portoId),
      nomeOperador: terminalForm.nomeOperador,
      nomeTerminal: terminalForm.nomeTerminal,
      capacidadeTotalM3: terminalForm.capacidadeTotalM3 ? parseFloat(terminalForm.capacidadeTotalM3) : undefined,
    });
  };

  const handleEditarTerminal = (terminal: { id: number; nomeTerminal: string; nomeOperador: string; portoId: number; capacidadeTotalM3: string | number | null }) => {
    setEditingTerminalId(terminal.id);
    setEditTerminalForm({
      nomeTerminal: terminal.nomeTerminal,
      nomeOperador: terminal.nomeOperador,
      portoId: terminal.portoId.toString(),
      capacidadeTotalM3: terminal.capacidadeTotalM3 ? terminal.capacidadeTotalM3.toString() : "",
    });
  };

  const handleSalvarTerminal = () => {
    if (!editingTerminalId) return;
    updateTerminal.mutate({
      id: editingTerminalId,
      nomeTerminal: editTerminalForm.nomeTerminal || undefined,
      nomeOperador: editTerminalForm.nomeOperador || undefined,
      portoId: editTerminalForm.portoId ? parseInt(editTerminalForm.portoId) : undefined,
      capacidadeTotalM3: editTerminalForm.capacidadeTotalM3 ? parseFloat(editTerminalForm.capacidadeTotalM3) : undefined,
    });
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Cadastrar Terminal</h1>
          <p className="text-muted-foreground">
            Cadastre portos e terminais para usar nos contratos de tancagem
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {/* Cadastro de Porto */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MapPin className="h-5 w-5" />
                Portos
              </CardTitle>
              <CardDescription>
                Cadastre os portos onde estão localizados os terminais
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {!showNovoPorto ? (
                <Button onClick={() => setShowNovoPorto(true)} className="w-full">
                  <Plus className="h-4 w-4 mr-2" />
                  Novo Porto
                </Button>
              ) : (
                <div className="space-y-4 p-4 border rounded-lg bg-muted/30">
                  <div className="space-y-2">
                    <Label>Nome do Porto *</Label>
                    <Input
                      placeholder="Ex: Porto de Santos"
                      value={novoPortoNome}
                      onChange={(e) => setNovoPortoNome(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>UF *</Label>
                    <Select value={novoPortoUf} onValueChange={setNovoPortoUf}>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione o estado" />
                      </SelectTrigger>
                      <SelectContent>
                        {UF_OPTIONS.map((uf) => (
                          <SelectItem key={uf} value={uf}>
                            {uf}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex gap-2">
                    <Button 
                      onClick={handleCriarPorto} 
                      disabled={createPorto.isPending}
                      className="flex-1"
                    >
                      {createPorto.isPending ? "Salvando..." : "Salvar Porto"}
                    </Button>
                    <Button 
                      variant="outline" 
                      onClick={() => setShowNovoPorto(false)}
                    >
                      Cancelar
                    </Button>
                  </div>
                </div>
              )}

              {/* Lista de Portos */}
              <div className="space-y-2">
                <Label className="text-sm text-muted-foreground">Portos cadastrados:</Label>
                {loadingPortos ? (
                  <p className="text-sm text-muted-foreground">Carregando...</p>
                ) : portos && portos.length > 0 ? (
                  <div className="space-y-2 max-h-[300px] overflow-y-auto">
                    {portos.map((porto) => (
                      <div 
                        key={porto.id} 
                        className="flex items-center justify-between p-3 border rounded-lg bg-background"
                      >
                        {editingPortoId === porto.id ? (
                          <div className="flex-1 flex items-center gap-2">
                            <Input
                              value={editPortoNome}
                              onChange={(e) => setEditPortoNome(e.target.value)}
                              className="flex-1"
                            />
                            <Select value={editPortoUf} onValueChange={setEditPortoUf}>
                              <SelectTrigger className="w-20">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {UF_OPTIONS.map((uf) => (
                                  <SelectItem key={uf} value={uf}>{uf}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <Button size="icon" variant="ghost" onClick={handleSalvarPorto} disabled={updatePorto.isPending}>
                              <Check className="h-4 w-4 text-green-600" />
                            </Button>
                            <Button size="icon" variant="ghost" onClick={() => setEditingPortoId(null)}>
                              <X className="h-4 w-4 text-red-600" />
                            </Button>
                          </div>
                        ) : (
                          <>
                            <div className="flex items-center gap-2">
                              <MapPin className="h-4 w-4 text-primary" />
                              <span className="font-medium">{porto.nome}</span>
                              <span className="text-xs bg-muted px-2 py-0.5 rounded">{porto.uf}</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <Button 
                                size="icon" 
                                variant="ghost" 
                                onClick={() => handleEditarPorto(porto)}
                                title="Editar"
                              >
                                <Pencil className="h-4 w-4 text-blue-600" />
                              </Button>
                              <Button 
                                size="icon" 
                                variant="ghost" 
                                onClick={() => setDeletePortoId(porto.id)}
                                title="Excluir"
                              >
                                <Trash2 className="h-4 w-4 text-red-600" />
                              </Button>
                            </div>
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground italic">Nenhum porto cadastrado</p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Cadastro de Terminal */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="h-5 w-5" />
                Terminais
              </CardTitle>
              <CardDescription>
                Cadastre os terminais de tancagem vinculados aos portos
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-4 p-4 border rounded-lg bg-muted/30">
                <div className="space-y-2">
                  <Label>Porto *</Label>
                  <Select 
                    value={terminalForm.portoId} 
                    onValueChange={(v) => setTerminalForm({...terminalForm, portoId: v})}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione o porto" />
                    </SelectTrigger>
                    <SelectContent>
                      {portos?.map((porto) => (
                        <SelectItem key={porto.id} value={porto.id.toString()}>
                          {porto.nome} ({porto.uf})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {(!portos || portos.length === 0) && (
                    <p className="text-xs text-amber-600">
                      Cadastre um porto primeiro antes de criar um terminal
                    </p>
                  )}
                </div>
                
                <div className="space-y-2">
                  <Label>Nome do Operador *</Label>
                  <Input
                    placeholder="Ex: Ultracargo, Transpetro, Temmar"
                    value={terminalForm.nomeOperador}
                    onChange={(e) => setTerminalForm({...terminalForm, nomeOperador: e.target.value})}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label>Nome do Terminal *</Label>
                  <Input
                    placeholder="Ex: Terminal Santos, Terminal Alemoa"
                    value={terminalForm.nomeTerminal}
                    onChange={(e) => setTerminalForm({...terminalForm, nomeTerminal: e.target.value})}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label>Capacidade Total (m³)</Label>
                  <Input
                    type="number"
                    placeholder="Ex: 50000"
                    value={terminalForm.capacidadeTotalM3}
                    onChange={(e) => setTerminalForm({...terminalForm, capacidadeTotalM3: e.target.value})}
                  />
                </div>
                
                <Button 
                  onClick={handleCriarTerminal} 
                  disabled={createTerminal.isPending || !portos || portos.length === 0}
                  className="w-full"
                >
                  {createTerminal.isPending ? "Salvando..." : "Salvar Terminal"}
                </Button>
              </div>

              {/* Lista de Terminais */}
              <div className="space-y-2">
                <Label className="text-sm text-muted-foreground">Terminais cadastrados:</Label>
                {loadingTerminais ? (
                  <p className="text-sm text-muted-foreground">Carregando...</p>
                ) : terminais && terminais.length > 0 ? (
                  <div className="space-y-2 max-h-[300px] overflow-y-auto">
                    {terminais.map((terminal) => {
                      const porto = portos?.find(p => p.id === terminal.portoId);
                      return (
                        <div 
                          key={terminal.id} 
                          className="p-3 border rounded-lg bg-background"
                        >
                          {editingTerminalId === terminal.id ? (
                            <div className="space-y-3">
                              <div className="grid grid-cols-2 gap-2">
                                <Input
                                  placeholder="Nome do Terminal"
                                  value={editTerminalForm.nomeTerminal}
                                  onChange={(e) => setEditTerminalForm({...editTerminalForm, nomeTerminal: e.target.value})}
                                />
                                <Input
                                  placeholder="Operador"
                                  value={editTerminalForm.nomeOperador}
                                  onChange={(e) => setEditTerminalForm({...editTerminalForm, nomeOperador: e.target.value})}
                                />
                              </div>
                              <div className="grid grid-cols-2 gap-2">
                                <Select 
                                  value={editTerminalForm.portoId} 
                                  onValueChange={(v) => setEditTerminalForm({...editTerminalForm, portoId: v})}
                                >
                                  <SelectTrigger>
                                    <SelectValue placeholder="Porto" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {portos?.map((p) => (
                                      <SelectItem key={p.id} value={p.id.toString()}>
                                        {p.nome} ({p.uf})
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                                <Input
                                  type="number"
                                  placeholder="Capacidade (m³)"
                                  value={editTerminalForm.capacidadeTotalM3}
                                  onChange={(e) => setEditTerminalForm({...editTerminalForm, capacidadeTotalM3: e.target.value})}
                                />
                              </div>
                              <div className="flex gap-2">
                                <Button size="sm" onClick={handleSalvarTerminal} disabled={updateTerminal.isPending} className="flex-1">
                                  <Check className="h-4 w-4 mr-1" /> Salvar
                                </Button>
                                <Button size="sm" variant="outline" onClick={() => setEditingTerminalId(null)}>
                                  <X className="h-4 w-4 mr-1" /> Cancelar
                                </Button>
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-center justify-between">
                              <div>
                                <div className="flex items-center gap-2">
                                  <Building2 className="h-4 w-4 text-primary" />
                                  <span className="font-medium">{terminal.nomeTerminal}</span>
                                </div>
                                <div className="text-xs text-muted-foreground mt-1">
                                  {terminal.nomeOperador} • {porto?.nome || 'Porto não encontrado'}
                                  {terminal.capacidadeTotalM3 && ` • ${Number(terminal.capacidadeTotalM3).toLocaleString('pt-BR')} m³`}
                                </div>
                              </div>
                              <div className="flex items-center gap-1">
                                <Button 
                                  size="icon" 
                                  variant="ghost" 
                                  onClick={() => handleEditarTerminal(terminal)}
                                  title="Editar"
                                >
                                  <Pencil className="h-4 w-4 text-blue-600" />
                                </Button>
                                <Button 
                                  size="icon" 
                                  variant="ghost" 
                                  onClick={() => setDeleteTerminalId(terminal.id)}
                                  title="Excluir"
                                >
                                  <Trash2 className="h-4 w-4 text-red-600" />
                                </Button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground italic">Nenhum terminal cadastrado</p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Dialog de confirmação de exclusão de Porto */}
      <AlertDialog open={deletePortoId !== null} onOpenChange={() => setDeletePortoId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir Porto</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir este porto? Esta ação não pode ser desfeita.
              Portos com terminais vinculados não podem ser excluídos.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction 
              onClick={() => deletePortoId && deletePorto.mutate({ id: deletePortoId })}
              className="bg-red-600 hover:bg-red-700"
            >
              {deletePorto.isPending ? "Excluindo..." : "Excluir"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Dialog de confirmação de exclusão de Terminal */}
      <AlertDialog open={deleteTerminalId !== null} onOpenChange={() => setDeleteTerminalId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir Terminal</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir este terminal? Esta ação não pode ser desfeita.
              Terminais com contratos vinculados não podem ser excluídos.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction 
              onClick={() => deleteTerminalId && deleteTerminal.mutate({ id: deleteTerminalId })}
              className="bg-red-600 hover:bg-red-700"
            >
              {deleteTerminal.isPending ? "Excluindo..." : "Excluir"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </DashboardLayout>
  );
}
