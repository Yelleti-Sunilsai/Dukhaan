import React, { useMemo, useState } from 'react';
import { ProductItem } from '../types';
import { formatINR } from '../utils/format';

interface InventoryViewProps {
  products: ProductItem[];
  totalCatalogSkuCount: number;
  searchQuery: string;
  onOpenStockModal: (product?: ProductItem, defaultQty?: number) => void;
  onAddNewSku: (sku: Omit<ProductItem, 'id'>) => void;
}

const CATEGORIES = [
  'All',
  'Grains & Pulses',
  'Dairy & Bakery',
  'Oils & Spices',
  'Beverages & Snacks',
  'Household',
] as const;

export const InventoryView: React.FC<InventoryViewProps> = ({
  products,
  totalCatalogSkuCount,
  searchQuery,
  onOpenStockModal,
  onAddNewSku,
}) => {
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('All');
  const [lowOnly, setLowOnly] = useState(false);
  const [showNewForm, setShowNewForm] = useState(false);

  const [newName, setNewName] = useState('');
  const [newCat, setNewCat] = useState<ProductItem['category']>('Grains & Pulses');
  const [newUnit, setNewUnit] = useState('kg');
  const [newPrice, setNewPrice] = useState('');
  const [newCost, setNewCost] = useState('');
  const [newStock, setNewStock] = useState('20');
  const [newThreshold, setNewThreshold] = useState('10');
  const [newSupplier, setNewSupplier] = useState('M/s Gupta Wholesalers');

  const lowStockCount = useMemo(
    () => products.filter((p) => p.stock <= p.threshold).length,
    [products],
  );

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (category !== 'All' && p.category !== category) return false;
      if (lowOnly && p.stock > p.threshold) return false;
      if (q) {
        return `${p.name} ${p.category} ${p.supplier}`.toLowerCase().includes(q);
      }
      return true;
    });
  }, [products, category, lowOnly, searchQuery]);

  const handleCreateSku = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !Number(newPrice)) return;
    onAddNewSku({
      name: newName.trim(),
      category: newCat,
      unit: newUnit.trim() || 'pkts',
      price: Number(newPrice),
      costPrice: Number(newCost) || Math.round(Number(newPrice) * 0.8),
      stock: Number(newStock) || 0,
      threshold: Number(newThreshold) || 10,
      supplier: newSupplier.trim() || 'Local Wholesale',
    });
    setNewName('');
    setNewPrice('');
    setNewCost('');
    setShowNewForm(false);
  };

  return (
    <div className="py-5 space-y-5 pb-16">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-[28px] font-bold text-on-surface tracking-tight">
            Inventory &amp; Stock Alerts
          </h1>
          <p className="text-[14px] text-on-surface-variant tabular-nums">
            {totalCatalogSkuCount} total store SKUs · {lowStockCount} items currently below reorder
            threshold
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowNewForm((v) => !v)}
            className="px-4 py-2.5 rounded-xl bg-surface-container-low text-on-surface text-[13px] font-semibold hover:bg-surface-container cursor-pointer"
          >
            {showNewForm ? 'Close Form' : '+ New SKU'}
          </button>
          <button
            type="button"
            onClick={() => onOpenStockModal()}
            className="px-4 py-2.5 rounded-xl bg-primary text-on-primary text-[13px] font-bold hover:bg-primary-container flex items-center gap-1.5 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">inventory</span>
            <span>Inward Delivery</span>
          </button>
        </div>
      </div>

      {showNewForm && (
        <form
          onSubmit={handleCreateSku}
          className="p-5 rounded-2xl bg-surface-container-lowest shadow-xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
        >
          <input
            type="text"
            required
            placeholder="Product Name (e.g. Besan 1kg)"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            className="h-10 px-3 rounded-xl bg-surface-container-low text-[13px]"
          />
          <select
            value={newCat}
            onChange={(e) => setNewCat(e.target.value as ProductItem['category'])}
            className="h-10 px-3 rounded-xl bg-surface-container-low text-[13px]"
          >
            {CATEGORIES.slice(1).map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <div className="flex gap-2">
            <input
              type="number"
              required
              min="1"
              placeholder="MRP ₹"
              value={newPrice}
              onChange={(e) => setNewPrice(e.target.value)}
              className="w-1/2 h-10 px-3 rounded-xl bg-surface-container-low text-[13px] font-numeric"
            />
            <input
              type="text"
              placeholder="Unit (kg/pkts)"
              value={newUnit}
              onChange={(e) => setNewUnit(e.target.value)}
              className="w-1/2 h-10 px-3 rounded-xl bg-surface-container-low text-[13px]"
            />
          </div>
          <div className="flex gap-2">
            <input
              type="number"
              min="0"
              placeholder="Stock"
              value={newStock}
              onChange={(e) => setNewStock(e.target.value)}
              className="w-1/2 h-10 px-3 rounded-xl bg-surface-container-low text-[13px] font-numeric"
            />
            <button
              type="submit"
              className="w-1/2 h-10 rounded-xl bg-primary text-on-primary text-[13px] font-bold cursor-pointer"
            >
              Add SKU
            </button>
          </div>
        </form>
      )}

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold cursor-pointer whitespace-nowrap ${
                category === cat
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container-low'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setLowOnly((v) => !v)}
          className={`px-3.5 py-1.5 rounded-lg text-[12px] font-bold flex items-center gap-1.5 cursor-pointer ${
            lowOnly
              ? 'bg-secondary-container text-on-secondary-fixed'
              : 'bg-secondary-fixed text-on-secondary-fixed-variant'
          }`}
        >
          <span className="material-symbols-outlined text-[15px]">warning</span>
          <span>Low Stock Only ({lowStockCount})</span>
        </button>
      </div>

      {/* Product Grid */}
      <div className="p-6 rounded-2xl bg-surface-container-lowest shadow-xs overflow-x-auto">
        <table className="w-full text-left text-[14px]">
          <thead>
            <tr className="text-on-surface-variant font-bold text-[11px] uppercase bg-surface-container-low/60">
              <th className="py-3 px-4 rounded-l-xl">Product SKU</th>
              <th className="py-3 px-4">Category</th>
              <th className="py-3 px-4">Supplier</th>
              <th className="py-3 px-4 text-right">Sell / Cost</th>
              <th className="py-3 px-4 text-right">In Stock</th>
              <th className="py-3 px-4 text-center rounded-r-xl">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-container-low">
            {filtered.map((item) => {
              const isLow = item.stock <= item.threshold;
              return (
                <tr key={item.id} className="hover:bg-surface-container-low/50 transition-colors">
                  <td className="py-3 px-4">
                    <div className="font-bold text-on-surface">{item.name}</div>
                    {item.weeklyGrowth && (
                      <span className="text-[11px] font-semibold text-primary">
                        Velocity: {item.weeklyGrowth}
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-on-surface-variant text-[13px]">{item.category}</td>
                  <td className="py-3 px-4 text-on-surface-variant text-[13px]">{item.supplier}</td>
                  <td className="py-3 px-4 text-right tabular-nums">
                    <div className="font-numeric font-bold text-on-surface">
                      {formatINR(item.price)}/{item.unit}
                    </div>
                    <div className="text-[11px] text-on-surface-variant">
                      Cost {formatINR(item.costPrice)}
                    </div>
                  </td>
                  <td className="py-3 px-4 text-right tabular-nums">
                    <span
                      className={`font-numeric font-bold ${
                        isLow ? 'text-error' : 'text-primary'
                      }`}
                    >
                      {item.stock} {item.unit}
                    </span>
                    <div className="text-[11px] text-on-surface-variant">
                      Min: {item.threshold} {item.unit}
                    </div>
                  </td>
                  <td className="py-3 px-4 text-center">
                    <button
                      type="button"
                      onClick={() => onOpenStockModal(item, Math.max(10, item.threshold))}
                      className={`px-3 py-1.5 rounded-lg text-[12px] font-bold cursor-pointer ${
                        isLow
                          ? 'bg-primary text-on-primary hover:bg-primary-container'
                          : 'bg-surface-container-low text-on-surface hover:bg-surface-container'
                      }`}
                    >
                      {isLow ? 'Restock Now' : '+ Add Stock'}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
