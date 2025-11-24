import React, { useState, useEffect, useMemo, useRef } from 'react';
import { LayoutDashboard, PieChart as PieChartIcon, List, Menu, X, Settings, Target, Bell, Trash2, Moon, Sun, Download, Upload, Database } from 'lucide-react';
import { TransactionForm } from './components/TransactionForm';
import { TransactionList } from './components/TransactionList';
import { DashboardStats } from './components/DashboardStats';
import { FinancialCharts } from './components/FinancialCharts';
import { AiAdvisor } from './components/AiAdvisor';
import { CategoryManager } from './components/CategoryManager';
import { Planning } from './components/Planning';
import { ConfirmModal } from './components/ConfirmModal';
import { 
  Transaction, 
  FinancialSummary, 
  CategoryItem, 
  DEFAULT_CATEGORIES, 
  Budget, 
  SavingsGoal,
  AppNotification,
  RecurringTransaction,
  formatAmount
} from './types';

// Helper to generate unique IDs
const generateId = () => Math.random().toString(36).substr(2, 9);

const App: React.FC = () => {
  // State with Lazy Initialization to prevent data loss
  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    const saved = localStorage.getItem('finanzas_claras_data');
    return saved ? JSON.parse(saved) : [];
  });

  const [categories, setCategories] = useState<CategoryItem[]>(() => {
    const saved = localStorage.getItem('finanzas_claras_categories');
    return saved ? JSON.parse(saved) : DEFAULT_CATEGORIES;
  });

  const [budgets, setBudgets] = useState<Budget[]>(() => {
    const saved = localStorage.getItem('finanzas_claras_budgets');
    return saved ? JSON.parse(saved) : [];
  });

  const [goals, setGoals] = useState<SavingsGoal[]>(() => {
    const saved = localStorage.getItem('finanzas_claras_goals');
    return saved ? JSON.parse(saved) : [];
  });
  
  const [recurring, setRecurring] = useState<RecurringTransaction[]>(() => {
    const saved = localStorage.getItem('finanzas_claras_recurring');
    return saved ? JSON.parse(saved) : [];
  });

  const [notifications, setNotifications] = useState<AppNotification[]>(() => {
    const saved = localStorage.getItem('finanzas_claras_notifications');
    return saved ? JSON.parse(saved) : [];
  });
  
  const [activeTab, setActiveTab] = useState<'dashboard' | 'history' | 'add' | 'planning' | 'settings'>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  
  const [darkMode, setDarkMode] = useState(() => {
    const savedTheme = localStorage.getItem('finanzas_claras_theme');
    if (savedTheme) return savedTheme === 'dark';
    if (typeof window !== 'undefined') {
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return false;
  });

  // File Input Ref for Import
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Confirmation Modal State
  const [confirmState, setConfirmState] = useState<{
    isOpen: boolean;
    type: 'transaction' | 'category' | 'goal' | 'import' | 'recurring' | null;
    id: string | null;
    title: string;
    message: string;
    dataToImport?: any; // Temp storage for import data
  }>({
    isOpen: false,
    type: null,
    id: null,
    title: '',
    message: ''
  });

  // Apply Theme
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('finanzas_claras_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('finanzas_claras_theme', 'light');
    }
  }, [darkMode]);

  // Save to LocalStorage
  useEffect(() => {
    localStorage.setItem('finanzas_claras_data', JSON.stringify(transactions));
  }, [transactions]);

  useEffect(() => {
    localStorage.setItem('finanzas_claras_categories', JSON.stringify(categories));
  }, [categories]);

  useEffect(() => {
    localStorage.setItem('finanzas_claras_budgets', JSON.stringify(budgets));
  }, [budgets]);

  useEffect(() => {
    localStorage.setItem('finanzas_claras_goals', JSON.stringify(goals));
  }, [goals]);

  useEffect(() => {
    localStorage.setItem('finanzas_claras_recurring', JSON.stringify(recurring));
  }, [recurring]);

  useEffect(() => {
    localStorage.setItem('finanzas_claras_notifications', JSON.stringify(notifications));
  }, [notifications]);

  // Process Recurring Transactions Logic
  useEffect(() => {
    const processRecurring = () => {
      if (recurring.length === 0) return;

      const now = new Date();
      const currentMonth = now.getMonth();
      const currentYear = now.getFullYear();
      const currentDay = now.getDate();
      
      let newTransactions: Transaction[] = [];
      let newNotifications: AppNotification[] = [];
      let updatedRecurring = [...recurring];
      let changesMade = false;

      updatedRecurring = updatedRecurring.map(rec => {
        if (!rec.active) return rec;

        const lastGen = rec.lastGenerated ? new Date(rec.lastGenerated) : null;
        let shouldGenerate = false;
        
        // Logic: If never generated, OR generated in previous month (or earlier) AND today >= scheduled day
        if (!lastGen) {
            if (currentDay >= rec.dayOfMonth) shouldGenerate = true;
        } else {
            if ((lastGen.getMonth() !== currentMonth || lastGen.getFullYear() !== currentYear)) {
                 if (currentDay >= rec.dayOfMonth) shouldGenerate = true;
            }
        }

        if (shouldGenerate) {
            const newTrans: Transaction = {
                id: generateId(),
                description: rec.description,
                amount: rec.amount,
                date: now.toISOString().split('T')[0],
                type: rec.type,
                category: rec.category,
                paymentMethod: rec.paymentMethod,
                status: 'pending' // Auto-generated items are pending by default to trigger review
            };
            newTransactions.push(newTrans);
            
            // Create notification
            newNotifications.push({
              id: generateId(),
              message: `🔄 Se generó automáticamente: ${rec.description} ($${formatAmount(rec.amount)})`,
              type: 'info',
              date: new Date().toISOString(),
              read: false
            });

            changesMade = true;
            return { ...rec, lastGenerated: new Date().toISOString() };
        }
        return rec;
      });

      if (changesMade) {
        setTransactions(prev => [...prev, ...newTransactions]);
        setRecurring(updatedRecurring);
        setNotifications(prev => [...newNotifications, ...prev]);
        if (newNotifications.length > 0) setShowNotifications(true);
      }
    };

    // Simple debounce/check: only run if data is loaded
    if (recurring.length > 0 || transactions.length > 0) {
       const timeout = setTimeout(processRecurring, 1000);
       return () => clearTimeout(timeout);
    }
  }, [recurring, transactions.length]); // Trigger on recurring list change or initial load

  // Derived State for Sorting Categories
  const sortedCategories = useMemo(() => {
    return [...categories].sort((a, b) => {
      if (a.name === 'Otros') return 1;
      if (b.name === 'Otros') return -1;
      return a.name.localeCompare(b.name);
    });
  }, [categories]);

  // Check Budgets Helper
  const checkBudgetThresholds = (newTransaction: Transaction) => {
    if (newTransaction.type !== 'expense') return;
  
    const budget = budgets.find(b => b.categoryId === newTransaction.category);
    if (!budget || budget.limit <= 0) return;
  
    const now = new Date();
    // Calculate spend for current month including the new one
    const currentMonthSpend = transactions
      .filter(t =>
        t.type === 'expense' &&
        t.category === newTransaction.category &&
        new Date(t.date).getMonth() === now.getMonth() &&
        new Date(t.date).getFullYear() === now.getFullYear()
      )
      .reduce((sum, t) => sum + t.amount, 0) + newTransaction.amount;
  
    const percentage = (currentMonthSpend / budget.limit) * 100;
    let notif: AppNotification | null = null;
  
    if (percentage >= 100) {
       notif = {
         id: generateId(),
         message: `🚨 Has excedido tu presupuesto de ${newTransaction.category}! ($${formatAmount(currentMonthSpend)} / $${formatAmount(budget.limit)})`,
         type: 'alert',
         date: new Date().toISOString(),
         read: false
       };
    } else if (percentage >= 80) {
       notif = {
         id: generateId(),
         message: `⚠️ Estás al ${percentage.toFixed(0)}% de tu presupuesto de ${newTransaction.category}`,
         type: 'warning',
         date: new Date().toISOString(),
         read: false
       };
    }
  
    if (notif) {
      setNotifications(prev => [notif!, ...prev]);
      // Auto open notifications to show the user
      setShowNotifications(true);
    }
  };

  // --- Logic for Deletions with Confirmation ---

  // 1. Request Deletion (Opens Modal)
  const requestDeleteTransaction = (id: string) => {
    setConfirmState({
      isOpen: true,
      type: 'transaction',
      id,
      title: 'Eliminar Transacción',
      message: '¿Estás seguro de que deseas eliminar esta transacción? Esta acción no se puede deshacer.'
    });
  };

  const requestDeleteCategory = (id: string) => {
    setConfirmState({
      isOpen: true,
      type: 'category',
      id,
      title: 'Eliminar Categoría',
      message: '¿Estás seguro de que deseas eliminar esta categoría? Las transacciones existentes mantendrán el nombre de la categoría.'
    });
  };

  const requestDeleteGoal = (id: string) => {
    setConfirmState({
      isOpen: true,
      type: 'goal',
      id,
      title: 'Eliminar Meta de Ahorro',
      message: '¿Estás seguro de que deseas eliminar esta meta de ahorro? Se perderá el progreso registrado.'
    });
  };

  const requestDeleteRecurring = (id: string) => {
    setConfirmState({
      isOpen: true,
      type: 'recurring',
      id,
      title: 'Eliminar Suscripción',
      message: '¿Deseas dejar de generar este movimiento automáticamente? El historial generado no se borrará.'
    });
  };

  // 2. Perform Deletion or Import (Executed by Modal)
  const performAction = () => {
    const { type, id, dataToImport } = confirmState;

    if (type === 'transaction' && id) {
      setTransactions(prev => prev.filter(t => t.id !== id));
    } else if (type === 'category' && id) {
      setCategories(prev => {
        const newCats = prev.filter(c => c.id !== id);
        // Also remove associated budget
        setBudgets(prevB => prevB.filter(b => b.categoryId !== prev.find(c => c.id === id)?.name));
        return newCats;
      });
    } else if (type === 'goal' && id) {
      setGoals(prev => prev.filter(g => g.id !== id));
    } else if (type === 'recurring' && id) {
      setRecurring(prev => prev.filter(r => r.id !== id));
    } else if (type === 'import' && dataToImport) {
      // Execute Import
      if (dataToImport.transactions) setTransactions(dataToImport.transactions);
      if (dataToImport.categories) setCategories(dataToImport.categories);
      if (dataToImport.budgets) setBudgets(dataToImport.budgets);
      if (dataToImport.goals) setGoals(dataToImport.goals);
      if (dataToImport.recurring) setRecurring(dataToImport.recurring);
      alert('Datos importados correctamente');
    }
    
    // Close modal
    setConfirmState(prev => ({ ...prev, isOpen: false, dataToImport: undefined }));
  };

  // 3. Cancel
  const cancelAction = () => {
    setConfirmState(prev => ({ ...prev, isOpen: false, dataToImport: undefined }));
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // --- Data Export / Import Logic ---

  const handleExport = () => {
    const data = {
      transactions,
      categories,
      budgets,
      goals,
      recurring,
      exportedAt: new Date().toISOString(),
      version: '1.1'
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `finanzas_claras_backup_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleImportClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target?.result as string);
        
        // Validate basic structure
        if (!json.transactions || !json.categories) {
          throw new Error('Formato de archivo inválido');
        }

        // Ask for confirmation
        setConfirmState({
          isOpen: true,
          type: 'import',
          id: null,
          title: 'Importar Datos',
          message: '⚠️ ADVERTENCIA: Importar un archivo REEMPLAZARÁ todos tus datos actuales. ¿Deseas continuar?',
          dataToImport: json
        });

      } catch (error) {
        alert('Error al leer el archivo. Asegúrate de que sea un JSON válido exportado por esta aplicación.');
        console.error(error);
      }
    };
    reader.readAsText(file);
  };

  // --- End Data Logic ---

  // Transaction Handlers
  const addTransaction = (data: Omit<Transaction, 'id'>) => {
    const newTransaction: Transaction = {
      ...data,
      id: generateId(),
    };
    checkBudgetThresholds(newTransaction);
    setTransactions(prev => [...prev, newTransaction]);
    // Removing automatic navigation to allow continuous entry
  };
  
  const updateTransaction = (id: string, updates: Partial<Transaction>) => {
    setTransactions(prev => prev.map(t => t.id === id ? { ...t, ...updates } : t));
  };

  // Recurring Handler
  const addRecurringTransaction = (data: Omit<RecurringTransaction, 'id' | 'lastGenerated' | 'active'>) => {
    const newRec: RecurringTransaction = {
      ...data,
      id: generateId(),
      active: true,
      lastGenerated: new Date().toISOString() // Mark as generated today so it doesn't duplicate immediately if created today
    };
    setRecurring(prev => [...prev, newRec]);
  };

  // Category Handlers
  const addCategory = (category: CategoryItem) => {
    setCategories(prev => [...prev, category]);
    // Init budget for new category
    setBudgets(prev => [...prev, { id: generateId(), categoryId: category.name, limit: 0 }]);
  };

  // Budget Handlers
  const updateBudget = (budget: Budget) => {
    setBudgets(prev => {
      const existing = prev.findIndex(b => b.categoryId === budget.categoryId);
      if (existing >= 0) {
        const updated = [...prev];
        updated[existing] = budget;
        return updated;
      }
      return [...prev, budget];
    });
  };

  // Goal Handlers
  const addGoal = (goal: SavingsGoal) => {
    setGoals(prev => [...prev, goal]);
  };

  const updateGoal = (goal: SavingsGoal) => {
    setGoals(prev => prev.map(g => g.id === goal.id ? goal : g));
  };

  // Notification Handlers
  const clearNotifications = () => {
    setNotifications([]);
    setShowNotifications(false);
  };

  const removeNotification = (id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  // Derived State
  const summary: FinancialSummary = useMemo(() => {
    const totalIncome = transactions
      .filter(t => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0);
    
    const totalExpense = transactions
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);
      
    return {
      totalIncome,
      totalExpense,
      balance: totalIncome - totalExpense
    };
  }, [transactions]);

  // Navigation Items
  const navItems = [
    { id: 'dashboard', label: 'Panel General', icon: <LayoutDashboard className="w-5 h-5" /> },
    { id: 'history', label: 'Historial', icon: <List className="w-5 h-5" /> },
    { id: 'planning', label: 'Planificación', icon: <Target className="w-5 h-5" /> },
    { id: 'add', label: 'Agregar', icon: <PieChartIcon className="w-5 h-5" /> },
    { id: 'settings', label: 'Ajustes', icon: <Settings className="w-5 h-5" /> },
  ];

  const unreadCount = notifications.length;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex flex-col md:flex-row transition-colors duration-200">
      
      {/* Global Confirm Modal */}
      <ConfirmModal 
        isOpen={confirmState.isOpen}
        title={confirmState.title}
        message={confirmState.message}
        onConfirm={performAction}
        onCancel={cancelAction}
        confirmText={confirmState.type === 'import' ? 'Sí, Importar Datos' : 'Eliminar'}
      />

      {/* Hidden File Input for Import */}
      <input 
        type="file" 
        ref={fileInputRef}
        className="hidden" 
        accept=".json"
        onChange={handleFileChange}
      />

      {/* Mobile Header */}
      <div className="md:hidden bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 p-4 flex items-center justify-between sticky top-0 z-50">
        <div className="font-bold text-lg text-slate-900 dark:text-white flex items-center gap-2">
          <div className="w-8 h-8 bg-emerald-600 rounded-lg flex items-center justify-center text-white">
            $
          </div>
          Finanzas Claras
        </div>
        <div className="flex items-center gap-4">
          <button onClick={() => setShowNotifications(!showNotifications)} className="relative text-slate-600 dark:text-slate-300">
             <Bell className="w-6 h-6" />
             {unreadCount > 0 && (
               <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] w-4 h-4 flex items-center justify-center rounded-full">
                 {unreadCount}
               </span>
             )}
          </button>
          <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="text-slate-600 dark:text-slate-300">
            {mobileMenuOpen ? <X /> : <Menu />}
          </button>
        </div>
      </div>

      {/* Sidebar */}
      <aside className={`
        fixed inset-0 z-40 bg-white dark:bg-slate-800 transform transition-transform duration-300 ease-in-out md:relative md:translate-x-0 md:w-64 md:border-r md:border-slate-200 dark:md:border-slate-700
        ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}
        md:block
      `}>
        <div className="h-full flex flex-col p-6">
          <div className="hidden md:flex items-center gap-2 font-bold text-xl text-slate-900 dark:text-white mb-10">
            <div className="w-8 h-8 bg-emerald-600 rounded-lg flex items-center justify-center text-white shadow-lg shadow-emerald-200 dark:shadow-none">
              $
            </div>
            Finanzas Claras
          </div>

          <nav className="space-y-2 flex-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id as any);
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all font-medium ${
                  activeTab === item.id
                    ? 'bg-slate-900 dark:bg-emerald-600 text-white shadow-md'
                    : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {item.icon}
                {item.label}
              </button>
            ))}
          </nav>
          
          <div className="mt-auto pt-6 border-t border-slate-100 dark:border-slate-700">
             <p className="text-xs text-slate-400 text-center">
               © 2024 Finanzas Claras
             </p>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 md:p-8 overflow-y-auto relative">
        
        {/* Desktop Notification Bell */}
        <div className="hidden md:flex absolute top-8 right-8 z-30">
          <div className="relative">
            <button 
              onClick={() => setShowNotifications(!showNotifications)}
              className="p-2 bg-white dark:bg-slate-800 rounded-full shadow-sm border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors relative"
            >
              <Bell className="w-5 h-5 text-slate-600 dark:text-slate-300" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] w-4 h-4 flex items-center justify-center rounded-full animate-pulse">
                  {unreadCount}
                </span>
              )}
            </button>

            {/* Notifications Dropdown */}
            {showNotifications && (
              <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-slate-100 dark:border-slate-700 z-50 overflow-hidden animate-fade-in-down">
                <div className="p-3 border-b border-slate-100 dark:border-slate-700 flex justify-between items-center bg-slate-50 dark:bg-slate-800/50">
                  <h3 className="font-semibold text-sm text-slate-800 dark:text-slate-200">Notificaciones</h3>
                  {notifications.length > 0 && (
                    <button onClick={clearNotifications} className="text-xs text-slate-500 hover:text-red-500 dark:text-slate-400 dark:hover:text-red-400">
                      Borrar todo
                    </button>
                  )}
                </div>
                <div className="max-h-80 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <div className="p-6 text-center text-slate-400 text-sm">
                      No tienes notificaciones
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-50 dark:divide-slate-700">
                      {notifications.map((notif) => (
                        <div key={notif.id} className="p-3 hover:bg-slate-50 dark:hover:bg-slate-700/50 flex gap-3 items-start group relative">
                           <div className="mt-1 text-lg">
                             {notif.type === 'alert' ? '🚨' : notif.type === 'info' ? '🔄' : '⚠️'}
                           </div>
                           <div className="flex-1">
                             <p className="text-sm text-slate-800 dark:text-slate-200 font-medium leading-snug">{notif.message}</p>
                             <p className="text-xs text-slate-400 mt-1">{new Date(notif.date).toLocaleTimeString()}</p>
                           </div>
                           <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              removeNotification(notif.id);
                            }}
                            className="absolute top-2 right-2 text-slate-300 hover:text-red-500 opacity-0 group-hover:opacity-100"
                           >
                             <X className="w-3 h-3" />
                           </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Mobile Notifications Panel (Overlay) */}
        {showNotifications && (
          <div className="md:hidden fixed inset-0 z-50 bg-black/20 backdrop-blur-sm flex items-start justify-center pt-20 px-4" onClick={() => setShowNotifications(false)}>
             <div className="bg-white dark:bg-slate-800 w-full max-w-sm rounded-xl shadow-2xl overflow-hidden" onClick={e => e.stopPropagation()}>
                <div className="p-4 border-b border-slate-100 dark:border-slate-700 flex justify-between items-center bg-slate-50 dark:bg-slate-800/50">
                  <h3 className="font-bold text-slate-800 dark:text-white">Notificaciones</h3>
                  <button onClick={() => setShowNotifications(false)}>
                    <X className="w-5 h-5 text-slate-500 dark:text-slate-400" />
                  </button>
                </div>
                <div className="max-h-[60vh] overflow-y-auto p-2">
                  {notifications.length === 0 ? (
                    <div className="p-8 text-center text-slate-400">
                      Sin notificaciones
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {notifications.map((notif) => (
                        <div key={notif.id} className="p-3 bg-slate-50 dark:bg-slate-700/50 rounded-lg flex gap-3 relative">
                           <div className="mt-1">{notif.type === 'alert' ? '🚨' : notif.type === 'info' ? '🔄' : '⚠️'}</div>
                           <div>
                             <p className="text-sm text-slate-800 dark:text-slate-200 font-medium">{notif.message}</p>
                             <p className="text-xs text-slate-400 mt-1">{new Date(notif.date).toLocaleString()}</p>
                           </div>
                           <button 
                            onClick={() => removeNotification(notif.id)}
                            className="absolute top-2 right-2 text-slate-400"
                           >
                             <X className="w-4 h-4" />
                           </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                {notifications.length > 0 && (
                  <div className="p-3 border-t border-slate-100 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
                    <button onClick={clearNotifications} className="w-full text-center text-red-500 text-sm font-medium">
                      Limpiar todas
                    </button>
                  </div>
                )}
             </div>
          </div>
        )}

        <div className="max-w-6xl mx-auto">
          <header className="mb-8">
            <h1 className="text-2xl md:text-3xl font-bold text-slate-900 dark:text-white">
              {activeTab === 'dashboard' && 'Visión General'}
              {activeTab === 'history' && 'Historial de Movimientos'}
              {activeTab === 'add' && 'Nueva Transacción'}
              {activeTab === 'planning' && 'Metas y Presupuestos'}
              {activeTab === 'settings' && 'Configuración'}
            </h1>
            <p className="text-slate-500 dark:text-slate-400 mt-1">Gestiona tu dinero de forma inteligente.</p>
          </header>

          {activeTab === 'dashboard' && (
            <div className="animate-fade-in">
              <DashboardStats summary={summary} />
              <AiAdvisor transactions={transactions} />
              <FinancialCharts transactions={transactions} categories={sortedCategories} darkMode={darkMode} />
              <div className="mt-8">
                <div className="flex items-center justify-between mb-4">
                   <h2 className="text-xl font-bold text-slate-800 dark:text-white">Movimientos Recientes</h2>
                   <button 
                     onClick={() => setActiveTab('history')}
                     className="text-emerald-600 dark:text-emerald-400 text-sm font-medium hover:underline"
                   >
                     Ver todos
                   </button>
                </div>
                <TransactionList 
                  transactions={transactions.slice(0, 5)} 
                  categories={sortedCategories}
                  onDeleteTransaction={requestDeleteTransaction}
                  onUpdateTransaction={updateTransaction}
                />
              </div>
            </div>
          )}

          {activeTab === 'history' && (
             <div className="animate-fade-in">
                <TransactionList 
                  transactions={transactions} 
                  categories={sortedCategories}
                  onDeleteTransaction={requestDeleteTransaction}
                  onUpdateTransaction={updateTransaction}
                />
             </div>
          )}

          {activeTab === 'planning' && (
            <div className="animate-fade-in">
              <Planning 
                categories={sortedCategories}
                transactions={transactions}
                budgets={budgets}
                goals={goals}
                recurringTransactions={recurring}
                onUpdateBudget={updateBudget}
                onAddGoal={addGoal}
                onUpdateGoal={updateGoal}
                onDeleteGoal={requestDeleteGoal}
                onDeleteRecurring={requestDeleteRecurring}
              />
            </div>
          )}

          {activeTab === 'add' && (
            <div className="animate-fade-in max-w-2xl mx-auto">
              <TransactionForm 
                categories={sortedCategories}
                onAddTransaction={addTransaction}
                onAddRecurring={addRecurringTransaction}
              />
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="animate-fade-in space-y-6">
              {/* Theme Settings Section */}
              <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700">
                <h3 className="text-lg font-semibold text-slate-800 dark:text-white mb-4 flex items-center gap-2">
                   <Settings className="w-5 h-5 text-slate-500 dark:text-slate-400" />
                   Preferencias de la Aplicación
                </h3>
                <div className="flex items-center justify-between">
                   <div className="flex items-center gap-4">
                      <div className={`p-3 rounded-xl ${darkMode ? 'bg-indigo-900/30 text-indigo-300' : 'bg-slate-100 text-slate-600'}`}>
                         {darkMode ? <Moon className="w-6 h-6" /> : <Sun className="w-6 h-6" />}
                      </div>
                      <div>
                         <p className="font-medium text-slate-900 dark:text-white">Modo Oscuro</p>
                         <p className="text-sm text-slate-500 dark:text-slate-400">Ajustar la apariencia para reducir la fatiga visual</p>
                      </div>
                   </div>
                   <button
                     onClick={() => setDarkMode(!darkMode)}
                     className={`relative inline-flex h-7 w-14 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 ${darkMode ? 'bg-indigo-600' : 'bg-slate-200'}`}
                   >
                     <span
                       className={`${darkMode ? 'translate-x-8' : 'translate-x-1'} inline-block h-5 w-5 transform rounded-full bg-white transition-transform shadow-sm`}
                     />
                   </button>
                </div>
              </div>

              {/* Data Management Section (New) */}
              <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700">
                <h3 className="text-lg font-semibold text-slate-800 dark:text-white mb-4 flex items-center gap-2">
                   <Database className="w-5 h-5 text-slate-500 dark:text-slate-400" />
                   Gestión de Datos
                </h3>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-700/50 rounded-lg">
                     <div>
                        <p className="font-medium text-slate-800 dark:text-white">Exportar Copia de Seguridad</p>
                        <p className="text-sm text-slate-500 dark:text-slate-400">Descarga todos tus datos en un archivo seguro</p>
                     </div>
                     <button 
                       onClick={handleExport}
                       className="flex items-center gap-2 px-4 py-2 bg-slate-900 dark:bg-slate-600 text-white rounded-lg hover:bg-slate-800 dark:hover:bg-slate-500 transition-colors text-sm font-medium"
                     >
                        <Download className="w-4 h-4" />
                        Exportar
                     </button>
                  </div>

                  <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-700/50 rounded-lg">
                     <div>
                        <p className="font-medium text-slate-800 dark:text-white">Importar Datos</p>
                        <p className="text-sm text-slate-500 dark:text-slate-400">Restaura una copia de seguridad (sobrescribirá los datos actuales)</p>
                     </div>
                     <button 
                       onClick={handleImportClick}
                       className="flex items-center gap-2 px-4 py-2 border border-slate-300 dark:border-slate-500 text-slate-700 dark:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-600 transition-colors text-sm font-medium"
                     >
                        <Upload className="w-4 h-4" />
                        Importar
                     </button>
                  </div>
                </div>
              </div>

              <CategoryManager 
                categories={sortedCategories}
                onAddCategory={addCategory}
                onDeleteCategory={requestDeleteCategory}
              />
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default App;