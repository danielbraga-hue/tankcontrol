import { useState } from 'react';
import { trpc } from '@/lib/trpc';
import { useLocation } from 'wouter';
import { Ship, ArrowLeft, Save, Plus, Trash2, GripVertical } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';

const PRODUTOS = ['Diesel S10', 'Diesel S500', 'Gasolina A', 'Gasolina C', 'Jet A1', 'Etanol', 'Biodiesel', 'Nafta', 'Bunker', 'Outros'];
const TIPO_OPERACAO = [
  { value: 'DESCARREGA', label: 'Descarrega' },
  { value: 'PASSA', label: 'Passa' },
  { value: 'POSSIVEL_DESCARREGA', label: 'Possível Descarrega' },
];

const STATUS_OPTIONS = [
  { value: 'DRAFT', label: 'Rascunho', description: 'Oportunidade em fase inicial, ainda sendo estruturada', color: 'bg-gray-100 border-gray-300 text-gray-700' },
  { value: 'IN_PROGRESS', label: 'Em Negociação', description: 'Negociação ativa com fornecedor/trader', color: 'bg-blue-50 border-blue-300 text-blue-700' },
  { value: 'APPROVED', label: 'Aprovado', description: 'Termos aprovados internamente, aguardando confirmação', color: 'bg-green-50 border-green-300 text-green-700' },
  { value: 'FIXED_CONFIRMED', label: 'Confirmado', description: 'Deal confirmado e fixado com o fornecedor', color: 'bg-purple-50 border-purple-300 text-purple-700' },
];

interface PortCallForm {
  sequencia: number;
  portoId: string;
  etaPrevisto: string;
  etbPrevisto: string;
  etdPrevisto: string;
  tipoOperacao: string;
  volumePrevistoM3: string;
}

export default function NovaImportacao() {
  const [, navigate] = useLocation();

  const { data: portosData = [] } = trpc.portos.list.useQuery();

  // Dados gerais
  const [nomeNavio, setNomeNavio] = useState('');
  const [produto, setProduto] = useState('');
  const [produtoOutro, setProdutoOutro] = useState('');
  const [fornecedorTrader, setFornecedorTrader] = useState('');
  const [densidadeTempRef, setDensidadeTempRef] = useState('');
  const [incotermModalidade, setIncotermModalidade] = useState('');
  const [deadlineValidadeOferta, setDeadlineValidadeOferta] = useState('');
  const [observacoesDeal, setObservacoesDeal] = useState('');

  // Status inicial
  const [statusInicial, setStatusInicial] = useState<'DRAFT' | 'IN_PROGRESS' | 'APPROVED' | 'FIXED_CONFIRMED'>('DRAFT');

  // Volumes
  const [volumeTotalNavioM3, setVolumeTotalNavioM3] = useState('');
  const [volumeAlvoNegociadoM3, setVolumeAlvoNegociadoM3] = useState('');
  const [toleranciaVolumePercent, setToleranciaVolumePercent] = useState('');

  // Tancagem
  const [responsavelTancagem, setResponsavelTancagem] = useState<'NOSSA' | 'FORNECEDOR'>('NOSSA');
  const [portoDescargaPrincipalId, setPortoDescargaPrincipalId] = useState('');
  const [portosAlternativos, setPortosAlternativos] = useState<string[]>([]);
  const [portoTerminalFornecedor, setPortoTerminalFornecedor] = useState('');

  // Custos
  const [custoTancagemAdicional, setCustoTancagemAdicional] = useState('');
  const [custoRiscoDemurrage, setCustoRiscoDemurrage] = useState('');

  // Port Calls
  const [portCalls, setPortCalls] = useState<PortCallForm[]>([
    { sequencia: 1, portoId: '', etaPrevisto: '', etbPrevisto: '', etdPrevisto: '', tipoOperacao: 'DESCARREGA', volumePrevistoM3: '' }
  ]);

  const createMutation = trpc.importacoes.create.useMutation();
  const createPortCallMutation = trpc.portCalls.create.useMutation();

  const addPortCall = () => {
    setPortCalls(prev => [...prev, {
      sequencia: prev.length + 1,
      portoId: '',
      etaPrevisto: '',
      etbPrevisto: '',
      etdPrevisto: '',
      tipoOperacao: 'DESCARREGA',
      volumePrevistoM3: '',
    }]);
  };

  const removePortCall = (index: number) => {
    setPortCalls(prev => prev.filter((_, i) => i !== index).map((pc, i) => ({ ...pc, sequencia: i + 1 })));
  };

  const updatePortCall = (index: number, field: keyof PortCallForm, value: string) => {
    setPortCalls(prev => prev.map((pc, i) => i === index ? { ...pc, [field]: value } : pc));
  };

  const handleSubmit = async () => {
    const produtoFinal = produto === 'Outros' ? produtoOutro : produto;
    
    if (!nomeNavio || !produtoFinal || !volumeTotalNavioM3 || !volumeAlvoNegociadoM3) {
      toast.error('Preencha os campos obrigatórios: Navio, Produto, Volume Total e Volume Alvo');
      return;
    }

    if (parseFloat(volumeAlvoNegociadoM3) > parseFloat(volumeTotalNavioM3)) {
      toast.error('Volume alvo não pode ser maior que o volume total do navio');
      return;
    }

    try {
      const result = await createMutation.mutateAsync({
        nomeNavio,
        produto: produtoFinal,
        volumeTotalNavioM3,
        volumeAlvoNegociadoM3,
        responsavelTancagem,
        fornecedorTrader: fornecedorTrader || undefined,
        densidadeTempRef: densidadeTempRef || undefined,
        incotermModalidade: incotermModalidade || undefined,
        deadlineValidadeOferta: deadlineValidadeOferta ? new Date(deadlineValidadeOferta) : undefined,
        observacoesDeal: observacoesDeal || undefined,
        toleranciaVolumePercent: toleranciaVolumePercent || undefined,
        portoDescargaPrincipalId: portoDescargaPrincipalId ? parseInt(portoDescargaPrincipalId) : undefined,
        portoTerminalFornecedor: portoTerminalFornecedor || undefined,
        custoEstimadoTancagemAdicional: custoTancagemAdicional || undefined,
        custoEstimadoRiscoDemurrage: custoRiscoDemurrage || undefined,
        portosAlternativos: portosAlternativos.map(Number).filter(n => !isNaN(n)),
        status: statusInicial,
      });

      // Criar port calls
      for (const pc of portCalls) {
        if (pc.portoId) {
          await createPortCallMutation.mutateAsync({
            oportunidadeId: result.id,
            sequencia: pc.sequencia,
            portoId: parseInt(pc.portoId),
            etaPrevisto: pc.etaPrevisto ? new Date(pc.etaPrevisto) : undefined,
            etbPrevisto: pc.etbPrevisto ? new Date(pc.etbPrevisto) : undefined,
            etdPrevisto: pc.etdPrevisto ? new Date(pc.etdPrevisto) : undefined,
            tipoOperacao: pc.tipoOperacao as 'DESCARREGA' | 'PASSA' | 'POSSIVEL_DESCARREGA',
            volumePrevistoM3: pc.volumePrevistoM3 || undefined,
          });
        }
      }

      toast.success(`Oportunidade ${result.codigoOportunidade} criada com sucesso!`);
      navigate(`/importacoes/${result.id}`);
    } catch (error) {
      toast.error('Erro ao criar oportunidade');
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate('/importacoes')}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Ship className="h-6 w-6 text-blue-600" />
            Nova Oportunidade de Importação
          </h1>
          <p className="text-muted-foreground text-sm mt-1">Cadastre uma nova negociação de compra por navio</p>
        </div>
      </div>

      {/* Status Inicial */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Status da Negociação</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground mb-4">Em que fase esta negociação se encontra?</p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {STATUS_OPTIONS.map(opt => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setStatusInicial(opt.value as typeof statusInicial)}
                className={`p-4 rounded-lg border-2 text-left transition-all ${
                  statusInicial === opt.value 
                    ? `${opt.color} border-current ring-2 ring-offset-1 ring-current/20` 
                    : 'border-gray-200 hover:border-gray-300 bg-white'
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <div className={`w-3 h-3 rounded-full ${
                    opt.value === 'DRAFT' ? 'bg-gray-400' :
                    opt.value === 'IN_PROGRESS' ? 'bg-blue-500' :
                    opt.value === 'APPROVED' ? 'bg-green-500' :
                    'bg-purple-500'
                  }`} />
                  <span className="font-semibold text-sm">{opt.label}</span>
                </div>
                <p className="text-xs text-muted-foreground mt-1">{opt.description}</p>
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Dados Gerais */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Dados Gerais</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label>Nome do Navio *</Label>
              <Input value={nomeNavio} onChange={e => setNomeNavio(e.target.value)} placeholder="Ex: MT Pacific Star" />
            </div>
            <div>
              <Label>Produto *</Label>
              <Select value={produto} onValueChange={setProduto}>
                <SelectTrigger><SelectValue placeholder="Selecione o produto" /></SelectTrigger>
                <SelectContent>
                  {PRODUTOS.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                </SelectContent>
              </Select>
              {produto === 'Outros' && (
                <Input className="mt-2" value={produtoOutro} onChange={e => setProdutoOutro(e.target.value)} placeholder="Especifique o produto" />
              )}
            </div>
            <div>
              <Label>Fornecedor / Trader</Label>
              <Input value={fornecedorTrader} onChange={e => setFornecedorTrader(e.target.value)} placeholder="Nome do fornecedor" />
            </div>
            <div>
              <Label>Incoterm / Modalidade</Label>
              <Input value={incotermModalidade} onChange={e => setIncotermModalidade(e.target.value)} placeholder="Ex: CIF, FOB" />
            </div>
            <div>
              <Label>Densidade / Temp. Ref.</Label>
              <Input value={densidadeTempRef} onChange={e => setDensidadeTempRef(e.target.value)} placeholder="Ex: 0.832 @ 20°C" />
            </div>
            <div>
              <Label>Deadline Validade Oferta</Label>
              <Input type="datetime-local" value={deadlineValidadeOferta} onChange={e => setDeadlineValidadeOferta(e.target.value)} />
            </div>
          </div>
          <div>
            <Label>Observações</Label>
            <Textarea value={observacoesDeal} onChange={e => setObservacoesDeal(e.target.value)} placeholder="Observações sobre a negociação..." rows={3} />
          </div>
        </CardContent>
      </Card>

      {/* Volumes */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Volumes</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label>Volume Total do Navio (m³) *</Label>
              <Input type="number" value={volumeTotalNavioM3} onChange={e => setVolumeTotalNavioM3(e.target.value)} placeholder="0" />
            </div>
            <div>
              <Label>Volume Alvo Negociado (m³) *</Label>
              <Input type="number" value={volumeAlvoNegociadoM3} onChange={e => setVolumeAlvoNegociadoM3(e.target.value)} placeholder="0" />
            </div>
            <div>
              <Label>Tolerância Volume (%)</Label>
              <Input type="number" value={toleranciaVolumePercent} onChange={e => setToleranciaVolumePercent(e.target.value)} placeholder="Ex: 2" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tancagem */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Responsabilidade pela Tancagem</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-4">
            <Button
              variant={responsavelTancagem === 'NOSSA' ? 'default' : 'outline'}
              onClick={() => setResponsavelTancagem('NOSSA')}
              className="flex-1"
            >
              Nossa Tancagem
            </Button>
            <Button
              variant={responsavelTancagem === 'FORNECEDOR' ? 'default' : 'outline'}
              onClick={() => setResponsavelTancagem('FORNECEDOR')}
              className="flex-1"
            >
              Fornecedor
            </Button>
          </div>

          {responsavelTancagem === 'NOSSA' ? (
            <div className="space-y-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
              <div>
                <Label>Porto de Descarga Principal</Label>
                <Select value={portoDescargaPrincipalId} onValueChange={setPortoDescargaPrincipalId}>
                  <SelectTrigger><SelectValue placeholder="Selecione o porto" /></SelectTrigger>
                  <SelectContent>
                    {portosData.map(p => <SelectItem key={p.id} value={String(p.id)}>{p.nome} ({p.uf})</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Portos Alternativos</Label>
                <div className="flex flex-wrap gap-2 mt-2">
                  {portosData.filter(p => String(p.id) !== portoDescargaPrincipalId).map(p => (
                    <Button
                      key={p.id}
                      variant={portosAlternativos.includes(String(p.id)) ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => {
                        setPortosAlternativos(prev =>
                          prev.includes(String(p.id))
                            ? prev.filter(id => id !== String(p.id))
                            : [...prev, String(p.id)]
                        );
                      }}
                    >
                      {p.nome} ({p.uf})
                    </Button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
              <Label>Porto / Terminal do Fornecedor</Label>
              <Input value={portoTerminalFornecedor} onChange={e => setPortoTerminalFornecedor(e.target.value)} placeholder="Informe o terminal do fornecedor" />
              <p className="text-xs text-muted-foreground mt-2">Quando a tancagem é do fornecedor, a análise de capacidade não é aplicável.</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Custos-chave */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Custos-chave (Estimativas)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label>Custo Estimado Tancagem Adicional (R$)</Label>
              <Input type="number" value={custoTancagemAdicional} onChange={e => setCustoTancagemAdicional(e.target.value)} placeholder="0,00" />
            </div>
            <div>
              <Label>Custo Estimado Risco Demurrage (R$)</Label>
              <Input type="number" value={custoRiscoDemurrage} onChange={e => setCustoRiscoDemurrage(e.target.value)} placeholder="0,00" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Port Calls (Roteiro) */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-lg">Roteiro do Navio (Port Calls)</CardTitle>
          <Button variant="outline" size="sm" onClick={addPortCall} className="gap-1">
            <Plus className="h-4 w-4" /> Adicionar Porto
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          {portCalls.map((pc, index) => (
            <div key={index} className="p-4 border rounded-lg space-y-3 bg-muted/30">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <GripVertical className="h-4 w-4 text-muted-foreground" />
                  <span className="font-semibold text-sm">Porto #{pc.sequencia}</span>
                </div>
                {portCalls.length > 1 && (
                  <Button variant="ghost" size="icon" onClick={() => removePortCall(index)} className="text-red-500 hover:text-red-700">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <Label className="text-xs">Porto *</Label>
                  <Select value={pc.portoId} onValueChange={v => updatePortCall(index, 'portoId', v)}>
                    <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                    <SelectContent>
                      {portosData.map(p => <SelectItem key={p.id} value={String(p.id)}>{p.nome} ({p.uf})</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-xs">Tipo Operação *</Label>
                  <Select value={pc.tipoOperacao} onValueChange={v => updatePortCall(index, 'tipoOperacao', v)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {TIPO_OPERACAO.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-xs">Volume Previsto (m³)</Label>
                  <Input type="number" value={pc.volumePrevistoM3} onChange={e => updatePortCall(index, 'volumePrevistoM3', e.target.value)} placeholder="0" />
                </div>
                <div>
                  <Label className="text-xs">ETA Previsto</Label>
                  <Input type="datetime-local" value={pc.etaPrevisto} onChange={e => updatePortCall(index, 'etaPrevisto', e.target.value)} />
                </div>
                <div>
                  <Label className="text-xs">ETB Previsto</Label>
                  <Input type="datetime-local" value={pc.etbPrevisto} onChange={e => updatePortCall(index, 'etbPrevisto', e.target.value)} />
                </div>
                <div>
                  <Label className="text-xs">ETD Previsto</Label>
                  <Input type="datetime-local" value={pc.etdPrevisto} onChange={e => updatePortCall(index, 'etdPrevisto', e.target.value)} />
                </div>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Botões */}
      <div className="flex justify-end gap-3 pb-8">
        <Button variant="outline" onClick={() => navigate('/importacoes')}>Cancelar</Button>
        <Button onClick={handleSubmit} disabled={createMutation.isPending} className="gap-2">
          <Save className="h-4 w-4" />
          {createMutation.isPending ? 'Salvando...' : 'Criar Oportunidade'}
        </Button>
      </div>
    </div>
  );
}
