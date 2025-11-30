import React from 'react';

interface InfoCardProps {
  rotulo: string;
  valor: string | number;
  aoMudar?: (val: string) => void;
  tipo?: "text" | "date" | "number" | "select";
  opcoes?: string[]; // Usado apenas se tipo for 'select'
  somenteLeitura?: boolean;
  passo?: string; // Para definir step (ex: "0.5")
}

export const InfoCard: React.FC<InfoCardProps> = ({ 
  rotulo, 
  valor, 
  aoMudar, 
  tipo = "text", 
  opcoes = [],
  somenteLeitura = false,
  passo
}) => {
  return (
    <div className="flex flex-col bg-white p-3 rounded-lg border border-gray-200 shadow-sm min-w-[200px] flex-1">
      <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
        {rotulo}
      </label>
      {somenteLeitura ? (
        <span className="text-gray-900 font-medium truncate">{valor}</span>
      ) : tipo === 'select' ? (
        <select
          value={valor}
          onChange={(e) => aoMudar && aoMudar(e.target.value)}
          className="w-full text-gray-900 font-medium focus:outline-none focus:border-b-2 focus:border-indigo-500 transition-colors bg-transparent pb-1 cursor-pointer"
        >
          {opcoes.map((op) => (
            <option key={op} value={op}>{op}</option>
          ))}
        </select>
      ) : (
        <input
          type={tipo}
          value={valor}
          step={passo}
          onChange={(e) => aoMudar && aoMudar(e.target.value)}
          min={tipo === 'number' ? 0.5 : undefined}
          className="w-full text-gray-900 font-medium focus:outline-none focus:border-b-2 focus:border-indigo-500 transition-colors bg-transparent pb-1"
        />
      )}
    </div>
  );
};