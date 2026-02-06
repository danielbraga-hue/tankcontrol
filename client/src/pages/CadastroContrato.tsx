import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { trpc } from "@/lib/trpc";
import { useState, useRef } from "react";
import { toast } from "sonner";
import { FileText, Plus, Building2, Upload, X, FileUp, Loader2, Eye, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

interface ProdutoForm {
  id: string;
  nome: string;
  capacidadeM3: string;
  custoPorM3: string; // R$/m³ - usado para calcular custo fixo mensal
  custoPorM3Display: string; // Valor formatado para exibição (com vírgula)
  custoFixoMensal: string; // Calculado automaticamente: custoPorM3 * capacidadeM3
  custoVariavelPorM3: string;
  volumeMinimoM3: string;
  valorCobrancaPorM3: string;
  limiteMensalM3: string;
}

// Função para formatar valor monetário
const formatCurrency = (value: string | number): string => {
  const num = typeof value === 'string' ? parseFloat(value) : value;
  if (isNaN(num)) return '';
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
};

// Função para parsear valor monetário
const parseCurrency = (value: string): string => {
  // Remove R$, pontos de milhar e substitui vírgula por ponto
  const cleaned = value.replace(/[R$\s.]/g, '').replace(',', '.');
  return cleaned;
};

export default function CadastroContrato() {
  const { data: terminais } = trpc.terminais.list.useQuery();
  const utils = trpc.useUtils();
  
  const createContrato = trpc.contratos.create.useMutation({
    onSuccess: () => {
      utils.contratos.list.invalidate();
      utils.dashboard.resumoExecutivo.invalidate();
    },
  });
  
  const createTakeOrPayDetalhes = trpc.contratos.createTakeOrPayDetalhes.useMutation();
  const createMovimentacaoDetalhes = trpc.contratos.createMovimentacaoDetalhes.useMutation();
  const addProduto = trpc.contratos.addProduto.useMutation();
  const addArquivo = trpc.contratos.addArquivo.useMutation();
  const extrairDados = trpc.extracao.extrairDadosContrato.useMutation();
  
  // Estado do formulário
  const [modeloComercial, setModeloComercial] = useState<'TAKE_OR_PAY' | 'MOVIMENTACAO'>('TAKE_OR_PAY');
  const [terminalId, setTerminalId] = useState<string>('');
  const [numeroContrato, setNumeroContrato] = useState('');
  const [dataInicio, setDataInicio] = useState('');
  const [dataFim, setDataFim] = useState('');
  const [status, setStatus] = useState<'ATIVO' | 'EM_RENOVACAO'>('ATIVO');
  
  // Campos Take-or-Pay (mantidos para compatibilidade com detalhes)
  const [capacidadeContratada, setCapacidadeContratada] = useState('');
  const [volumeMinimo, setVolumeMinimo] = useState('');
  const [custoFixoMensal, setCustoFixoMensal] = useState('');
  const [custoVariavel, setCustoVariavel] = useState('');
  const [regraCompensacao, setRegraCompensacao] = useState('');
  
  // Campos Movimentação
  const [tipoCobranca, setTipoCobranca] = useState<'R$/m3_movimentado' | 'R$/giro'>('R$/m3_movimentado');
  const [valorCobranca, setValorCobranca] = useState('');
  const [capacidadeMax, setCapacidadeMax] = useState('');
  const [limiteMensal, setLimiteMensal] = useState('');
  const [multaExcesso, setMultaExcesso] = useState('');
  
  // Múltiplos produtos
  const [produtos, setProdutos] = useState<ProdutoForm[]>([
    { id: '1', nome: '', capacidadeM3: '', custoPorM3: '', custoPorM3Display: '', custoFixoMensal: '', custoVariavelPorM3: '', volumeMinimoM3: '', valorCobrancaPorM3: '', limiteMensalM3: '' }
  ]);
  
  // Função para atualizar produto e calcular custo fixo automaticamente
  const updateProdutoComCalculo = (id: string, field: keyof ProdutoForm, value: string) => {
    setProdutos(produtos.map(p => {
      if (p.id !== id) return p;
      
      const updated = { ...p, [field]: value };
      
      // Calcular custo fixo mensal automaticamente quando mudar custoPorM3 ou capacidadeM3
      if (field === 'custoPorM3' || field === 'capacidadeM3') {
        const custoPorM3 = parseFloat(field === 'custoPorM3' ? value : p.custoPorM3) || 0;
        const capacidade = parseFloat(field === 'capacidadeM3' ? value : p.capacidadeM3) || 0;
        updated.custoFixoMensal = (custoPorM3 * capacidade).toFixed(2);
      }
      
      return updated;
    }));
  };
  
  // Upload de arquivo
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [arquivoUrl, setArquivoUrl] = useState<string>('');
  const [isUploading, setIsUploading] = useState(false);
  const [isExtracting, setIsExtracting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const produtosDisponiveis = ['Diesel S10', 'Diesel S500', 'Gasolina A', 'Etanol Anidro', 'Etanol Hidratado', 'Biodiesel', 'Óleo Combustível', 'QAV', 'Nafta'];
  
  const addNovoProduto = () => {
    setProdutos([...produtos, { 
      id: String(Date.now()), 
      nome: '', 
      capacidadeM3: '', 
      custoPorM3: '',
      custoPorM3Display: '',
      custoFixoMensal: '', 
      custoVariavelPorM3: '', 
      volumeMinimoM3: '',
      valorCobrancaPorM3: '',
      limiteMensalM3: ''
    }]);
  };
  
  const removeProduto = (id: string) => {
    if (produtos.length > 1) {
      setProdutos(produtos.filter(p => p.id !== id));
    }
  };
  
  const updateProduto = (id: string, field: keyof ProdutoForm, value: string) => {
    // Para campos que afetam o cálculo, usar função com cálculo
    if (field === 'custoPorM3' || field === 'capacidadeM3') {
      updateProdutoComCalculo(id, field, value);
    } else {
      setProdutos(produtos.map(p => p.id === id ? { ...p, [field]: value } : p));
    }
  };
  
  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    const allowedTypes = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/msword', 'application/vnd.ms-excel'];
    
    if (!allowedTypes.includes(file.type) && !file.name.match(/\.(pdf|docx?|xlsx?)$/i)) {
      toast.error('Formato não suportado. Use PDF, Word ou Excel.');
      return;
    }
    
    setArquivo(file);
    setIsUploading(true);
    
    try {
      // Upload do arquivo para S3
      const formData = new FormData();
      formData.append('file', file);
      
      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });
      
      if (response.ok) {
        const data = await response.json();
        setArquivoUrl(data.url);
        toast.success('Arquivo enviado com sucesso!');
      } else {
        // Se não houver endpoint de upload, usar URL local temporária
        const localUrl = URL.createObjectURL(file);
        setArquivoUrl(localUrl);
        toast.info('Arquivo carregado localmente');
      }
    } catch (error) {
      console.error('Erro no upload:', error);
      const localUrl = URL.createObjectURL(file);
      setArquivoUrl(localUrl);
    } finally {
      setIsUploading(false);
    }
  };
  
  const handleExtrairDados = async () => {
    if (!arquivo || !arquivoUrl) {
      toast.error('Selecione um arquivo primeiro');
      return;
    }
    
    setIsExtracting(true);
    const camposPreenchidos: string[] = [];
    
    try {
      const result = await extrairDados.mutateAsync({
        fileUrl: arquivoUrl,
        mimeType: arquivo.type || 'application/pdf',
      });
      
      if (result.success && result.dados) {
        const dados = result.dados;
        console.log('Dados extraídos:', dados);
        
        // Preencher datas
        if (dados.dataInicio) {
          setDataInicio(dados.dataInicio);
          camposPreenchidos.push('Data Início');
        }
        if (dados.dataFim) {
          setDataFim(dados.dataFim);
          camposPreenchidos.push('Data Fim');
        }
        
        // Preencher modelo comercial
        if (dados.modeloComercial) {
          const modelo = dados.modeloComercial.toUpperCase();
          if (modelo === 'TAKE_OR_PAY' || modelo.includes('TAKE') || modelo.includes('TOP')) {
            setModeloComercial('TAKE_OR_PAY');
            camposPreenchidos.push('Modelo: Take-or-Pay');
          } else if (modelo === 'MOVIMENTACAO' || modelo.includes('MOVIMENTA') || modelo.includes('GIRO')) {
            setModeloComercial('MOVIMENTACAO');
            camposPreenchidos.push('Modelo: Movimentação');
          }
        }
        
        // Tentar encontrar o terminal - busca mais flexível
        if (terminais && (dados.terminal || dados.porto)) {
          const terminalBusca = (dados.terminal || '').toLowerCase();
          const portoBusca = (dados.porto || '').toLowerCase();
          
          // Primeiro tenta match exato pelo terminal
          let terminalEncontrado = terminais.find(t => 
            t.nomeTerminal.toLowerCase().includes(terminalBusca) ||
            t.nomeOperador.toLowerCase().includes(terminalBusca)
          );
          
          // Se não encontrou, tenta pelo porto
          if (!terminalEncontrado && portoBusca) {
            terminalEncontrado = terminais.find(t => 
              t.portoNome.toLowerCase().includes(portoBusca)
            );
          }
          
          // Tenta match parcial com palavras-chave conhecidas
          if (!terminalEncontrado) {
            const keywords = ['ultracargo', 'transpetro', 'temmar', 'granel', 'cattalini', 'tequimar', 'brasterminais'];
            for (const keyword of keywords) {
              if (terminalBusca.includes(keyword) || portoBusca.includes(keyword)) {
                terminalEncontrado = terminais.find(t => 
                  t.nomeTerminal.toLowerCase().includes(keyword) ||
                  t.nomeOperador.toLowerCase().includes(keyword)
                );
                if (terminalEncontrado) break;
              }
            }
          }
          
          if (terminalEncontrado) {
            setTerminalId(String(terminalEncontrado.id));
            camposPreenchidos.push(`Terminal: ${terminalEncontrado.nomeTerminal}`);
          }
        }
        
        // Preencher valores globais do contrato
        if (dados.custoFixoMensalTotal) {
          setCustoFixoMensal(String(dados.custoFixoMensalTotal));
          camposPreenchidos.push('Custo Fixo Mensal');
        }
        if (dados.custoVariavelPorM3) {
          setCustoVariavel(String(dados.custoVariavelPorM3));
          setValorCobranca(String(dados.custoVariavelPorM3));
          camposPreenchidos.push('Custo Variável/m³');
        }
        if (dados.capacidadeTotalM3) {
          setCapacidadeContratada(String(dados.capacidadeTotalM3));
          setCapacidadeMax(String(dados.capacidadeTotalM3));
          camposPreenchidos.push('Capacidade Total');
        }
        if (dados.volumeMinimoM3) {
          setVolumeMinimo(String(dados.volumeMinimoM3));
          camposPreenchidos.push('Volume Mínimo');
        }
        
        // Preencher produtos
        if (dados.produtos && Array.isArray(dados.produtos) && dados.produtos.length > 0) {
          const novosProdutos = dados.produtos.map((p: { 
            nome?: string; 
            capacidadeM3?: number; 
            custoFixoMensal?: number; 
            custoVariavelPorM3?: number; 
            volumeMinimoM3?: number 
          }, i: number) => {
            // Calcular custoPorM3 se tiver custoFixoMensal e capacidadeM3
            let custoPorM3Calculado = '';
            if (p.custoFixoMensal && p.capacidadeM3 && p.capacidadeM3 > 0) {
              custoPorM3Calculado = (p.custoFixoMensal / p.capacidadeM3).toFixed(2);
            }
            return {
              id: String(Date.now() + i),
              nome: p.nome || '',
              capacidadeM3: p.capacidadeM3 ? String(p.capacidadeM3) : '',
              custoPorM3: custoPorM3Calculado,
              custoFixoMensal: p.custoFixoMensal ? String(p.custoFixoMensal) : '',
              custoVariavelPorM3: p.custoVariavelPorM3 ? String(p.custoVariavelPorM3) : '',
              volumeMinimoM3: p.volumeMinimoM3 ? String(p.volumeMinimoM3) : '',
              valorCobrancaPorM3: p.custoVariavelPorM3 ? String(p.custoVariavelPorM3) : '',
              limiteMensalM3: '',
            };
          });
          setProdutos(novosProdutos);
          camposPreenchidos.push(`${dados.produtos.length} Produto(s)`);
          
          // Se não preencheu valores globais, usa do primeiro produto
          const primeiro = dados.produtos[0];
          if (primeiro) {
            if (!dados.capacidadeTotalM3 && primeiro.capacidadeM3) {
              setCapacidadeContratada(String(primeiro.capacidadeM3));
              setCapacidadeMax(String(primeiro.capacidadeM3));
            }
            if (!dados.custoFixoMensalTotal && primeiro.custoFixoMensal) {
              setCustoFixoMensal(String(primeiro.custoFixoMensal));
            }
            if (!dados.custoVariavelPorM3 && primeiro.custoVariavelPorM3) {
              setCustoVariavel(String(primeiro.custoVariavelPorM3));
              setValorCobranca(String(primeiro.custoVariavelPorM3));
            }
            if (!dados.volumeMinimoM3 && primeiro.volumeMinimoM3) {
              setVolumeMinimo(String(primeiro.volumeMinimoM3));
            }
          }
        } else if (dados.capacidadeTotalM3 || dados.custoFixoMensalTotal) {
          // Se não tem produtos mas tem dados gerais, cria um produto genérico
          setProdutos([{
            id: String(Date.now()),
            nome: '',
            capacidadeM3: dados.capacidadeTotalM3 ? String(dados.capacidadeTotalM3) : '',
            custoPorM3: '',
            custoPorM3Display: '',
            custoFixoMensal: dados.custoFixoMensalTotal ? String(dados.custoFixoMensalTotal) : '',
            custoVariavelPorM3: dados.custoVariavelPorM3 ? String(dados.custoVariavelPorM3) : '',
            volumeMinimoM3: dados.volumeMinimoM3 ? String(dados.volumeMinimoM3) : '',
            valorCobrancaPorM3: dados.custoVariavelPorM3 ? String(dados.custoVariavelPorM3) : '',
            limiteMensalM3: '',
          }]);
        }
        
        // Mostrar feedback detalhado
        if (camposPreenchidos.length > 0) {
          toast.success(
            `Dados extraídos com sucesso!\n\nCampos preenchidos:\n• ${camposPreenchidos.join('\n• ')}\n\nVerifique e ajuste se necessário.`,
            { duration: 8000 }
          );
        } else {
          toast.warning('Poucos dados foram identificados. Verifique o documento e preencha manualmente.');
        }
        
        // Log das observações se houver
        if (dados.observacoes) {
          console.log('Observações da extração:', dados.observacoes);
        }
      } else {
        toast.error('Não foi possível extrair dados do documento. Preencha manualmente.');
        if (result.rawContent) {
          console.log('Conteúdo bruto retornado:', result.rawContent);
        }
      }
    } catch (error) {
      console.error('Erro na extração:', error);
      toast.error('Erro ao extrair dados. Preencha manualmente.');
    } finally {
      setIsExtracting(false);
    }
  };
  
  const resetForm = () => {
    setTerminalId('');
    setNumeroContrato('');
    setDataInicio('');
    setDataFim('');
    setStatus('ATIVO');
    setCapacidadeContratada('');
    setVolumeMinimo('');
    setCustoFixoMensal('');
    setCustoVariavel('');
    setRegraCompensacao('');
    setTipoCobranca('R$/m3_movimentado');
    setValorCobranca('');
    setCapacidadeMax('');
    setLimiteMensal('');
    setMultaExcesso('');
    setProdutos([{ id: '1', nome: '', capacidadeM3: '', custoPorM3: '', custoPorM3Display: '', custoFixoMensal: '', custoVariavelPorM3: '', volumeMinimoM3: '', valorCobrancaPorM3: '', limiteMensalM3: '' }]);
    setArquivo(null);
    setArquivoUrl('');
  };
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!terminalId || !dataInicio || !dataFim) {
      toast.error('Preencha todos os campos obrigatórios');
      return;
    }
    
    const produtosValidos = produtos.filter(p => p.nome);
    if (produtosValidos.length === 0) {
      toast.error('Adicione pelo menos um produto');
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      // Criar contrato base (usando o primeiro produto para compatibilidade)
      const result = await createContrato.mutateAsync({
        terminalId: parseInt(terminalId),
        numeroContrato: numeroContrato || undefined,
        dataInicio,
        dataFim,
        modeloComercial,
        produto: produtosValidos[0].nome,
        status,
      });
      
      const contratoId = result.id;
      
      // Criar detalhes específicos do modelo (usando totais)
      if (modeloComercial === 'TAKE_OR_PAY') {
        const totalCapacidade = produtosValidos.reduce((sum, p) => sum + (parseFloat(p.capacidadeM3) || 0), 0);
        const totalCustoFixo = produtosValidos.reduce((sum, p) => sum + (parseFloat(p.custoFixoMensal) || 0), 0);
        const totalVolumeMinimo = produtosValidos.reduce((sum, p) => sum + (parseFloat(p.volumeMinimoM3) || 0), 0);
        
        await createTakeOrPayDetalhes.mutateAsync({
          contratoId,
          capacidadeContratadaM3: totalCapacidade || parseFloat(capacidadeContratada) || 0,
          volumeMinimoGarantidoM3Mes: totalVolumeMinimo || parseFloat(volumeMinimo) || 0,
          custoFixoMensal: totalCustoFixo || parseFloat(custoFixoMensal) || 0,
          custoVariavelPorM3: custoVariavel ? parseFloat(custoVariavel) : undefined,
          regraCompensacao: regraCompensacao || undefined,
        });
      } else {
        const totalCapacidade = produtosValidos.reduce((sum, p) => sum + (parseFloat(p.capacidadeM3) || 0), 0);
        
        await createMovimentacaoDetalhes.mutateAsync({
          contratoId,
          tipoCobranca,
          valorCobranca: parseFloat(valorCobranca) || 0,
          capacidadeMaxOperacionalM3: totalCapacidade || parseFloat(capacidadeMax) || 0,
          limiteMensalM3: limiteMensal ? parseFloat(limiteMensal) : undefined,
          multaExcessoValor: multaExcesso ? parseFloat(multaExcesso) : undefined,
        });
      }
      
      // Adicionar produtos individuais
      for (const produto of produtosValidos) {
        await addProduto.mutateAsync({
          contratoId,
          produto: produto.nome,
          capacidadeContratadaM3: produto.capacidadeM3 ? parseFloat(produto.capacidadeM3) : undefined,
          volumeMinimoGarantidoM3Mes: produto.volumeMinimoM3 ? parseFloat(produto.volumeMinimoM3) : undefined,
          custoFixoMensal: produto.custoFixoMensal ? parseFloat(produto.custoFixoMensal) : undefined,
          custoVariavelPorM3: produto.custoVariavelPorM3 ? parseFloat(produto.custoVariavelPorM3) : undefined,
          capacidadeMaxOperacionalM3: produto.capacidadeM3 ? parseFloat(produto.capacidadeM3) : undefined,
          valorCobrancaPorM3: produto.valorCobrancaPorM3 ? parseFloat(produto.valorCobrancaPorM3) : undefined,
          limiteMensalM3: produto.limiteMensalM3 ? parseFloat(produto.limiteMensalM3) : undefined,
        });
      }
      
      // Salvar referência do arquivo se existir
      if (arquivo && arquivoUrl) {
        await addArquivo.mutateAsync({
          contratoId,
          nomeOriginal: arquivo.name,
          fileKey: `contratos/${contratoId}/${arquivo.name}`,
          fileUrl: arquivoUrl,
          mimeType: arquivo.type || 'application/pdf',
          tamanhoBytes: arquivo.size,
          tipoDocumento: 'CONTRATO',
        });
      }
      
      toast.success('Contrato cadastrado com sucesso!');
      resetForm();
      
    } catch (error) {
      console.error('Erro ao cadastrar contrato:', error);
      toast.error('Erro ao cadastrar contrato. Tente novamente.');
    } finally {
      setIsSubmitting(false);
    }
  };
  
  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <FileText className="h-6 w-6" />
            Cadastro de Contrato
          </h1>
          <p className="text-muted-foreground">
            Registre novos contratos de tancagem (Take-or-Pay ou Movimentação)
          </p>
        </div>
        
        {/* Upload de Arquivo */}
        <Card className="border-dashed">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Upload className="h-5 w-5" />
              Importar Contrato/Proposta
            </CardTitle>
            <CardDescription>
              Faça upload de um arquivo PDF, Word ou Excel para extrair dados automaticamente
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-4">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.doc,.docx,.xls,.xlsx"
                  onChange={handleFileSelect}
                  className="hidden"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading}
                  className="gap-2"
                >
                  {isUploading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <FileUp className="h-4 w-4" />
                  )}
                  Selecionar Arquivo
                </Button>
                
                {arquivo && (
                  <div className="flex items-center gap-2 flex-1">
                    <Badge variant="secondary" className="gap-2 py-1.5 px-3">
                      <FileText className="h-4 w-4" />
                      {arquivo.name}
                      <span className="text-xs text-muted-foreground">
                        ({(arquivo.size / 1024).toFixed(1)} KB)
                      </span>
                    </Badge>
                    
                    {arquivoUrl && (
                      <Dialog>
                        <DialogTrigger asChild>
                          <Button variant="ghost" size="sm" className="gap-1">
                            <Eye className="h-4 w-4" />
                            Visualizar
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-4xl max-h-[80vh]">
                          <DialogHeader>
                            <DialogTitle>{arquivo.name}</DialogTitle>
                          </DialogHeader>
                          <div className="h-[60vh]">
                            {arquivo.type === 'application/pdf' ? (
                              <iframe src={arquivoUrl} className="w-full h-full" />
                            ) : (
                              <div className="flex items-center justify-center h-full text-muted-foreground">
                                <p>Visualização não disponível para este tipo de arquivo.</p>
                                <a href={arquivoUrl} download={arquivo.name} className="ml-2 text-primary underline">
                                  Baixar arquivo
                                </a>
                              </div>
                            )}
                          </div>
                        </DialogContent>
                      </Dialog>
                    )}
                    
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setArquivo(null);
                        setArquivoUrl('');
                      }}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                )}
              </div>
              
              {arquivo && arquivoUrl && (
                <Button
                  type="button"
                  onClick={handleExtrairDados}
                  disabled={isExtracting}
                  className="w-fit gap-2"
                >
                  {isExtracting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Extraindo dados...
                    </>
                  ) : (
                    <>
                      <FileText className="h-4 w-4" />
                      Extrair Dados com IA
                    </>
                  )}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
        
        <form onSubmit={handleSubmit}>
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Dados Básicos */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Building2 className="h-5 w-5" />
                  Dados do Contrato
                </CardTitle>
                <CardDescription>Informações básicas do contrato de tancagem</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="terminal">Terminal *</Label>
                  <Select value={terminalId} onValueChange={setTerminalId}>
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
                  <Label htmlFor="numeroContrato">Número do Contrato</Label>
                  <Input
                    id="numeroContrato"
                    placeholder="Ex: CT-2026-001"
                    value={numeroContrato}
                    onChange={(e) => setNumeroContrato(e.target.value)}
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="dataInicio">Data Início *</Label>
                    <Input
                      id="dataInicio"
                      type="date"
                      value={dataInicio}
                      onChange={(e) => setDataInicio(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="dataFim">Data Fim *</Label>
                    <Input
                      id="dataFim"
                      type="date"
                      value={dataFim}
                      onChange={(e) => setDataFim(e.target.value)}
                    />
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="status">Status</Label>
                  <Select value={status} onValueChange={(v) => setStatus(v as 'ATIVO' | 'EM_RENOVACAO')}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ATIVO">Ativo</SelectItem>
                      <SelectItem value="EM_RENOVACAO">Em Renovação</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>
            
            {/* Modelo Comercial */}
            <Card>
              <CardHeader>
                <CardTitle>Modelo Comercial</CardTitle>
                <CardDescription>Defina o tipo de contrato</CardDescription>
              </CardHeader>
              <CardContent>
                <Tabs value={modeloComercial} onValueChange={(v) => setModeloComercial(v as 'TAKE_OR_PAY' | 'MOVIMENTACAO')}>
                  <TabsList className="grid w-full grid-cols-2 mb-6">
                    <TabsTrigger value="TAKE_OR_PAY" className="gap-2">
                      <span>🧱</span> Take-or-Pay
                    </TabsTrigger>
                    <TabsTrigger value="MOVIMENTACAO" className="gap-2">
                      <span>🔁</span> Movimentação
                    </TabsTrigger>
                  </TabsList>
                  
                  <TabsContent value="TAKE_OR_PAY" className="space-y-4">
                    <p className="text-sm text-muted-foreground">
                      Defina os parâmetros gerais do contrato Take-or-Pay. Os valores por produto serão definidos abaixo.
                    </p>
                    <div className="space-y-2">
                      <Label>Regra de Compensação</Label>
                      <Input
                        placeholder="Ex: Compensação trimestral"
                        value={regraCompensacao}
                        onChange={(e) => setRegraCompensacao(e.target.value)}
                      />
                    </div>
                  </TabsContent>
                  
                  <TabsContent value="MOVIMENTACAO" className="space-y-4">
                    <div className="space-y-2">
                      <Label>Tipo de Cobrança *</Label>
                      <Select value={tipoCobranca} onValueChange={(v) => setTipoCobranca(v as 'R$/m3_movimentado' | 'R$/giro')}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="R$/m3_movimentado">R$ por m³ movimentado</SelectItem>
                          <SelectItem value="R$/giro">R$ por giro</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Valor Base da Cobrança (R$) *</Label>
                      <Input
                        type="number"
                        step="0.01"
                        placeholder="Ex: 8.50"
                        value={valorCobranca}
                        onChange={(e) => setValorCobranca(e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Multa por Excesso (R$)</Label>
                      <Input
                        type="number"
                        step="0.01"
                        placeholder="Ex: 12.00"
                        value={multaExcesso}
                        onChange={(e) => setMultaExcesso(e.target.value)}
                      />
                    </div>
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          </div>
          
          {/* Produtos */}
          <Card className="mt-6">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Produtos do Contrato</CardTitle>
                  <CardDescription>Adicione os produtos incluídos neste contrato</CardDescription>
                </div>
                <Button type="button" variant="outline" size="sm" onClick={addNovoProduto} className="gap-2">
                  <Plus className="h-4 w-4" />
                  Adicionar Produto
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {produtos.map((produto, index) => (
                  <div key={produto.id} className="p-4 border rounded-lg space-y-4 relative">
                    <div className="flex items-center justify-between">
                      <Badge variant="outline">Produto {index + 1}</Badge>
                      {produtos.length > 1 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeProduto(produto.id)}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      )}
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                      <div className="space-y-2">
                        <Label>Produto *</Label>
                        <Select 
                          value={produto.nome} 
                          onValueChange={(v) => updateProduto(produto.id, 'nome', v)}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Selecione" />
                          </SelectTrigger>
                          <SelectContent>
                            {produtosDisponiveis.map((p) => (
                              <SelectItem key={p} value={p}>{p}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      
                      <div className="space-y-2">
                        <Label>Capacidade (m³)</Label>
                        <Input
                          type="number"
                          placeholder="Ex: 5000"
                          value={produto.capacidadeM3}
                          onChange={(e) => updateProduto(produto.id, 'capacidadeM3', e.target.value)}
                        />
                      </div>
                      
                      {modeloComercial === 'TAKE_OR_PAY' ? (
                        <>
                          <div className="space-y-2">
                            <Label>Custo Tancagem (R$/m³)</Label>
                            <div className="relative">
                              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">R$</span>
                              <Input
                                type="text"
                                inputMode="decimal"
                                placeholder="80,00"
                                className="pl-10"
                                value={produto.custoPorM3Display || ''}
                                onChange={(e) => {
                                  // Permitir apenas números e vírgula
                                  const rawValue = e.target.value.replace(/[^0-9,]/g, '');
                                  // Converter para formato numérico (trocar vírgula por ponto)
                                  const numericValue = rawValue.replace(',', '.');
                                  updateProduto(produto.id, 'custoPorM3', numericValue);
                                  updateProduto(produto.id, 'custoPorM3Display', rawValue);
                                }}
                                onBlur={() => {
                                  const num = parseFloat(produto.custoPorM3 || '0');
                                  if (!isNaN(num) && num > 0) {
                                    updateProduto(produto.id, 'custoPorM3', num.toFixed(2));
                                    updateProduto(produto.id, 'custoPorM3Display', num.toFixed(2).replace('.', ','));
                                  }
                                }}
                              />
                            </div>
                          </div>
                          <div className="space-y-2">
                            <Label>Custo Fixo Mensal</Label>
                            <div className="flex items-center h-10 px-3 rounded-md border bg-muted text-muted-foreground">
                              {produto.custoFixoMensal ? formatCurrency(produto.custoFixoMensal) : 'Calculado automaticamente'}
                            </div>
                            <p className="text-xs text-muted-foreground">
                              = R$/m³ × Capacidade
                            </p>
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="space-y-2">
                            <Label>Valor por m³ (R$)</Label>
                            <Input
                              type="number"
                              step="0.01"
                              placeholder="Ex: 8.50"
                              value={produto.valorCobrancaPorM3}
                              onChange={(e) => updateProduto(produto.id, 'valorCobrancaPorM3', e.target.value)}
                            />
                          </div>
                          <div className="space-y-2">
                            <Label>Limite Mensal (m³)</Label>
                            <Input
                              type="number"
                              placeholder="Ex: 10000"
                              value={produto.limiteMensalM3}
                              onChange={(e) => updateProduto(produto.id, 'limiteMensalM3', e.target.value)}
                            />
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
          
          {/* Botão de Submit */}
          <div className="flex justify-end mt-6">
            <Button type="submit" size="lg" disabled={isSubmitting} className="gap-2">
              <Plus className="h-5 w-5" />
              {isSubmitting ? 'Cadastrando...' : 'Cadastrar Contrato'}
            </Button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
}
