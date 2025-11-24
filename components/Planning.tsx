import React, { useState } from 'react';
import { Target, PiggyBank, Plus, Edit2, Check, AlertCircle, Trash2, RefreshCw, Calendar, Sparkles, Loader2, X, LayoutGrid, List as ListIcon, TrendingDown, TrendingUp } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { Budget, SavingsGoal, Transaction, CategoryItem, RecurringTransaction, formatAmount } from '../types';
import { CategoryIcon, AVAILABLE_ICONS } from './CategoryIcon';
import { analyzeSavings } from '../services/geminiService';

interface PlanningProps {
  categories: CategoryItem[];
  transactions: Transaction[];
  budgets: Budget[];
  goals: SavingsGoal[];
  recurringTransactions?: RecurringTransaction[];
  onUpdateBudget: (budget: Budget) => void;
  onAddGoal: (goal: SavingsGoal) => void;
  onUpdateGoal: (goal: SavingsGoal) => void;
  onDeleteGoal: (id: string) => void;
  onDeleteRecurring?: (id: string) => void;
}

export const Planning: React.FC<PlanningProps> = ({
  categories,
  transactions,
  budgets,
  goals,
  recurringTransactions = [],
  onUpdateBudget,
  onAddGoal,
  onUpdateGoal,
  onDeleteGoal,
  onDeleteRecurring
}) => {
  const [editingBudget, setEditingBudget] = useState<string | null>(null);
  const [tempLimit, setTempLimit] = useState<string>('');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  
  // Goal Form State
  const [showGoalForm, setShowGoalForm] = useState(false);
  const [newGoalName, setNewGoalName] = useState('');
  const [newGoalTarget, setNewGoalTarget] = useState('');
  const [newGoalCurrent, setNewGoalCurrent] = useState('');
  const [newGoalIcon, setNewGoalIcon] = useState('piggy-bank');

  // AI Analysis State
  const [aiAdvice, setAiAdvice] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // Calculate budget progress
  const currentMonth = new Date().getMonth();
  const currentYear = new Date().getFullYear();

  const getSpentForCategory = (catName: string) => {
    return transactions
      .filter(t => 
        t.type === 'expense' && 
        t.category === catName &&
        new Date(t.date).getMonth() === currentMonth &&
        new Date(t.date).getFullYear() === currentYear
      )
      .reduce((sum, t) => sum + t.amount, 0);
  };

  // Calculate Totals for Summary
  const totalBudget = budgets.reduce((acc, b) => acc + b.limit, 0);
  const totalSpentOnBudgets = categories.reduce((acc, cat) => {
    const budget = budgets.find(b => b.categoryId === cat.name);
    if (budget && budget.limit > 0) {
      return acc + getSpentForCategory(cat.name);
    }
    return acc;
  }, 0);
  const totalRemaining = totalBudget - totalSpentOnBudgets;

  const handleBudgetSave = (categoryId: string) => {
    const limit = parseFloat(tempLimit);
    if (!isNaN(limit)) {
      onUpdateBudget({
        id: budgets.find(b => b.categoryId === categoryId)?.id || Math.random().toString(36),
        categoryId,
        limit
      });
    }
    setEditingBudget(null);
    setTempLimit('');
  };

  const handleGoalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if(!newGoalName || !newGoalTarget) return;

    onAddGoal({
      id: Math.random().toString(36).substr(2, 9),
      name: newGoalName,
      targetAmount: parseFloat(newGoalTarget),
      currentAmount: parseFloat(newGoalCurrent) || 0,
      icon: newGoalIcon
    });

    setNewGoalName('');
    setNewGoalTarget('');
    setNewGoalCurrent('');
    setNewGoalIcon('piggy-bank');
    setShowGoalForm(false);
  };

  const handleAnalyzeSavings = async () => {
    setIsAnalyzing(true);
    const advice = await analyzeSavings(goals, transactions);
    setAiAdvice(advice);
    setIsAnalyzing(false);
  };

  const getCategoryIconName = (catName: string) => {
    return categories.find(c => c.name === catName)?.icon;
  };

  return (
    <div className="space-y-8">
      {/* Budgets Section */}
      <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700 transition-colors">
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 gap-4">
          <div>
             <h3 className="text-lg font-semibold text-slate-800 dark:text-white flex items-center gap-2">
               <Target className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
               Presupuestos Mensuales
             </h3>
             <span className="text-sm text-slate-500 dark:text-slate-400">
               {new Date().toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })}
             </span>
          </div>
          
          {/* View Toggle */}
          <div className="flex bg-slate-100 dark:bg-slate-700 rounded-lg p-1 self-start md:self-auto">
             <button 
               onClick={() => setViewMode('cards')}
               className={`p-2 rounded-md transition-all ${viewMode === 'cards' ? 'bg-white dark:bg-slate-600 shadow text-indigo-600 dark:text-indigo-400' : 'text-slate-500 dark:text-slate-400'}`}
               title="Vista de Tarjetas"
             >
               <LayoutGrid className="w-4 h-4" />
             </button>
             <button 
               onClick={() => setViewMode('table')}
               className={`p-2 rounded-md transition-all ${viewMode === 'table' ? 'bg-white dark:bg-slate-600 shadow text-indigo-600 dark:text-indigo-400' : 'text-slate-500 dark:text-slate-400'}`}
               title="Vista de Reporte"
             >
               <ListIcon className="w-4 h-4" />
             </button>
          </div>
        </div>

        {/* Budget Summary Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="bg-slate-50 dark:bg-slate-700/30 p-4 rounded-xl border border-slate-100 dark:border-slate-700">
             <div className="flex items-center gap-2 mb-1">
               <div className="p-1.5 bg-indigo-100 dark:bg-indigo-900/30 rounded-md">
                 <Target className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
               </div>
               <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Presupuestado</p>
             </div>
             <p className="text-xl font-bold text-slate-800 dark:text-white">${formatAmount(totalBudget)}</p>
          </div>
          <div className="bg-slate-50 dark:bg-slate-700/30 p-4 rounded-xl border border-slate-100 dark:border-slate-700">
             <div className="flex items-center gap-2 mb-1">
               <div className="p-1.5 bg-amber-100 dark:bg-amber-900/30 rounded-md">
                 <TrendingUp className="w-4 h-4 text-amber-600 dark:text-amber-400" />
               </div>
               <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Ejecutado (Real)</p>
             </div>
             <p className={`text-xl font-bold ${totalSpentOnBudgets > totalBudget ? 'text-red-500' : 'text-slate-800 dark:text-white'}`}>
               ${formatAmount(totalSpentOnBudgets)}
             </p>
          </div>
          <div className="bg-slate-50 dark:bg-slate-700/30 p-4 rounded-xl border border-slate-100 dark:border-slate-700">
             <div className="flex items-center gap-2 mb-1">
               <div className="p-1.5 bg-emerald-100 dark:bg-emerald-900/30 rounded-md">
                 <PiggyBank className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
               </div>
               <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Disponible</p>
             </div>
             <p className={`text-xl font-bold ${totalRemaining < 0 ? 'text-red-500' : 'text-emerald-600 dark:text-emerald-400'}`}>
               ${formatAmount(totalRemaining)}
             </p>
          </div>
        </div>

        {viewMode === 'cards' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {categories.map(cat => {
              const budget = budgets.find(b => b.categoryId === cat.name);
              const limit = budget?.limit || 0;
              const spent = getSpentForCategory(cat.name);
              const percentage = limit > 0 ? (spent / limit) * 100 : 0;
              const isOverBudget = spent > limit && limit > 0;

              return (
                <div key={cat.id} className="bg-slate-50 dark:bg-slate-700 p-4 rounded-lg transition-colors">
                  <div className="flex justify-between items-center mb-2">
                    <div className="flex items-center gap-3">
                      <div 
                        className="w-8 h-8 rounded-full flex items-center justify-center text-white shadow-sm" 
                        style={{ backgroundColor: cat.color }}
                      >
                         <CategoryIcon iconName={cat.icon} size={14} />
                      </div>
                      <span className="font-medium text-slate-700 dark:text-slate-200">{cat.name}</span>
                    </div>
                    
                    {editingBudget === cat.name ? (
                      <div className="flex items-center gap-2">
                        <input 
                          type="number" 
                          autoFocus
                          value={tempLimit}
                          onChange={(e) => setTempLimit(e.target.value)}
                          className="w-24 px-2 py-1 text-sm border rounded dark:bg-slate-800 dark:border-slate-600 dark:text-white"
                          placeholder="0,00"
                        />
                        <button 
                          onClick={() => handleBudgetSave(cat.name)}
                          className="text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/30 p-1 rounded"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <button 
                        onClick={() => {
                          setEditingBudget(cat.name);
                          setTempLimit(limit.toString());
                        }}
                        className="text-sm text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 flex items-center gap-1"
                      >
                        {limit > 0 ? `$${formatAmount(limit)}` : 'Sin límite'}
                        <Edit2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>

                  {limit > 0 ? (
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400">
                        <span>Gastado: ${formatAmount(spent)}</span>
                        <span className={isOverBudget ? 'text-red-500 font-bold' : ''}>
                          {percentage.toFixed(0)}%
                        </span>
                      </div>
                      <div className="w-full bg-slate-200 dark:bg-slate-600 rounded-full h-2 overflow-hidden">
                        <div 
                          className={`h-full rounded-full transition-all duration-500 ${
                            percentage > 100 ? 'bg-red-500' : percentage > 80 ? 'bg-amber-500' : 'bg-emerald-500'
                          }`}
                          style={{ width: `${Math.min(percentage, 100)}%` }}
                        />
                      </div>
                      {isOverBudget && (
                        <p className="text-xs text-red-500 flex items-center gap-1 mt-1">
                          <AlertCircle className="w-3 h-3" /> Excedido por ${formatAmount(spent - limit)}
                        </p>
                      )}
                    </div>
                  ) : (
                     <p className="text-xs text-slate-400 dark:text-slate-500">Define un presupuesto para ver el progreso</p>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          // Table View
          <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-700">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-100 dark:bg-slate-700/50 text-slate-600 dark:text-slate-300 font-semibold">
                <tr>
                  <th className="px-4 py-3">Categoría</th>
                  <th className="px-4 py-3 text-right">Presupuesto</th>
                  <th className="px-4 py-3 text-right">Real</th>
                  <th className="px-4 py-3 text-right">Diferencia</th>
                  <th className="px-4 py-3 text-center">% Ejecución</th>
                  <th className="px-4 py-3 text-center">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700 bg-white dark:bg-slate-800">
                {categories.map(cat => {
                  const budget = budgets.find(b => b.categoryId === cat.name);
                  const limit = budget?.limit || 0;
                  const spent = getSpentForCategory(cat.name);
                  const diff = limit - spent;
                  const percentage = limit > 0 ? (spent / limit) * 100 : 0;
                  const isOver = diff < 0;
                  
                  if (limit === 0 && spent === 0) return null; // Hide unused rows in table view

                  return (
                    <tr key={cat.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                           <CategoryIcon iconName={cat.icon} size={14} className="text-slate-400" />
                           <span className="text-slate-700 dark:text-slate-200">{cat.name}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-slate-600 dark:text-slate-300">
                        {limit > 0 ? `$${formatAmount(limit)}` : '-'}
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-slate-800 dark:text-white">
                        ${formatAmount(spent)}
                      </td>
                      <td className={`px-4 py-3 text-right font-bold ${isOver ? 'text-red-500' : 'text-emerald-500'}`}>
                        {limit > 0 ? (isOver ? `-$${formatAmount(Math.abs(diff))}` : `+$${formatAmount(diff)}`) : '-'}
                      </td>
                      <td className="px-4 py-3 text-center">
                        {limit > 0 ? (
                          <span className={`px-2 py-1 rounded-full text-xs ${
                            percentage > 100 ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' : 
                            percentage > 80 ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400' : 
                            'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                          }`}>
                            {percentage.toFixed(1)}%
                          </span>
                        ) : (
                          <span className="text-slate-400">-</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center">
                         <button 
                           onClick={() => {
                             setEditingBudget(cat.name);
                             setTempLimit(limit.toString());
                             // Switch back to cards to edit comfortably or add inline edit later
                             setViewMode('cards');
                           }}
                           className="text-indigo-500 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300"
                         >
                           <Edit2 className="w-4 h-4" />
                         </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Recurring Transactions Section */}
      <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700 transition-colors">
         <div className="flex items-center justify-between mb-6">
           <h3 className="text-lg font-semibold text-slate-800 dark:text-white flex items-center gap-2">
             <RefreshCw className="w-5 h-5 text-blue-500" />
             Suscripciones y Gastos Fijos
           </h3>
         </div>
         
         {recurringTransactions.length === 0 ? (
           <p className="text-slate-500 dark:text-slate-400 text-sm">No tienes transacciones recurrentes configuradas.</p>
         ) : (
           <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
             {recurringTransactions.map((rt) => (
               <div key={rt.id} className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-700/50 rounded-lg group border border-slate-100 dark:border-slate-600">
                 <div className="flex items-center gap-3">
                    <div className="p-2 bg-white dark:bg-slate-600 rounded-full shadow-sm">
                       <CategoryIcon iconName={getCategoryIconName(rt.category)} size={18} className="text-slate-500 dark:text-slate-300" />
                    </div>
                    <div>
                       <p className="font-semibold text-slate-800 dark:text-white">{rt.description}</p>
                       <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                          <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> Día {rt.dayOfMonth}</span>
                          <span>•</span>
                          <span>{rt.category}</span>
                       </div>
                    </div>
                 </div>
                 <div className="text-right">
                    <p className="font-bold text-slate-800 dark:text-white">${formatAmount(rt.amount)}</p>
                    <button 
                      onClick={() => onDeleteRecurring && onDeleteRecurring(rt.id)}
                      className="text-xs text-red-500 hover:text-red-600 mt-1 hover:underline"
                    >
                      Eliminar
                    </button>
                 </div>
               </div>
             ))}
           </div>
         )}
      </div>

      {/* Savings Goals Section */}
      <div>
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-4 gap-4">
          <h3 className="text-lg font-semibold text-slate-800 dark:text-white flex items-center gap-2">
            <PiggyBank className="w-5 h-5 text-pink-500" />
            Metas de Ahorro
          </h3>
          <div className="flex gap-2">
            <button
              onClick={handleAnalyzeSavings}
              disabled={isAnalyzing || goals.length === 0}
              className="bg-gradient-to-r from-indigo-500 to-purple-600 text-white px-3 py-1.5 rounded-lg text-sm font-medium flex items-center gap-2 hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed shadow-md"
            >
              {isAnalyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4 text-yellow-200" />}
              Analizar Estrategia
            </button>
            <button 
              onClick={() => setShowGoalForm(!showGoalForm)}
              className="bg-slate-900 dark:bg-slate-700 text-white px-3 py-1.5 rounded-lg text-sm font-medium flex items-center gap-1 hover:bg-slate-800 dark:hover:bg-slate-600 transition-colors"
            >
              <Plus className="w-4 h-4" /> Nueva Meta
            </button>
          </div>
        </div>

        {/* AI Advice Box */}
        {aiAdvice && (
          <div className="mb-6 bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-100 dark:border-indigo-800 p-5 rounded-xl relative animate-fade-in">
             <button 
                onClick={() => setAiAdvice(null)} 
                className="absolute top-3 right-3 text-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-300"
             >
               <X className="w-4 h-4" />
             </button>
             <div className="flex items-start gap-3">
               <div className="p-2 bg-indigo-100 dark:bg-indigo-900/50 rounded-full shrink-0">
                 <Sparkles className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
               </div>
               <div className="prose prose-sm prose-indigo dark:prose-invert max-w-none">
                  <h4 className="text-indigo-800 dark:text-indigo-300 font-bold m-0 mb-2">Estrategia de Ahorro Sugerida</h4>
                  <ReactMarkdown>{aiAdvice}</ReactMarkdown>
               </div>
             </div>
          </div>
        )}

        {showGoalForm && (
          <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-indigo-100 dark:border-indigo-900 mb-6 animate-fade-in">
            <form onSubmit={handleGoalSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Nombre de la meta</label>
                  <input 
                    type="text" 
                    required
                    value={newGoalName}
                    onChange={(e) => setNewGoalName(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                    placeholder="Ej. Coche nuevo"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Monto Objetivo</label>
                  <input 
                    type="number" 
                    required
                    value={newGoalTarget}
                    onChange={(e) => setNewGoalTarget(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                    placeholder="0,00"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Ahorro Inicial</label>
                  <input 
                    type="number" 
                    value={newGoalCurrent}
                    onChange={(e) => setNewGoalCurrent(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                    placeholder="0,00"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">Selecciona un Ícono</label>
                <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
                  {AVAILABLE_ICONS.map((icon) => (
                    <button
                      key={icon}
                      type="button"
                      onClick={() => setNewGoalIcon(icon)}
                      className={`min-w-[36px] h-9 rounded-lg flex items-center justify-center transition-all border ${
                        newGoalIcon === icon 
                          ? 'bg-indigo-100 dark:bg-indigo-900/50 border-indigo-500 text-indigo-600 dark:text-indigo-400 shadow-sm scale-105' 
                          : 'bg-slate-50 dark:bg-slate-700 border-transparent text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-600'
                      }`}
                      title={icon}
                    >
                      <CategoryIcon iconName={icon} size={18} />
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button type="submit" className="flex-1 bg-slate-900 dark:bg-emerald-600 text-white py-2.5 rounded-lg text-sm font-medium hover:bg-slate-800 dark:hover:bg-emerald-700 transition-colors">
                  Guardar Meta
                </button>
                <button 
                  type="button"
                  onClick={() => setShowGoalForm(false)}
                  className="px-6 py-2.5 border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 rounded-lg text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                >
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {goals.map(goal => {
            const progress = (goal.currentAmount / goal.targetAmount) * 100;
            const missing = goal.targetAmount - goal.currentAmount;
            return (
              <div key={goal.id} className="bg-white dark:bg-slate-800 p-5 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700 relative group transition-colors">
                <button 
                  onClick={() => onDeleteGoal(goal.id)}
                  className="absolute top-3 right-3 text-slate-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity z-10"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h4 className="font-semibold text-slate-800 dark:text-white">{goal.name}</h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Objetivo: ${formatAmount(goal.targetAmount)}</p>
                  </div>
                  <div className="w-10 h-10 rounded-full bg-pink-50 dark:bg-pink-900/20 flex items-center justify-center text-pink-500">
                    <CategoryIcon iconName={goal.icon || 'piggy-bank'} size={20} />
                  </div>
                </div>

                <div className="mb-2 flex justify-between items-end">
                  <div>
                     <span className="text-2xl font-bold text-indigo-600 dark:text-indigo-400 block">${formatAmount(goal.currentAmount)}</span>
                     {missing > 0 ? (
                       <span className="text-xs text-slate-400">Faltan ${formatAmount(missing)}</span>
                     ) : (
                       <span className="text-xs text-emerald-500 font-medium">¡Meta Completada! 🎉</span>
                     )}
                  </div>
                  <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/30 px-2 py-1 rounded-full">{progress.toFixed(0)}%</span>
                </div>

                <div className="w-full bg-slate-100 dark:bg-slate-700 rounded-full h-2 overflow-hidden mb-4">
                  <div 
                    className="bg-gradient-to-r from-indigo-500 to-purple-500 h-full rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(progress, 100)}%` }}
                  />
                </div>

                <button 
                  onClick={() => {
                    const amount = prompt('¿Cuánto quieres agregar?');
                    if (amount) {
                      const val = parseFloat(amount);
                      if (!isNaN(val)) {
                        onUpdateGoal({
                           ...goal,
                           currentAmount: goal.currentAmount + val
                        });
                      }
                    }
                  }}
                  className="w-full py-2 text-xs font-medium text-indigo-600 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-900/50 rounded-lg hover:bg-indigo-50 dark:hover:bg-indigo-900/30 transition-colors"
                >
                  + Agregar Fondos
                </button>
              </div>
            );
          })}
          
          {goals.length === 0 && !showGoalForm && (
            <div className="col-span-full py-8 text-center text-slate-400 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-dashed border-slate-200 dark:border-slate-700">
              No tienes metas de ahorro activas. ¡Crea una para empezar a ahorrar!
            </div>
          )}
        </div>
      </div>
    </div>
  );
};