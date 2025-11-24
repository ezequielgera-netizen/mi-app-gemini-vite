import React, { useState, useEffect } from 'react';
import { PlusCircle, CreditCard, RefreshCw, Sparkles, Loader2, CalendarClock, CheckCircle2, Circle, Info } from 'lucide-react';
import { Transaction, TransactionType, CategoryItem, PAYMENT_METHODS, RecurringTransaction, formatAmount } from '../types';
import { parseTransactionFromText } from '../services/geminiService';

interface TransactionFormProps {
  categories: CategoryItem[];
  onAddTransaction: (transaction: Omit<Transaction, 'id'>) => void;
  onAddRecurring?: (recurring: Omit<RecurringTransaction, 'id' | 'lastGenerated' | 'active'>) => void;
}

export const TransactionForm: React.FC<TransactionFormProps> = ({ categories, onAddTransaction, onAddRecurring }) => {
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [type, setType] = useState<TransactionType>('expense');
  const [category, setCategory] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<string>('');
  const [isRecurring, setIsRecurring] = useState(false);
  // Installments now string to allow empty state
  const [installments, setInstallments] = useState<string>('1'); 
  const [status, setStatus] = useState<'pending' | 'completed'>('completed');

  // Smart Input State
  const [smartInput, setSmartInput] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  useEffect(() => {
    if (categories.length > 0 && !category) {
        setCategory(categories[0].name);
    }
  }, [categories, category]);

  // REMOVED useEffect for installments to prevent conflict with AI updates.
  // Logic moved to handleTypeChange and handlePaymentMethodChange.

  const handleTypeChange = (newType: TransactionType) => {
    setType(newType);
    if (newType === 'income') {
        setPaymentMethod('');
        setInstallments('1');
    } else {
        // Reset installments when switching to expense (unless we want to keep previous state, but safe to reset)
        setInstallments('1'); 
        setIsRecurring(false);
    }
  };

  const handlePaymentMethodChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newMethod = e.target.value;
    setPaymentMethod(newMethod);

    // Logic: If Credit Card (TC), clear installments to force user input. Else force 1.
    if (newMethod.startsWith('TC')) {
        setInstallments('');
    } else {
        setInstallments('1');
        setIsRecurring(false);
    }
  };

  const handleSmartSubmit = async () => {
    if (!smartInput.trim()) return;
    setIsAnalyzing(true);
    
    try {
      const result = await parseTransactionFromText(
        smartInput, 
        new Date().toISOString(), 
        categories.map(c => c.name), 
        PAYMENT_METHODS
      );

      if (result) {
        setDescription(result.description || '');
        setAmount(result.amount?.toString() || '');
        if (result.date) setDate(result.date);
        if (result.category) setCategory(result.category);
        
        // Handle Type Change Logic Manually to update state
        if (result.type) {
            setType(result.type as TransactionType);
        }

        if (result.paymentMethod) {
            setPaymentMethod(result.paymentMethod);
        }

        // Handle Installments from AI
        if (result.installments && result.installments > 1) {
            setInstallments(result.installments.toString());
        } else {
            // If AI says 1, or nothing:
            // If Payment method is TC, AI might have explicitly said "1 cuota", so we set '1'.
            // If AI didn't specify, but mapped to TC, we might want to default to '1' if detected, 
            // or keep empty if ambiguous. Here we assume if AI ran, it parsed correctly.
            // If detected '1', we set '1'. If undefined, we check logic.
            
            // To be safe: If payment method is TC and installments is 1 (default from AI), set '1'.
            // This overrides the "empty" rule for manual entry because AI provided context.
            setInstallments('1');
        }
        
        // Clear smart input after successful parsing
        setSmartInput('');
      }
    } catch (error) {
      console.error("Error parsing smart input", error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!description || !amount || !date || !category) return;
    
    const numAmount = parseFloat(amount);
    const numInstallments = parseInt(installments) || 1;
    const selectedDate = new Date(date);

    // If expense, require payment method
    if (type === 'expense' && !paymentMethod) {
      alert('Por favor selecciona una forma de pago');
      return;
    }

    // Validate installments if TC
    if (paymentMethod.startsWith('TC') && (!installments || numInstallments < 1)) {
        alert('Por favor indica la cantidad de cuotas para el pago con Tarjeta de Crédito.');
        return;
    }

    // Handle Installments (Cuotas) logic
    if (type === 'expense' && numInstallments > 1) {
      const amountPerInstallment = numAmount / numInstallments;
      
      for (let i = 0; i < numInstallments; i++) {
        const installmentDate = new Date(selectedDate);
        // Add 'i' months to the start date
        installmentDate.setMonth(installmentDate.getMonth() + i);
        
        onAddTransaction({
          description: `${description} (Cuota ${i + 1}/${numInstallments})`,
          amount: parseFloat(amountPerInstallment.toFixed(2)), // Round to 2 decimals
          date: installmentDate.toISOString().split('T')[0],
          type,
          category,
          paymentMethod,
          status: i === 0 ? status : 'pending' // First one as selected, others pending
        });
      }
      alert(`Se han generado ${numInstallments} transacciones. Las cuotas futuras se marcaron como Pendientes.`);
    } 
    // Normal Transaction
    else {
      onAddTransaction({
        description,
        amount: numAmount,
        date,
        type,
        category,
        paymentMethod: type === 'expense' ? paymentMethod : undefined,
        status
      });

      // Only handle recurring if it's NOT an installment plan (mutually exclusive ideally)
      if (isRecurring && onAddRecurring) {
        onAddRecurring({
          description,
          amount: numAmount,
          category,
          type,
          paymentMethod: type === 'expense' ? paymentMethod : undefined,
          dayOfMonth: selectedDate.getDate(),
          status: 'pending' // Recurring items generated automatically should trigger review
        });
        alert(`Se ha configurado "${description}" como un movimiento recurrente.`);
      }
    }

    // Reset relevant fields
    setDescription('');
    setAmount('');
    setIsRecurring(false);
    // If current method is TC, empty it again, else keep 1
    setInstallments(paymentMethod.startsWith('TC') ? '' : '1');
    setStatus('completed');
    // Keep date, type, paymentMethod for convenience
  };

  // Helper to determine if installments input should be enabled
  const canEditInstallments = paymentMethod.startsWith('TC');

  return (
    <div className="space-y-6">
      {/* Smart Input Section */}
      <div className="bg-gradient-to-r from-indigo-600 to-purple-600 p-6 rounded-xl shadow-md text-white relative overflow-hidden">
        <div className="absolute top-0 right-0 p-4 opacity-10">
          <Sparkles className="w-24 h-24" />
        </div>
        <h3 className="text-sm font-bold uppercase tracking-wider mb-2 flex items-center gap-2">
          <Sparkles className="w-4 h-4" /> Ingreso Rápido con IA
        </h3>
        <div className="flex gap-2 relative z-10">
          <input
            type="text"
            value={smartInput}
            onChange={(e) => setSmartInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSmartSubmit()}
            placeholder='Ej: "Compra Tv 500000 en 12 cuotas con visa"'
            className="w-full px-4 py-3 rounded-lg bg-white/10 border border-white/20 text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-white/50 backdrop-blur-sm"
          />
          <button
            onClick={handleSmartSubmit}
            disabled={isAnalyzing || !smartInput.trim()}
            className="bg-white text-indigo-600 px-4 rounded-lg font-medium hover:bg-indigo-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
          >
            {isAnalyzing ? <Loader2 className="w-5 h-5 animate-spin" /> : <Sparkles className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Standard Form */}
      <form onSubmit={handleSubmit} className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700 transition-colors">
        <h3 className="text-lg font-semibold text-slate-800 dark:text-white mb-4 flex items-center gap-2">
          <PlusCircle className="w-5 h-5 text-emerald-600" />
          Nueva Transacción
        </h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Type Selection */}
          <div className="col-span-1 md:col-span-2 flex items-center justify-between">
             <div className="flex gap-4 p-1 bg-slate-100 dark:bg-slate-700 rounded-lg w-fit">
              <button
                type="button"
                onClick={() => handleTypeChange('income')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
                  type === 'income' 
                    ? 'bg-white dark:bg-slate-600 text-emerald-600 dark:text-emerald-400 shadow-sm' 
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                }`}
              >
                Ingreso
              </button>
              <button
                type="button"
                onClick={() => handleTypeChange('expense')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
                  type === 'expense' 
                    ? 'bg-white dark:bg-slate-600 text-red-600 dark:text-red-400 shadow-sm' 
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                }`}
              >
                Gasto
              </button>
            </div>
            
            {/* Status Toggle */}
            <button
              type="button"
              onClick={() => setStatus(status === 'completed' ? 'pending' : 'completed')}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium border transition-all ${
                status === 'completed'
                 ? 'bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-900/30 dark:border-emerald-700 dark:text-emerald-400'
                 : 'bg-amber-50 border-amber-200 text-amber-700 dark:bg-amber-900/30 dark:border-amber-700 dark:text-amber-400'
              }`}
            >
              {status === 'completed' ? <CheckCircle2 className="w-4 h-4" /> : <Circle className="w-4 h-4" />}
              {status === 'completed' ? 'Pagado' : 'Pendiente'}
            </button>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-1">Descripción</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-colors placeholder-slate-400"
              placeholder={type === 'income' ? "Ej. Nómina, Venta" : "Ej. Supermercado, Cine"}
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-1">Monto Total ($)</label>
            <input
              type="number"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-colors placeholder-slate-400"
              placeholder="0,00"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-1">Fecha {parseInt(installments || '0') > 1 ? '(1ra Cuota)' : ''}</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-colors"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-1">Categoría</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-colors"
            >
              <option value="" disabled>Seleccionar</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.name}>{cat.name}</option>
              ))}
            </select>
          </div>

          {/* Payment Method - Only visible for Expenses */}
          {type === 'expense' && (
            <>
              <div className="md:col-span-1 animate-fade-in">
                <label className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-1 flex items-center gap-1">
                  <CreditCard className="w-3 h-3" /> Forma de Pago
                  <div className="group relative flex items-center ml-1">
                    <Info className="w-3.5 h-3.5 text-slate-400 hover:text-indigo-500 cursor-help transition-colors" />
                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-56 p-2 bg-slate-800 text-white text-xs rounded-lg shadow-xl opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50 text-center">
                      Para tarjetas de crédito (TC), el campo de cuotas se habilitará automáticamente.
                      <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-800"></div>
                    </div>
                  </div>
                </label>
                <select
                  value={paymentMethod}
                  onChange={handlePaymentMethodChange}
                  className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-colors"
                  required
                >
                  <option value="" disabled>Seleccionar método de pago</option>
                  {PAYMENT_METHODS.map((method) => (
                    <option 
                      key={method} 
                      value={method}
                      title={method.startsWith('TC') ? 'Requiere ingreso manual de cuotas' : undefined}
                    >
                      {method}
                    </option>
                  ))}
                </select>
              </div>

              {/* Installments Field */}
              <div className="md:col-span-1 animate-fade-in">
                <label className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-1 flex items-center gap-1">
                  <CalendarClock className="w-3 h-3" /> Cuotas
                </label>
                <input
                  type="number"
                  min="1"
                  max="24"
                  value={installments}
                  onChange={(e) => {
                    setInstallments(e.target.value);
                    if (parseInt(e.target.value) > 1) setIsRecurring(false);
                  }}
                  disabled={!canEditInstallments}
                  placeholder={canEditInstallments ? "Ingrese cuotas" : "1"}
                  className={`w-full px-3 py-2 border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-colors ${
                    !canEditInstallments ? 'opacity-50 bg-slate-100 dark:bg-slate-800 cursor-not-allowed' : ''
                  }`}
                />
                {parseInt(installments || '0') > 1 && amount && (
                  <p className="text-xs text-indigo-500 mt-1 font-medium animate-fade-in">
                    {installments} pagos de ${formatAmount(parseFloat(amount) / parseInt(installments))}
                  </p>
                )}
              </div>
            </>
          )}

          {/* Recurring Checkbox - Hidden if Installments > 1 */}
          {parseInt(installments || '1') === 1 && (
            <div className="md:col-span-2 mt-2 animate-fade-in">
              <label className="flex items-center gap-2 p-3 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors">
                <input 
                  type="checkbox" 
                  checked={isRecurring}
                  onChange={(e) => setIsRecurring(e.target.checked)}
                  className="w-4 h-4 text-emerald-600 rounded border-gray-300 focus:ring-emerald-500 dark:bg-slate-700 dark:border-slate-600"
                />
                <div className="flex flex-col">
                    <span className="text-sm font-medium text-slate-700 dark:text-slate-200 flex items-center gap-2">
                      <RefreshCw className="w-3 h-3 text-indigo-500" />
                      Repetir mensualmente (Suscripción/Fijo)
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      Se generará automáticamente el día {new Date(date).getDate()} de cada mes indefinidamente.
                    </span>
                </div>
              </label>
            </div>
          )}

        </div>

        <button
          type="submit"
          className="mt-6 w-full bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-700 text-white font-medium py-2.5 rounded-lg transition-colors flex items-center justify-center gap-2"
        >
          <PlusCircle className="w-4 h-4" />
          {(parseInt(installments || '0') > 1) ? 'Generar Cuotas' : 'Agregar Transacción'}
        </button>
      </form>
    </div>
  );
};