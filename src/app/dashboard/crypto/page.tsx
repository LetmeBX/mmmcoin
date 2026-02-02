"use client";

import React, { useState } from "react";
import { DashboardPageWrapper } from "../_components/dashboard-page-wrapper";
import { TopMoversList } from "./_components/top-movers-list";
import { FundingRateList } from "./_components/funding-rate-list";
import { Filters } from "./_components/filters";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function CryptoDashboardPage() {
  const [filters, setFilters] = useState({
    period: "24h" as "1h" | "4h" | "12h" | "24h" | "7d",
    category: undefined as "large" | "mid" | "small" | undefined,
    minVolume: "",
    sortBy: "priceChange24h",
  });

  return (
    <DashboardPageWrapper title="加密货币监控仪表盘">
      <div className="space-y-6">
        {/* 筛选器 */}
        <Filters filters={filters} onFiltersChange={setFilters} />

        {/* 主要内容区域 */}
        <Tabs defaultValue="top-movers" className="space-y-4">
          <TabsList>
            <TabsTrigger value="top-movers">涨跌幅榜单</TabsTrigger>
            <TabsTrigger value="funding-rates">资金费率异动榜</TabsTrigger>
          </TabsList>

          <TabsContent value="top-movers" className="space-y-4">
            <TopMoversList filters={filters} />
          </TabsContent>

          <TabsContent value="funding-rates" className="space-y-4">
            <FundingRateList />
          </TabsContent>
        </Tabs>
      </div>
    </DashboardPageWrapper>
  );
}
