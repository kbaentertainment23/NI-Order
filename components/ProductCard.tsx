'use client';

import React from 'react';
import { MapPin, ShoppingCart, Eye, Clock, ShieldCheck } from 'lucide-react';
import { Product } from '@/lib/types';
import { formatRupiah } from '@/lib/format';

interface ProductCardProps {
  product: Product;
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product, e: React.MouseEvent) => void;
}

export function ProductCard({
  product,
  onSelectProduct,
  onAddToCart,
}: ProductCardProps) {
  const isPreOrder = Boolean(product.isPreOrder) || product.stock <= 0;
  
  // Calculate discount percentage if original price is higher
  const discountPercent =
    product.originalPrice && product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : null;

  return (
    <div
      onClick={() => onSelectProduct(product)}
      className="group bg-white border border-neutral-200/90 rounded-2xl overflow-hidden shadow-2xs hover:shadow-lg hover:border-neutral-300 transition-all duration-300 flex flex-col justify-between cursor-pointer active:scale-[0.99] touch-manipulation"
    >
      <div>
        {/* Image Box */}
        <div className="relative aspect-square w-full bg-stone-100/90 overflow-hidden flex items-center justify-center">
          <img
            src={product.imageUrl}
            alt={product.name}
            className={`w-full h-full transition-transform duration-500 group-hover:scale-105 ${
              product.imageFit === 'cover' ? 'object-cover' : 'object-contain p-2'
            }`}
            loading="lazy"
          />

          {/* Badge Overlays (Pre-Order / Ready Stock / Custom) */}
          <div className="absolute top-2 left-2 flex flex-col gap-1 z-10">
            {isPreOrder ? (
              <span className="bg-amber-600/95 backdrop-blur-md text-white text-[9px] sm:text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md shadow-2xs flex items-center gap-1">
                <Clock className="w-2.5 h-2.5" />
                <span>PO {product.preOrderLeadTime ? `(${product.preOrderLeadTime})` : ''}</span>
              </span>
            ) : (
              <span className="bg-emerald-700/95 backdrop-blur-md text-white text-[9px] sm:text-[10px] font-bold tracking-wider px-2 py-0.5 rounded-md shadow-2xs flex items-center gap-1">
                <ShieldCheck className="w-2.5 h-2.5" />
                <span>Ready ({product.stock})</span>
              </span>
            )}

            {product.badge && (
              <span className="bg-neutral-900/90 backdrop-blur-md text-white text-[9px] sm:text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md shadow-2xs">
                {product.badge}
              </span>
            )}
          </div>

          {/* Discount Tag */}
          {discountPercent && discountPercent > 0 && (
            <span className="absolute top-2 right-2 bg-rose-600 text-white text-[10px] font-extrabold px-1.5 py-0.5 rounded-md shadow-2xs">
              {discountPercent}% OFF
            </span>
          )}

          {/* Location Tag */}
          {product.origin && (
            <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between pointer-events-none">
              <span className="bg-white/95 backdrop-blur-md text-neutral-800 text-[9px] sm:text-[10px] font-semibold px-2 py-0.5 rounded-md flex items-center gap-1 border border-neutral-200/80 shadow-2xs max-w-[85%] truncate">
                <MapPin className="w-2.5 h-2.5 text-amber-700 flex-shrink-0" />
                <span className="truncate">{product.origin}</span>
              </span>
            </div>
          )}
        </div>

        {/* Content Details */}
        <div className="p-2 sm:p-3.5 space-y-1 sm:space-y-2">
          {/* Category & Material Tag */}
          <div className="flex items-center justify-between gap-1 text-[9px] sm:text-[10px] text-neutral-400 font-medium uppercase tracking-wider">
            <span className="truncate">{product.material || product.category}</span>
          </div>

          {/* Product Title */}
          <h3 className="text-xs sm:text-sm font-semibold text-neutral-900 line-clamp-2 leading-snug group-hover:text-amber-900 transition-colors min-h-[28px] sm:min-h-[40px]">
            {product.name}
          </h3>

          {/* Price Section */}
          <div className="pt-0.5">
            <div className="flex items-baseline gap-1 sm:gap-1.5 flex-wrap">
              <span className="text-xs sm:text-base font-extrabold text-neutral-900 tracking-tight">
                {formatRupiah(product.price)}
              </span>
              {product.originalPrice && product.originalPrice > product.price && (
                <span className="text-[9px] sm:text-xs text-neutral-400 line-through">
                  {formatRupiah(product.originalPrice)}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="p-2 sm:p-3.5 pt-0">
        <div className="grid grid-cols-5 gap-1 sm:gap-1.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelectProduct(product);
            }}
            className="col-span-2 py-1.5 sm:py-2 px-1 rounded-lg sm:rounded-xl border border-neutral-200 bg-neutral-50 hover:bg-neutral-100 text-neutral-700 text-[10px] sm:text-[11px] font-semibold flex items-center justify-center gap-0.5 sm:gap-1 transition cursor-pointer min-h-[32px] sm:min-h-[36px]"
            title="Detail"
          >
            <Eye className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-neutral-500 flex-shrink-0" />
            <span className="hidden xs:inline">Detail</span>
          </button>

          <button
            type="button"
            onClick={(e) => onAddToCart(product, e)}
            className={`col-span-3 py-1.5 sm:py-2 px-1 sm:px-1.5 rounded-lg sm:rounded-xl text-[10px] sm:text-[11px] font-bold flex items-center justify-center gap-0.5 sm:gap-1 transition-all duration-200 active:scale-95 hover:scale-[1.02] shadow-2xs hover:shadow-xs cursor-pointer min-h-[32px] sm:min-h-[36px] ${
              isPreOrder
                ? 'bg-amber-600 hover:bg-amber-700 text-white'
                : 'bg-emerald-600 hover:bg-emerald-500 text-white'
            }`}
          >
            {isPreOrder ? (
              <>
                <Clock className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-amber-300 flex-shrink-0" />
                <span className="truncate">+ PO</span>
              </>
            ) : (
              <>
                <ShoppingCart className="w-3 h-3 sm:w-3.5 sm:h-3.5 flex-shrink-0" />
                <span className="truncate">+ Beli</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

