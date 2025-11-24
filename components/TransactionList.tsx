import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Trash2, TrendingUp, TrendingDown, CreditCard, Search, X, Filter, Calendar, DollarSign, ChevronDown, ChevronUp, CheckCircle2, Circle } from 'lucide-react';
import { Transaction, CategoryItem, PAYMENT_METHODS, formatAmount } from '../types';
import { CategoryIcon } from './CategoryIcon';

interface TransactionListProps {
  transactions: Transaction[];
  categories?: CategoryItem[];
  onDeleteTransaction: (id: string) => void;
  onUpdateTransaction: (id: string, updates: Partial<Transaction>) => void;
}

export const TransactionList: React.FC<TransactionListProps> = ({ 
  transactions, 
  categories = [], 
  onDeleteTransaction,
  onUpdateTransaction
}) => {
  // Existing state
  const [searchTerm, setSearchTerm] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editAmount, setEditAmount] = useState<string>('');
  const inputRef = useRef<HTMLInputElement>(null);

  // New Filter State
  const [showFilters, setShowFilters] = useState(false);
  const [dateRange, setDateRange] = useState({ from: '', to: '' });
  const [selectedMethod, setSelectedMethod] = useState('');
  const [amountRange, setAmountRange] = useState({ min: '', max: '' });

  // Sort transactions by date desc
  const sortedTransactions = useMemo(() => {
    return [...transactions].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [transactions]);

  // Advanced Filtering Logic
  const filteredTransactions = useMemo(() => {
    return sortedTransactions.filter(t => {
      // 1. Text Search (Existing)
      const lowerTerm = searchTerm.toLowerCase();
      const matchesSearch = !searchTerm || 
        t.description.toLowerCase().includes(lowerTerm) ||
        t.category.toLowerCase().includes(lowerTerm) ||
        t.amount.toString().includes(lowerTerm) ||
        (t.paymentMethod && t.paymentMethod.toLowerCase().includes(lowerTerm));

      // 2. Date Range
      const tDate = new Date(t.date);
      const matchesFrom = !dateRange.from || tDate >= new Date(dateRange.from);
      const matchesTo = !dateRange.to || tDate <= new Date(dateRange.to);

      // 3. Payment Method
      const matchesMethod = !selectedMethod || t.paymentMethod === selectedMethod;

      // 4. Amount Range
      const amt = t.amount;
      const min = parseFloat(amountRange.min);
      const max = parseFloat(amountRange.max);
      const matchesMin = isNaN(min) || amt >= min;
      const matchesMax = isNaN(max) || amt <= max;

      return matchesSearch && matchesFrom && matchesTo && matchesMethod && matchesMin && matchesMax;
    });
  }, [sortedTransactions, searchTerm, dateRange, selectedMethod, amountRange]);

  const hasActiveFilters = dateRange.from || dateRange.to || selectedMethod || amountRange.min || amountRange.max;

  const clearFilters = () => {
    setDateRange({ from: '', to: '' });
    setSelectedMethod('');
    setAmountRange({ min: '', max: '' });
    setSearchTerm('');
  };

  useEffect(() => {
    if (editingId && inputRef.current) {
      inputRef.current.focus();
    }
  }, [editingId]);

  const getCategoryIconName = (catName: string) => {
    return categories.find(c => c.name === catName)?.icon;
  };

  const startEditing = (t: Transaction) => {
    setEditingId(t.id);
    setEditAmount(t.amount.toString());
  };

  const saveEdit = () => {
    if (!editingId) return;
    
    const amount = parseFloat(editAmount);
    if (!isNaN(amount) && amount > 0) {
      onUpdateTransaction(editingId, { amount });
    }
    setEditingId(null);
    setEditAmount('');
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditAmount('');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      saveEdit();
    } else if (e.key === 'Escape') {
      cancelEdit();
    }
  };

  const toggleStatus = (t: Transaction) => {
    // Treat undefined as completed for legacy data
    const currentStatus = t.status || 'completed';
    const newStatus = currentStatus === 'completed' ? 'pending' : 'completed';
    onUpdateTransaction(t.id, { status: newStatus });
  };

  return (
    <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700 overflow-hidden transition-colors">
      <div className="p-6 border-b border-slate-100 dark:border-slate-700">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
          <h3 className="text-lg font-semibold text-slate-800 dark:text-white">Historial de Transacciones</h3>
          
          <div className="flex gap-2 w-full md:w-auto">
            {/* Search Bar */}
            <div className="relative flex-1 md:w-64">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search className="h-4 w-4 text-slate-400" />
              </div>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="block w-full pl-10 pr-10 py-2 border border-slate-200 dark:border-slate-600 rounded-lg leading-5 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm transition-colors"
                placeholder="Buscar..."
              />
              {searchTerm && (
                <button 
                  onClick={() => setSearchTerm('')}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* Filter Toggle Button */}
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`px-3 py-2 rounded-lg border flex items-center gap-2 text-sm font-medium transition-colors ${
                showFilters || hasActiveFilters
                  ? 'bg-indigo-50 dark:bg-indigo-900/30 border-indigo-200 dark:border-indigo-700 text-indigo-600 dark:text-indigo-300'
                  : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'
              }`}
            >
              <Filter className="w-4 h-4" />
              <span className="hidden sm:inline">Filtros</span>
              {showFilters ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            </button>
          </div>
        </div>

        {/* Advanced Filter Panel */}
        {showFilters && (
          <div className="bg-slate-50 dark:bg-slate-700/30 rounded-lg p-4 border border-slate-100 dark:border-slate-700 animate-fade-in">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              
              {/* Date Range */}
              <div className="space-y-2">
                <label className="text-xs font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1">
                   <Calendar className="w-3 h-3" /> Desde
                </label>
                <input 
                  type="date" 
                  value={dateRange.from}
                  onChange={(e) => setDateRange({...dateRange, from: e.target.value})}
                  className="w-full px-2 py-1.5 text-sm rounded border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1">
                   <Calendar className="w-3 h-3" /> Hasta
                </label>
                <input 
                  type="date" 
                  value={dateRange.to}
                  onChange={(e) => setDateRange({...dateRange, to: e.target.value})}
                  className="w-full px-2 py-1.5 text-sm rounded border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>

              {/* Payment Method */}
              <div className="space-y-2">
                <label className="text-xs font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1">
                   <CreditCard className="w-3 h-3" /> Método de Pago
                </label>
                <select
                  value={selectedMethod}
                  onChange={(e) => setSelectedMethod(e.target.value)}
                  className="w-full px-2 py-1.5 text-sm rounded border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                >
                  <option value="">Todos</option>
                  {PAYMENT_METHODS.map(m => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>

              {/* Amount Range */}
              <div className="space-y-2">
                <label className="text-xs font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1">
                   <DollarSign className="w-3 h-3" /> Rango Monto
                </label>
                <div className="flex gap-2">
                  <input 
                    type="number" 
                    placeholder="Min"
                    value={amountRange.min}
                    onChange={(e) => setAmountRange({...amountRange, min: e.target.value})}
                    className="w-1/2 px-2 py-1.5 text-sm rounded border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                  <input 
                    type="number" 
                    placeholder="Max"
                    value={amountRange.max}
                    onChange={(e) => setAmountRange({...amountRange, max: e.target.value})}
                    className="w-1/2 px-2 py-1.5 text-sm rounded border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Clear Filters */}
            {hasActiveFilters && (
               <div className="mt-3 flex justify-end border-t border-slate-200 dark:border-slate-600 pt-2">
                  <button 
                    onClick={clearFilters}
                    className="text-xs text-red-500 hover:text-red-600 font-medium flex items-center gap-1"
                  >
                    <X className="w-3 h-3" /> Limpiar filtros
                  </button>
               </div>
            )}
          </div>
        )}
      </div>
      
      {filteredTransactions.length === 0 ? (
        <div className="p-12 text-center">
          <div className="bg-slate-100 dark:bg-slate-700/50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
             <Search className="w-8 h-8 text-slate-400" />
          </div>
          <p className="text-slate-500 dark:text-slate-400 font-medium">No se encontraron transacciones</p>
          {(searchTerm || hasActiveFilters) && (
             <div className="mt-2">
                <p className="text-slate-400 text-sm mb-2">Intenta ajustar tus filtros</p>
                <button onClick={clearFilters} className="text-indigo-500 hover:underline text-sm">Limpiar todo</button>
             </div>
          )}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 dark:bg-slate-900/50 text-slate-500 dark:text-slate-400 text-xs uppercase font-semibold">
              <tr>
                <th className="px-6 py-3 text-center w-12">Est.</th>
                <th className="px-6 py-3">Fecha</th>
                <th className="px-6 py-3">Descripción</th>
                <th className="px-6 py-3">Categoría</th>
                <th className="px-6 py-3">Método</th>
                <th className="px-6 py-3 text-right">Monto</th>
                <th className="px-6 py-3 text-right">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
              {filteredTransactions.map((t) => {
                const isCompleted = !t.status || t.status === 'completed';
                return (
                  <tr 
                    key={t.id} 
                    className={`
                      hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-all duration-500 group animate-fade-in
                      ${isCompleted ? 'opacity-60 hover:opacity-80 grayscale-[0.3]' : 'opacity-100'}
                    `}
                  >
                    <td className="px-6 py-4 text-center">
                      <button 
                        onClick={() => toggleStatus(t)}
                        className="transition-transform active:scale-90 hover:scale-110 focus:outline-none"
                        title={isCompleted ? "Marcar como pendiente" : "Marcar como pagado"}
                      >
                        {isCompleted ? (
                           <CheckCircle2 className="w-5 h-5 text-emerald-500 dark:text-emerald-400" />
                        ) : (
                           <Circle className="w-5 h-5 text-amber-400 dark:text-amber-500 hover:text-amber-500" />
                        )}
                      </button>
                    </td>
                    <td className="px-6 py-4 text-slate-600 dark:text-slate-300 text-sm whitespace-nowrap">{t.date}</td>
                    <td className="px-6 py-4 text-slate-800 dark:text-white font-medium text-sm">{t.description}</td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                        <CategoryIcon iconName={getCategoryIconName(t.category)} size={12} />
                        {t.category}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      {t.paymentMethod ? (
                        <span className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-600 rounded px-2 py-1 w-fit">
                          <CreditCard className="w-3 h-3" />
                          {t.paymentMethod}
                        </span>
                      ) : (
                        <span className="text-slate-300 dark:text-slate-600 text-xs">-</span>
                      )}
                    </td>
                    <td 
                      className={`px-6 py-4 text-right font-bold text-sm whitespace-nowrap relative cursor-pointer ${
                        t.type === 'income' ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
                      }`}
                      onClick={() => !editingId && startEditing(t)}
                      title="Clic para editar monto"
                    >
                      {editingId === t.id ? (
                        <div className="flex justify-end" onClick={e => e.stopPropagation()}>
                          <input
                            ref={inputRef}
                            type="number"
                            step="0.01"
                            value={editAmount}
                            onChange={(e) => setEditAmount(e.target.value)}
                            onBlur={saveEdit}
                            onKeyDown={handleKeyDown}
                            className="w-24 px-2 py-1 text-right text-sm font-normal text-slate-900 dark:text-white bg-white dark:bg-slate-900 border border-indigo-500 rounded shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                          />
                        </div>
                      ) : (
                        <div className="flex items-center justify-end gap-1 hover:scale-105 transition-transform origin-right">
                          {t.type === 'income' ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                          {t.type === 'income' ? '+' : '-'}${formatAmount(t.amount)}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={() => onDeleteTransaction(t.id)}
                        className="text-slate-400 hover:text-red-500 dark:hover:text-red-400 transition-colors"
                        title="Eliminar"
                      >
                        <Trash2 className="w-4 h-4" />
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
  );
};