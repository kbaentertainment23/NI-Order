'use client';

import React from 'react';
import { Category } from '@/lib/types';
import { SlidersHorizontal, Sparkles } from 'lucide-react';

interface CategoryBarProps {
  categories: Category[];
  selectedCategory: string;
  onSelectCategory: (id: string) => void;
  sortBy: string;
  onSelectSort: (sort: string) => void;
  totalProducts: number;
  stockFilter: string;
  onSelectStockFilter: (filter: string) => void;
}

export function CategoryBar({
  categories,
  selectedCategory,
  onSelectCategory,
  sortBy,
  onSelectSort,
  totalProducts,
  stockFilter,
  onSelectStockFilter,
}: CategoryBarProps) {
  return (
    <div className="bg-white/95 border-y border-neutral-200/90 sticky top-14 sm:top-18 z-30 backdrop-blur-md py-2.5 sm:py-3.5 px-3 sm:px-6 lg:px-8 shadow-xs">
      <div className="max-w-7xl mx-auto flex flex-col gap-2.5">
        
        {/* Row 1 (Top): Prominent Sorting & Status Info Bar */}
        <div className="flex items-center justify-between gap-3 text-xs">
          
          {/* Total Product Count Badge */}
          <div className="flex items-center gap-1.5 text-neutral-600 font-medium">
            <Sparkles className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />
            <span className="text-xs">
              <strong className="text-neutral-900 font-bold">{totalProducts}</strong> karya
            </span>
            {stockFilter !== 'semua' && (
              <span className="text-[10px] bg-neutral-100 text-neutral-700 px-2 py-0.5 rounded-md font-semibold capitalize border border-neutral-200">
                ({stockFilter})
              </span>
            )}
          </div>

          {/* Prominent Sort Dropdown Control */}
          <div className="flex items-center gap-1.5">
            <label htmlFor="sort-select" className="hidden sm:inline-flex items-center gap-1 font-semibold text-neutral-600 text-xs">
              <SlidersHorizontal className="w-3.5 h-3.5 text-neutral-500" />
              <span>Urutkan:</span>
            </label>
            <div className="relative flex items-center">
              <SlidersHorizontal className="w-3.5 h-3.5 text-neutral-600 absolute left-2.5 pointer-events-none sm:hidden" />
              <select
                id="sort-select"
                value={sortBy}
                onChange={(e) => onSelectSort(e.target.value)}
                className="bg-neutral-50 text-neutral-900 text-xs font-semibold rounded-xl pl-7 sm:pl-3 pr-8 py-1.5 border border-neutral-300 hover:border-neutral-900 focus:outline-none focus:ring-2 focus:ring-neutral-900 shadow-2xs transition-all cursor-pointer appearance-none"
              >
                <option value="terbaru">Terbaru</option>
                <option value="termurah">Harga Termurah</option>
                <option value="termahal">Harga Termahal</option>
                <option value="terpopuler">Terpopuler</option>
              </select>
              <div className="absolute right-2.5 pointer-events-none text-neutral-500 text-[10px]">
                ▼
              </div>
            </div>
          </div>

        </div>

        {/* Row 2 (Bottom): Categories & Quick Stock Filter Pills with Light Gray Background Box */}
        <div className="bg-neutral-100/90 border border-neutral-200/80 rounded-2xl p-1.5 flex items-center gap-2 overflow-x-auto w-full scrollbar-none shadow-2xs">
          {/* Category Pills */}
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelectCategory(cat.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all duration-200 cursor-pointer flex-shrink-0 ${
                selectedCategory === cat.id
                  ? 'bg-neutral-900 text-white shadow-xs scale-102'
                  : 'bg-white text-neutral-700 hover:bg-neutral-200/80 hover:text-neutral-900 border border-neutral-200/60'
              }`}
            >
              {cat.name}
            </button>
          ))}

          <div className="h-4 w-[1px] bg-neutral-300 mx-0.5 flex-shrink-0" />

          {/* Single Combined Stock Selector */}
          <div className="relative flex items-center flex-shrink-0">
            <select
              value={stockFilter}
              onChange={(e) => onSelectStockFilter(e.target.value)}
              className={`text-xs font-bold rounded-xl pl-3 pr-7 py-1.5 border transition-all cursor-pointer appearance-none focus:outline-none focus:ring-2 focus:ring-neutral-900 ${
                stockFilter === 'ready'
                  ? 'bg-emerald-700 text-white border-emerald-800 shadow-xs'
                  : stockFilter === 'preorder'
                  ? 'bg-amber-700 text-white border-amber-800 shadow-xs'
                  : 'bg-white text-neutral-700 border-neutral-200/60 hover:bg-neutral-200/80'
              }`}
            >
              <option value="semua" className="bg-white text-neutral-900 font-semibold">Stok: Semua</option>
              <option value="ready" className="bg-white text-emerald-800 font-semibold">🟢 Ready Stok</option>
              <option value="preorder" className="bg-white text-amber-800 font-semibold">⏳ Pre-Order</option>
            </select>
            <div className={`absolute right-2.5 pointer-events-none text-[9px] ${
              stockFilter !== 'semua' ? 'text-white' : 'text-neutral-500'
            }`}>
              ▼
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
