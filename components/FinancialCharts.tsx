import React, { useState, useMemo } from 'react';
import { 
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip, 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend,
  AreaChart, Area, LineChart, Line
} from 'recharts';
import { Filter } from 'lucide-react';
import { Transaction, getCategoryColor, CategoryItem, formatAmount } from '../types';

interface FinancialChartsProps {
  transactions: Transaction[];
  categories: CategoryItem[];
  darkMode?: boolean;
}

type TimeRange = 'currentMonth' | 'last3Months' | 'ytd' | 'all';

const PAYMENT_COLORS = ['#3b82f6', '#8b5cf6', '#ec4899', '#10b981', '#f59e0b', '#64748b'];

export const FinancialCharts: React.FC<FinancialChartsProps> = ({ transactions, categories, darkMode = false }) => {
  const [timeRange, setTimeRange] = useState<TimeRange>('last3Months');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  // Style constants based on mode
  const axisColor = darkMode ? '#94a3b8' : '#64748b';
  const gridColor = darkMode ? '#334155' : '#f1f5f9';
  const tooltipStyle = darkMode 
    ? { backgroundColor: '#1e293b', borderColor: '#334155', color: '#f8fafc', borderRadius: '8px', border: '1px solid' }
    : { backgroundColor: '#fff', borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' };

  // Filter Data Logic
  const filteredTransactions = useMemo(() => {
    const now = new Date();
    let startDate = new Date(0); // Beginning of time

    if (timeRange === 'currentMonth') {
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
    } else if (timeRange === 'last3Months') {
      startDate = new Date(now.getFullYear(), now.getMonth() - 2, 1);
    } else if (timeRange === 'ytd') {
      startDate = new Date(now.getFullYear(), 0, 1);
    }

    return transactions.filter(t => {
      const dateMatch = new Date(t.date) >= startDate;
      const catMatch = selectedCategory === 'all' || t.category === selectedCategory;
      return dateMatch && catMatch;
    });
  }, [transactions, timeRange, selectedCategory]);

  // Prepare Data for Pie Chart (Expenses by Category)
  const pieData = useMemo(() => {
    const expenseTransactions = filteredTransactions.filter(t => t.type === 'expense');
    const categoryDataMap = expenseTransactions.reduce((acc, curr) => {
      acc[curr.category] = (acc[curr.category] || 0) + curr.amount;
      return acc;
    }, {} as Record<string, number>);

    return Object.keys(categoryDataMap).map(key => ({
      name: key,
      value: categoryDataMap[key]
    })).sort((a, b) => b.value - a.value);
  }, [filteredTransactions]);

  // Prepare Data for Payment Method Chart
  const paymentData = useMemo(() => {
    const expenseTransactions = filteredTransactions.filter(t => t.type === 'expense');
    const methodMap = expenseTransactions.reduce((acc, curr) => {
      const method = curr.paymentMethod || 'Otros';
      acc[method] = (acc[method] || 0) + curr.amount;
      return acc;
    }, {} as Record<string, number>);

    return Object.keys(methodMap).map((key, index) => ({
      name: key,
      value: methodMap[key],
      fill: PAYMENT_COLORS[index % PAYMENT_COLORS.length]
    })).sort((a, b) => b.value - a.value);
  }, [filteredTransactions]);

  // Prepare Data for Trends Charts (Aggregated by Date)
  const chartData = useMemo(() => {
    const sorted = [...filteredTransactions].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    
    interface DailySummary {
      date: string;
      income: number;
      expense: number;
      balance: number;
    }

    const dataMap = sorted.reduce((acc, curr) => {
      const dateKey = curr.date; // YYYY-MM-DD
      if (!acc[dateKey]) {
        acc[dateKey] = { date: dateKey, income: 0, expense: 0, balance: 0 };
      }
      if (curr.type === 'income') {
        acc[dateKey].income += curr.amount;
      } else {
        acc[dateKey].expense += curr.amount;
      }
      return acc;
    }, {} as Record<string, DailySummary>);

    return Object.values(dataMap).map((d: DailySummary) => ({
      ...d,
      net: d.income - d.expense
    }));
  }, [filteredTransactions]);

  return (
    <div className="space-y-6 mb-8">
      {/* Controls */}
      <div className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700 flex flex-wrap items-center justify-between gap-4 transition-colors">
        <h3 className="font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-2">
          <Filter className="w-4 h-4" />
          Filtros de Visualización
        </h3>
        <div className="flex gap-2 flex-wrap">
           <select 
            value={selectedCategory} 
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-300 text-sm rounded-lg focus:ring-indigo-500 focus:border-indigo-500 block p-2"
          >
            <option value="all">Todas las categorías</option>
            {categories.map(c => (
              <option key={c.id} value={c.name}>{c.name}</option>
            ))}
          </select>

          <select 
            value={timeRange} 
            onChange={(e) => setTimeRange(e.target.value as TimeRange)}
            className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-300 text-sm rounded-lg focus:ring-indigo-500 focus:border-indigo-500 block p-2"
          >
            <option value="currentMonth">Este Mes</option>
            <option value="last3Months">Últimos 3 Meses</option>
            <option value="ytd">Este Año</option>
            <option value="all">Histórico Completo</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 1. Categories Pie Chart */}
        <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700 h-80 transition-colors">
          <h3 className="text-lg font-semibold text-slate-800 dark:text-white mb-4">Distribución por Categoría</h3>
          {pieData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={2}
                  dataKey="value"
                  stroke={darkMode ? '#1e293b' : '#fff'}
                >
                  {pieData.map((entry, index) => (
                    <Cell 
                      key={`cell-${index}`} 
                      fill={getCategoryColor(entry.name, categories)} 
                      strokeWidth={2}
                    />
                  ))}
                </Pie>
                <Tooltip 
                  formatter={(value: number) => `$${formatAmount(value)}`} 
                  contentStyle={tooltipStyle}
                  itemStyle={{ color: darkMode ? '#f8fafc' : '#1e293b' }}
                />
                <Legend layout="vertical" verticalAlign="middle" align="right" wrapperStyle={{ fontSize: '12px', color: axisColor }} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-slate-400">
              Sin datos
            </div>
          )}
        </div>

        {/* 2. Payment Methods Bar Chart (New) */}
        <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700 h-80 transition-colors">
          <h3 className="text-lg font-semibold text-slate-800 dark:text-white mb-4">Gastos por Método de Pago</h3>
          {paymentData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart 
                data={paymentData} 
                layout="vertical" 
                margin={{ top: 5, right: 30, left: 40, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={gridColor} />
                <XAxis type="number" hide />
                <YAxis 
                  dataKey="name" 
                  type="category" 
                  width={100} 
                  tick={{ fontSize: 10, fill: axisColor }} 
                  interval={0}
                />
                <Tooltip 
                  cursor={{ fill: darkMode ? '#334155' : '#f8fafc' }}
                  contentStyle={tooltipStyle}
                  itemStyle={{ color: darkMode ? '#f8fafc' : '#1e293b' }}
                  formatter={(value: number) => [`$${formatAmount(value)}`, 'Gastado']}
                />
                <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={20}>
                  {paymentData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-slate-400">
              Sin datos
            </div>
          )}
        </div>

        {/* 3. Income vs Expense Bar Chart */}
        <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700 h-80 transition-colors">
          <h3 className="text-lg font-semibold text-slate-800 dark:text-white mb-4">Ingresos vs Gastos</h3>
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
                <XAxis 
                  dataKey="date" 
                  tick={{ fontSize: 10, fill: axisColor }} 
                  tickFormatter={(date) => new Date(date).toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit' })}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis tick={{ fontSize: 10, fill: axisColor }} axisLine={false} tickLine={false} />
                <Tooltip 
                  contentStyle={tooltipStyle}
                  itemStyle={{ color: darkMode ? '#f8fafc' : '#1e293b' }}
                  formatter={(value: number) => [`$${formatAmount(value)}`, '']}
                />
                <Bar dataKey="income" name="Ingresos" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={40} />
                <Bar dataKey="expense" name="Gastos" fill="#ef4444" radius={[4, 4, 0, 0]} maxBarSize={40} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-slate-400">
              Sin actividad
            </div>
          )}
        </div>

        {/* 4. Net Flow Area Chart */}
        <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700 h-80 transition-colors">
          <h3 className="text-lg font-semibold text-slate-800 dark:text-white mb-4">Tendencia de Flujo de Caja</h3>
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                <defs>
                  <linearGradient id="colorNet" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
                <XAxis 
                  dataKey="date" 
                  tick={{ fontSize: 10, fill: axisColor }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis tick={{ fontSize: 10, fill: axisColor }} axisLine={false} tickLine={false} />
                <Tooltip 
                  formatter={(value: number) => [`$${formatAmount(value)}`, 'Flujo Neto']} 
                  contentStyle={tooltipStyle}
                  itemStyle={{ color: darkMode ? '#f8fafc' : '#1e293b' }}
                />
                <Area type="monotone" dataKey="net" stroke="#6366f1" fillOpacity={1} fill="url(#colorNet)" />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-slate-400">
              Sin actividad
            </div>
          )}
        </div>
      </div>
    </div>
  );
};