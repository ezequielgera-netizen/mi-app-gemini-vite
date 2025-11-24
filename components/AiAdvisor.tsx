import React, { useState } from 'react';
import { Sparkles, Loader2, Calendar } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { Transaction } from '../types';
import { analyzeFinances, analyzeMonthlyFinances } from '../services/geminiService';

interface AiAdvisorProps {
  transactions: Transaction[];
}

export const AiAdvisor: React.FC<AiAdvisorProps> = ({ transactions }) => {
  const [advice, setAdvice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [reportType, setReportType] = useState<'general' | 'monthly' | null>(null);

  const handleAnalyze = async () => {
    setLoading(true);
    setReportType('general');
    const result = await analyzeFinances(transactions);
    setAdvice(result);
    setLoading(false);
  };

  const handleMonthlyAnalyze = async () => {
    setLoading(true);
    setReportType('monthly');
    
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    const monthName = now.toLocaleString('es-ES', { month: 'long', year: 'numeric' });

    const monthlyTransactions = transactions.filter(t => {
      const tDate = new Date(t.date);
      return tDate.getMonth() === currentMonth && tDate.getFullYear() === currentYear;
    });

    const result = await analyzeMonthlyFinances(monthlyTransactions, monthName);
    setAdvice(result);
    setLoading(false);
  };

  return (
    <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-xl shadow-lg p-6 text-white relative overflow-hidden mb-6">
      <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
        <Sparkles className="w-32 h-32" />
      </div>
      
      <div className="relative z-10">
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-4 gap-4">
          <div className="flex items-center gap-2">
            <Sparkles className="text-yellow-400 w-6 h-6" />
            <h3 className="text-xl font-bold text-white">Asistente IA</h3>
          </div>
          
          {!loading && (
            <div className="flex gap-2">
              <button
                onClick={handleMonthlyAnalyze}
                className="bg-indigo-600/80 hover:bg-indigo-600 backdrop-blur-sm border border-indigo-400/30 text-white px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2"
                title="Analizar solo el mes actual"
              >
                <Calendar className="w-4 h-4" />
                Reporte Mensual
              </button>
              <button
                onClick={handleAnalyze}
                className="bg-white/10 hover:bg-white/20 backdrop-blur-sm border border-white/20 text-white px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2"
                title="Analizar todo el historial"
              >
                <Sparkles className="w-4 h-4" />
                Análisis Completo
              </button>
            </div>
          )}
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-indigo-400 mb-2" />
            <p className="text-slate-300 text-sm animate-pulse">
              {reportType === 'monthly' ? 'Generando resumen mensual...' : 'Analizando tus finanzas...'}
            </p>
          </div>
        ) : advice ? (
          <div className="animate-fade-in">
             <div className="mb-2 flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-indigo-300 border border-indigo-500/30 px-2 py-0.5 rounded">
                  {reportType === 'monthly' ? 'Resumen del Mes' : 'Reporte General'}
                </span>
             </div>
             <div className="prose prose-invert max-w-none prose-p:text-slate-300 prose-headings:text-white prose-strong:text-yellow-200">
               <ReactMarkdown>{advice}</ReactMarkdown>
             </div>
          </div>
        ) : (
          <p className="text-slate-400 text-sm">
            Selecciona una opción para que Gemini analice tus ingresos y gastos. Puedes obtener un resumen del mes actual o un análisis histórico completo.
          </p>
        )}
      </div>
    </div>
  );
};