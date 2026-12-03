import React, { createContext, useContext, useMemo, useState } from 'react';
import type { MenuItem } from '../data/catalog';

export interface CartItem {
  cartId: string;
  sourceId: string;
  nameAr: string;
  nameEn: string;
  summaryAr: string;
  summaryEn: string;
  unitPrice: number;
  quantity: number;
  imageUrl?: string;
}

interface CartContextValue {
  items: CartItem[];
  isDrawerOpen: boolean;
  setIsDrawerOpen: (open: boolean) => void;
  addItem: (item: Omit<CartItem, 'cartId'>) => void;
  addMenuItemQuick: (item: MenuItem) => void;
  updateQuantity: (cartId: string, delta: number) => void;
  removeItem: (cartId: string) => void;
  clearCart: () => void;
  totalCount: number;
  subtotal: number;
  vat: number;
  total: number;
  toastMessage: string | null;
  showToast: (msg: string) => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2600);
  };

  const addItem = (incoming: Omit<CartItem, 'cartId'>) => {
    const signature = `${incoming.sourceId}::${incoming.summaryEn}`;
    setItems((prev) => {
      const existingIndex = prev.findIndex((i) => `${i.sourceId}::${i.summaryEn}` === signature);
      if (existingIndex >= 0) {
        const next = [...prev];
        next[existingIndex] = {
          ...next[existingIndex],
          quantity: Math.min(20, next[existingIndex].quantity + incoming.quantity),
        };
        return next;
      }
      if (prev.length >= 25) {
        return prev;
      }
      return [
        ...prev,
        {
          ...incoming,
          cartId: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        },
      ];
    });
  };

  const addMenuItemQuick = (item: MenuItem) => {
    const defaultSize = item.sizes[0];
    addItem({
      sourceId: item.id,
      nameAr: item.nameAr,
      nameEn: item.nameEn,
      summaryAr: defaultSize ? defaultSize.labelAr : '',
      summaryEn: defaultSize ? defaultSize.labelEn : '',
      unitPrice: item.price + (defaultSize?.priceDelta ?? 0),
      quantity: 1,
      imageUrl: item.imageUrl,
    });
  };

  const updateQuantity = (cartId: string, delta: number) => {
    setItems((prev) =>
      prev
        .map((i) => (i.cartId === cartId ? { ...i, quantity: i.quantity + delta } : i))
        .filter((i) => i.quantity > 0)
    );
  };

  const removeItem = (cartId: string) => {
    setItems((prev) => prev.filter((i) => i.cartId !== cartId));
  };

  const clearCart = () => setItems([]);

  const { totalCount, subtotal, vat, total } = useMemo(() => {
    const count = items.reduce((sum, i) => sum + i.quantity, 0);
    const sub = items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
    const tax = Math.round(sub * 0.14);
    return {
      totalCount: count,
      subtotal: sub,
      vat: tax,
      total: sub + tax,
    };
  }, [items]);

  return (
    <CartContext.Provider
      value={{
        items,
        isDrawerOpen,
        setIsDrawerOpen,
        addItem,
        addMenuItemQuick,
        updateQuantity,
        removeItem,
        clearCart,
        totalCount,
        subtotal,
        vat,
        total,
        toastMessage,
        showToast,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used inside CartProvider');
  }
  return ctx;
}
