
"use client";

import React, { useState, useMemo } from "react";
import { useAuth } from "@/components/auth-context";
import { DashboardHeader } from "@/components/dashboard-header";
import { StatsCards } from "@/components/stats-cards";
import { TransactionList, Transaction } from "@/components/transaction-list";
import { AddTransactionDialog } from "@/components/add-transaction-dialog";
import { ExpenseChart } from "@/components/expense-chart";
import { SpendingTrendChart } from "@/components/spending-trend-chart";
import { AIInsights } from "@/components/ai-insights";
import { BudgetTracker } from "@/components/budget-tracker";
import { SavingsGoals } from "@/components/savings-goals";
import { useFirestore, useCollection, useMemoFirebase } from "@/firebase";
import { collection, query, orderBy, where } from "firebase/firestore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Wallet, LogIn, UserPlus, Calendar as CalendarIcon, Search, Download, Filter, ArrowUpDown } from "lucide-react";
import Image from "next/image";
import { format } from "date-fns";

export default function Home() {
  const { user, loading, login, signup } = useAuth();
  const firestore = useFirestore();
  
  const [selectedMonth, setSelectedMonth] = useState(format(new Date(), "yyyy-MM"));
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [sortBy, setSortBy] = useState("date-desc");

  const transactionsQuery = useMemoFirebase(() => {
    if (!user || !firestore) return null;
    
    const [year, month] = selectedMonth.split("-").map(Number);
    const startDate = format(new Date(year, month - 1, 1), "yyyy-MM-dd");
    const endDate = format(new Date(year, month, 0), "yyyy-MM-dd");

    return query(
      collection(firestore, "users", user.uid, "transactions"),
      where("date", ">=", startDate),
      where("date", "<=", endDate),
      orderBy("date", "desc")
    );
  }, [user, firestore, selectedMonth]);

  const { data: rawTransactions, isLoading: isTransactionsLoading } = useCollection<Transaction>(transactionsQuery);

  const filteredAndSortedTransactions = useMemo(() => {
    if (!rawTransactions) return [];
    
    let filtered = rawTransactions.filter(tx => {
      const matchesSearch = tx.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            tx.category.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesType = filterType === "all" || tx.type === filterType;
      return matchesSearch && matchesType;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === "date-desc") return b.date.localeCompare(a.date);
      if (sortBy === "date-asc") return a.date.localeCompare(b.date);
      if (sortBy === "amount-desc") return b.amount - a.amount;
      if (sortBy === "amount-asc") return a.amount - b.amount;
      return 0;
    });
  }, [rawTransactions, searchQuery, filterType, sortBy]);

  const stats = useMemo(() => {
    if (!rawTransactions) return { income: 0, expenses: 0 };
    return rawTransactions.reduce((acc, tx) => {
      if (tx.type === "income") acc.income += tx.amount;
      else acc.expenses += tx.amount;
      return acc;
    }, { income: 0, expenses: 0 });
  }, [rawTransactions]);

  const [isLoginView, setIsLoginView] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    try {
      if (isLoginView) await login(email, password);
      else await signup(email, password);
    } catch (err) { } finally { setAuthLoading(false); }
  };

  const handleExport = () => {
    if (!rawTransactions) return;
    const csv = [
      ["Tanggal", "Tipe", "Kategori", "Keterangan", "Jumlah"],
      ...rawTransactions.map(tx => [tx.date, tx.type, tx.category, tx.description, tx.amount])
    ].map(e => e.join(",")).join("\n");
    
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `transaksi-${selectedMonth}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const generateMonthOptions = () => {
    const options = [];
    const now = new Date();
    for (let i = 0; i < 12; i++) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      options.push({ value: format(d, "yyyy-MM"), label: format(d, "MMMM yyyy") });
    }
    return options;
  };

  if (loading) return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
    </div>
  );

  if (!user) return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="container mx-auto flex h-16 items-center justify-between px-4">
        <div className="flex items-center gap-2">
          <Wallet className="h-6 w-6 text-primary" />
          <span className="font-headline text-xl font-bold text-primary">myUang</span>
        </div>
      </header>
      <main className="flex-1">
        <section className="container mx-auto grid gap-12 px-4 py-16 md:grid-cols-2 items-center">
          <div className="space-y-6">
            <h1 className="font-headline text-5xl font-extrabold tracking-tight lg:text-6xl text-primary">Smart Money Management <span className="text-foreground">Made Simple.</span></h1>
            <p className="text-xl text-muted-foreground">Atur keuangan pribadi Anda dengan lebih cerdas dan visual.</p>
            <Card className="border-none bg-secondary/20 shadow-none">
              <CardHeader>
                <CardTitle>{isLoginView ? "Masuk" : "Buat Akun"}</CardTitle>
                <CardDescription>{isLoginView ? "Akses dashboard keuangan Anda" : "Mulai kelola keuangan Anda hari ini"}</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleAuth} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input id="email" type="email" placeholder="nama@contoh.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="password">Password</Label>
                    <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
                  </div>
                  <Button type="submit" className="w-full" disabled={authLoading}>
                    {authLoading ? <span className="animate-pulse">Memproses...</span> : isLoginView ? <>Log In <LogIn className="ml-2 h-4 w-4" /></> : <>Daftar Sekarang <UserPlus className="ml-2 h-4 w-4" /></>}
                  </Button>
                  <Button variant="link" type="button" onClick={() => setIsLoginView(!isLoginView)} className="w-full text-sm">{isLoginView ? "Belum punya akun? Daftar" : "Sudah punya akun? Masuk"}</Button>
                </form>
              </CardContent>
            </Card>
          </div>
          <div className="relative aspect-square overflow-hidden rounded-3xl bg-secondary shadow-2xl">
            <Image src="https://picsum.photos/seed/finance1/1200/800" alt="Dashboard" fill className="object-cover" data-ai-hint="minimalist finance" />
          </div>
        </section>
      </main>
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      <DashboardHeader />
      <main className="container mx-auto px-4 py-8 max-w-6xl">
        <div className="flex flex-col gap-10">
          
          {/* Header Dashboard & Filter */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Ringkasan Keuangan</h1>
              <p className="text-muted-foreground">Analisis performa keuangan Anda bulan ini.</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="outline" size="sm" onClick={handleExport} className="h-10 gap-2"><Download className="h-4 w-4" /> Ekspor</Button>
              <div className="flex items-center gap-2 bg-card px-3 py-2 rounded-lg border shadow-sm">
                <CalendarIcon className="h-4 w-4 text-muted-foreground" />
                <Select value={selectedMonth} onValueChange={setSelectedMonth}>
                  <SelectTrigger className="w-[150px] bg-transparent border-none shadow-none focus:ring-0 h-auto p-0 font-medium">
                    <SelectValue placeholder="Pilih Bulan" />
                  </SelectTrigger>
                  <SelectContent>{generateMonthOptions().map((opt) => (<SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>))}</SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Statistik Utama */}
          <StatsCards income={stats.income} expenses={stats.expenses} />

          {/* Visualisasi Utama */}
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <SpendingTrendChart transactions={rawTransactions || []} selectedMonth={selectedMonth} />
            </div>
            <div className="lg:col-span-1">
              <ExpenseChart transactions={rawTransactions || []} />
            </div>
          </div>

          {/* Perencanaan & Insights */}
          <div className="grid gap-6 md:grid-cols-3">
            <BudgetTracker currentExpenses={stats.expenses} />
            <SavingsGoals />
            <AIInsights transactions={rawTransactions || []} />
          </div>

          {/* Detail Transaksi */}
          <div className="space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold">Riwayat Transaksi</h2>
                <p className="text-sm text-muted-foreground">Kelola detail arus kas masuk dan keluar</p>
              </div>
              
              <div className="flex flex-wrap items-center gap-3">
                {/* Search */}
                <div className="relative group w-full sm:w-auto">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input 
                    placeholder="Cari transaksi..." 
                    className="pl-9 w-full sm:w-[200px] bg-card" 
                    value={searchQuery} 
                    onChange={(e) => setSearchQuery(e.target.value)} 
                  />
                </div>

                {/* Filter Tipe */}
                <Select value={filterType} onValueChange={setFilterType}>
                  <SelectTrigger className="w-[130px] bg-card">
                    <Filter className="h-3 w-3 mr-2 text-muted-foreground" />
                    <SelectValue placeholder="Tipe" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Semua</SelectItem>
                    <SelectItem value="income">Pemasukan</SelectItem>
                    <SelectItem value="expense">Pengeluaran</SelectItem>
                  </SelectContent>
                </Select>

                {/* Urutkan */}
                <Select value={sortBy} onValueChange={setSortBy}>
                  <SelectTrigger className="w-[150px] bg-card">
                    <ArrowUpDown className="h-3 w-3 mr-2 text-muted-foreground" />
                    <SelectValue placeholder="Urutkan" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="date-desc">Terbaru</SelectItem>
                    <SelectItem value="date-asc">Terlama</SelectItem>
                    <SelectItem value="amount-desc">Terbesar</SelectItem>
                    <SelectItem value="amount-asc">Terkecil</SelectItem>
                  </SelectContent>
                </Select>

                <AddTransactionDialog />
              </div>
            </div>
            
            <div className="rounded-2xl bg-card border shadow-sm p-4">
              {isTransactionsLoading ? (
                <div className="flex flex-col items-center justify-center py-20 gap-4">
                  <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
                  <p className="text-sm font-medium text-muted-foreground">Menarik data transaksi...</p>
                </div>
              ) : <TransactionList transactions={filteredAndSortedTransactions} />}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
