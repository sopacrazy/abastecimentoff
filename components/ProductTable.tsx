import React from 'react';
import { Produto, StatusProduto } from '../types';
import { PencilSquareIcon, ArchiveBoxArrowDownIcon } from '@heroicons/react/24/outline';

interface PropsTabelaProdutos {
  produtos: Produto[];
  aoAtualizarSugestao: (id: string, novoPadrao: number) => void;
  diasAbastecimento: number;
  fonteGrande: boolean;
}

const BadgeStatus: React.FC<{ status: StatusProduto }> = ({ status }) => {
  let classes = "";
  switch (status) {
    case 'Abastecer':
      classes = "bg-green-100 text-green-800";
      break;
    case 'Excesso':
      classes = "bg-orange-100 text-orange-800";
      break;
    case 'Ok':
      classes = "bg-gray-100 text-gray-800";
      break;
  }
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${classes}`}>
      {status}
    </span>
  );
};

export const ProductTable: React.FC<PropsTabelaProdutos> = ({ produtos, aoAtualizarSugestao, diasAbastecimento, fonteGrande }) => {
  // Ajuste de tamanho de fonte baseado na preferência
  const headerClass = fonteGrande 
    ? "px-6 py-4 text-left text-sm font-bold text-gray-700 uppercase tracking-wider" 
    : "px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider";
    
  const cellClass = fonteGrande 
    ? "px-6 py-4 whitespace-nowrap text-lg" 
    : "px-6 py-4 whitespace-nowrap text-sm";

  return (
    <div className="bg-white shadow overflow-hidden sm:rounded-lg border border-gray-200 print:shadow-none print:border-none">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th scope="col" className={headerClass}>Cód.</th>
              <th scope="col" className={headerClass}>Produto</th>
              <th scope="col" className={`${headerClass} text-center`}>Unid.</th>
              <th scope="col" className={`${headerClass} text-center`}>Estoque Atual</th>
              <th scope="col" className={`${headerClass} text-center`}>Vendas/Dia (25D)</th>
              <th scope="col" className={`${headerClass} text-center`}>Estoque Padrão</th>
              <th scope="col" className={`${headerClass} text-right`}>Sugestão</th>
              <th scope="col" className={`${headerClass} text-center`}>Status</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {produtos.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-6 py-12 text-center text-gray-500">
                  Nenhum produto encontrado.
                </td>
              </tr>
            ) : (
              produtos.map((produto) => {
                const ehSetor02 = produto.origemEstoque === 'Setor 02';
                const sugestaoPositiva = produto.quantidadeSugerida > 0;

                return (
                  <tr key={produto.id} className="hover:bg-gray-50 transition-colors">
                    {/* Cód. */}
                    <td className={`${cellClass} font-mono text-gray-500`}>{produto.codigo}</td>
                    
                    {/* Produto */}
                    <td className={`${cellClass} font-medium text-gray-900`}>
                      {produto.nome}
                    </td>

                    {/* Unid. */}
                    <td className={`${cellClass} text-center text-gray-500`}>
                      {produto.unidade}
                    </td>

                    {/* Estoque Atual */}
                    <td className={`${cellClass} text-center text-gray-900`}>
                       <div className="flex flex-col items-center justify-center">
                          <span className={ehSetor02 ? 'text-orange-600 font-bold' : ''}>
                             {produto.estoqueAtual.toLocaleString('pt-BR')}
                          </span>
                          {ehSetor02 && (
                            <span className="text-[10px] uppercase font-bold text-orange-500 flex items-center gap-1 mt-1">
                               <ArchiveBoxArrowDownIcon className="w-3 h-3"/> Local 02
                            </span>
                          )}
                       </div>
                    </td>

                    {/* Vendas/Dia (25D) */}
                    <td className={`${cellClass} text-center text-blue-600 font-medium`}>
                       {produto.vendaDiaria}
                    </td>

                    {/* Estoque Padrão (Editável) */}
                    <td className={`${cellClass} text-center`}>
                      <div className="flex items-center justify-center space-x-1 relative">
                        <input
                          type="number"
                          className={`w-20 text-center border-b border-gray-300 focus:border-green-500 focus:ring-0 focus:outline-none bg-transparent transition-colors ${fonteGrande ? 'py-2' : 'py-1'}`}
                          value={produto.estoquePadrao}
                          onChange={(e) => aoAtualizarSugestao(produto.id, Number(e.target.value))}
                        />
                         <PencilSquareIcon className="h-4 w-4 text-gray-400 absolute -right-2 top-1/2 transform -translate-y-1/2" />
                      </div>
                    </td>

                    {/* Sugestão (Diferença) */}
                    <td className={`${cellClass} text-right font-bold`}>
                      <span className={sugestaoPositiva ? "text-green-600" : "text-gray-400"}>
                        {sugestaoPositiva ? `+${produto.quantidadeSugerida.toLocaleString('pt-BR')}` : '0'}
                      </span>
                    </td>

                    {/* Status */}
                    <td className={`${cellClass} text-center`}>
                      <BadgeStatus status={produto.status} />
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};