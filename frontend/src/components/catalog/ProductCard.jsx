import React, { useState, useEffect } from 'react';
import {
  Pencil,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  TrendingUp,
  Package,
  Layers,
  Star,
  ShieldCheck,
  Sparkles,
  ArrowUpRight,
} from 'lucide-react';
import { getProductImage } from '../../utils/productImages';

export function ProductCard({ product, onEdit, onDelete }) {
  const [imgError, setImgError] = useState(false);
  const [imageSrc, setImageSrc] = useState(() => getProductImage(product));

  useEffect(() => {
    setImgError(false);
    setImageSrc(getProductImage(product));
  }, [product]);

  const isOutOfStock = product.current_stock === 0;
  const isLowStock = !isOutOfStock && product.current_stock <= product.reorder_point;
  const isHealthy = !isOutOfStock && !isLowStock;

  // Approximate MSRP for Amazon/Flipkart strikethrough feel (approx 15-20% above selling price)
  const mrp = Math.round(product.selling_price * 1.18);
  const discountPercent = Math.max(5, Math.round(((mrp - product.selling_price) / mrp) * 100));
  const profitMargin = Math.max(0, product.selling_price - product.cost_price);

  // Stock fill percentage (against target_stock_level)
  const maxStock = Math.max(product.target_stock_level || 50, product.current_stock || 1);
  const stockPercent = Math.min(100, Math.round((product.current_stock / maxStock) * 100));

  // Pseudo rating based on SKU hash for deterministic realistic reviews
  const ratingHash = (product.sku || '').split('').reduce((acc, c) => acc + c.charCodeAt(0), 0);
  const rating = (4.0 + (ratingHash % 10) / 10).toFixed(1);
  const reviewsCount = 45 + (ratingHash % 320);
  const isFastMover = (product.daily_velocity_mean && product.daily_velocity_mean >= 8) || (product.reorder_point >= 15);

  const handleImageError = () => {
    if (!imgError) {
      setImgError(true);
      // Fallback to high quality grocery packshot
      setImageSrc('https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=400&q=80');
    }
  };

  return (
    <div className="group relative flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-3.5 sm:p-4 shadow-xs hover:shadow-xl hover:border-indigo-300 transition-all duration-200 hover:-translate-y-1">
      {/* Top Image Container (Amazon / Flipkart Style) */}
      <div className="relative mb-3 flex h-48 w-full items-center justify-center rounded-xl bg-slate-50/70 p-3 pt-9 pb-7 overflow-hidden border border-slate-100 group-hover:bg-slate-50 transition-colors">
        {/* Top Badges Row: Stock Status (left) + Category Pill (right) without overlap */}
        <div className="absolute inset-x-2.5 top-2.5 z-10 flex items-center justify-between gap-2">
          {isOutOfStock ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white shadow-2xs">
              Out of Stock
            </span>
          ) : isLowStock ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-amber-600 px-2 py-0.5 text-[10px] font-bold text-white shadow-2xs animate-pulse">
              <AlertTriangle className="h-3 w-3" />
              Only {product.current_stock} left!
            </span>
          ) : (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white shadow-2xs">
              <CheckCircle2 className="h-3 w-3" />
              In Stock
            </span>
          )}

          <span
            className="inline-flex max-w-[135px] truncate rounded-md bg-white/95 backdrop-blur-xs border border-slate-200/80 px-2 py-0.5 text-[10px] font-semibold text-slate-700 shadow-2xs"
            title={product.category_name || 'Grocery'}
          >
            {product.category_name || 'Grocery'}
          </span>
        </div>

        {/* Product Image */}
        <img
          src={imageSrc}
          alt={product.name}
          onError={handleImageError}
          loading="lazy"
          className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-108"
        />

        {/* Bottom Badges Row: SKU stamp (left) + Fast Mover tag (right) */}
        <div className="absolute inset-x-2 bottom-1.5 z-10 flex items-center justify-between gap-2">
          <span className="font-mono text-[9px] font-semibold text-slate-400 bg-white/90 px-1.5 py-0.5 rounded">
            {product.sku}
          </span>
          {isFastMover && (
            <span className="inline-flex shrink-0 whitespace-nowrap items-center gap-1 rounded-md bg-gradient-to-r from-amber-500 to-orange-500 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-white shadow-2xs">
              <Sparkles className="h-2.5 w-2.5 shrink-0" />
              Fast Mover
            </span>
          )}
        </div>
      </div>

      {/* Product Content Details */}
      <div className="flex flex-1 flex-col justify-between space-y-3">
        <div>
          {/* Supplier / Brand line */}
          <div className="flex items-center justify-between text-[11px] text-slate-500 font-medium mb-1">
            <span className="truncate max-w-[170px]" title={product.supplier_name || 'Direct Wholesale'}>
              {product.supplier_name || 'Wholesale Mandi'}
            </span>
            <span className="inline-flex items-center gap-0.5 text-indigo-600 font-bold">
              <ShieldCheck className="h-3 w-3" />
              Assured
            </span>
          </div>

          {/* Product Title */}
          <h3
            className="text-sm font-bold text-slate-900 line-clamp-2 leading-snug group-hover:text-indigo-600 transition-colors"
            title={product.name}
          >
            {product.name}
          </h3>

          {/* Amazon Rating Stars Row */}
          <div className="mt-1 flex items-center gap-1.5">
            <div className="flex items-center text-amber-500">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
              <span className="ml-1 text-xs font-bold text-slate-800">{rating}</span>
            </div>
            <span className="text-[11px] text-slate-400 font-medium">({reviewsCount})</span>
            <span className="text-[10px] text-slate-300">•</span>
            <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200/60">
              {product.unit || 'pack'}
            </span>
          </div>
        </div>

        {/* Pricing Display (Amazon / Flipkart Style) */}
        <div className="rounded-xl bg-slate-50/80 p-2.5 border border-slate-100">
          <div className="flex items-baseline gap-2">
            <span className="text-lg font-black text-slate-900 tracking-tight">
              ₹{product.selling_price.toFixed(2)}
            </span>
            <span className="text-xs text-slate-400 line-through">
              ₹{mrp.toFixed(2)}
            </span>
            <span className="text-xs font-bold text-emerald-700">
              {discountPercent}% off
            </span>
          </div>

          {/* Profit & Cost breakdown */}
          <div className="mt-1 flex items-center justify-between text-[10px] text-slate-500 border-t border-slate-200/60 pt-1">
            <span>Cost: <strong className="text-slate-700">₹{product.cost_price.toFixed(2)}</strong></span>
            <span className="font-semibold text-emerald-700 bg-emerald-50/80 px-1.5 py-0.5 rounded">
              +₹{profitMargin.toFixed(2)} margin
            </span>
          </div>
        </div>

        {/* Inventory Stock Gauge & Forecast Health */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[11px] font-semibold text-slate-600 flex items-center gap-1">
              <Package className="h-3 w-3 text-slate-400" />
              Stock on Hand:
            </span>
            <span
              className={`font-black text-xs ${
                isOutOfStock
                  ? 'text-rose-600'
                  : isLowStock
                  ? 'text-amber-600'
                  : 'text-slate-900'
              }`}
            >
              {product.current_stock} {product.unit}
            </span>
          </div>

          {/* Progress Gauge */}
          <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                isOutOfStock
                  ? 'bg-rose-500 w-0'
                  : isLowStock
                  ? 'bg-amber-500'
                  : 'bg-emerald-500'
              }`}
              style={{ width: `${Math.max(5, stockPercent)}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-[10px] text-slate-400">
            <span>Reorder at: <strong className="text-slate-600">{product.reorder_point}</strong></span>
            <span>Target: <strong className="text-slate-600">{product.target_stock_level}</strong></span>
          </div>
        </div>

        {/* Action Buttons (Amazon / Flipkart Card Footer) */}
        <div className="flex items-center gap-2 pt-1 border-t border-slate-100">
          <button
            type="button"
            onClick={() => onEdit(product)}
            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 py-1.5 text-xs font-bold text-slate-700 shadow-2xs transition-colors cursor-pointer"
            title="Edit product details, prices, or thresholds"
          >
            <Pencil className="h-3.5 w-3.5 text-slate-500" />
            <span>Edit</span>
          </button>

          <button
            type="button"
            onClick={() => onDelete(product)}
            className="inline-flex items-center justify-center h-8 w-8 rounded-xl border border-slate-200 bg-white text-slate-400 hover:text-rose-600 hover:border-rose-200 hover:bg-rose-50 transition-colors cursor-pointer"
            title="Delete product"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
