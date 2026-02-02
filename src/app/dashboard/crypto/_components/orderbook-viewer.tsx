"use client";

import React, { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowUp, ArrowDown } from "lucide-react";

interface OrderBookViewerProps {
  symbol: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface OrderBook {
  bids: Array<[string, string]>; // [price, quantity]
  asks: Array<[string, string]>; // [price, quantity]
}

export function OrderBookViewer({
  symbol,
  open,
  onOpenChange,
}: OrderBookViewerProps) {
  const [orderBook, setOrderBook] = useState<OrderBook | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open && symbol) {
      fetchOrderBook();
      // 每5秒自动刷新
      const interval = setInterval(fetchOrderBook, 5000);
      return () => clearInterval(interval);
    }
  }, [open, symbol]);

  const fetchOrderBook = async () => {
    if (!symbol) return;

    try {
      setLoading(true);
      setError(null);

      const response = await fetch(
        `/api/binance/orderbook?symbol=${symbol}&limit=20`,
      );
      const result = await response.json();

      if (result.success) {
        setOrderBook(result.data);
      } else {
        setError(result.error || "Failed to fetch order book");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  };

  const formatPrice = (price: string): string => {
    const num = parseFloat(price);
    if (num >= 1) return num.toFixed(2);
    return num.toFixed(8);
  };

  const formatQuantity = (quantity: string): string => {
    const num = parseFloat(quantity);
    if (num >= 1) return num.toFixed(2);
    return num.toFixed(8);
  };

  const calculateTotal = (
    orders: Array<[string, string]>,
    index: number,
  ): number => {
    return orders
      .slice(0, index + 1)
      .reduce((sum, [, qty]) => sum + parseFloat(qty), 0);
  };

  const maxTotal = orderBook
    ? Math.max(
        calculateTotal(orderBook.bids, orderBook.bids.length - 1),
        calculateTotal(orderBook.asks, orderBook.asks.length - 1),
      )
    : 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>订单簿深度 - {symbol}</DialogTitle>
          <DialogDescription>
            前20档买卖盘深度数据（实时更新）
          </DialogDescription>
        </DialogHeader>

        {loading && !orderBook ? (
          <div className="space-y-4">
            <Skeleton className="h-64 w-full" />
          </div>
        ) : error ? (
          <div className="text-destructive text-center py-8">{error}</div>
        ) : orderBook ? (
          <div className="space-y-6">
            {/* 卖单（Asks） */}
            <div>
              <div className="mb-2 flex items-center gap-2">
                <ArrowUp className="h-4 w-4 text-red-500" />
                <h3 className="font-semibold text-red-500">卖单（Asks）</h3>
              </div>
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[100px]">价格</TableHead>
                      <TableHead>数量</TableHead>
                      <TableHead>累计</TableHead>
                      <TableHead className="w-[200px]">深度</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {orderBook.asks
                      .slice()
                      .reverse()
                      .map(([price, quantity], index) => {
                        const total = calculateTotal(
                          orderBook.asks.slice().reverse(),
                          index,
                        );
                        const percentage = (total / maxTotal) * 100;

                        return (
                          <TableRow key={`ask-${index}`}>
                            <TableCell className="font-medium text-red-500">
                              {formatPrice(price)}
                            </TableCell>
                            <TableCell>{formatQuantity(quantity)}</TableCell>
                            <TableCell>{formatQuantity(total.toString())}</TableCell>
                            <TableCell>
                              <div className="relative h-4 w-full rounded bg-muted">
                                <div
                                  className="bg-red-500/20 absolute left-0 top-0 h-full rounded"
                                  style={{ width: `${percentage}%` }}
                                />
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                  </TableBody>
                </Table>
              </div>
            </div>

            {/* 买单（Bids） */}
            <div>
              <div className="mb-2 flex items-center gap-2">
                <ArrowDown className="h-4 w-4 text-green-500" />
                <h3 className="font-semibold text-green-500">买单（Bids）</h3>
              </div>
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[100px]">价格</TableHead>
                      <TableHead>数量</TableHead>
                      <TableHead>累计</TableHead>
                      <TableHead className="w-[200px]">深度</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {orderBook.bids.map(([price, quantity], index) => {
                      const total = calculateTotal(orderBook.bids, index);
                      const percentage = (total / maxTotal) * 100;

                      return (
                        <TableRow key={`bid-${index}`}>
                          <TableCell className="font-medium text-green-500">
                            {formatPrice(price)}
                          </TableCell>
                          <TableCell>{formatQuantity(quantity)}</TableCell>
                          <TableCell>{formatQuantity(total.toString())}</TableCell>
                          <TableCell>
                            <div className="relative h-4 w-full rounded bg-muted">
                              <div
                                className="bg-green-500/20 absolute left-0 top-0 h-full rounded"
                                style={{ width: `${percentage}%` }}
                              />
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </div>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
