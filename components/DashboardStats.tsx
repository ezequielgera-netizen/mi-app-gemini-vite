import React from 'react';
import { ArrowDownRight, ArrowUpRight, Wallet } from 'lucide-react';
import { FinancialSummary, formatAmount } from '../types';

interface DashboardStatsProps {
  summary: FinancialSummary;
}

export const DashboardStats: React.FC<DashboardStatsProps> = ({ summary }) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
      {/* Balance Card */}
      <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700 transition-colors">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-sm font-medium text-slate-500 dark:text-slate-400">Balance Total</h3>
          <div className="p-2 bg-indigo-50 dark:bg-indigo-900/30 rounded-lg">
            <Wallet className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
          </div>
        </div>
        <div className="text-2xl font-bold text-slate-800 dark:text-white">
          ${formatAmount(summary.balance)}
        </div>
        <p className="text-xs text-slate-400 mt-1">Actualizado al momento</p>
      </div>

      {/* Income Card */}
      <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700 transition-colors">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-sm font-medium text-slate-500 dark:text-slate-400">Ingresos</h3>
          <div className="p-2 bg-emerald-50 dark:bg-emerald-900/30 rounded-lg">
            <ArrowUpRight className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
          </div>
        </div>
        <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
          +${formatAmount(summary.totalIncome)}
        </div>
        <p className="text-xs text-slate-400 mt-1">Total acumulado</p>
      </div>

      {/* Expense Card */}
      <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700 transition-colors">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-sm font-medium text-slate-500 dark:text-slate-400">Gastos</h3>
          <div className="p-2 bg-red-50 dark:bg-red-900/30 rounded-lg">
            <ArrowDownRight className="w-5 h-5 text-red-600 dark:text-red-400" />
          </div>
        </div>
        <div className="text-2xl font-bold text-red-600 dark:text-red-400">
          -${formatAmount(summary.totalExpense)}
        </div>
        <p className="text-xs text-slate-400 mt-1">Total acumulado</p>
      </div>
    </div>
  );
};