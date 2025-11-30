export type StatusProduto = 'Ok' | 'Excesso' | 'Abastecer';

export interface Produto {
  id: string;
  codigo: string;
  nome: string;
  unidade: string;
  estoqueAtual: number;
  origemEstoque: string;
  vendaMensal: number;
  vendaDiaria: number; // Nova: Venda Mensal / 25
  estoquePadrao: number; // Nova: O alvo (Editável)
  quantidadeSugerida: number; // Nova: Estoque Padrão - Estoque Atual
  categoria: string;
  status: StatusProduto;
}

export interface DadosCabecalho {
  local: string;
  data: string;
  diasAbastecimento: number;
}

export enum EstadoCarregamento {
  OCIOSO = 'OCIOSO',
  CARREGANDO = 'CARREGANDO',
  SUCESSO = 'SUCESSO',
  ERRO = 'ERRO'
}