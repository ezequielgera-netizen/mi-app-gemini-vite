import React, { useState } from 'react';
import { Plus, Trash2, Tag } from 'lucide-react';
import { CategoryItem } from '../types';
import { CategoryIcon, AVAILABLE_ICONS } from './CategoryIcon';

interface CategoryManagerProps {
  categories: CategoryItem[];
  onAddCategory: (category: CategoryItem) => void;
  onDeleteCategory: (id: string) => void;
}

const PRESET_COLORS = [
  '#ef4444', '#f97316', '#f59e0b', '#84cc16', '#10b981', 
  '#06b6d4', '#3b82f6', '#6366f1', '#8b5cf6', '#d946ef', 
  '#f43f5e', '#64748b'
];

export const CategoryManager: React.FC<CategoryManagerProps> = ({ 
  categories, 
  onAddCategory, 
  onDeleteCategory 
}) => {
  const [newCatName, setNewCatName] = useState('');
  const [selectedColor, setSelectedColor] = useState(PRESET_COLORS[0]);
  const [selectedIcon, setSelectedIcon] = useState(AVAILABLE_ICONS[0]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;

    // Check for duplicates
    if (categories.some(c => c.name.toLowerCase() === newCatName.toLowerCase())) {
      alert('Esta categoría ya existe');
      return;
    }

    onAddCategory({
      id: Math.random().toString(36).substr(2, 9),
      name: newCatName.trim(),
      color: selectedColor,
      icon: selectedIcon,
      isDefault: false
    });
    setNewCatName('');
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
      {/* List of Categories */}
      <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700 transition-colors">
        <h3 className="text-lg font-semibold text-slate-800 dark:text-white mb-4 flex items-center gap-2">
          <Tag className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
          Categorías Actuales
        </h3>
        <div className="space-y-2 max-h-[500px] overflow-y-auto pr-2 custom-scrollbar">
          {categories.map((cat) => (
            <div key={cat.id} className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-700 rounded-lg group">
              <div className="flex items-center gap-3">
                <div 
                  className="w-8 h-8 rounded-full flex items-center justify-center text-white shadow-sm" 
                  style={{ backgroundColor: cat.color }}
                >
                  <CategoryIcon iconName={cat.icon} size={14} />
                </div>
                <span className="font-medium text-slate-700 dark:text-slate-200">{cat.name}</span>
              </div>
              {!cat.isDefault && (
                <button 
                  onClick={() => onDeleteCategory(cat.id)}
                  className="text-slate-400 hover:text-red-500 dark:hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
              {cat.isDefault && (
                <span className="text-xs text-slate-400 italic">Default</span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Add New Form */}
      <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700 h-fit transition-colors">
        <h3 className="text-lg font-semibold text-slate-800 dark:text-white mb-4">Crear Nueva Categoría</h3>
        <form onSubmit={handleAdd}>
          <div className="mb-4">
            <label className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-1">Nombre</label>
            <input
              type="text"
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-colors"
              placeholder="Ej. Mascotas, Viajes"
              maxLength={20}
              required
            />
          </div>

          <div className="mb-4">
            <label className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-2">Color</label>
            <div className="flex flex-wrap gap-3">
              {PRESET_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setSelectedColor(color)}
                  className={`w-8 h-8 rounded-full transition-transform hover:scale-110 ${
                    selectedColor === color ? 'ring-2 ring-offset-2 ring-slate-900 dark:ring-slate-100 scale-110' : ''
                  }`}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
          </div>

          <div className="mb-6">
            <label className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-2">Ícono</label>
            <div className="grid grid-cols-6 gap-2 max-h-40 overflow-y-auto p-1">
              {AVAILABLE_ICONS.map((icon) => (
                 <button
                  key={icon}
                  type="button"
                  onClick={() => setSelectedIcon(icon)}
                  className={`w-9 h-9 rounded-lg flex items-center justify-center transition-all border ${
                    selectedIcon === icon 
                      ? 'bg-indigo-100 dark:bg-indigo-900/50 border-indigo-500 text-indigo-600 dark:text-indigo-400' 
                      : 'bg-slate-50 dark:bg-slate-700 border-transparent text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-600'
                  }`}
                 >
                   <CategoryIcon iconName={icon} size={18} />
                 </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            className="w-full bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-700 text-white font-medium py-2.5 rounded-lg transition-colors flex items-center justify-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Agregar Categoría
          </button>
        </form>
      </div>
    </div>
  );
};