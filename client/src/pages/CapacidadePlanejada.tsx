import { useState, useMemo } from 'react';
import { trpc } from '@/lib/trpc';
import { useLocation } from 'wouter';
import { ArrowLeft, Plus, Pencil, Trash2, MapPin, Calendar, Package } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { toast } from 'sonner';

const PRODUTOS = ['Diesel S10', 'Diesel S500', 'Gasolina A', 'Gasolina C', 'Etanol', 'Jet A-1', 'Óleo Combustível', 'Nafta', 'GLP', 'Bunker', 'Outros'];

export default function CapacidadePlanejada() {
  const [, navigate] = useLocation();
  const utils = trpc.useUtils();
  const { data: portos = [] } = trpc.portos.list.useQuery();
  const { data: capacidades = [], isLoading } = trpc.capacidadePlanejada.list.useQuery();

  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const [portoId, setPortoId] = useState('');
  const [terminal, setTerminal] = useState('');
  const [produto, setProduto] = useState('');
  const [periodoInicio, setPeriodoInicio] = useState('');
  const [periodoFim, setPeriodoFim] = useState('');
  const [capacidadeDisponivel, setCapacidadeDisponivel] = useState('');
  const [observacoes, setObservacoes] = useState('');

  const createMutation = trpc.capacidadePlanejada.create.useMutation({
    onSuccess: () => {
      toast.success('Capacidade planejada cadastrada!');
      utils.capacidadePlanejada.list.invalidate();
      resetForm();
    },
    onError: (err: any) => toast.error(err.message),
  });

  const deleteMutation = trpc.capacidadePlanejada.delete.useMutation({
    onSuccess: () => {
      toast.success('Capacidade removida!');
      utils.capacidadePlanejada.list.invalidate();
      setDeleteId(null);
    },
    onError: (err: any) => toast.error(err.message),
  });

  const resetForm = () => {
    setShowForm(false);
    setEditId(null);
    setPortoId('');
    setTerminal('');
    setProduto('');
    setPeriodoInicio('');
    setPeriodoFim('');
    setCapacidadeDisponivel('');
    setObservacoes('');
  };

  const handleSubmit = () => {
    if (!portoId || !periodoInicio || !periodoFim || !capacidadeDisponivel) {
      toast.error('Preencha os campos obrigatórios');
      return;
    }
    createMutation.mutate({
      portoId: parseInt(portoId),
      produto: produto || undefined,
      periodoInicio: periodoInicio,
      periodoFim: periodoFim,
      capacidadeDisponivelM3: capacidadeDisponivel,
      observacoes: observacoes || undefined,
    });
  };

  const formatDate = (d: Date | string | null) => {
    if (!d) return '-';
    return new Date(d).toLocaleDateString('pt-BR');
  };

  const formatVolume = (v: string | null) => {
    if (!v) return '-';
    return parseFloat(v).toLocaleString('pt-BR') + ' m³';
  };

  const getPortoNome = (id: number) => {
    const porto = portos.find((p: any) => p.id === id);
    return porto ? `${(porto as any).nome} (${(porto as any).uf})` : `Porto #${id}`;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate('/importacoes')}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <MapPin className="h-6 w-6 text-green-600" />
              Capacidade Planejada de Tancagem
            </h1>
            <p className="text-muted-foreground text-sm mt-1">
              Gerencie a capacidade disponível por porto, terminal e período
            </p>
          </div>
        </div>
        <Button onClick={() => setShowForm(true)} className="gap-2">
          <Plus className="h-4 w-4" />
          Nova Capacidade
        </Button>
      </div>

      {/* Formulário de cadastro */}
      {showForm && (
        <Card className="border-green-200 bg-green-50/30">
          <CardHeader>
            <CardTitle className="text-lg">{editId ? 'Editar' : 'Nova'} Capacidade Planejada</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label>Porto *</Label>
                <Select value={portoId} onValueChange={setPortoId}>
                  <SelectTrigger><SelectValue placeholder="Selecione o porto" /></SelectTrigger>
                  <SelectContent>
                    {portos.map((p: any) => (
                      <SelectItem key={p.id} value={String(p.id)}>{p.nome} ({p.uf})</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Terminal (opcional)</Label>
                <Input placeholder="Nome do terminal" value={terminal} onChange={e => setTerminal(e.target.value)} />
              </div>
              <div>
                <Label>Produto (opcional)</Label>
                <Select value={produto} onValueChange={setProduto}>
                  <SelectTrigger><SelectValue placeholder="Todos os produtos" /></SelectTrigger>
                  <SelectContent>
                    {PRODUTOS.map(p => (
                      <SelectItem key={p} value={p}>{p}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label>Período Início *</Label>
                <Input type="date" value={periodoInicio} onChange={e => setPeriodoInicio(e.target.value)} />
              </div>
              <div>
                <Label>Período Fim *</Label>
                <Input type="date" value={periodoFim} onChange={e => setPeriodoFim(e.target.value)} />
              </div>
              <div>
                <Label>Capacidade Disponível (m³) *</Label>
                <Input type="number" placeholder="0" value={capacidadeDisponivel} onChange={e => setCapacidadeDisponivel(e.target.value)} />
              </div>
            </div>
            <div>
              <Label>Observações</Label>
              <Textarea placeholder="Observações sobre a capacidade..." value={observacoes} onChange={e => setObservacoes(e.target.value)} />
            </div>
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={resetForm}>Cancelar</Button>
              <Button onClick={handleSubmit} disabled={createMutation.isPending}>
                {createMutation.isPending ? 'Salvando...' : 'Salvar'}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Listagem */}
      {isLoading ? (
        <div className="text-center py-12 text-muted-foreground">Carregando...</div>
      ) : capacidades.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <MapPin className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
            <h3 className="text-lg font-semibold mb-2">Nenhuma capacidade cadastrada</h3>
            <p className="text-muted-foreground mb-4">
              Cadastre a capacidade disponível de tancagem por porto e período para que a análise de importações funcione corretamente.
            </p>
            <Button onClick={() => setShowForm(true)} className="gap-2">
              <Plus className="h-4 w-4" />
              Cadastrar Capacidade
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50">
                  <th className="text-left p-3 font-medium">Porto</th>
                  <th className="text-left p-3 font-medium">Terminal</th>
                  <th className="text-left p-3 font-medium">Produto</th>
                  <th className="text-left p-3 font-medium">Período</th>
                  <th className="text-left p-3 font-medium">Capacidade</th>
                  <th className="text-left p-3 font-medium">Obs.</th>
                  <th className="p-3 w-20">Ações</th>
                </tr>
              </thead>
              <tbody>
                {capacidades.map((cap: any) => (
                  <tr key={cap.id} className="border-b hover:bg-muted/30">
                    <td className="p-3 font-medium">{getPortoNome(cap.portoId)}</td>
                    <td className="p-3">{cap.terminal || '-'}</td>
                    <td className="p-3">
                      {cap.produto ? (
                        <Badge variant="outline" className="text-xs">{cap.produto}</Badge>
                      ) : (
                        <span className="text-muted-foreground">Todos</span>
                      )}
                    </td>
                    <td className="p-3 text-xs">
                      <div className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {formatDate(cap.periodoInicio)} - {formatDate(cap.periodoFim)}
                      </div>
                    </td>
                    <td className="p-3 font-semibold text-green-700">{formatVolume(cap.capacidadeDisponivelM3)}</td>
                    <td className="p-3 text-xs text-muted-foreground max-w-[200px] truncate">{cap.observacoes || '-'}</td>
                    <td className="p-3">
                      <div className="flex gap-1">
                        <Button variant="ghost" size="icon" className="h-7 w-7 text-red-500 hover:text-red-700" onClick={() => setDeleteId(cap.id)}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Dialog de confirmação de exclusão */}
      <Dialog open={deleteId !== null} onOpenChange={() => setDeleteId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirmar Exclusão</DialogTitle>
          </DialogHeader>
          <p className="text-muted-foreground">Tem certeza que deseja excluir esta capacidade planejada?</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteId(null)}>Cancelar</Button>
            <Button variant="destructive" onClick={() => deleteId && deleteMutation.mutate({ id: deleteId })} disabled={deleteMutation.isPending}>
              {deleteMutation.isPending ? 'Excluindo...' : 'Excluir'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
