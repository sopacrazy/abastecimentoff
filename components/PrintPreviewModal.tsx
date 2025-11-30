import React from 'react';
import { Produto, DadosCabecalho } from '../types';
import { PrinterIcon } from '@heroicons/react/24/outline';

interface PrintPreviewModalProps {
  produtos: Produto[];
  dadosCabecalho: DadosCabecalho;
  aoFechar: () => void;
}

export const PrintPreviewModal: React.FC<PrintPreviewModalProps> = ({ produtos, dadosCabecalho, aoFechar }) => {
  const aoImprimir = () => {
    window.print();
  };

  const totalSugestao = produtos
    .filter(p => p.quantidadeSugerida > 0)
    .reduce((acc, curr) => acc + curr.quantidadeSugerida, 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4 print:p-0 print:bg-white print:static">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-6xl h-[90vh] flex flex-col print:h-auto print:shadow-none print:w-full print:max-w-none">
        
        {/* Cabeçalho Modal */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200 print:hidden bg-gray-50 rounded-t-lg">
          <h3 className="text-lg font-semibold text-gray-900">Pré-visualização de Impressão</h3>
          <div className="flex items-center gap-3">
            <button onClick={aoFechar} className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50">Cancelar</button>
            <button onClick={aoImprimir} className="inline-flex items-center px-4 py-2 text-sm font-medium text-white bg-green-600 rounded hover:bg-green-700">
              <PrinterIcon className="w-4 h-4 mr-2" /> Imprimir
            </button>
          </div>
        </div>

        {/* Conteúdo Impresso */}
        <div className="flex-1 overflow-y-auto p-8 print:p-0 print:overflow-visible font-sans">
          
          <div className="mb-6 border-b-2 border-gray-800 pb-2">
            <div className="flex justify-between items-end">
              <div>
                <h1 className="text-2xl font-bold text-gray-900 uppercase">Sugestão de Abastecimento</h1>
                <p className="text-sm text-gray-600 font-medium">{dadosCabecalho.local}</p>
              </div>
              <div className="text-right text-sm">
                <p>Data: <span className="font-bold">{new Date(dadosCabecalho.data).toLocaleDateString('pt-BR')}</span></p>
                <p>Dias Cobertura: <span className="font-bold">{dadosCabecalho.diasAbastecimento}</span></p>
              </div>
            </div>
          </div>

          <table className="min-w-full text-left text-xs whitespace-nowrap">
            <thead>
              <tr className="border-b border-gray-400 text-gray-900 uppercase tracking-wider">
                <th className="py-2 pr-2 font-bold">Cód.</th>
                <th className="py-2 px-2 font-bold">Produto</th>
                <th className="py-2 px-2 font-bold text-center">Un.</th>
                <th className="py-2 px-2 font-bold text-center">Estoque Atual</th>
                <th className="py-2 px-2 font-bold text-center">Vendas/Dia</th>
                <th className="py-2 px-2 font-bold text-center">Estoque Padrão</th>
                <th className="py-2 px-2 font-bold text-right">Sugestão</th>
                <th className="py-2 px-2 font-bold text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {produtos.map((produto) => {
                 const ehSetor02 = produto.origemEstoque === 'Setor 02';
                 const temSugestao = produto.quantidadeSugerida > 0;
                 return (
                  <tr key={produto.id} className="break-inside-avoid">
                    <td className="py-2 pr-2 font-mono text-gray-600">{produto.codigo}</td>
                    <td className="py-2 px-2 font-bold text-gray-800">{produto.nome}</td>
                    <td className="py-2 px-2 text-center text-gray-600">{produto.unidade}</td>
                    
                    <td className="py-2 px-2 text-center text-gray-900 font-bold">
                      {produto.estoqueAtual.toLocaleString('pt-BR')}
                      {ehSetor02 && <span className="text-[9px] block text-gray-500">(LOCAL 02)</span>}
                    </td>
                    
                    <td className="py-2 px-2 text-center text-gray-600">
                      {produto.vendaDiaria}
                    </td>
                    
                    <td className="py-2 px-2 text-center text-gray-900">
                      {produto.estoquePadrao.toLocaleString('pt-BR')}
                    </td>
                    
                    <td className={`py-2 px-2 text-right font-bold ${temSugestao ? 'text-black' : 'text-gray-300'}`}>
                      {temSugestao ? `+${produto.quantidadeSugerida.toLocaleString('pt-BR')}` : '-'}
                    </td>

                    <td className="py-2 px-2 text-center">
                       <span className={`px-1 rounded border text-[10px] uppercase
                        ${produto.status === 'Abastecer' ? 'bg-white border-black text-black font-bold' : 
                          produto.status === 'Excesso' ? 'bg-gray-200 border-gray-300 text-gray-700' : 'text-gray-400 border-transparent'}`}>
                          {produto.status}
                       </span>
                    </td>
                  </tr>
                 );
              })}
            </tbody>
            <tfoot className="border-t-2 border-gray-800">
                <tr>
                    <td colSpan={6} className="py-3 text-right font-bold uppercase">Total a Abastecer</td>
                    <td className="py-3 px-2 text-right font-bold text-lg">{totalSugestao.toLocaleString('pt-BR')}</td>
                    <td></td>
                </tr>
            </tfoot>
          </table>
          
          <div className="mt-8 pt-4 border-t border-gray-300 flex justify-between text-[10px] text-gray-500 print:flex hidden">
             <span>Sistema AbastecimentoFF</span>
             <span>Impresso em {new Date().toLocaleString('pt-BR')}</span>
          </div>
        </div>
      </div>
    </div>
  );
};