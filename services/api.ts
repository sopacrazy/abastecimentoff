import { Produto } from "../types";
import { gerarDadosEstoque as gerarDadosMock } from "./geminiService";

const API_URL = "http://localhost:3001/api";

// Interface exata do retorno do Backend
interface BackendProduto {
  id: string;
  produto: string; // Nome
  local: string;
  estoqueAtual: number;
  codigo_produto: string;
  vendasMensais: number;
  estoquePadrao: number; // Valor vindo do banco (Config ou Calc Inicial)
  unidade: string;
}

// Mapeia o objeto do Backend para o objeto do Frontend (Produto)
const mapearProduto = (item: BackendProduto): Produto => {
  // A venda diária é calculada no frontend ou backend, aqui garantimos a base
  const vendaDiaria = Math.round(item.vendasMensais / 25);
  
  // O backend já envia o estoquePadrao (que pode ser o customizado ou o calculado inicialmente)
  // A Quantidade Sugerida será recalculada no App.tsx com base nos dias de cobertura atuais da tela
  
  return {
    id: item.id,
    codigo: item.codigo_produto,
    nome: item.produto,
    unidade: item.unidade,
    estoqueAtual: item.estoqueAtual,
    origemEstoque: item.local, // O backend atual não tem lógica de "Setor 02" explícita no retorno, assume local
    vendaMensal: item.vendasMensais,
    vendaDiaria: vendaDiaria,
    estoquePadrao: item.estoquePadrao,
    quantidadeSugerida: 0, // Será calculado no App.tsx
    categoria: 'Geral', // Backend atual não retorna categoria
    status: 'Ok' // Será calculado no App.tsx
  };
};

export const obterEstoqueAPI = async (local: string, data: string, diasAbastecimento: number): Promise<Produto[]> => {
  try {
    // Extrai o número do local (ex: "Local 01" -> "01")
    const numeroLocal = local.replace(/\D/g, '').padStart(2, '0');
    
    // Tenta chamar o servidor real
    const response = await fetch(`${API_URL}/estoque?local=${numeroLocal}&data=${data}`);
    
    if (!response.ok) {
      throw new Error(`Erro na API: ${response.statusText}`);
    }

    const json = await response.json();
    
    if (json && Array.isArray(json.data)) {
      return json.data.map(mapearProduto);
    }
    
    return [];

  } catch (error) {
    console.warn("⚠️ Backend não detectado ou erro na conexão. Usando dados simulados (Mock).");
    // Fallback para o gerador de dados (Gemini/Mock) se o servidor não estiver rodando
    return await gerarDadosMock(local, data, diasAbastecimento);
  }
};

export const salvarEstoquePadraoAPI = async (codigo: string, local: string, estoquePadrao: number): Promise<boolean> => {
  try {
    const numeroLocal = local.replace(/\D/g, '').padStart(2, '0');
    
    const response = await fetch(`${API_URL}/estoque/padrao`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        codigo_produto: codigo,
        local: numeroLocal,
        estoque_padrao: estoquePadrao
      })
    });

    return response.ok;
  } catch (error) {
    console.error("Erro ao salvar estoque padrão:", error);
    return false; // Simula falha se backend offline
  }
};