import { useState, useMemo, useCallback, useRef } from 'react';
import { trpc } from '@/lib/trpc';
import { useLocation } from 'wouter';
import { Ship, Plus, List, LayoutGrid, ChevronRight, Calendar, Package, Building2, Search, MapPin, SlidersHorizontal, X, Anchor, GripVertical } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';

const STATUS_CONFIG: Record<string, { label: string; color: string; bgColor: string; dotColor: string }> = {
  DRAFT: { label: 'Rascunho', color: 'text-gray-600', bgColor: 'bg-gray-100 border-gray-300', dotColor: 'bg-gray-400' },
  IN_PROGRESS: { label: 'Em Negociação', color: 'text-blue-600', bgColor: 'bg-blue-50 border-blue-300', dotColor: 'bg-blue-500' },
  APPROVED: { label: 'Aprovado', color: 'text-green-600', bgColor: 'bg-green-50 border-green-300', dotColor: 'bg-green-500' },
  FIXED_CONFIRMED: { label: 'Confirmado', color: 'text-purple-600', bgColor: 'bg-purple-50 border-purple-300', dotColor: 'bg-purple-500' },
  CANCELLED: { label: 'Cancelado', color: 'text-red-600', bgColor: 'bg-red-50 border-red-300', dotColor: 'bg-red-500' },
  EXECUTED: { label: 'Executado', color: 'text-teal-600', bgColor: 'bg-teal-50 border-teal-300', dotColor: 'bg-teal-500' },
  CLOSED: { label: 'Encerrado', color: 'text-gray-500', bgColor: 'bg-gray-50 border-gray-200', dotColor: 'bg-gray-400' },
};

const KANBAN_COLUMNS = ['DRAFT', 'IN_PROGRESS', 'APPROVED', 'FIXED_CONFIRMED', 'EXECUTED'];

export default function PipelineImportacoes() {
  const [, navigate] = useLocation();
  const [viewMode, setViewMode] = useState<'kanban' | 'list'>('kanban');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterProduto, setFilterProduto] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterTancagem, setFilterTancagem] = useState('all');
  const [filterFornecedor, setFilterFornecedor] = useState('all');
  const [filterEtaDe, setFilterEtaDe] = useState('');
  const [filterEtaAte, setFilterEtaAte] = useState('');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

  // Drag & Drop state
  const [draggedId, setDraggedId] = useState<number | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<string | null>(null);

  const { data: oportunidades = [], isLoading, refetch } = trpc.importacoes.list.useQuery();
  const updateStatusMutation = trpc.importacoes.updateStatus.useMutation();

  const produtos = useMemo(() => {
    const set = new Set(oportunidades.map(o => o.produto));
    return Array.from(set).sort();
  }, [oportunidades]);

  const fornecedores = useMemo(() => {
    const set = new Set(oportunidades.map(o => o.fornecedorTrader).filter(Boolean) as string[]);
    return Array.from(set).sort();
  }, [oportunidades]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filterProduto !== 'all') count++;
    if (filterStatus !== 'all') count++;
    if (filterTancagem !== 'all') count++;
    if (filterFornecedor !== 'all') count++;
    if (filterEtaDe) count++;
    if (filterEtaAte) count++;
    return count;
  }, [filterProduto, filterStatus, filterTancagem, filterFornecedor, filterEtaDe, filterEtaAte]);

  const clearFilters = () => {
    setFilterProduto('all');
    setFilterStatus('all');
    setFilterTancagem('all');
    setFilterFornecedor('all');
    setFilterEtaDe('');
    setFilterEtaAte('');
    setSearchTerm('');
  };

  const filtered = useMemo(() => {
    return oportunidades.filter(op => {
      const matchSearch = searchTerm === '' || 
        op.nomeNavio.toLowerCase().includes(searchTerm.toLowerCase()) ||
        op.codigoOportunidade.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (op.fornecedorTrader || '').toLowerCase().includes(searchTerm.toLowerCase());
      const matchProduto = filterProduto === 'all' || op.produto === filterProduto;
      const matchStatus = filterStatus === 'all' || op.status === filterStatus;
      const matchTancagem = filterTancagem === 'all' || op.responsavelTancagem === filterTancagem;
      const matchFornecedor = filterFornecedor === 'all' || op.fornecedorTrader === filterFornecedor;
      
      let matchEta = true;
      if (filterEtaDe || filterEtaAte) {
        const refDate = op.primeiraEta ? new Date(op.primeiraEta) : (op.deadlineValidadeOferta ? new Date(op.deadlineValidadeOferta) : new Date(op.dataCriacao));
        if (filterEtaDe) matchEta = matchEta && refDate >= new Date(filterEtaDe);
        if (filterEtaAte) matchEta = matchEta && refDate <= new Date(filterEtaAte);
      }

      return matchSearch && matchProduto && matchStatus && matchTancagem && matchFornecedor && matchEta;
    });
  }, [oportunidades, searchTerm, filterProduto, filterStatus, filterTancagem, filterFornecedor, filterEtaDe, filterEtaAte]);

  const formatVolume = (v: string | null) => {
    if (!v) return '-';
    return parseFloat(v).toLocaleString('pt-BR') + ' m³';
  };

  const formatDate = (d: Date | string | null) => {
    if (!d) return '-';
    return new Date(d).toLocaleDateString('pt-BR');
  };

  // Drag & Drop handlers
  const handleDragStart = useCallback((e: React.DragEvent, opId: number) => {
    setDraggedId(opId);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(opId));
    // Add a slight delay to show the drag visual
    const target = e.currentTarget as HTMLElement;
    setTimeout(() => target.style.opacity = '0.5', 0);
  }, []);

  const handleDragEnd = useCallback((e: React.DragEvent) => {
    const target = e.currentTarget as HTMLElement;
    target.style.opacity = '1';
    setDraggedId(null);
    setDragOverColumn(null);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent, statusKey: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDragOverColumn(statusKey);
  }, []);

  const handleDragLeave = useCallback(() => {
    setDragOverColumn(null);
  }, []);

  const handleDrop = useCallback(async (e: React.DragEvent, targetStatus: string) => {
    e.preventDefault();
    setDragOverColumn(null);
    
    const opId = parseInt(e.dataTransfer.getData('text/plain'));
    if (!opId || isNaN(opId)) return;
    
    const op = oportunidades.find(o => o.id === opId);
    if (!op || op.status === targetStatus) return;

    try {
      await updateStatusMutation.mutateAsync({ 
        id: opId, 
        status: targetStatus as 'DRAFT' | 'IN_PROGRESS' | 'APPROVED' | 'FIXED_CONFIRMED' | 'CANCELLED' | 'EXECUTED' | 'CLOSED'
      });
      toast.success(`${op.nomeNavio} movido para ${STATUS_CONFIG[targetStatus]?.label || targetStatus}`);
      refetch();
    } catch (error: any) {
      toast.error(error?.message || 'Erro ao mover oportunidade. Verifique se os requisitos de validação foram atendidos.');
    }
  }, [oportunidades, updateStatusMutation, refetch]);

  const DealCard = ({ op }: { op: typeof oportunidades[0] }) => {
    const status = STATUS_CONFIG[op.status] || STATUS_CONFIG.DRAFT;
    return (
      <Card 
        className="cursor-pointer hover:shadow-lg transition-all border-l-4 group"
        style={{ borderLeftColor: op.responsavelTancagem === 'NOSSA' ? '#3b82f6' : '#9ca3af' }}
        draggable
        onDragStart={(e) => handleDragStart(e, op.id)}
        onDragEnd={handleDragEnd}
      >
        <CardContent className="p-5 space-y-3" onClick={() => navigate(`/importacoes/${op.id}`)}>
          {/* Header do card */}
          <div className="flex items-start justify-between">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <GripVertical className="h-3.5 w-3.5 text-muted-foreground/50 opacity-0 group-hover:opacity-100 transition-opacity cursor-grab shrink-0" />
                <p className="text-xs text-muted-foreground font-mono">{op.codigoOportunidade}</p>
              </div>
              <h4 className="font-semibold text-base mt-1 flex items-center gap-2 truncate">
                <Ship className="h-4 w-4 text-blue-500 shrink-0" />
                {op.nomeNavio}
              </h4>
            </div>
            <Badge variant="outline" className={`text-xs shrink-0 ml-2 ${status.color}`}>
              {status.label}
            </Badge>
          </div>
          
          {/* Info principal */}
          <div className="space-y-2 text-sm">
            <div className="flex items-center gap-2">
              <Package className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              <span className="text-muted-foreground">{op.produto}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-foreground">{formatVolume(op.volumeAlvoNegociadoM3)}</span>
              <span className="text-muted-foreground text-xs">/ {formatVolume(op.volumeTotalNavioM3)}</span>
            </div>
            {op.fornecedorTrader && (
              <div className="flex items-center gap-2">
                <Building2 className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                <span className="text-muted-foreground">{op.fornecedorTrader}</span>
              </div>
            )}
          </div>

          {/* Portos de descarga */}
          {op.portosDescarga && op.portosDescarga.length > 0 && (
            <div className="pt-2 border-t space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-medium">
                <Anchor className="h-3 w-3" />
                Portos de descarga
              </div>
              <div className="flex flex-wrap gap-1.5">
                {op.portosDescarga.map((pd: any, i: number) => (
                  <Badge key={i} variant="outline" className="text-xs font-normal gap-1 py-0.5">
                    <MapPin className="h-2.5 w-2.5" />
                    {pd.portoNome} ({pd.portoUf})
                    {pd.etaPrevisto && (
                      <span className="text-muted-foreground ml-0.5">
                        ETA {formatDate(pd.etaPrevisto)}
                      </span>
                    )}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {/* Footer */}
          <div className="flex items-center justify-between pt-2 border-t">
            <Badge variant={op.responsavelTancagem === 'NOSSA' ? 'default' : 'secondary'} className="text-[10px]">
              Tanc: {op.responsavelTancagem}
            </Badge>
            <div className="flex items-center gap-2">
              {op.primeiraEta && (
                <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                  <Calendar className="h-2.5 w-2.5" />
                  ETA {formatDate(op.primeiraEta)}
                </span>
              )}
              {!op.primeiraEta && op.deadlineValidadeOferta && (
                <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                  <Calendar className="h-2.5 w-2.5" />
                  {formatDate(op.deadlineValidadeOferta)}
                </span>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Ship className="h-6 w-6 text-blue-600" />
            Pipeline de Importações
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Acompanhamento de oportunidades de compra por navio
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => navigate('/importacoes/capacidade-planejada')} className="gap-2">
            <MapPin className="h-4 w-4" />
            Capacidade Planejada
          </Button>
          <Button onClick={() => navigate('/importacoes/nova')} className="gap-2">
            <Plus className="h-4 w-4" />
            Nova Oportunidade
          </Button>
        </div>
      </div>

      {/* KPIs de Resumo */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {[
          { label: 'Em Negociação', count: oportunidades.filter(o => o.status === 'IN_PROGRESS').length, vol: oportunidades.filter(o => o.status === 'IN_PROGRESS').reduce((s, o) => s + parseFloat(o.volumeAlvoNegociadoM3 || '0'), 0), color: 'text-blue-600', bg: 'bg-blue-50' },
          { label: 'Aprovados', count: oportunidades.filter(o => o.status === 'APPROVED').length, vol: oportunidades.filter(o => o.status === 'APPROVED').reduce((s, o) => s + parseFloat(o.volumeAlvoNegociadoM3 || '0'), 0), color: 'text-green-600', bg: 'bg-green-50' },
          { label: 'Confirmados', count: oportunidades.filter(o => o.status === 'FIXED_CONFIRMED').length, vol: oportunidades.filter(o => o.status === 'FIXED_CONFIRMED').reduce((s, o) => s + parseFloat(o.volumeAlvoNegociadoM3 || '0'), 0), color: 'text-purple-600', bg: 'bg-purple-50' },
          { label: 'Executados', count: oportunidades.filter(o => o.status === 'EXECUTED').length, vol: oportunidades.filter(o => o.status === 'EXECUTED').reduce((s, o) => s + parseFloat(o.volumeAlvoNegociadoM3 || '0'), 0), color: 'text-teal-600', bg: 'bg-teal-50' },
          { label: 'Tanc. Nossa', count: oportunidades.filter(o => o.responsavelTancagem === 'NOSSA' && !['CANCELLED', 'CLOSED'].includes(o.status)).length, vol: oportunidades.filter(o => o.responsavelTancagem === 'NOSSA' && !['CANCELLED', 'CLOSED'].includes(o.status)).reduce((s, o) => s + parseFloat(o.volumeAlvoNegociadoM3 || '0'), 0), color: 'text-orange-600', bg: 'bg-orange-50' },
        ].map((kpi, i) => (
          <Card key={i}>
            <CardContent className={`p-3 ${kpi.bg} rounded-lg`}>
              <p className="text-xs text-muted-foreground">{kpi.label}</p>
              <p className={`text-xl font-bold ${kpi.color}`}>{kpi.count}</p>
              <p className="text-xs text-muted-foreground">{kpi.vol > 0 ? kpi.vol.toLocaleString('pt-BR') + ' m³' : '-'}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filtros */}
      <Card>
        <CardContent className="p-4 space-y-3">
          <div className="flex flex-wrap gap-3 items-center">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por navio, código ou fornecedor..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select value={filterProduto} onValueChange={setFilterProduto}>
              <SelectTrigger className="w-[170px]">
                <SelectValue placeholder="Produto" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os Produtos</SelectItem>
                {produtos.map(p => (
                  <SelectItem key={p} value={p}>{p}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={filterTancagem} onValueChange={setFilterTancagem}>
              <SelectTrigger className="w-[160px]">
                <SelectValue placeholder="Tancagem" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas Tancagens</SelectItem>
                <SelectItem value="NOSSA">Nossa</SelectItem>
                <SelectItem value="FORNECEDOR">Fornecedor</SelectItem>
              </SelectContent>
            </Select>
            <Button 
              variant={showAdvancedFilters ? 'default' : 'outline'} 
              size="sm" 
              onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
              className="gap-1"
            >
              <SlidersHorizontal className="h-4 w-4" />
              Filtros
              {activeFilterCount > 0 && (
                <Badge variant="secondary" className="ml-1 text-[10px] px-1.5">{activeFilterCount}</Badge>
              )}
            </Button>
            <div className="flex border rounded-md">
              <Button
                variant={viewMode === 'kanban' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('kanban')}
              >
                <LayoutGrid className="h-4 w-4" />
              </Button>
              <Button
                variant={viewMode === 'list' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('list')}
              >
                <List className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Filtros avançados */}
          {showAdvancedFilters && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-3 border-t">
              <div>
                <Label className="text-xs">Status</Label>
                <Select value={filterStatus} onValueChange={setFilterStatus}>
                  <SelectTrigger><SelectValue placeholder="Todos" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos os Status</SelectItem>
                    {Object.entries(STATUS_CONFIG).map(([key, cfg]) => (
                      <SelectItem key={key} value={key}>{cfg.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Fornecedor</Label>
                <Select value={filterFornecedor} onValueChange={setFilterFornecedor}>
                  <SelectTrigger><SelectValue placeholder="Todos" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos os Fornecedores</SelectItem>
                    {fornecedores.map(f => (
                      <SelectItem key={f} value={f}>{f}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">ETA De</Label>
                <Input type="date" value={filterEtaDe} onChange={e => setFilterEtaDe(e.target.value)} />
              </div>
              <div>
                <Label className="text-xs">ETA Até</Label>
                <Input type="date" value={filterEtaAte} onChange={e => setFilterEtaAte(e.target.value)} />
              </div>
              {activeFilterCount > 0 && (
                <div className="col-span-full">
                  <Button variant="ghost" size="sm" onClick={clearFilters} className="gap-1 text-muted-foreground">
                    <X className="h-3 w-3" /> Limpar todos os filtros
                  </Button>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {isLoading ? (
        <div className="text-center py-12 text-muted-foreground">Carregando oportunidades...</div>
      ) : oportunidades.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <Ship className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
            <h3 className="text-lg font-semibold mb-2">Nenhuma oportunidade cadastrada</h3>
            <p className="text-muted-foreground mb-4">Comece criando sua primeira oportunidade de importação</p>
            <Button onClick={() => navigate('/importacoes/nova')} className="gap-2">
              <Plus className="h-4 w-4" />
              Nova Oportunidade
            </Button>
          </CardContent>
        </Card>
      ) : viewMode === 'kanban' ? (
        <div className="flex gap-4 overflow-x-auto pb-4">
          {KANBAN_COLUMNS.map(statusKey => {
            const config = STATUS_CONFIG[statusKey];
            const items = filtered.filter(op => op.status === statusKey);
            const isDragOver = dragOverColumn === statusKey;
            return (
              <div 
                key={statusKey} 
                className="min-w-[320px] flex-1 flex-shrink-0"
                onDragOver={(e) => handleDragOver(e, statusKey)}
                onDragLeave={handleDragLeave}
                onDrop={(e) => handleDrop(e, statusKey)}
              >
                <div className={`rounded-lg border-2 ${config.bgColor} p-3 mb-3`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className={`w-2.5 h-2.5 rounded-full ${config.dotColor}`} />
                      <h3 className={`font-semibold text-sm ${config.color}`}>{config.label}</h3>
                    </div>
                    <Badge variant="outline" className="text-xs">{items.length}</Badge>
                  </div>
                </div>
                <div 
                  className={`space-y-3 min-h-[120px] rounded-lg transition-all ${
                    isDragOver ? 'bg-blue-50/50 border-2 border-dashed border-blue-300 p-2' : 'p-0'
                  }`}
                >
                  {items.map(op => (
                    <DealCard key={op.id} op={op} />
                  ))}
                  {items.length === 0 && !isDragOver && (
                    <div className="text-center py-8 text-xs text-muted-foreground border border-dashed rounded-lg">
                      Nenhuma oportunidade
                    </div>
                  )}
                  {isDragOver && items.length === 0 && (
                    <div className="text-center py-8 text-xs text-blue-500 font-medium">
                      Solte aqui para mover
                    </div>
                  )}
                </div>
              </div>
            );
          })}
          {filtered.some(op => op.status === 'CANCELLED' || op.status === 'CLOSED') && (
            <div className="min-w-[320px] flex-shrink-0">
              <div className="rounded-lg border-2 bg-gray-50 border-gray-200 p-3 mb-3">
                <h3 className="font-semibold text-sm text-gray-500">Cancelados / Encerrados</h3>
              </div>
              <div className="space-y-3">
                {filtered.filter(op => op.status === 'CANCELLED' || op.status === 'CLOSED').map(op => (
                  <DealCard key={op.id} op={op} />
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50">
                  <th className="text-left p-3 font-medium">Código</th>
                  <th className="text-left p-3 font-medium">Navio</th>
                  <th className="text-left p-3 font-medium">Produto</th>
                  <th className="text-left p-3 font-medium">Vol. Alvo</th>
                  <th className="text-left p-3 font-medium">Fornecedor</th>
                  <th className="text-left p-3 font-medium">Portos Descarga</th>
                  <th className="text-left p-3 font-medium">ETA</th>
                  <th className="text-left p-3 font-medium">Tancagem</th>
                  <th className="text-left p-3 font-medium">Status</th>
                  <th className="p-3"></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(op => {
                  const status = STATUS_CONFIG[op.status] || STATUS_CONFIG.DRAFT;
                  return (
                    <tr 
                      key={op.id} 
                      className="border-b hover:bg-muted/30 cursor-pointer"
                      onClick={() => navigate(`/importacoes/${op.id}`)}
                    >
                      <td className="p-3 font-mono text-xs">{op.codigoOportunidade}</td>
                      <td className="p-3 font-medium">
                        <div className="flex items-center gap-1.5">
                          <Ship className="h-3.5 w-3.5 text-blue-500" />
                          {op.nomeNavio}
                        </div>
                      </td>
                      <td className="p-3">{op.produto}</td>
                      <td className="p-3">{formatVolume(op.volumeAlvoNegociadoM3)}</td>
                      <td className="p-3">{op.fornecedorTrader || '-'}</td>
                      <td className="p-3">
                        {op.portosDescarga && op.portosDescarga.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {op.portosDescarga.map((pd: any, i: number) => (
                              <Badge key={i} variant="outline" className="text-[10px]">
                                {pd.portoNome}
                              </Badge>
                            ))}
                          </div>
                        ) : '-'}
                      </td>
                      <td className="p-3 text-muted-foreground text-xs">{formatDate(op.primeiraEta)}</td>
                      <td className="p-3">
                        <Badge variant={op.responsavelTancagem === 'NOSSA' ? 'default' : 'secondary'} className="text-xs">
                          {op.responsavelTancagem}
                        </Badge>
                      </td>
                      <td className="p-3">
                        <Badge variant="outline" className={`text-xs ${status.color}`}>
                          {status.label}
                        </Badge>
                      </td>
                      <td className="p-3">
                        <ChevronRight className="h-4 w-4 text-muted-foreground" />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
