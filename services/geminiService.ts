import { GoogleGenAI, Type } from "@google/genai";
import { Produto } from "../types";

const criarCliente = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    console.warn("API_KEY não encontrada nas variáveis de ambiente");
    return null;
  }
  return new GoogleGenAI({ apiKey });
};

export const gerarDadosEstoque = async (local: string, data: string, diasAbastecimento: number): Promise<Produto[]> => {
  const cliente = criarCliente();
  
  // Função auxiliar para criar dados iniciais
  const processarItem = (item: any, id: string): Produto => {
     const vendaDiaria = Math.round(item.vendaMensal / 25);
     const estoquePadrao = Math.ceil(vendaDiaria * diasAbastecimento);
     
     // Lógica de Prioridade de Local
     // Se o estoque local é 0 mas existe estoque no Setor 02, usamos o Setor 02
     let estoqueFinal = item.estoqueLocalAtual !== undefined ? item.estoqueLocalAtual : item.estoqueAtual;
     let origem = local;

     if (estoqueFinal === 0 && item.estoqueSetor02 > 0) {
        estoqueFinal = item.estoqueSetor02;
        origem = 'Setor 02';
     }

     const quantidadeSugerida = estoquePadrao - estoqueFinal;

     return {
        id: id,
        codigo: item.codigo,
        nome: item.nome,
        unidade: item.unidade,
        estoqueAtual: estoqueFinal,
        origemEstoque: origem,
        vendaMensal: item.vendaMensal,
        vendaDiaria: vendaDiaria,
        estoquePadrao: estoquePadrao,
        quantidadeSugerida: quantidadeSugerida,
        categoria: item.categoria,
        status: 'Ok' // Será recalculado no App.tsx
     };
  };

  // Dados de fallback com exemplos específicos de LOCAL 02
  const dadosFallbackRaw = [
    { codigo: '210001', nome: 'MELANCIA KG', unidade: 'KG', estoqueAtual: 2066, estoqueSetor02: 0, vendaMensal: 5000, categoria: 'Hortifruti' },
    { codigo: '226031', nome: 'PIMENTAO REI AMARELO 150GR', unidade: 'UN', estoqueAtual: 415, estoqueSetor02: 0, vendaMensal: 300, categoria: 'Hortifruti' },
    { codigo: '226030', nome: 'PIMENTAO REI VERMELHO 150GR', unidade: 'UN', estoqueAtual: 398, estoqueSetor02: 0, vendaMensal: 250, categoria: 'Hortifruti' },
    // Exemplo de Local 02: Estoque local zerado, mas tem no setor 02
    { codigo: '180002', nome: 'GOMA DE MANDIOCA - A VACUO', unidade: 'UN', estoqueAtual: 0, estoqueSetor02: 850, vendaMensal: 1500, categoria: 'Mercearia' },
    { codigo: '172003', nome: 'FIGO SECO-PCT C/250GR', unidade: 'PC', estoqueAtual: 220, estoqueSetor02: 0, vendaMensal: 100, categoria: 'Mercearia' },
    { codigo: '206001', nome: 'MANIVA PRE COZIDA - 01 KG', unidade: 'KG', estoqueAtual: 178, estoqueSetor02: 0, vendaMensal: 4500, categoria: 'Hortifruti' },
    { codigo: '260026', nome: 'FAROFA VITORIA BRANCA 600G', unidade: 'UN', estoqueAtual: 169, estoqueSetor02: 0, vendaMensal: 3200, categoria: 'Mercearia' },
    // Outro exemplo de Local 02
    { codigo: '226011', nome: 'PIMENTAO REI DUO 250GR', unidade: 'UN', estoqueAtual: 0, estoqueSetor02: 161, vendaMensal: 1800, categoria: 'Hortifruti' },
    { codigo: '300050', nome: 'SACOLA BIODEGRADAVEL G', unidade: 'CX', estoqueAtual: 0, estoqueSetor02: 5000, vendaMensal: 2000, categoria: 'Bazar' },
  ];

  const dadosFallback = dadosFallbackRaw.map((item, index) => processarItem(item, String(index + 1)));

  if (!cliente) return dadosFallback;

  try {
    const prompt = `Gere uma lista de 10 produtos para um sistema de sugestão de abastecimento.
    Contexto: Local "${local}", Data "${data}".
    
    REGRAS IMPORTANTES:
    1. Para a maioria dos produtos, coloque um 'estoqueLocalAtual' normal.
    2. OBRIGATÓRIO: Crie pelo menos 2 ou 3 produtos onde 'estoqueLocalAtual' seja 0, mas 'estoqueSetor02' seja maior que 0 (Isso simula que acabou na loja mas tem no depósito).
    
    Para cada produto, forneça:
    - Codigo (Numérico ex: 210001), Nome (Caixa alta), Categoria.
    - Unidade (UN, KG, PC, CX).
    - Estoque no Local Atual.
    - Estoque no "Setor 02".
    - Venda Mensal (números realistas para supermercado).`;

    const response = await cliente.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              codigo: { type: Type.STRING },
              nome: { type: Type.STRING },
              unidade: { type: Type.STRING },
              estoqueLocalAtual: { type: Type.INTEGER },
              estoqueSetor02: { type: Type.INTEGER },
              vendaMensal: { type: Type.INTEGER },
              categoria: { type: Type.STRING }
            },
            required: ["codigo", "nome", "unidade", "estoqueLocalAtual", "estoqueSetor02", "vendaMensal", "categoria"]
          }
        }
      }
    });

    if (response.text) {
      const dadosBrutos = JSON.parse(response.text);
      return dadosBrutos.map((item: any, index: number) => processarItem(item, `gen-${index}-${Date.now()}`));
    }
    
    return dadosFallback;
  } catch (error) {
    console.error("Erro ao gerar dados com Gemini:", error);
    return dadosFallback;
  }
};