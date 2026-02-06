import { useState, useMemo } from 'react';
import { trpc } from '@/lib/trpc';
import { useLocation, useParams } from 'wouter';
import { Ship, ArrowLeft, Trash2, Save, Plus, Upload, Download, CheckCircle2, XCircle, AlertTriangle, Clock, FileText, MapPin, Package, Building2, DollarSign, Shield, ChevronDown, ChevronUp, Pencil, X, Anchor, Eye } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from 'sonner';

const STATUS_CONFIG: Record<string, { label: string; color: string; bgColor: string }> = {
  DRAFT: { label: 'Rascunho', color: 'text-gray-600', bgColor: 'bg-gray-100' },
  IN_PROGRESS: { label: 'Em Negociação', color: 'text-blue-600', bgColor: 'bg-blue-100' },
  APPROVED: { label: 'Aprovado', color: 'text-green-600', bgColor: 'bg-green-100' },
  FIXED_CONFIRMED: { label: 'Confirmado', color: 'text-purple-600', bgColor: 'bg-purple-100' },
  CANCELLED: { label: 'Cancelado', color: 'text-red-600', bgColor: 'bg-red-100' },
  EXECUTED: { label: 'Executado', color: 'text-teal-600', bgColor: 'bg-teal-100' },
  CLOSED: { label: 'Encerrado', color: 'text-gray-500', bgColor: 'bg-gray-100' },
};

const STATUS_FLOW = ['DRAFT', 'IN_PROGRESS', 'APPROVED', 'FIXED_CONFIRMED', 'EXECUTED', 'CLOSED'];

const TIPO_OP_LABELS: Record<string, string> = {
  DESCARREGA: 'Descarrega',
  PASSA: 'Passa',
  POSSIVEL_DESCARREGA: 'Possível Descarrega',
};

const PRODUTOS = ['Diesel S10', 'Diesel S500', 'Gasolina A', 'Gasolina C', 'Etanol', 'Jet A-1', 'Óleo Combustível', 'Nafta', 'GLP', 'Bunker', 'Outros'];

export default function DetalheImportacao() {
  const [, navigate] = useLocation();
  const params = useParams<{ id: string }>();
  const id = parseInt(params.id || '0');

  const { data: oportunidade, isLoading, refetch } = trpc.importacoes.byId.useQuery({ id }, { enabled: id > 0 });
  const { data: analise } = trpc.importacoes.analiseTancagem.useQuery({ oportunidadeId: id }, { enabled: id > 0 });
  const { data: conflitos = [] } = trpc.importacoes.conflitoDatas.useQuery({ oportunidadeId: id }, { enabled: id > 0 });
  const { data: portosData = [] } = trpc.portos.list.useQuery();

  const updateMutation = trpc.importacoes.update.useMutation();
  const deleteMutation = trpc.importacoes.delete.useMutation();
  const createPortCallMutation = trpc.portCalls.create.useMutation();
  const updatePortCallMutation = trpc.portCalls.update.useMutation();
  const deletePortCallMutation = trpc.portCalls.delete.useMutation();

  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showAddPortCall, setShowAddPortCall] = useState(false);
  const [editingSection, setEditingSection] = useState<string | null>(null);
  const [editingPortCallId, setEditingPortCallId] = useState<number | null>(null);
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    dados: true, volumes: true, tancagem: true, roteiro: true, analise: true, checklist: true, custos: true, auditoria: true, documentos: true,
  });

  // Edit form states
  const [editForm, setEditForm] = useState<Record<string, any>>({});
  const [editPortCallForm, setEditPortCallForm] = useState<Record<string, any>>({});

  // Port Call form
  const [newPortCall, setNewPortCall] = useState({
    portoId: '', tipoOperacao: 'DESCARREGA', etaPrevisto: '', etbPrevisto: '', etdPrevisto: '', volumePrevistoM3: '',
  });

  const toggleSection = (key: string) => {
    setExpandedSections(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const formatVolume = (v: string | number | null) => {
    if (!v) return '-';
    return parseFloat(String(v)).toLocaleString('pt-BR') + ' m³';
  };

  const formatDate = (d: Date | string | null) => {
    if (!d) return '-';
    return new Date(d).toLocaleDateString('pt-BR');
  };

  const formatDateTime = (d: Date | string | null) => {
    if (!d) return '-';
    return new Date(d).toLocaleString('pt-BR');
  };

  const formatCurrency = (v: string | number | null) => {
    if (!v) return '-';
    return 'R$ ' + parseFloat(String(v)).toLocaleString('pt-BR', { minimumFractionDigits: 2 });
  };

  const toDateTimeLocal = (d: Date | string | null) => {
    if (!d) return '';
    const dt = new Date(d);
    return dt.toISOString().slice(0, 16);
  };

  const startEditing = (section: string) => {
    if (!oportunidade) return;
    if (section === 'dados') {
      setEditForm({
        nomeNavio: oportunidade.nomeNavio,
        produto: oportunidade.produto,
        fornecedorTrader: oportunidade.fornecedorTrader || '',
        incotermModalidade: oportunidade.incotermModalidade || '',
        densidadeTempRef: oportunidade.densidadeTempRef || '',
        deadlineValidadeOferta: toDateTimeLocal(oportunidade.deadlineValidadeOferta),
        observacoesDeal: oportunidade.observacoesDeal || '',
        responsavelTancagem: oportunidade.responsavelTancagem,
      });
    } else if (section === 'volumes') {
      setEditForm({
        volumeTotalNavioM3: oportunidade.volumeTotalNavioM3 || '',
        volumeAlvoNegociadoM3: oportunidade.volumeAlvoNegociadoM3 || '',
        toleranciaVolumePercent: oportunidade.toleranciaVolumePercent || '',
        volumeConfirmadoM3: oportunidade.volumeConfirmadoM3 || '',
      });
    } else if (section === 'custos') {
      setEditForm({
        custoEstimadoTancagemAdicional: oportunidade.custoEstimadoTancagemAdicional || '',
        custoEstimadoRiscoDemurrage: oportunidade.custoEstimadoRiscoDemurrage || '',
      });
    }
    setEditingSection(section);
  };

  const cancelEditing = () => {
    setEditingSection(null);
    setEditForm({});
  };

  const saveEditing = async () => {
    try {
      const updateData: Record<string, any> = { id };
      Object.entries(editForm).forEach(([key, value]) => {
        if (key === 'deadlineValidadeOferta' && value) {
          updateData[key] = new Date(value);
        } else if (key === 'deadlineValidadeOferta' && !value) {
          updateData[key] = null;
        } else {
          updateData[key] = value || undefined;
        }
      });
      await updateMutation.mutateAsync(updateData as any);
      toast.success('Dados atualizados com sucesso');
      setEditingSection(null);
      setEditForm({});
      refetch();
    } catch {
      toast.error('Erro ao salvar alterações');
    }
  };

  const startEditingPortCall = (pc: any) => {
    setEditPortCallForm({
      portoId: String(pc.portoId),
      tipoOperacao: pc.tipoOperacao,
      etaPrevisto: toDateTimeLocal(pc.etaPrevisto),
      etbPrevisto: toDateTimeLocal(pc.etbPrevisto),
      etdPrevisto: toDateTimeLocal(pc.etdPrevisto),
      volumePrevistoM3: pc.volumePrevistoM3 || '',
    });
    setEditingPortCallId(pc.id);
  };

  const savePortCallEdit = async (pcId: number) => {
    try {
      await updatePortCallMutation.mutateAsync({
        id: pcId,
        portoId: parseInt(editPortCallForm.portoId),
        tipoOperacao: editPortCallForm.tipoOperacao as 'DESCARREGA' | 'PASSA' | 'POSSIVEL_DESCARREGA',
        etaPrevisto: editPortCallForm.etaPrevisto ? new Date(editPortCallForm.etaPrevisto) : null,
        etbPrevisto: editPortCallForm.etbPrevisto ? new Date(editPortCallForm.etbPrevisto) : null,
        etdPrevisto: editPortCallForm.etdPrevisto ? new Date(editPortCallForm.etdPrevisto) : null,
        volumePrevistoM3: editPortCallForm.volumePrevistoM3 || undefined,
      });
      toast.success('Port call atualizado');
      setEditingPortCallId(null);
      refetch();
    } catch {
      toast.error('Erro ao atualizar port call');
    }
  };

  const handleStatusChange = async (newStatus: string) => {
    if (!oportunidade) return;
    if (['APPROVED', 'FIXED_CONFIRMED', 'EXECUTED', 'CLOSED'].includes(newStatus)) {
      if (!oportunidade.fornecedorTrader) { toast.error('Fornecedor é obrigatório para este status'); return; }
      if (!oportunidade.portCalls || oportunidade.portCalls.length === 0) { toast.error('É necessário ao menos um port call'); return; }
    }
    const updateData: Record<string, unknown> = { id, status: newStatus };
    if (newStatus === 'APPROVED') updateData.dataAprovacao = new Date();
    else if (newStatus === 'FIXED_CONFIRMED') updateData.dataFechamento = new Date();
    else if (newStatus === 'EXECUTED') updateData.dataExecucao = new Date();
    try {
      await updateMutation.mutateAsync(updateData as any);
      toast.success(`Status alterado para ${STATUS_CONFIG[newStatus]?.label}`);
      refetch();
    } catch { toast.error('Erro ao alterar status'); }
  };

  const handleChecklistChange = async (field: string, value: boolean) => {
    try {
      await updateMutation.mutateAsync({ id, [field]: value ? 1 : 0 } as any);
      refetch();
    } catch { toast.error('Erro ao atualizar checklist'); }
  };

  const handleAddPortCall = async () => {
    if (!newPortCall.portoId) { toast.error('Selecione um porto'); return; }
    try {
      const nextSeq = (oportunidade?.portCalls?.length || 0) + 1;
      await createPortCallMutation.mutateAsync({
        oportunidadeId: id, sequencia: nextSeq,
        portoId: parseInt(newPortCall.portoId),
        tipoOperacao: newPortCall.tipoOperacao as 'DESCARREGA' | 'PASSA' | 'POSSIVEL_DESCARREGA',
        etaPrevisto: newPortCall.etaPrevisto ? new Date(newPortCall.etaPrevisto) : undefined,
        etbPrevisto: newPortCall.etbPrevisto ? new Date(newPortCall.etbPrevisto) : undefined,
        etdPrevisto: newPortCall.etdPrevisto ? new Date(newPortCall.etdPrevisto) : undefined,
        volumePrevistoM3: newPortCall.volumePrevistoM3 || undefined,
      });
      toast.success('Port call adicionado');
      setShowAddPortCall(false);
      setNewPortCall({ portoId: '', tipoOperacao: 'DESCARREGA', etaPrevisto: '', etbPrevisto: '', etdPrevisto: '', volumePrevistoM3: '' });
      refetch();
    } catch { toast.error('Erro ao adicionar port call'); }
  };

  const handleDeletePortCall = async (pcId: number) => {
    try { await deletePortCallMutation.mutateAsync({ id: pcId }); toast.success('Port call removido'); refetch(); }
    catch { toast.error('Erro ao remover port call'); }
  };

  const handleDelete = async () => {
    try { await deleteMutation.mutateAsync({ id }); toast.success('Oportunidade excluída'); navigate('/importacoes'); }
    catch { toast.error('Erro ao excluir'); }
  };

  const handleRecapUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const formData = new FormData();
      formData.append('file', file);
      const response = await fetch('/api/upload', { method: 'POST', body: formData });
      if (response.ok) {
        const result = await response.json();
        await updateMutation.mutateAsync({ id, recapFileUrl: result.url, recapFileKey: result.key, recapNomeOriginal: file.name });
        toast.success('Recap anexado com sucesso');
        refetch();
      } else {
        toast.error('Erro no upload do arquivo');
      }
    } catch { toast.error('Erro ao fazer upload do recap'); }
  };

  if (isLoading) return <div className="text-center py-12">Carregando...</div>;
  if (!oportunidade) return <div className="text-center py-12">Oportunidade não encontrada</div>;

  const status = STATUS_CONFIG[oportunidade.status] || STATUS_CONFIG.DRAFT;
  const currentStatusIndex = STATUS_FLOW.indexOf(oportunidade.status);
  const canAdvance = currentStatusIndex >= 0 && currentStatusIndex < STATUS_FLOW.length - 1;
  const nextStatus = canAdvance ? STATUS_FLOW[currentStatusIndex + 1] : null;

  const SectionHeader = ({ title, icon: Icon, sectionKey, editable = false }: { title: string; icon: any; sectionKey: string; editable?: boolean }) => (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2 cursor-pointer flex-1" onClick={() => toggleSection(sectionKey)}>
        <CardTitle className="text-lg flex items-center gap-2">
          <Icon className="h-5 w-5" />
          {title}
        </CardTitle>
        {expandedSections[sectionKey] ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
      </div>
      {editable && expandedSections[sectionKey] && editingSection !== sectionKey && (
        <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); startEditing(sectionKey); }} className="gap-1 text-blue-600">
          <Pencil className="h-3.5 w-3.5" /> Editar
        </Button>
      )}
      {editingSection === sectionKey && (
        <div className="flex gap-1">
          <Button variant="ghost" size="sm" onClick={cancelEditing} className="gap-1 text-muted-foreground"><X className="h-3.5 w-3.5" /> Cancelar</Button>
          <Button size="sm" onClick={saveEditing} className="gap-1"><Save className="h-3.5 w-3.5" /> Salvar</Button>
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate('/importacoes')}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <p className="text-sm text-muted-foreground font-mono">{oportunidade.codigoOportunidade}</p>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Ship className="h-6 w-6 text-blue-600" />
              {oportunidade.nomeNavio}
            </h1>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge className={`${status.bgColor} ${status.color} border-0 text-sm px-3 py-1`}>{status.label}</Badge>
          <Button variant="ghost" size="icon" className="text-red-500" onClick={() => setShowDeleteDialog(true)}>
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Status Flow */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center gap-2 overflow-x-auto">
            {STATUS_FLOW.map((s, i) => {
              const cfg = STATUS_CONFIG[s];
              const isActive = s === oportunidade.status;
              const isPast = STATUS_FLOW.indexOf(oportunidade.status) > i;
              return (
                <div key={s} className="flex items-center gap-2">
                  <div className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap ${
                    isActive ? `${cfg.bgColor} ${cfg.color} ring-2 ring-offset-1 ring-current` :
                    isPast ? 'bg-green-100 text-green-600' : 'bg-muted text-muted-foreground'
                  }`}>
                    {isPast && <CheckCircle2 className="h-3 w-3 inline mr-1" />}
                    {cfg.label}
                  </div>
                  {i < STATUS_FLOW.length - 1 && <div className="w-4 h-px bg-border" />}
                </div>
              );
            })}
          </div>
          <div className="flex gap-2 mt-3">
            {canAdvance && nextStatus && (
              <Button size="sm" onClick={() => handleStatusChange(nextStatus)} className="gap-1">
                Avançar para {STATUS_CONFIG[nextStatus]?.label}
              </Button>
            )}
            {oportunidade.status !== 'CANCELLED' && oportunidade.status !== 'CLOSED' && (
              <Button size="sm" variant="destructive" onClick={() => handleStatusChange('CANCELLED')} className="gap-1">
                <XCircle className="h-3 w-3" /> Cancelar
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Dados Gerais - Editável */}
      <Card>
        <CardHeader><SectionHeader title="Dados Gerais" icon={Ship} sectionKey="dados" editable /></CardHeader>
        {expandedSections.dados && (
          <CardContent>
            {editingSection === 'dados' ? (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                <div><Label className="text-xs">Nome do Navio</Label><Input value={editForm.nomeNavio} onChange={e => setEditForm(f => ({ ...f, nomeNavio: e.target.value }))} /></div>
                <div><Label className="text-xs">Produto</Label>
                  <Select value={editForm.produto} onValueChange={v => setEditForm(f => ({ ...f, produto: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{PRODUTOS.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div><Label className="text-xs">Fornecedor</Label><Input value={editForm.fornecedorTrader} onChange={e => setEditForm(f => ({ ...f, fornecedorTrader: e.target.value }))} /></div>
                <div><Label className="text-xs">Incoterm</Label><Input value={editForm.incotermModalidade} onChange={e => setEditForm(f => ({ ...f, incotermModalidade: e.target.value }))} /></div>
                <div><Label className="text-xs">Densidade</Label><Input value={editForm.densidadeTempRef} onChange={e => setEditForm(f => ({ ...f, densidadeTempRef: e.target.value }))} /></div>
                <div><Label className="text-xs">Deadline Oferta</Label><Input type="datetime-local" value={editForm.deadlineValidadeOferta} onChange={e => setEditForm(f => ({ ...f, deadlineValidadeOferta: e.target.value }))} /></div>
                <div><Label className="text-xs">Tancagem</Label>
                  <Select value={editForm.responsavelTancagem} onValueChange={v => setEditForm(f => ({ ...f, responsavelTancagem: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="NOSSA">Nossa Tancagem</SelectItem>
                      <SelectItem value="FORNECEDOR">Fornecedor</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="col-span-full"><Label className="text-xs">Observações</Label><Textarea value={editForm.observacoesDeal} onChange={e => setEditForm(f => ({ ...f, observacoesDeal: e.target.value }))} /></div>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
                  <div><span className="text-muted-foreground">Produto</span><p className="font-medium">{oportunidade.produto}</p></div>
                  <div><span className="text-muted-foreground">Fornecedor</span><p className="font-medium">{oportunidade.fornecedorTrader || '-'}</p></div>
                  <div><span className="text-muted-foreground">Incoterm</span><p className="font-medium">{oportunidade.incotermModalidade || '-'}</p></div>
                  <div><span className="text-muted-foreground">Densidade</span><p className="font-medium">{oportunidade.densidadeTempRef || '-'}</p></div>
                  <div><span className="text-muted-foreground">Deadline Oferta</span><p className="font-medium">{formatDateTime(oportunidade.deadlineValidadeOferta)}</p></div>
                  <div><span className="text-muted-foreground">Tancagem</span>
                    <Badge variant={oportunidade.responsavelTancagem === 'NOSSA' ? 'default' : 'secondary'}>{oportunidade.responsavelTancagem}</Badge>
                  </div>
                </div>
                {oportunidade.observacoesDeal && (
                  <div className="mt-4 p-3 bg-muted/50 rounded-lg">
                    <span className="text-xs text-muted-foreground">Observações</span>
                    <p className="text-sm mt-1">{oportunidade.observacoesDeal}</p>
                  </div>
                )}

                {/* Portos Alternativos */}
                {oportunidade.portosAlternativos && oportunidade.portosAlternativos.length > 0 && (
                  <div className="mt-4 p-3 bg-blue-50/50 rounded-lg border border-blue-100">
                    <span className="text-xs text-muted-foreground">Portos Alternativos</span>
                    <div className="flex flex-wrap gap-1.5 mt-1.5">
                      {oportunidade.portosAlternativos.map((pa: any) => (
                        <Badge key={pa.portoId} variant="outline" className="text-xs">
                          <MapPin className="h-2.5 w-2.5 mr-1" />
                          {pa.portoNome} ({pa.portoUf})
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {/* Terminal do Fornecedor */}
                {oportunidade.responsavelTancagem === 'FORNECEDOR' && oportunidade.portoTerminalFornecedor && (
                  <div className="mt-4 p-3 bg-gray-50 rounded-lg border border-gray-200">
                    <span className="text-xs text-muted-foreground">Porto / Terminal do Fornecedor</span>
                    <p className="text-sm font-medium mt-1">{oportunidade.portoTerminalFornecedor}</p>
                  </div>
                )}
              </>
            )}
          </CardContent>
        )}
      </Card>

      {/* Volumes - Editável */}
      <Card>
        <CardHeader><SectionHeader title="Volumes" icon={Package} sectionKey="volumes" editable /></CardHeader>
        {expandedSections.volumes && (
          <CardContent>
            {editingSection === 'volumes' ? (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div><Label className="text-xs">Volume Total Navio (m³)</Label><Input type="number" value={editForm.volumeTotalNavioM3} onChange={e => setEditForm(f => ({ ...f, volumeTotalNavioM3: e.target.value }))} /></div>
                <div><Label className="text-xs">Volume Alvo (m³)</Label><Input type="number" value={editForm.volumeAlvoNegociadoM3} onChange={e => setEditForm(f => ({ ...f, volumeAlvoNegociadoM3: e.target.value }))} /></div>
                <div><Label className="text-xs">Tolerância (%)</Label><Input type="number" value={editForm.toleranciaVolumePercent} onChange={e => setEditForm(f => ({ ...f, toleranciaVolumePercent: e.target.value }))} /></div>
                <div><Label className="text-xs">Volume Confirmado (m³)</Label><Input type="number" value={editForm.volumeConfirmadoM3} onChange={e => setEditForm(f => ({ ...f, volumeConfirmadoM3: e.target.value }))} /></div>
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div className="p-3 bg-blue-50 rounded-lg"><span className="text-xs text-muted-foreground">Volume Total Navio</span><p className="font-bold text-lg">{formatVolume(oportunidade.volumeTotalNavioM3)}</p></div>
                <div className="p-3 bg-green-50 rounded-lg"><span className="text-xs text-muted-foreground">Volume Alvo</span><p className="font-bold text-lg">{formatVolume(oportunidade.volumeAlvoNegociadoM3)}</p></div>
                <div className="p-3 bg-purple-50 rounded-lg"><span className="text-xs text-muted-foreground">Tolerância</span><p className="font-bold text-lg">{oportunidade.toleranciaVolumePercent ? `${oportunidade.toleranciaVolumePercent}%` : '-'}</p></div>
                <div className="p-3 bg-teal-50 rounded-lg"><span className="text-xs text-muted-foreground">Vol. Confirmado</span><p className="font-bold text-lg">{formatVolume(oportunidade.volumeConfirmadoM3)}</p></div>
              </div>
            )}
          </CardContent>
        )}
      </Card>

      {/* Roteiro (Port Calls) - Editável inline */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <SectionHeader title="Roteiro do Navio" icon={MapPin} sectionKey="roteiro" />
            <Button variant="outline" size="sm" onClick={() => setShowAddPortCall(true)} className="gap-1">
              <Plus className="h-4 w-4" /> Adicionar
            </Button>
          </div>
        </CardHeader>
        {expandedSections.roteiro && (
          <CardContent>
            {oportunidade.portCalls && oportunidade.portCalls.length > 0 ? (
              <div className="space-y-3">
                {oportunidade.portCalls.map((pc) => (
                  <div key={pc.id} className="p-3 border rounded-lg">
                    {editingPortCallId === pc.id ? (
                      <div className="space-y-3">
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                          <div>
                            <Label className="text-xs">Porto</Label>
                            <Select value={editPortCallForm.portoId} onValueChange={v => setEditPortCallForm((f: any) => ({ ...f, portoId: v }))}>
                              <SelectTrigger><SelectValue /></SelectTrigger>
                              <SelectContent>{portosData.map((p: any) => <SelectItem key={p.id} value={String(p.id)}>{p.nome} ({p.uf})</SelectItem>)}</SelectContent>
                            </Select>
                          </div>
                          <div>
                            <Label className="text-xs">Operação</Label>
                            <Select value={editPortCallForm.tipoOperacao} onValueChange={v => setEditPortCallForm((f: any) => ({ ...f, tipoOperacao: v }))}>
                              <SelectTrigger><SelectValue /></SelectTrigger>
                              <SelectContent>
                                <SelectItem value="DESCARREGA">Descarrega</SelectItem>
                                <SelectItem value="PASSA">Passa</SelectItem>
                                <SelectItem value="POSSIVEL_DESCARREGA">Possível Descarrega</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div><Label className="text-xs">Volume (m³)</Label><Input type="number" value={editPortCallForm.volumePrevistoM3} onChange={e => setEditPortCallForm((f: any) => ({ ...f, volumePrevistoM3: e.target.value }))} /></div>
                        </div>
                        <div className="grid grid-cols-3 gap-3">
                          <div><Label className="text-xs">ETA</Label><Input type="datetime-local" value={editPortCallForm.etaPrevisto} onChange={e => setEditPortCallForm((f: any) => ({ ...f, etaPrevisto: e.target.value }))} /></div>
                          <div><Label className="text-xs">ETB</Label><Input type="datetime-local" value={editPortCallForm.etbPrevisto} onChange={e => setEditPortCallForm((f: any) => ({ ...f, etbPrevisto: e.target.value }))} /></div>
                          <div><Label className="text-xs">ETD</Label><Input type="datetime-local" value={editPortCallForm.etdPrevisto} onChange={e => setEditPortCallForm((f: any) => ({ ...f, etdPrevisto: e.target.value }))} /></div>
                        </div>
                        <div className="flex gap-2 justify-end">
                          <Button variant="ghost" size="sm" onClick={() => setEditingPortCallId(null)}>Cancelar</Button>
                          <Button size="sm" onClick={() => savePortCallEdit(pc.id)} className="gap-1"><Save className="h-3 w-3" /> Salvar</Button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-start gap-3">
                        <div className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 text-blue-600 font-bold text-sm shrink-0">{pc.sequencia}</div>
                        <div className="flex-1 grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
                          <div><span className="text-xs text-muted-foreground">Porto</span><p className="font-medium">{pc.portoNome} ({pc.portoUf})</p></div>
                          <div><span className="text-xs text-muted-foreground">Operação</span>
                            <Badge variant={pc.tipoOperacao === 'DESCARREGA' ? 'default' : pc.tipoOperacao === 'POSSIVEL_DESCARREGA' ? 'outline' : 'secondary'} className="text-xs">{TIPO_OP_LABELS[pc.tipoOperacao] || pc.tipoOperacao}</Badge>
                          </div>
                          <div><span className="text-xs text-muted-foreground">ETA</span><p className="font-medium">{formatDateTime(pc.etaPrevisto)}</p></div>
                          <div><span className="text-xs text-muted-foreground">ETB</span><p className="font-medium">{formatDateTime(pc.etbPrevisto)}</p></div>
                          {pc.volumePrevistoM3 && <div><span className="text-xs text-muted-foreground">Volume</span><p className="font-medium">{formatVolume(pc.volumePrevistoM3)}</p></div>}
                        </div>
                        <div className="flex gap-1 shrink-0">
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-blue-500" onClick={() => startEditingPortCall(pc)}><Pencil className="h-3.5 w-3.5" /></Button>
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-red-500" onClick={() => handleDeletePortCall(pc.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center text-muted-foreground py-4">Nenhum port call cadastrado</p>
            )}
          </CardContent>
        )}
      </Card>

      {/* Análise de Tancagem */}
      {oportunidade.responsavelTancagem === 'NOSSA' && analise && analise.tipo === 'NOSSA' && (
        <Card>
          <CardHeader><SectionHeader title="Análise de Tancagem" icon={AlertTriangle} sectionKey="analise" /></CardHeader>
          {expandedSections.analise && (
            <CardContent className="space-y-4">
              <div className="flex gap-4">
                <div className={`flex-1 p-3 rounded-lg ${analise.resumo.gap > 0 ? 'bg-red-50 border border-red-200' : 'bg-green-50 border border-green-200'}`}>
                  <div className="flex items-center gap-2 mb-1">
                    {analise.resumo.gap > 0 ? <AlertTriangle className="h-4 w-4 text-red-500" /> : <CheckCircle2 className="h-4 w-4 text-green-500" />}
                    <span className="font-semibold text-sm">{analise.resumo.gap > 0 ? 'Ação Pendente' : 'Capacidade OK'}</span>
                  </div>
                  <p className="text-xs text-muted-foreground">{analise.resumo.ok} portos OK · {analise.resumo.gap} portos com GAP</p>
                </div>
              </div>
              {analise.portos.map((porto: any, i: number) => (
                <div key={i} className={`p-4 rounded-lg border ${porto.resultado === 'OK' ? 'border-green-200 bg-green-50/50' : 'border-red-200 bg-red-50/50'}`}>
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-semibold flex items-center gap-2"><MapPin className="h-4 w-4" />{porto.portoNome} ({porto.portoUf})</h4>
                    <Badge variant={porto.resultado === 'OK' ? 'default' : 'destructive'}>{porto.resultado}</Badge>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                    <div><span className="text-xs text-muted-foreground">Necessário</span><p className="font-medium">{formatVolume(porto.volumeNecessarioM3)}</p></div>
                    <div><span className="text-xs text-muted-foreground">Contratado</span><p className="font-medium">{formatVolume(porto.capacidadeContratadaM3)}</p></div>
                    <div><span className="text-xs text-muted-foreground">Planejado</span><p className="font-medium">{formatVolume(porto.capacidadePlanejadaM3)}</p></div>
                    <div><span className="text-xs text-muted-foreground">Disponível Total</span><p className="font-medium">{formatVolume(porto.capacidadeDisponivelM3)}</p></div>
                  </div>
                  {porto.resultado === 'GAP' && (
                    <div className="mt-2 p-2 bg-red-100 rounded text-sm text-red-700">
                      <div className="flex items-center justify-between">
                        <strong>GAP: {formatVolume(porto.gapM3)}</strong>
                        <Badge variant={porto.risco === 'ALTO' ? 'destructive' : 'outline'} className="text-xs">
                          Risco {porto.risco}
                        </Badge>
                      </div>
                      <p className="mt-1 text-xs">
                        Ação sugerida: {porto.risco === 'ALTO' 
                          ? 'Urgente — contratar tancagem adicional imediatamente ou renegociar volume' 
                          : 'Cotar tancagem adicional em terminais da região ou considerar portos alternativos'}
                      </p>
                    </div>
                  )}
                  {porto.resultado === 'OK' && (
                    <div className="mt-2 p-2 bg-green-100 rounded text-sm text-green-700">
                      Capacidade suficiente. Margem: {formatVolume(porto.capacidadeDisponivelM3 - porto.volumeNecessarioM3)}
                    </div>
                  )}
                </div>
              ))}
            </CardContent>
          )}
        </Card>
      )}

      {oportunidade.responsavelTancagem === 'FORNECEDOR' && (
        <Card>
          <CardContent className="p-6 text-center text-muted-foreground">
            <Building2 className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p>Tancagem sob responsabilidade do fornecedor — análise de capacidade não aplicável</p>
            {oportunidade.portoTerminalFornecedor && (
              <p className="mt-2 text-sm font-medium text-foreground">Terminal: {oportunidade.portoTerminalFornecedor}</p>
            )}
          </CardContent>
        </Card>
      )}

      {/* Conflito de Datas */}
      {conflitos.length > 0 && (
        <Card className="border-amber-300">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2 text-amber-700">
              <AlertTriangle className="h-5 w-5" />
              Conflito de Datas ({conflitos.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {conflitos.map((c: any, i: number) => (
              <div key={i} className={`p-3 rounded-lg border ${c.risco === 'ALTO' ? 'bg-red-50 border-red-200' : 'bg-amber-50 border-amber-200'}`}>
                <div className="flex items-center justify-between mb-1">
                  <span className="font-semibold text-sm">{c.portoNome}</span>
                  <Badge variant={c.risco === 'ALTO' ? 'destructive' : 'outline'} className="text-xs">Risco {c.risco}</Badge>
                </div>
                <p className="text-sm text-muted-foreground">
                  Navio <strong>{c.navioConflitante}</strong> ({c.oportunidadeConflitante}) com ETA em {new Date(c.outraEta).toLocaleDateString('pt-BR')}
                  — diferença de <strong>{c.diasDiferenca} dia(s)</strong>
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Checklist */}
      <Card>
        <CardHeader><SectionHeader title="Checklist de Aprovação" icon={Shield} sectionKey="checklist" /></CardHeader>
        {expandedSections.checklist && (
          <CardContent className="space-y-3">
            {[
              { field: 'chkPrecoCondicaoOk', label: 'Preço e condição comercial OK', value: oportunidade.chkPrecoCondicaoOk },
              { field: 'chkCreditoRiscoFornecedorOk', label: 'Crédito e risco do fornecedor OK', value: oportunidade.chkCreditoRiscoFornecedorOk },
              { field: 'chkLogisticaSlotOk', label: 'Logística e slot de descarga OK', value: oportunidade.chkLogisticaSlotOk },
              ...(oportunidade.responsavelTancagem === 'NOSSA' ? [{ field: 'chkTancagemOk', label: 'Tancagem disponível OK', value: oportunidade.chkTancagemOk }] : []),
              { field: 'chkDocumentosOk', label: 'Documentos e compliance OK', value: oportunidade.chkDocumentosOk },
            ].map(item => (
              <div key={item.field} className="flex items-center gap-3 p-2 rounded hover:bg-muted/50">
                <Checkbox checked={item.value === 1} onCheckedChange={(checked) => handleChecklistChange(item.field, !!checked)} />
                <span className="text-sm">{item.label}</span>
              </div>
            ))}
          </CardContent>
        )}
      </Card>

      {/* Custos - Editável */}
      <Card>
        <CardHeader><SectionHeader title="Custos-chave" icon={DollarSign} sectionKey="custos" editable /></CardHeader>
        {expandedSections.custos && (
          <CardContent>
            {editingSection === 'custos' ? (
              <div className="grid grid-cols-2 gap-4">
                <div><Label className="text-xs">Tancagem Adicional (R$)</Label><Input type="number" step="0.01" value={editForm.custoEstimadoTancagemAdicional} onChange={e => setEditForm(f => ({ ...f, custoEstimadoTancagemAdicional: e.target.value }))} /></div>
                <div><Label className="text-xs">Risco Demurrage (R$)</Label><Input type="number" step="0.01" value={editForm.custoEstimadoRiscoDemurrage} onChange={e => setEditForm(f => ({ ...f, custoEstimadoRiscoDemurrage: e.target.value }))} /></div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="p-3 bg-orange-50 rounded-lg"><span className="text-xs text-muted-foreground">Tancagem Adicional</span><p className="font-bold text-lg">{formatCurrency(oportunidade.custoEstimadoTancagemAdicional)}</p></div>
                <div className="p-3 bg-red-50 rounded-lg"><span className="text-xs text-muted-foreground">Risco Demurrage</span><p className="font-bold text-lg">{formatCurrency(oportunidade.custoEstimadoRiscoDemurrage)}</p></div>
              </div>
            )}
          </CardContent>
        )}
      </Card>

      {/* Auditoria */}
      <Card>
        <CardHeader><SectionHeader title="Auditoria" icon={Clock} sectionKey="auditoria" /></CardHeader>
        {expandedSections.auditoria && (
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div><span className="text-muted-foreground text-xs">Criado em</span><p className="font-medium">{formatDateTime(oportunidade.dataCriacao)}</p></div>
              <div><span className="text-muted-foreground text-xs">Aprovado em</span><p className="font-medium">{formatDateTime(oportunidade.dataAprovacao)}</p></div>
              <div><span className="text-muted-foreground text-xs">Confirmado em</span><p className="font-medium">{formatDateTime(oportunidade.dataFechamento)}</p></div>
              <div><span className="text-muted-foreground text-xs">Executado em</span><p className="font-medium">{formatDateTime(oportunidade.dataExecucao)}</p></div>
            </div>
            <div className="grid grid-cols-2 gap-4 text-sm pt-2 border-t">
              <div><span className="text-muted-foreground text-xs">Última atualização</span><p className="font-medium">{formatDateTime(oportunidade.updatedAt)}</p></div>
              <div><span className="text-muted-foreground text-xs">Owner ID</span><p className="font-medium">{oportunidade.ownerId || '-'}</p></div>
            </div>
            {/* Alertas da oportunidade */}
            {oportunidade.alertas && oportunidade.alertas.length > 0 && (
              <div className="pt-2 border-t">
                <span className="text-xs text-muted-foreground font-medium">Alertas recentes ({oportunidade.alertas.length})</span>
                <div className="space-y-2 mt-2">
                  {oportunidade.alertas.slice(0, 5).map((alerta: any) => (
                    <div key={alerta.id} className={`p-2 rounded text-xs border ${
                      alerta.severidade === 'CRITICA' ? 'bg-red-50 border-red-200 text-red-700' :
                      alerta.severidade === 'ALTA' ? 'bg-orange-50 border-orange-200 text-orange-700' :
                      alerta.severidade === 'MEDIA' ? 'bg-yellow-50 border-yellow-200 text-yellow-700' :
                      'bg-blue-50 border-blue-200 text-blue-700'
                    }`}>
                      <div className="flex items-center justify-between">
                        <span className="font-medium">{alerta.titulo}</span>
                        <Badge variant="outline" className="text-[10px]">{alerta.severidade}</Badge>
                      </div>
                      <p className="mt-0.5 opacity-80">{alerta.descricao}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        )}
      </Card>

      {/* Documentos */}
      <Card>
        <CardHeader><SectionHeader title="Documentos" icon={FileText} sectionKey="documentos" /></CardHeader>
        {expandedSections.documentos && (
          <CardContent>
            <DocumentosSection oportunidadeId={id} />
          </CardContent>
        )}
      </Card>

      {/* Dialog: Adicionar Port Call */}
      <Dialog open={showAddPortCall} onOpenChange={setShowAddPortCall}>
        <DialogContent>
          <DialogHeader><DialogTitle>Adicionar Port Call</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Porto *</Label>
              <Select value={newPortCall.portoId} onValueChange={v => setNewPortCall(p => ({ ...p, portoId: v }))}>
                <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>{portosData.map((p: any) => <SelectItem key={p.id} value={String(p.id)}>{p.nome} ({p.uf})</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <Label>Tipo Operação *</Label>
              <Select value={newPortCall.tipoOperacao} onValueChange={v => setNewPortCall(p => ({ ...p, tipoOperacao: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="DESCARREGA">Descarrega</SelectItem>
                  <SelectItem value="PASSA">Passa</SelectItem>
                  <SelectItem value="POSSIVEL_DESCARREGA">Possível Descarrega</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label className="text-xs">ETA Previsto</Label><Input type="datetime-local" value={newPortCall.etaPrevisto} onChange={e => setNewPortCall(p => ({ ...p, etaPrevisto: e.target.value }))} /></div>
              <div><Label className="text-xs">ETB Previsto</Label><Input type="datetime-local" value={newPortCall.etbPrevisto} onChange={e => setNewPortCall(p => ({ ...p, etbPrevisto: e.target.value }))} /></div>
            </div>
            <div><Label>Volume Previsto (m³)</Label><Input type="number" value={newPortCall.volumePrevistoM3} onChange={e => setNewPortCall(p => ({ ...p, volumePrevistoM3: e.target.value }))} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddPortCall(false)}>Cancelar</Button>
            <Button onClick={handleAddPortCall}>Adicionar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog: Confirmar Exclusão */}
      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent>
          <DialogHeader><DialogTitle>Excluir Oportunidade</DialogTitle></DialogHeader>
          <p>Tem certeza que deseja excluir a oportunidade <strong>{oportunidade.codigoOportunidade}</strong>? Esta ação não pode ser desfeita.</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDeleteDialog(false)}>Cancelar</Button>
            <Button variant="destructive" onClick={handleDelete}>Excluir</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ========== COMPONENTE DE DOCUMENTOS ==========

const TIPO_DOCUMENTO_CONFIG: Record<string, { label: string; descricao: string; fase: string }> = {
  RECAP: { label: 'Recap', descricao: 'Resumo dos termos negociados', fase: 'Negociação' },
  Q88: { label: 'Q88', descricao: 'Questionário do navio (Q88)', fase: 'Negociação' },
  COO: { label: 'COO', descricao: 'Certificate of Origin', fase: 'Pré-embarque' },
  COQ_ORIGEM: { label: 'COQ Origem', descricao: 'Certificate of Quality (Origem)', fase: 'Pré-embarque' },
  COA_ORIGEM: { label: 'COA Origem', descricao: 'Certificate of Analysis (Origem)', fase: 'Pré-embarque' },
  CP: { label: 'CP', descricao: 'Charter Party', fase: 'Embarque' },
  DRAFT_BL: { label: 'Draft BL', descricao: 'Draft Bill of Lading', fase: 'Embarque' },
  BL: { label: 'BL', descricao: 'Bill of Lading', fase: 'Embarque' },
  COQ_DESTINO: { label: 'COQ Destino', descricao: 'Certificate of Quality (Destino)', fase: 'Descarga' },
  COA_DESTINO: { label: 'COA Destino', descricao: 'Certificate of Analysis (Destino)', fase: 'Descarga' },
};

const FASES_ORDEM = ['Negociação', 'Pré-embarque', 'Embarque', 'Descarga'];

function DocumentosSection({ oportunidadeId }: { oportunidadeId: number }) {
  const { data: documentos = [], refetch } = trpc.documentosImportacao.list.useQuery({ oportunidadeId });
  const addMutation = trpc.documentosImportacao.add.useMutation();
  const deleteMutation = trpc.documentosImportacao.delete.useMutation();
  const [uploading, setUploading] = useState<string | null>(null);

  const docsByTipo = useMemo(() => {
    const map: Record<string, typeof documentos> = {};
    for (const doc of documentos) {
      if (!map[doc.tipoDocumento]) map[doc.tipoDocumento] = [];
      map[doc.tipoDocumento].push(doc);
    }
    return map;
  }, [documentos]);

  const totalDocs = documentos.length;
  const tiposPreenchidos = new Set(documentos.map(d => d.tipoDocumento)).size;

  const handleUpload = async (tipoDocumento: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(tipoDocumento);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const response = await fetch('/api/upload', { method: 'POST', body: formData });
      if (response.ok) {
        const result = await response.json();
        await addMutation.mutateAsync({
          oportunidadeId,
          tipoDocumento: tipoDocumento as any,
          nomeOriginal: file.name,
          fileKey: result.key,
          fileUrl: result.url,
          mimeType: file.type || 'application/octet-stream',
          tamanhoBytes: file.size,
        });
        toast.success(`${TIPO_DOCUMENTO_CONFIG[tipoDocumento]?.label || tipoDocumento} anexado com sucesso`);
        refetch();
      } else {
        toast.error('Erro no upload do arquivo');
      }
    } catch {
      toast.error('Erro ao fazer upload');
    } finally {
      setUploading(null);
      // Reset input
      e.target.value = '';
    }
  };

  const handleDelete = async (docId: number, nomeDoc: string) => {
    if (!confirm(`Remover o documento "${nomeDoc}"?`)) return;
    try {
      await deleteMutation.mutateAsync({ id: docId });
      toast.success('Documento removido');
      refetch();
    } catch {
      toast.error('Erro ao remover documento');
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  return (
    <div className="space-y-6">
      {/* Resumo */}
      <div className="flex items-center justify-between">
        <div className="text-sm text-muted-foreground">
          <span className="font-medium text-foreground">{tiposPreenchidos}</span> de 10 tipos preenchidos
          <span className="mx-2">|</span>
          <span className="font-medium text-foreground">{totalDocs}</span> arquivo(s) total
        </div>
      </div>

      {/* Documentos agrupados por fase */}
      {FASES_ORDEM.map(fase => {
        const tiposDaFase = Object.entries(TIPO_DOCUMENTO_CONFIG).filter(([, cfg]) => cfg.fase === fase);
        return (
          <div key={fase}>
            <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-2">
              <div className="h-px flex-1 bg-border" />
              {fase}
              <div className="h-px flex-1 bg-border" />
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {tiposDaFase.map(([tipo, cfg]) => {
                const docs = docsByTipo[tipo] || [];
                const isUploading = uploading === tipo;
                const hasDocs = docs.length > 0;
                return (
                  <div
                    key={tipo}
                    className={`rounded-lg border p-4 transition-all ${
                      hasDocs ? 'bg-green-50/50 border-green-200' : 'bg-muted/20 border-dashed'
                    }`}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <div className="flex items-center gap-2">
                          {hasDocs ? (
                            <CheckCircle2 className="h-4 w-4 text-green-500" />
                          ) : (
                            <FileText className="h-4 w-4 text-muted-foreground" />
                          )}
                          <span className="font-semibold text-sm">{cfg.label}</span>
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5 ml-6">{cfg.descricao}</p>
                      </div>
                      <label className="cursor-pointer shrink-0">
                        <Button variant="outline" size="sm" className="gap-1 text-xs" asChild disabled={isUploading}>
                          <span>
                            {isUploading ? (
                              <><Clock className="h-3 w-3 animate-spin" /> Enviando...</>
                            ) : (
                              <><Upload className="h-3 w-3" /> Upload</>
                            )}
                          </span>
                        </Button>
                        <input
                          type="file"
                          className="hidden"
                          onChange={(e) => handleUpload(tipo, e)}
                          accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png,.tif,.tiff"
                          disabled={isUploading}
                        />
                      </label>
                    </div>

                    {/* Lista de arquivos deste tipo */}
                    {docs.length > 0 && (
                      <div className="ml-6 mt-2 space-y-1.5">
                        {docs.map((doc: any) => (
                          <div key={doc.id} className="flex items-center gap-2 text-xs bg-white rounded p-2 border">
                            <FileText className="h-3.5 w-3.5 text-blue-500 shrink-0" />
                            <span className="flex-1 truncate font-medium" title={doc.nomeOriginal}>{doc.nomeOriginal}</span>
                            <span className="text-muted-foreground shrink-0">{formatFileSize(doc.tamanhoBytes)}</span>
                            <a href={doc.fileUrl} target="_blank" rel="noopener noreferrer" title="Visualizar">
                              <Button variant="ghost" size="icon" className="h-6 w-6"><Eye className="h-3 w-3" /></Button>
                            </a>
                            <a href={doc.fileUrl} download={doc.nomeOriginal} title="Baixar">
                              <Button variant="ghost" size="icon" className="h-6 w-6"><Download className="h-3 w-3" /></Button>
                            </a>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-6 w-6 text-red-500 hover:text-red-700"
                              onClick={() => handleDelete(doc.id, doc.nomeOriginal)}
                              title="Remover"
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
