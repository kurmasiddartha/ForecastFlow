import React, { useState, useEffect, useMemo } from 'react';
import { productService } from '../../services/productService';
import { categoryService } from '../../services/categoryService';
import { supplierService } from '../../services/supplierService';
import { Modal } from '../../components/common/Modal';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { Pagination } from '../../components/common/Pagination';
import { ProductCard } from '../../components/catalog/ProductCard';
import { getProductImage } from '../../utils/productImages';
import {
  Box,
  Plus,
  Pencil,
  Trash2,
  Search,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  AlertTriangle,
  LayoutGrid,
  List,
  Sparkles,
  IndianRupee,
  Package,
  Layers,
  ArrowUpDown,
  Image as ImageIcon,
  SlidersHorizontal,
} from 'lucide-react';

const INITIAL_PRODUCT_FORM = {
  sku: '',
  name: '',
  description: '',
  category_id: '',
  supplier_id: '',
  unit: 'pcs',
  cost_price: '',
  selling_price: '',
  current_stock: 0,
  reorder_point: 10,
  target_stock_level: 50,
  safety_stock: 10,
  image_url: '',
  is_active: true,
};

export function ProductsPage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // View Mode: 'grid' (Amazon/Flipkart format) vs 'table'
  const [viewMode, setViewMode] = useState('grid');

  // Filters & Sorting & Pagination
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [stockStatusFilter, setStockStatusFilter] = useState('all'); // 'all', 'low', 'out', 'healthy'
  const [sortBy, setSortBy] = useState('featured'); // 'featured', 'price-low', 'price-high', 'stock-low', 'stock-high', 'name'
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(16); // 16 items for clean 4x4 e-commerce grid
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  // Notifications
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Form Modal state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [formData, setFormData] = useState(INITIAL_PRODUCT_FORM);
  const [isSaving, setIsSaving] = useState(false);

  // Delete Dialog state
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchDropdownData = async () => {
    try {
      const [cats, supps] = await Promise.all([
        categoryService.list(),
        supplierService.list(),
      ]);
      setCategories(cats);
      setSuppliers(supps);
    } catch (err) {
      console.error('Failed to load categories/suppliers:', err);
    }
  };

  const fetchProducts = async () => {
    setIsLoading(true);
    setError('');
    try {
      const data = await productService.list({
        page,
        pageSize,
        search,
        categoryId: selectedCategory,
      });
      setProducts(data.items);
      setTotalPages(data.total_pages);
      setTotalItems(data.total);
    } catch (err) {
      setError(err.message || 'Failed to fetch products');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDropdownData();
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [page, search, selectedCategory, pageSize]);

  // Client-side filtering & sorting for Amazon/Flipkart fluid user experience
  const displayedProducts = useMemo(() => {
    let list = [...products];

    // Filter by stock status
    if (stockStatusFilter === 'out') {
      list = list.filter((p) => p.current_stock === 0);
    } else if (stockStatusFilter === 'low') {
      list = list.filter((p) => p.current_stock > 0 && p.current_stock <= p.reorder_point);
    } else if (stockStatusFilter === 'healthy') {
      list = list.filter((p) => p.current_stock > p.reorder_point);
    }

    // Sorting
    if (sortBy === 'price-low') {
      list.sort((a, b) => a.selling_price - b.selling_price);
    } else if (sortBy === 'price-high') {
      list.sort((a, b) => b.selling_price - a.selling_price);
    } else if (sortBy === 'stock-low') {
      list.sort((a, b) => a.current_stock - b.current_stock);
    } else if (sortBy === 'stock-high') {
      list.sort((a, b) => b.current_stock - a.current_stock);
    } else if (sortBy === 'name') {
      list.sort((a, b) => a.name.localeCompare(b.name));
    }

    return list;
  }, [products, stockStatusFilter, sortBy]);

  // Summary Metrics for the Seller Hub Bar
  const stats = useMemo(() => {
    const totalCount = products.length;
    let inventoryValue = 0;
    let lowStockCount = 0;
    let outOfStockCount = 0;

    products.forEach((p) => {
      inventoryValue += (p.current_stock || 0) * (p.selling_price || 0);
      if (p.current_stock === 0) outOfStockCount++;
      else if (p.current_stock <= p.reorder_point) lowStockCount++;
    });

    return { totalCount, inventoryValue, lowStockCount, outOfStockCount };
  }, [products]);

  const handleOpenAdd = () => {
    setEditingProduct(null);
    setFormData({
      ...INITIAL_PRODUCT_FORM,
      category_id: categories[0]?.id || '',
      supplier_id: suppliers[0]?.id || '',
    });
    setError('');
    setIsFormOpen(true);
  };

  const handleOpenEdit = (product) => {
    setEditingProduct(product);
    setFormData({
      sku: product.sku,
      name: product.name,
      description: product.description || '',
      category_id: product.category_id,
      supplier_id: product.supplier_id || '',
      unit: product.unit || 'pcs',
      cost_price: product.cost_price,
      selling_price: product.selling_price,
      current_stock: product.current_stock,
      reorder_point: product.reorder_point,
      target_stock_level: product.target_stock_level,
      safety_stock: product.safety_stock,
      image_url: product.image_url || '',
      is_active: product.is_active,
    });
    setError('');
    setIsFormOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.sku.trim() || !formData.category_id) {
      setError('Please provide SKU, Product Name, and Category.');
      return;
    }

    setIsSaving(true);
    setError('');
    try {
      const payload = {
        ...formData,
        sku: formData.sku.trim().toUpperCase(),
        name: formData.name.trim(),
        unit: formData.unit.trim(),
        cost_price: parseFloat(formData.cost_price),
        selling_price: parseFloat(formData.selling_price),
        current_stock: parseInt(formData.current_stock, 10),
        reorder_point: parseInt(formData.reorder_point, 10),
        target_stock_level: parseInt(formData.target_stock_level, 10),
        safety_stock: parseInt(formData.safety_stock, 10),
        supplier_id: formData.supplier_id || null,
        description: formData.description.trim() || null,
        image_url: formData.image_url.trim() || null,
      };

      if (editingProduct) {
        await productService.update(editingProduct.id, payload);
        setSuccess(`Product '${payload.name}' updated.`);
      } else {
        await productService.create(payload);
        setSuccess(`Product '${payload.name}' added to catalog.`);
      }
      setIsFormOpen(false);
      await fetchProducts();
      setTimeout(() => setSuccess(''), 4000);
    } catch (err) {
      setError(err.message || 'Product save failed.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    setError('');
    try {
      await productService.delete(deleteTarget.id);
      setSuccess(`Product '${deleteTarget.name}' deleted.`);
      setDeleteTarget(null);
      await fetchProducts();
      setTimeout(() => setSuccess(''), 4000);
    } catch (err) {
      setError(err.message || 'Could not delete product.');
      setDeleteTarget(null);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Top Header: Title, Description & Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 pb-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900">Products Catalog</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Rich visual catalog with real grocery packshots, stock health gauges, margins & reorder thresholds.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {/* View Mode Switcher (Grid vs Table) */}
          <div className="inline-flex items-center rounded-xl border border-slate-200 bg-white p-1 shadow-2xs">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold transition-all cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-indigo-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
              title="Product Cards Grid"
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Product Cards</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold transition-all cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-indigo-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
              title="Dense Table View"
            >
              <List className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Table View</span>
            </button>
          </div>

          <button
            onClick={handleOpenAdd}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-3.5 py-2 text-xs font-bold text-white shadow-sm shadow-indigo-600/20 active:scale-98 transition-all cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Add Product</span>
          </button>
        </div>
      </div>

      {/* Notifications */}
      {error && (
        <div className="flex items-center gap-2.5 rounded-xl bg-rose-50 p-3 text-xs font-medium text-rose-700 border border-rose-200 animate-in fade-in">
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}
      {success && (
        <div className="flex items-center gap-2.5 rounded-xl bg-emerald-50 p-3 text-xs font-medium text-emerald-700 border border-emerald-200 animate-in fade-in">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>{success}</span>
        </div>
      )}

      {/* Amazon Seller / Flipkart Commerce Quick Stats Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-2xs flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 font-bold shrink-0">
            <Package className="h-5 w-5" />
          </div>
          <div>
            <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Catalog SKUs</div>
            <div className="text-lg font-black text-slate-900">{totalItems || stats.totalCount} Products</div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-2xs flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 font-bold shrink-0">
            <IndianRupee className="h-5 w-5" />
          </div>
          <div>
            <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Inventory Value</div>
            <div className="text-lg font-black text-slate-900">₹{stats.inventoryValue.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-2xs flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600 font-bold shrink-0">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Low Stock Reorders</div>
            <div className="text-lg font-black text-amber-600">{stats.lowStockCount} Items</div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-2xs flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-rose-600 font-bold shrink-0">
            <AlertCircle className="h-5 w-5" />
          </div>
          <div>
            <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Stockouts</div>
            <div className="text-lg font-black text-rose-600">{stats.outOfStockCount} Out of Stock</div>
          </div>
        </div>
      </div>

      {/* Flipkart / Amazon Category Department Chips Bar */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
        <button
          type="button"
          onClick={() => {
            setSelectedCategory('');
            setPage(1);
          }}
          className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer ${
            selectedCategory === ''
              ? 'bg-slate-900 text-white shadow-xs'
              : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100 hover:border-slate-300'
          }`}
        >
          <span>All Departments</span>
          <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${selectedCategory === '' ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-600'}`}>
            {totalItems}
          </span>
        </button>

        {categories.map((cat) => {
          const isSelected = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setSelectedCategory(cat.id);
                setPage(1);
              }}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                isSelected
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100 hover:border-slate-300'
              }`}
            >
              <span>{cat.name}</span>
            </button>
          );
        })}
      </div>

      {/* Filter, Search & Sort Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white p-3 shadow-2xs">
        {/* Search Input */}
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by product name, brand or SKU code (e.g. Maggi, Atta, Sting)..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-xl border border-slate-200 py-1.5 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none"
          />
        </div>

        {/* Stock Status Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setStockStatusFilter('all')}
            className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
              stockStatusFilter === 'all'
                ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            All Stock
          </button>
          <button
            type="button"
            onClick={() => setStockStatusFilter('low')}
            className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
              stockStatusFilter === 'low'
                ? 'bg-amber-100 text-amber-800 border border-amber-300'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            ⚠️ Low Stock
          </button>
          <button
            type="button"
            onClick={() => setStockStatusFilter('healthy')}
            className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
              stockStatusFilter === 'healthy'
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            ✅ In Stock
          </button>
          <button
            type="button"
            onClick={() => setStockStatusFilter('out')}
            className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
              stockStatusFilter === 'out'
                ? 'bg-rose-50 text-rose-700 border border-rose-200'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            ❌ Out of Stock
          </button>
        </div>

        {/* Sort Dropdown & Refresh */}
        <div className="flex items-center gap-2">
          <div className="relative">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="rounded-xl border border-slate-200 py-1.5 pl-3 pr-8 text-xs font-medium text-slate-700 focus:border-indigo-600 focus:outline-none bg-white cursor-pointer"
            >
              <option value="featured">Sort: Featured</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
              <option value="stock-low">Stock: Low to High</option>
              <option value="stock-high">Stock: High to Low</option>
              <option value="name">Name: A to Z</option>
            </select>
          </div>

          <button
            onClick={fetchProducts}
            disabled={isLoading}
            className="rounded-xl p-2 border border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-900 transition-colors shrink-0 cursor-pointer"
            title="Refresh Products"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin text-indigo-600' : ''}`} />
          </button>
        </div>
      </div>

      {/* MAIN PRODUCTS DISPLAY */}
      {isLoading ? (
        <div className="py-24 text-center text-slate-400 rounded-2xl border border-slate-200 bg-white">
          <RefreshCw className="h-8 w-8 animate-spin mx-auto text-indigo-600 mb-3" />
          <p className="text-sm font-bold text-slate-700">Loading catalog items...</p>
          <p className="text-xs text-slate-400 mt-1">Retrieving product packshots and inventory status.</p>
        </div>
      ) : displayedProducts.length === 0 ? (
        <div className="py-20 text-center text-slate-500 rounded-2xl border border-slate-200 bg-white p-6">
          <Box className="h-10 w-10 mx-auto text-slate-300 mb-2" />
          <h3 className="text-base font-bold text-slate-800">No products found</h3>
          <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
            No products match your current search or stock filters. Try clearing the filter or adding a new item.
          </p>
          <button
            onClick={() => {
              setSearch('');
              setSelectedCategory('');
              setStockStatusFilter('all');
            }}
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            Reset All Filters
          </button>
        </div>
      ) : viewMode === 'grid' ? (
        /* ========================================================================= */
        /* AMAZON / FLIPKART PRODUCT CARDS GRID FORMAT                               */
        /* ========================================================================= */
        <div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
            {displayedProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onEdit={handleOpenEdit}
                onDelete={setDeleteTarget}
              />
            ))}
          </div>

          <div className="mt-5">
            <Pagination
              page={page}
              totalPages={totalPages}
              total={totalItems}
              pageSize={pageSize}
              onPageChange={(newPage) => setPage(newPage)}
            />
          </div>
        </div>
      ) : (
        /* ========================================================================= */
        /* TABLE VIEW (Alternative detailed view with thumbnail packshots)           */
        /* ========================================================================= */
        <div className="rounded-2xl border border-slate-200/90 bg-white shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm min-w-[750px]">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wider font-bold text-slate-500">
                <tr>
                  <th className="py-3 px-4">Product / Item</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Supplier</th>
                  <th className="py-3 px-4">Stock on Hand</th>
                  <th className="py-3 px-4">Pricing</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {displayedProducts.map((product) => {
                  const isStockCritical = product.current_stock <= product.reorder_point;
                  const imgSrc = getProductImage(product);
                  return (
                    <tr key={product.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="h-12 w-12 rounded-xl bg-slate-50 p-1 border border-slate-200/80 shrink-0 flex items-center justify-center overflow-hidden">
                            <img
                              src={imgSrc}
                              alt={product.name}
                              loading="lazy"
                              className="h-full w-full object-contain"
                              onError={(e) => {
                                e.currentTarget.onerror = null;
                                e.currentTarget.src = 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=400&q=80';
                              }}
                            />
                          </div>
                          <div>
                            <div className="text-sm font-bold text-slate-900 line-clamp-1">{product.name}</div>
                            <div className="font-mono text-[11px] text-slate-500">{product.sku}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="inline-flex rounded-md bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                          {product.category_name || 'General'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-600 text-xs font-medium">
                        {product.supplier_name || 'Wholesale Mandi'}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-sm font-bold ${
                              product.current_stock === 0
                                ? 'text-rose-600'
                                : isStockCritical
                                ? 'text-amber-600'
                                : 'text-slate-900'
                            }`}
                          >
                            {product.current_stock} {product.unit}
                          </span>
                          {isStockCritical && (
                            <span className="rounded bg-amber-100 text-amber-800 text-[10px] font-bold px-1.5 py-0.2">
                              Reorder
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          Min: {product.reorder_point} | Buffer: {product.safety_stock}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="text-sm font-bold text-slate-900">₹{product.selling_price.toFixed(2)}</div>
                        <div className="text-[11px] text-slate-400">Cost: ₹{product.cost_price.toFixed(2)}</div>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex rounded-md px-2 py-0.5 text-xs font-semibold ${
                            product.is_active
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {product.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => handleOpenEdit(product)}
                            className="rounded-lg p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition-colors cursor-pointer"
                            title="Edit"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => setDeleteTarget(product)}
                            className="rounded-lg p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                            title="Delete"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <Pagination
            page={page}
            totalPages={totalPages}
            total={totalItems}
            pageSize={pageSize}
            onPageChange={(newPage) => setPage(newPage)}
          />
        </div>
      )}

      {/* Add / Edit Product Modal (With Image URL Input & Live Preview) */}
      <Modal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        title={editingProduct ? 'Edit Product Details' : 'Add New Catalog Product'}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          {/* Top Row: Image Preview & URL input */}
          <div className="flex items-center gap-4 rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="h-16 w-16 rounded-xl bg-white p-1 border border-slate-200 shrink-0 flex items-center justify-center overflow-hidden">
              <img
                src={formData.image_url || getProductImage({ sku: formData.sku, name: formData.name })}
                alt="Preview"
                className="h-full w-full object-contain"
                onError={(e) => {
                  e.target.src = 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=400&q=80';
                }}
              />
            </div>
            <div className="flex-1">
              <label className="block text-xs font-semibold text-slate-700 mb-1" htmlFor="prodImage">
                Product Image URL (Optional - or leave blank for auto-packshot)
              </label>
              <div className="relative">
                <ImageIcon className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                <input
                  id="prodImage"
                  type="url"
                  value={formData.image_url}
                  onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                  placeholder="https://example.com/product-image.jpg"
                  className="w-full rounded-lg border border-slate-300 py-1.5 pl-8 pr-3 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none bg-white"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1" htmlFor="prodSku">
                SKU Code *
              </label>
              <input
                id="prodSku"
                type="text"
                required
                value={formData.sku}
                onChange={(e) => setFormData({ ...formData, sku: e.target.value.toUpperCase() })}
                placeholder="PROD-MAGGI-70"
                className="w-full rounded-lg border border-slate-300 py-2 px-3 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none uppercase font-mono"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1" htmlFor="prodName">
                Product Name *
              </label>
              <input
                id="prodName"
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g. Maggi 2-Minute Masala Noodles 70g"
                className="w-full rounded-lg border border-slate-300 py-2 px-3 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1" htmlFor="prodCategory">
                Category / Department *
              </label>
              <select
                id="prodCategory"
                required
                value={formData.category_id}
                onChange={(e) => setFormData({ ...formData, category_id: e.target.value })}
                className="w-full rounded-lg border border-slate-300 py-2 px-3 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none bg-white cursor-pointer"
              >
                <option value="">Select Category</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1" htmlFor="prodSupplier">
                Supplier Mandi / Mill
              </label>
              <select
                id="prodSupplier"
                value={formData.supplier_id}
                onChange={(e) => setFormData({ ...formData, supplier_id: e.target.value })}
                className="w-full rounded-lg border border-slate-300 py-2 px-3 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none bg-white cursor-pointer"
              >
                <option value="">None / Direct Wholesale</option>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.lead_time_days}d lead)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1" htmlFor="prodUnit">
                Unit (pack, pouch, bottle, kg) *
              </label>
              <input
                id="prodUnit"
                type="text"
                required
                value={formData.unit}
                onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                placeholder="pack, bottle, kg"
                className="w-full rounded-lg border border-slate-300 py-2 px-3 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1" htmlFor="costPrice">
                Cost Price (₹) *
              </label>
              <input
                id="costPrice"
                type="number"
                step="0.01"
                min="0"
                required
                value={formData.cost_price}
                onChange={(e) => setFormData({ ...formData, cost_price: e.target.value })}
                placeholder="0.00"
                className="w-full rounded-lg border border-slate-300 py-2 px-3 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1" htmlFor="sellingPrice">
                Selling Price (₹) *
              </label>
              <input
                id="sellingPrice"
                type="number"
                step="0.01"
                min="0"
                required
                value={formData.selling_price}
                onChange={(e) => setFormData({ ...formData, selling_price: e.target.value })}
                placeholder="0.00"
                className="w-full rounded-lg border border-slate-300 py-2 px-3 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1" htmlFor="currStock">
                Current Stock *
              </label>
              <input
                id="currStock"
                type="number"
                min="0"
                required
                value={formData.current_stock}
                onChange={(e) => setFormData({ ...formData, current_stock: e.target.value })}
                className="w-full rounded-lg border border-slate-300 py-2 px-3 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1" htmlFor="reorderPt">
                Reorder Point *
              </label>
              <input
                id="reorderPt"
                type="number"
                min="0"
                required
                value={formData.reorder_point}
                onChange={(e) => setFormData({ ...formData, reorder_point: e.target.value })}
                className="w-full rounded-lg border border-slate-300 py-2 px-3 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1" htmlFor="targetStock">
                Target Stock Level
              </label>
              <input
                id="targetStock"
                type="number"
                min="0"
                value={formData.target_stock_level}
                onChange={(e) => setFormData({ ...formData, target_stock_level: e.target.value })}
                className="w-full rounded-lg border border-slate-300 py-2 px-3 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1" htmlFor="safetyStock">
                Safety Stock Buffer
              </label>
              <input
                id="safetyStock"
                type="number"
                min="0"
                value={formData.safety_stock}
                onChange={(e) => setFormData({ ...formData, safety_stock: e.target.value })}
                className="w-full rounded-lg border border-slate-300 py-2 px-3 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
              />
            </div>
            <div className="flex items-center pt-5">
              <label className="flex items-center gap-2 cursor-pointer select-none text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={formData.is_active}
                  onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                  className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 h-4 w-4"
                />
                Active Catalog Item
              </label>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1" htmlFor="prodDesc">
              Description (Optional)
            </label>
            <textarea
              id="prodDesc"
              rows={2}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Product details, package weight, velocity highlights..."
              className="w-full rounded-lg border border-slate-300 py-2 px-3 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsFormOpen(false)}
              className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-4 py-2 text-xs font-bold text-white shadow-xs disabled:opacity-50 transition-colors cursor-pointer"
            >
              {isSaving && <RefreshCw className="h-3.5 w-3.5 animate-spin" />}
              {editingProduct ? 'Save Changes' : 'Create Product'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
        isLoading={isDeleting}
        title="Delete Product"
        message={`Are you sure you want to delete '${deleteTarget?.name}' (${deleteTarget?.sku})? This product will be permanently removed from catalog.`}
        confirmText="Delete Product"
        isDanger={true}
      />
    </div>
  );
}
