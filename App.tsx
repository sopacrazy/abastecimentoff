import React, { useState, useEffect } from 'react';
import { obterEstoqueAPI, salvarEstoquePadraoAPI } from './services/api';
import { Produto, DadosCabecalho, EstadoCarregamento, StatusProduto } from './types';
import { ProductTable } from './components/ProductTable';
import { InfoCard } from './components/InfoCard';
import { PrintPreviewModal } from './components/PrintPreviewModal';
import { ArrowPathIcon, SparklesIcon, PrinterIcon, MagnifyingGlassIcon, MagnifyingGlassPlusIcon, MagnifyingGlassMinusIcon, CurrencyDollarIcon, ArchiveBoxIcon, ExclamationTriangleIcon } from '@heroicons/react/24/outline';

export default function App() {
  const [estadoCarregamento, setEstadoCarregamento] = useState<EstadoCarregamento>(EstadoCarregamento.OCIOSO);
  const [produtos, setProdutos] = useState<Produto[]>([]);
  const [termoPesquisa, setTermoPesquisa] = useState('');
  const [filtroStatus, setFiltroStatus] = useState<StatusProduto | 'Todos'>('Todos');
  const [fonteGrande, setFonteGrande] = useState(false);
  const [mostrarModalImpressao, setMostrarModalImpressao] = useState(false);
  
  const [dadosCabecalho, setDadosCabecalho] = useState<DadosCabecalho>({
    local: 'Local 01',
    data: new Date().toISOString().split('T')[0],
    diasAbastecimento: 2.5
  });

  const locaisDisponiveis = [
    "Local 01", "Local 02", "Setor 03", 
    "Setor 04", "Setor 05", "Setor 06", 
    "Setor 07", "Setor 08", "Setor 09"
  ];

  // Função centralizada para calcular sugestão final e status
  // Regra: Sugestão = Estoque Padrão - Estoque Atual
  const recalcularProduto = (p: Produto, dias: number, novoEstoquePadrao?: number): Produto => {
    // 1. Venda Diária (Fixa baseada na venda mensal / 25)
    // O backend já envia a venda mensal, calculamos a diária aqui se necessário
    const vendaDiaria = Math.round(p.vendaMensal / 25);

    // 2. Estoque Padrão (Alvo)
    // Se um novoEstoquePadrao for passado (edição manual), usamos ele.
    // Caso contrário, usamos o valor que veio do banco (p.estoquePadrao) que pode ser configurado ou calculado.
    // Se mudarmos os dias de cobertura na tela, precisamos recalcular SE não for um valor fixo salvo no banco.
    // *Nota*: Para simplificar a experiência visual do usuário neste app frontend:
    // Se o usuário edita na tela, sobrescrevemos. Se muda os dias, recalculamos baseado na venda diária.
    
    let estoquePadrao = novoEstoquePadrao;
    
    if (estoquePadrao === undefined) {
       // Se o item veio do backend com um estoquePadrao, usamos ele como base inicial.
       // Mas se o usuário altera o "Dias de Cobertura" no input global, a expectativa é que recalcule.
       // Então: Quantidade = VendaDiaria * Dias.
       estoquePadrao = Math.ceil(vendaDiaria * dias);
    }

    // 3. Quantidade Sugerida (Diferença)
    const quantidadeSugerida = estoquePadrao - p.estoqueAtual;

    // 4. Status
    let status: StatusProduto = 'Ok';
    if (quantidadeSugerida > 0) {
      status = 'Abastecer';
    } else if (p.estoqueAtual > estoquePadrao) {
      // Se eu tenho mais do que o padrão, é excesso
      status = 'Excesso';
    }

    return {
      ...p,
      vendaDiaria,
      estoquePadrao,
      quantidadeSugerida,
      status
    };
  };

  const carregarDados = async () => {
    setEstadoCarregamento(EstadoCarregamento.CARREGANDO);
    
    // Chama a API (ou Fallback)
    const dadosIniciais = await obterEstoqueAPI(dadosCabecalho.local, dadosCabecalho.data, dadosCabecalho.diasAbastecimento);
    
    // Aplica a lógica de status e dias de cobertura da tela
    const dadosProcessados = dadosIniciais.map(p => recalcularProduto(p, dadosCabecalho.diasAbastecimento));
    
    setProdutos(dadosProcessados);
    setEstadoCarregamento(EstadoCarregamento.SUCESSO);
  };

  useEffect(() => {
    carregarDados();
  }, [dadosCabecalho.local, dadosCabecalho.data]); // Recarrega se mudar Local ou Data

  // Quando mudam os dias de cobertura, recalculamos localmente
  useEffect(() => {
    setProdutos(prevProdutos => prevProdutos.map(p => recalcularProduto(p, dadosCabecalho.diasAbastecimento)));
  }, [dadosCabecalho.diasAbastecimento]);

  const aoAtualizarEstoquePadrao = async (id: string, novoPadrao: number) => {
    // 1. Atualiza visualmente instantaneamente
    setProdutos(prev => prev.map(p => {
      if (p.id === id) {
        return recalcularProduto(p, dadosCabecalho.diasAbastecimento, novoPadrao);
      }
      return p;
    }));

    // 2. Tenta salvar no backend (sem bloquear a UI)
    const produto = produtos.find(p => p.id === id);
    if (produto) {
      await salvarEstoquePadraoAPI(produto.codigo, dadosCabecalho.local, novoPadrao);
    }
  };

  const aoMudarCabecalho = (campo: keyof DadosCabecalho, valor: string) => {
    if (campo === 'diasAbastecimento') {
      const num = parseFloat(valor);
      if (!isNaN(num)) {
        setDadosCabecalho(prev => ({ ...prev, [campo]: num }));
      }
    } else {
      setDadosCabecalho(prev => ({ ...prev, [campo]: valor }));
    }
  };

  const aoAbrirModalImpressao = () => {
    setMostrarModalImpressao(true);
  };

  const aoFecharModalImpressao = () => {
    setMostrarModalImpressao(false);
  };

  const produtosFiltrados = produtos.filter(produto => {
    const termo = termoPesquisa.toLowerCase();
    const correspondePesquisa = 
      produto.nome.toLowerCase().includes(termo) ||
      produto.codigo.toLowerCase().includes(termo);
    
    const correspondeStatus = filtroStatus === 'Todos' || produto.status === filtroStatus;

    return correspondePesquisa && correspondeStatus;
  });

  // Cálculo dos Totalizadores
  const totais = produtosFiltrados.reduce((acc, produto) => {
    if (produto.status === 'Abastecer') {
      acc.itensAbastecer += 1;
      acc.volumeAbastecer += produto.quantidadeSugerida;
    } else if (produto.status === 'Excesso') {
      acc.itensExcesso += 1;
    }
    acc.totalItens += 1;
    return acc;
  }, { itensAbastecer: 0, volumeAbastecer: 0, itensExcesso: 0, totalItens: 0 });


  return (
    <div className="min-h-screen bg-gray-50 flex flex-col font-sans">
      
      {mostrarModalImpressao && (
        <PrintPreviewModal 
          produtos={produtosFiltrados} 
          dadosCabecalho={dadosCabecalho} 
          aoFechar={aoFecharModalImpressao} 
        />
      )}

      <div className={mostrarModalImpressao ? "print:hidden" : ""}>
        <nav className="bg-white border-b border-gray-200 sticky top-0 z-30">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between h-16">
              <div className="flex items-center">
                <div className="flex-shrink-0 flex items-center gap-2">
                  <div className="bg-green-600 rounded-lg p-1.5">
                    <SparklesIcon className="h-6 w-6 text-white" />
                  </div>
                  <h1 className="text-xl font-bold text-gray-900 tracking-tight">AbastecimentoFF</h1>
                </div>
              </div>
              <div className="flex items-center space-x-3">
                <button
                  onClick={aoAbrirModalImpressao}
                  className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-green-500"
                >
                  <PrinterIcon className="h-4 w-4 mr-2" />
                  Imprimir
                </button>
                <button
                  onClick={carregarDados}
                  disabled={estadoCarregamento === EstadoCarregamento.CARREGANDO}
                  className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                >
                  {estadoCarregamento === EstadoCarregamento.CARREGANDO ? (
                    <>
                      <ArrowPathIcon className="animate-spin -ml-1 mr-2 h-5 w-5" />
                      Calculando...
                    </>
                  ) : (
                    <>
                      <SparklesIcon className="-ml-1 mr-2 h-5 w-5" />
                      Gerar Sugestões
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </nav>

        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
          
          <section className="mb-6 bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
             <div className="grid grid-cols-1 md:grid-cols-4 gap-6 items-end">
              <InfoCard 
                rotulo="Local" 
                valor={dadosCabecalho.local} 
                tipo="select"
                opcoes={locaisDisponiveis}
                aoMudar={(val) => aoMudarCabecalho('local', val)} 
              />
              <InfoCard 
                rotulo="Data do Estoque" 
                valor={dadosCabecalho.data} 
                tipo="date"
                aoMudar={(val) => aoMudarCabecalho('data', val)} 
              />
              <InfoCard 
                rotulo="Filtro Estoque" 
                valor={filtroStatus}
                tipo="select"
                opcoes={['Todos', 'Abastecer', 'Excesso', 'Ok']}
                aoMudar={(val) => setFiltroStatus(val as any)}
              />
              <InfoCard
                rotulo="Dias de Cobertura"
                valor={dadosCabecalho.diasAbastecimento}
                tipo="number"
                passo="0.5"
                aoMudar={(val) => aoMudarCabecalho('diasAbastecimento', val)}
              />
            </div>
            
            <div className="mt-4 pt-4 border-t border-gray-100 flex items-center gap-4">
                <div className="relative flex-1">
                  <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                    <MagnifyingGlassIcon className="h-5 w-5 text-gray-400" aria-hidden="true" />
                  </div>
                  <input
                    type="text"
                    className="block w-full rounded-md border-0 py-2 pl-10 text-gray-900 bg-white ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-green-600 sm:text-sm sm:leading-6 shadow-sm"
                    placeholder="Buscar Produto/Código"
                    value={termoPesquisa}
                    onChange={(e) => setTermoPesquisa(e.target.value)}
                  />
                </div>
                <button
                onClick={() => setFonteGrande(!fonteGrande)}
                className="inline-flex items-center p-2 text-gray-500 hover:text-green-600 transition-colors"
                title={fonteGrande ? "Diminuir Fonte" : "Aumentar Fonte"}
               >
                 {fonteGrande ? <MagnifyingGlassMinusIcon className="h-6 w-6" /> : <MagnifyingGlassPlusIcon className="h-6 w-6" />}
               </button>
            </div>
          </section>

          {/* Área de Totalizadores */}
          <section className="mb-6 grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-lg border border-gray-200 shadow-sm flex items-center">
               <div className="p-3 bg-blue-100 rounded-full text-blue-600 mr-4">
                 <ArchiveBoxIcon className="w-6 h-6"/>
               </div>
               <div>
                 <p className="text-sm text-gray-500 font-medium uppercase">Itens Listados</p>
                 <p className="text-2xl font-bold text-gray-900">{totais.totalItens}</p>
               </div>
            </div>

            <div className="bg-white p-4 rounded-lg border border-gray-200 shadow-sm flex items-center border-l-4 border-l-green-500">
               <div className="p-3 bg-green-100 rounded-full text-green-600 mr-4">
                 <CurrencyDollarIcon className="w-6 h-6"/>
               </div>
               <div>
                 <p className="text-sm text-gray-500 font-medium uppercase">Total a Abastecer</p>
                 <p className="text-2xl font-bold text-gray-900">{totais.volumeAbastecer.toLocaleString('pt-BR')}</p>
                 <p className="text-xs text-green-600 font-semibold">{totais.itensAbastecer} itens</p>
               </div>
            </div>

             <div className="bg-white p-4 rounded-lg border border-gray-200 shadow-sm flex items-center border-l-4 border-l-cyan-500">
               <div className="p-3 bg-cyan-100 rounded-full text-cyan-600 mr-4">
                 <ExclamationTriangleIcon className="w-6 h-6"/>
               </div>
               <div>
                 <p className="text-sm text-gray-500 font-medium uppercase">Excesso</p>
                 <p className="text-2xl font-bold text-gray-900">{totais.itensExcesso}</p>
                 <p className="text-xs text-gray-400">Produtos</p>
               </div>
            </div>
          </section>

          <div className="flex justify-between items-end mb-2">
            <h2 className="text-2xl font-bold text-gray-900">
              Sugestões de Abastecimento para {dadosCabecalho.local}
            </h2>
            <span className="text-sm text-orange-400 font-medium">
               Fechamento: {new Date().toLocaleDateString('pt-BR')}
            </span>
          </div>

          <section className="mb-12">
            <ProductTable 
              produtos={produtosFiltrados} 
              aoAtualizarSugestao={aoAtualizarEstoquePadrao} 
              diasAbastecimento={dadosCabecalho.diasAbastecimento}
              fonteGrande={fonteGrande}
            />
          </section>

        </main>
      </div>
    </div>
  );
}