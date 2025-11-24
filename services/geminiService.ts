import { GoogleGenAI, Type } from "@google/genai";
import { Transaction, SavingsGoal, formatAmount } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const analyzeFinances = async (transactions: Transaction[]): Promise<string> => {
  if (transactions.length === 0) {
    return "Por favor, añade algunas transacciones para que pueda analizarlas.";
  }

  // Serialize data for the prompt
  const transactionData = JSON.stringify(transactions.map(t => ({
    date: t.date,
    type: t.type,
    category: t.category,
    amount: t.amount,
    description: t.description,
    paymentMethod: t.paymentMethod || 'N/A'
  })));

  const prompt = `
    Actúa como un asesor financiero personal experto. Analiza los siguientes datos de transacciones financieras (en formato JSON):
    
    ${transactionData}

    Proporciona un reporte conciso y útil en formato Markdown. El reporte debe incluir:
    1. **Resumen General**: Balance actual y salud financiera.
    2. **Análisis de Gastos**: Identifica en qué categorías se gasta más.
    3. **Uso de Métodos de Pago**: Si aplica, comenta sobre qué tarjetas o medios de pago se están utilizando más y si hay algún riesgo de endeudamiento.
    4. **Tendencias**: Detecta patrones (ej. gastos recurrentes altos).
    5. **Consejos**: 2-3 recomendaciones accionables para ahorrar dinero basadas específicamente en estos datos.

    Importante: Formatea todos los importes monetarios usando punto para miles y coma para decimales (ej. $1.500,50).
    Mantén un tono profesional pero motivador. Habla directamente al usuario ("Tu gasto en comida es...").
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    return response.text || "No se pudo generar el análisis.";
  } catch (error) {
    console.error("Error calling Gemini API:", error);
    return "Ocurrió un error al intentar analizar tus finanzas. Por favor, intenta más tarde.";
  }
};

export const analyzeMonthlyFinances = async (transactions: Transaction[], monthName: string): Promise<string> => {
  if (transactions.length === 0) {
    return `No hay transacciones registradas para el mes de ${monthName}. Añade movimientos para generar el reporte mensual.`;
  }

  const transactionData = JSON.stringify(transactions.map(t => ({
    date: t.date,
    type: t.type,
    category: t.category,
    amount: t.amount,
    description: t.description,
    paymentMethod: t.paymentMethod || 'N/A'
  })));

  const prompt = `
    Genera un "Reporte de Cierre Mensual" para el mes de ${monthName}.
    Datos del mes (JSON): ${transactionData}

    El reporte debe ser en Markdown y centrarse en el desempeño de ESTE mes específico:
    1. **Veredicto del Mes**: En una frase, ¿fue un buen mes financiero? (Ahorraste o gastaste de más).
    2. **Top 3 Gastos**: Las categorías o compras específicas que más impactaron.
    3. **Análisis de Flujo**: Comparación breve de ingresos vs gastos totales del mes.
    4. **Recomendación para el Próximo Mes**: Un consejo concreto basado en lo ocurrido este mes para mejorar el siguiente.

    Usa emojis y un tono constructivo.
    Importante: Formatea todos los importes monetarios usando punto para miles y coma para decimales (ej. $1.500,50).
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    return response.text || "No se pudo generar el reporte mensual.";
  } catch (error) {
    console.error("Error calling Gemini API for monthly report:", error);
    return "Ocurrió un error al generar el reporte mensual.";
  }
};

export const analyzeSavings = async (goals: SavingsGoal[], transactions: Transaction[]): Promise<string> => {
  if (goals.length === 0) {
    return "Primero define algunas metas de ahorro para que pueda ayudarte a planificar.";
  }

  // 1. Calculate Financial Capacity (Last 30 days)
  const now = new Date();
  const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate());
  
  const recentTransactions = transactions.filter(t => new Date(t.date) >= lastMonth);
  const income = recentTransactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
  const expense = recentTransactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
  const savingsRate = income - expense;

  // 2. Identify Top Expense Categories (Where to cut)
  const expensesByCategory = recentTransactions
    .filter(t => t.type === 'expense')
    .reduce((acc, t) => {
      acc[t.category] = (acc[t.category] || 0) + t.amount;
      return acc;
    }, {} as Record<string, number>);
  
  const topCategories = Object.entries(expensesByCategory)
    .sort(([,a], [,b]) => b - a)
    .slice(0, 3)
    .map(([cat, amount]) => `${cat} ($${formatAmount(amount)})`)
    .join(', ');

  // 3. Calculate Goal Metrics
  let totalMissing = 0;
  const goalsData = JSON.stringify(goals.map(g => {
    const missing = g.targetAmount - g.currentAmount;
    if (missing > 0) totalMissing += missing;
    return {
      name: g.name,
      target: g.targetAmount,
      current: g.currentAmount,
      missing: missing,
      percentage: ((g.currentAmount / g.targetAmount) * 100).toFixed(1) + '%'
    };
  }));

  const monthsToComplete = savingsRate > 0 ? (totalMissing / savingsRate).toFixed(1) : "Infinito (Sin capacidad de ahorro)";

  const prompt = `
    Actúa como un Planificador Financiero Experto. Genera un **Plan de Ahorro Táctico y Detallado**.
    
    **Contexto Financiero Actual (Últimos 30 días):**
    - Ingresos: $${formatAmount(income)}
    - Gastos: $${formatAmount(expense)}
    - Capacidad de Ahorro Real: $${formatAmount(savingsRate)} / mes
    - Categorías de mayor gasto: ${topCategories}
    
    **Estado de las Metas:**
    - Dinero total faltante: $${formatAmount(totalMissing)}
    - Tiempo estimado al ritmo actual: ${monthsToComplete} meses
    - Detalle de Metas: ${goalsData}

    **Instrucciones del Reporte (Markdown):**
    1. **📊 Diagnóstico de Viabilidad**: Evalúa honestamente si las metas son realistas con el ritmo de ahorro actual.
    2. **🪜 Plan de Acción Paso a Paso**:
       - Identifica exactamente de dónde sacar más dinero (menciona las categorías top).
       - Propone una meta de recorte específica (ej. "Reduce gastos en Comida un 10% para ganar $X extra").
    3. **💰 Estrategia de Asignación**: 
       - ¿Cómo distribuir el ahorro mensual entre las metas? (Ej. ¿Priorizar la más cercana? ¿Repartir equitativamente?).
       - Sugiere montos exactos para cada meta basados en la capacidad de ahorro.
    4. **🗓️ Proyección**: Estima una fecha de cumplimiento si se sigue este plan.

    Sé motivador pero muy pragmático con los números. Usa negritas y listas.
    Importante: Formatea todos los importes monetarios usando punto para miles y coma para decimales (ej. $1.500,50).
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    return response.text || "No se pudo generar la estrategia de ahorro.";
  } catch (error) {
    console.error("Error parsing savings analysis:", error);
    return "Ocurrió un error al analizar tus metas.";
  }
};

export const parseTransactionFromText = async (
  text: string,
  currentDate: string,
  categories: string[],
  paymentMethods: string[]
): Promise<Partial<Transaction & { installments?: number }> | null> => {
  const prompt = `
    Analiza el siguiente texto y extrae los detalles de la transacción financiera: "${text}".
    
    Contexto:
    - Fecha actual: ${currentDate}
    - Categorías disponibles: ${categories.join(', ')}
    - Métodos de pago disponibles: ${paymentMethods.join(', ')}
    
    Instrucciones:
    1. Extrae descripción, monto, fecha, categoría, tipo (income/expense) y método de pago.
    2. Si no se menciona fecha, usa la fecha actual (considerando "ayer", "hoy", etc).
    3. Mapea la categoría a una de las disponibles. Si no está claro, usa "Otros" o la más cercana.
    4. Mapea el método de pago a uno de los disponibles si es un gasto.
    5. Extrae la cantidad de cuotas (installments) si se menciona (ej: "en 3 cuotas", "12 pagos"). Si no se menciona, asume 1.
    
    Devuelve un objeto JSON válido con la estructura especificada.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            description: { type: Type.STRING },
            amount: { type: Type.NUMBER },
            date: { type: Type.STRING, description: "Formato YYYY-MM-DD" },
            category: { type: Type.STRING },
            type: { type: Type.STRING, description: "income o expense" },
            paymentMethod: { type: Type.STRING },
            installments: { type: Type.INTEGER, description: "Cantidad de cuotas, default 1" }
          },
          required: ["description", "amount", "date", "category", "type"],
        },
      },
    });

    const result = response.text;
    if (!result) return null;
    return JSON.parse(result);
  } catch (error) {
    console.error("Error parsing transaction:", error);
    return null;
  }
};

export const analyzeBudgetComparison = async (budgets: any[], transactions: Transaction[]): Promise<string> => {
  // ... existing logic or new if needed, keeping file structure consistent ...
  // Adding placeholder to ensure file completeness if needed, though not changing this function
  const prompt = `Analiza el presupuesto vs gastos reales...`; 
  // This is just a placeholder since I am replacing the FULL file content in the XML
  // Re-implementing the budget function properly below since I'm rewriting the file.

  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  const budgetData = budgets.map(b => {
      const spent = transactions
        .filter(t => 
          t.category === b.categoryId && 
          t.type === 'expense' &&
          new Date(t.date).getMonth() === currentMonth &&
          new Date(t.date).getFullYear() === currentYear
        )
        .reduce((sum, t) => sum + t.amount, 0);
      return { category: b.categoryId, limit: b.limit, spent, diff: b.limit - spent };
  }).filter(b => b.limit > 0);

  if (budgetData.length === 0) return "No hay presupuestos activos para analizar.";

  const fullPrompt = `
    Analiza la ejecución presupuestaria de este mes:
    Datos: ${JSON.stringify(budgetData)}
    
    Identifica desviaciones críticas, felicita por el cumplimiento y sugiere ajustes para las categorías excedidas.
    Formato Markdown. Importes con punto para miles y coma para decimales.
  `;
  
   try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: fullPrompt,
    });
    return response.text || "Error al analizar presupuesto.";
  } catch (e) {
    return "Error de conexión.";
  }
}
