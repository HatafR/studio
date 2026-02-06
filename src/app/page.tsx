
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
import { Wallet, LogIn, UserPlus, Calendar as CalendarIcon, Search, Download, Filter, ArrowUpDown, CheckCircle2, PieChart, Sparkles, TrendingUp, ShieldCheck } from "lucide-react";
import Image from "next/image";
import { format } from "date-fns";
import { PlaceHolderImages } from "@/lib/placeholder-images";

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

  if (!user) {
    const heroImage = PlaceHolderImages.find(img => img.id === "hero-finance");
    return (
      <div className="flex min-h-screen flex-col bg-background selection:bg-primary/20">
        <header className="fixed top-0 z-50 w-full border-b bg-background/80 backdrop-blur-md">
          <div className="container mx-auto flex h-16 items-center justify-between px-4">
            <div className="flex items-center gap-2">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-lg shadow-primary/20">
                <Wallet className="h-6 w-6" />
              </div>
              <span className="font-headline text-2xl font-bold tracking-tight text-primary">myUang</span>
            </div>
            <nav className="hidden md:flex items-center gap-6">
              <a href="#features" className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors">Fitur</a>
              <a href="#security" className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors">Keamanan</a>
              <Button variant="ghost" size="sm" onClick={() => setIsLoginView(true)}>Masuk</Button>
              <Button size="sm" className="rounded-full shadow-lg shadow-primary/20" onClick={() => setIsLoginView(false)}>Daftar Gratis</Button>
            </nav>
          </div>
        </header>

        <main className="flex-1 pt-16">
          {/* Hero Section */}
          <section className="relative overflow-hidden py-20 lg:py-32">
            <div className="absolute top-0 right-0 -z-10 h-[600px] w-[600px] bg-primary/5 blur-[120px] rounded-full"></div>
            <div className="absolute bottom-0 left-0 -z-10 h-[400px] w-[400px] bg-accent/5 blur-[100px] rounded-full"></div>
            
            <div className="container mx-auto px-4">
              <div className="grid gap-16 lg:grid-cols-2 lg:items-center">
                <div className="space-y-8">
                  <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-1.5 text-sm font-medium text-primary">
                    <Sparkles className="h-4 w-4" />
                    <span>Tersedia dengan AI Financial Insights</span>
                  </div>
                  <h1 className="font-headline text-5xl font-extrabold tracking-tight sm:text-6xl xl:text-7xl">
                    Kuasai Uang Anda, <span className="text-primary italic">Kuasai Masa Depan.</span>
                  </h1>
                  <p className="max-w-[600px] text-xl text-muted-foreground leading-relaxed">
                    Aplikasi manajemen keuangan paling cerdas untuk melacak transaksi, menetapkan anggaran, dan mencapai target tabungan Anda dengan bantuan AI.
                  </p>
                  
                  <div className="flex flex-col sm:flex-row gap-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary text-primary">
                        <CheckCircle2 className="h-5 w-5" />
                      </div>
                      <span className="font-medium">100% Gratis</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary text-primary">
                        <CheckCircle2 className="h-5 w-5" />
                      </div>
                      <span className="font-medium">Saran Keuangan AI</span>
                    </div>
                  </div>
                </div>

                <div className="relative">
                  <Card className="mx-auto max-w-[450px] border-none shadow-2xl ring-1 ring-border">
                    <CardHeader className="text-center">
                      <CardTitle className="text-2xl font-bold">{isLoginView ? "Selamat Datang Kembali" : "Buat Akun Anda"}</CardTitle>
                      <CardDescription>
                        {isLoginView 
                          ? "Masuk untuk melanjutkan perjalanan finansial Anda." 
                          : "Bergabunglah hari ini dan mulai kelola uang dengan cerdas."}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <form onSubmit={handleAuth} className="space-y-4">
                        <div className="space-y-2">
                          <Label htmlFor="email">Alamat Email</Label>
                          <div className="relative group">
                            <Input 
                              id="email" 
                              type="email" 
                              placeholder="nama@email.com" 
                              value={email} 
                              onChange={(e) => setEmail(e.target.value)} 
                              required 
                              className="bg-muted/30 focus:bg-background transition-colors"
                            />
                          </div>
                        </div>
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <Label htmlFor="password">Kata Sandi</Label>
                          </div>
                          <Input 
                            id="password" 
                            type="password" 
                            value={password} 
                            onChange={(e) => setPassword(e.target.value)} 
                            required 
                            className="bg-muted/30 focus:bg-background transition-colors"
                          />
                        </div>
                        <Button type="submit" className="w-full h-12 text-base font-bold shadow-lg shadow-primary/20" disabled={authLoading}>
                          {authLoading ? (
                            <span className="flex items-center gap-2">
                              <span className="h-4 w-4 animate-spin rounded-full border-2 border-background border-t-transparent"></span>
                              Memproses...
                            </span>
                          ) : isLoginView ? (
                            <>Masuk Sekarang <LogIn className="ml-2 h-5 w-5" /></>
                          ) : (
                            <>Mulai Sekarang <UserPlus className="ml-2 h-5 w-5" /></>
                          )}
                        </Button>
                        <div className="text-center">
                          <Button variant="link" type="button" onClick={() => setIsLoginView(!isLoginView)} className="text-sm text-muted-foreground hover:text-primary underline-offset-4">
                            {isLoginView ? "Belum punya akun? Daftar gratis" : "Sudah punya akun? Masuk di sini"}
                          </Button>
                        </div>
                      </form>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </div>
          </section>

          {/* Features Section */}
          <section id="features" className="bg-muted/30 py-24">
            <div className="container mx-auto px-4">
              <div className="text-center max-w-[800px] mx-auto mb-16 space-y-4">
                <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Didesain untuk Membantu Anda Berhemat</h2>
                <p className="text-lg text-muted-foreground">Kelola arus kas Anda dengan fitur-fitur canggih yang intuitif dan mudah digunakan.</p>
              </div>
              <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
                {[
                  { icon: PieChart, title: "Visualisasi Pintar", desc: "Lihat distribusi pengeluaran Anda melalui diagram lingkaran dan grafik tren harian yang interaktif." },
                  { icon: Sparkles, title: "Insight Berbasis AI", desc: "Dapatkan saran keuangan pribadi dari AI yang menganalisis pola pengeluaran Anda secara cerdas." },
                  { icon: TrendingUp, title: "Target Tabungan", desc: "Tetapkan tujuan finansial dan pantau progres tabungan Anda hingga mencapai impian." },
                  { icon: ShieldCheck, title: "Keamanan Terjamin", desc: "Data Anda disimpan dengan aman dan hanya dapat diakses oleh Anda sendiri melalui enkripsi Firebase." },
                  { icon: Wallet, title: "Multi-Transaksi", desc: "Catat pemasukan dan pengeluaran dengan kategori lengkap untuk pelacakan yang lebih detail." },
                  { icon: CalendarIcon, title: "Filter Bulanan", desc: "Analisis performa keuangan Anda dari bulan ke bulan untuk perencanaan masa depan yang lebih baik." },
                ].map((feature, i) => (
                  <div key={i} className="group p-8 bg-background rounded-3xl border border-border/50 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
                    <div className="h-12 w-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                      <feature.icon className="h-6 w-6" />
                    </div>
                    <h3 className="text-xl font-bold mb-3">{feature.title}</h3>
                    <p className="text-muted-foreground leading-relaxed">{feature.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Image/Promo Section */}
          <section className="py-24 overflow-hidden">
            <div className="container mx-auto px-4">
              <div className="bg-primary rounded-[3rem] p-12 lg:p-24 relative overflow-hidden">
                <div className="absolute top-0 right-0 -z-0 h-full w-1/2 bg-white/5 skew-x-12 transform translate-x-1/2"></div>
                <div className="grid lg:grid-cols-2 gap-16 items-center relative z-10">
                  <div className="space-y-8 text-primary-foreground">
                    <h2 className="text-4xl lg:text-5xl font-extrabold leading-tight">Siap Untuk Bebas Finansial?</h2>
                    <p className="text-xl opacity-80 leading-relaxed">
                      Bergabunglah dengan ribuan orang lainnya yang telah berhasil mengontrol keuangan mereka bersama myUang. Mulai hari ini, gratis selamanya.
                    </p>
                    <Button size="lg" variant="secondary" className="h-14 px-10 text-lg font-bold rounded-full" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
                      Daftar Sekarang Secara Gratis
                    </Button>
                  </div>
                  <div className="relative aspect-video lg:aspect-square rounded-3xl overflow-hidden shadow-2xl rotate-3">
                    <Image 
                      src={heroImage?.imageUrl || "https://picsum.photos/seed/finance/800/800"} 
                      alt="Modern Finance" 
                      fill 
                      className="object-cover"
                      data-ai-hint={heroImage?.imageHint || "minimalist finance"}
                    />
                  </div>
                </div>
              </div>
            </div>
          </section>
        </main>

        <footer className="border-t py-12 bg-muted/20">
          <div className="container mx-auto px-4 flex flex-col md:flex-row justify-between items-center gap-8">
            <div className="flex items-center gap-2">
              <Wallet className="h-6 w-6 text-primary" />
              <span className="font-bold text-xl">myUang</span>
            </div>
            <p className="text-sm text-muted-foreground">© 2024 myUang. Dibuat dengan cinta untuk masa depan finansial Anda.</p>
            <div className="flex gap-6">
              <a href="#" className="text-sm text-muted-foreground hover:text-primary">Syarat & Ketentuan</a>
              <a href="#" className="text-sm text-muted-foreground hover:text-primary">Kebijakan Privasi</a>
            </div>
          </div>
        </footer>
      </div>
    );
  }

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
