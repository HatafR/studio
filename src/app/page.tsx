
"use client";

import React, { useState, useMemo, useEffect } from "react";
import { useAuth } from "@/components/auth-context";
import { DashboardHeader } from "@/components/dashboard-header";
import { StatsCards } from "@/components/stats-cards";
import { TransactionList, Transaction } from "@/components/transaction-list";
import { AddTransactionDialog, CATEGORIES } from "@/components/add-transaction-dialog";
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
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { 
  Wallet, 
  LogIn, 
  UserPlus, 
  Calendar as CalendarIcon, 
  Search, 
  Download, 
  Filter, 
  ArrowUpDown, 
  CheckCircle2, 
  PieChart, 
  Sparkles, 
  TrendingUp, 
  ShieldCheck,
  ArrowRight,
  MousePointer2,
  Lock,
  Zap,
  Target,
  FileText,
  FileDown
} from "lucide-react";
import Image from "next/image";
import { format, parseISO } from "date-fns";
import { id } from "date-fns/locale";
import { PlaceHolderImages } from "@/lib/placeholder-images";

export default function Home() {
  const { user, loading, login, signup } = useAuth();
  const firestore = useFirestore();
  
  const [selectedMonth, setSelectedMonth] = useState(format(new Date(), "yyyy-MM"));
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [sortBy, setSortBy] = useState("date-desc");
  const [currentYear, setCurrentYear] = useState("2025");

  useEffect(() => {
    setCurrentYear(new Date().getFullYear().toString());
  }, []);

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

  const exportToCSV = () => {
    if (!rawTransactions) return;
    const csv = [
      ["Tanggal", "Tipe", "Kategori", "Keterangan", "Jumlah"],
      ...rawTransactions.map(tx => {
        const category = CATEGORIES.find(c => c.id === tx.category)?.name || tx.category;
        return [
          tx.date, 
          tx.type === "income" ? "Pemasukan" : "Pengeluaran", 
          category, 
          tx.description, 
          tx.amount
        ];
      })
    ].map(e => e.join(",")).join("\n");
    
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `myUang-Laporan-${selectedMonth}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportToPDF = async () => {
    if (!rawTransactions) return;
    
    // Dynamic imports to reduce initial bundle size
    const { jsPDF } = await import("jspdf");
    const autoTable = (await import("jspdf-autotable")).default;

    const doc = new jsPDF();
    const [year, month] = selectedMonth.split("-");
    const monthLabel = format(new Date(parseInt(year), parseInt(month) - 1), "MMMM yyyy", { locale: id });

    // Design Colors (matching the app's theme)
    const primaryColor = [40, 116, 182]; // Deep blue

    // Header Section
    doc.setFont("helvetica", "bold");
    doc.setFontSize(24);
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.text("myUang", 14, 22);
    
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(100, 100, 100);
    doc.text("Laporan Keuangan Pribadi Cerdas", 14, 28);

    doc.setFontSize(14);
    doc.setTextColor(50, 50, 50);
    doc.text(`Periode: ${monthLabel}`, 14, 45);

    // Summary Box
    doc.setDrawColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.setFillColor(245, 248, 252);
    doc.roundedRect(14, 50, 182, 35, 3, 3, 'FD');

    doc.setFontSize(11);
    doc.setTextColor(80, 80, 80);
    doc.text("Ringkasan Arus Kas:", 20, 60);
    
    doc.setFontSize(12);
    doc.setTextColor(34, 197, 94); // Green
    doc.text(`Total Pemasukan: Rp ${stats.income.toLocaleString('id-ID')}`, 20, 70);
    
    doc.setTextColor(239, 68, 68); // Red
    doc.text(`Total Pengeluaran: Rp ${stats.expenses.toLocaleString('id-ID')}`, 20, 78);

    const balance = stats.income - stats.expenses;
    doc.setFont("helvetica", "bold");
    doc.setTextColor(0, 0, 0);
    doc.text(`Saldo Akhir: Rp ${balance.toLocaleString('id-ID')}`, 120, 70);

    // Table
    const tableData = rawTransactions.map(tx => {
      const category = CATEGORIES.find(c => c.id === tx.category)?.name || tx.category;
      return [
        format(parseISO(tx.date), "dd/MM/yyyy"),
        category,
        tx.description,
        tx.type === "income" ? "Pemasukan" : "Pengeluaran",
        `Rp ${tx.amount.toLocaleString('id-ID')}`
      ];
    });

    autoTable(doc, {
      startY: 95,
      head: [['Tanggal', 'Kategori', 'Keterangan', 'Tipe', 'Jumlah']],
      body: tableData,
      theme: 'grid',
      headStyles: { 
        fillColor: primaryColor, 
        textColor: [255, 255, 255],
        fontSize: 10,
        fontStyle: 'bold'
      },
      bodyStyles: { 
        fontSize: 9,
        cellPadding: 4
      },
      columnStyles: {
        4: { halign: 'right' }
      },
      alternateRowStyles: {
        fillColor: [250, 250, 250]
      }
    });

    // Footer
    const pageCount = (doc as any).internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setTextColor(150, 150, 150);
      doc.text(
        `Dicetak dari myUang pada ${format(new Date(), "dd/MM/yyyy HH:mm")} - Halaman ${i} dari ${pageCount}`,
        14, 
        doc.internal.pageSize.height - 10
      );
    }

    doc.save(`myUang-Laporan-${selectedMonth}.pdf`);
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

  const scrollToAuth = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (loading) return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-4">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
        <p className="text-sm font-medium animate-pulse">Menyiapkan dashboard Anda...</p>
      </div>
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
            <nav className="hidden md:flex items-center gap-8">
              <a href="#features" className="text-sm font-semibold text-muted-foreground hover:text-primary transition-colors">Fitur</a>
              <a href="#how-it-works" className="text-sm font-semibold text-muted-foreground hover:text-primary transition-colors">Cara Kerja</a>
              <div className="h-4 w-px bg-border mx-2"></div>
              <Button variant="ghost" size="sm" className="font-semibold" onClick={() => { setIsLoginView(true); scrollToAuth(); }}>Masuk</Button>
              <Button size="sm" className="rounded-full shadow-lg shadow-primary/20 font-bold px-6" onClick={() => { setIsLoginView(false); scrollToAuth(); }}>Daftar Gratis</Button>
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
                <div className="space-y-8 animate-in slide-in-from-left duration-700">
                  <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-1.5 text-sm font-bold text-primary">
                    <Sparkles className="h-4 w-4" />
                    <span>AI-Powered Financial Assistant</span>
                  </div>
                  <h1 className="font-headline text-5xl font-extrabold tracking-tight sm:text-6xl xl:text-7xl leading-[1.1]">
                    Kelola Uang Lebih <span className="text-primary italic">Cerdas</span> & Tenang.
                  </h1>
                  <p className="max-w-[550px] text-xl text-muted-foreground leading-relaxed">
                    Bukan sekadar pencatat manual. myUang menggunakan AI untuk menganalisis pola pengeluaran Anda dan memberikan saran nyata untuk masa depan finansial yang lebih baik.
                  </p>
                  
                  <div className="flex flex-wrap gap-6 pt-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary text-primary">
                        <ShieldCheck className="h-6 w-6" />
                      </div>
                      <div className="flex flex-col">
                        <span className="font-bold">Privasi Terjamin</span>
                        <span className="text-xs text-muted-foreground">Enkripsi tingkat tinggi</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary text-primary">
                        <Zap className="h-6 w-6" />
                      </div>
                      <div className="flex flex-col">
                        <span className="font-bold">Saran Instan</span>
                        <span className="text-xs text-muted-foreground">Berbasis AI real-time</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="relative animate-in zoom-in duration-700 delay-200">
                  <div className="absolute -inset-4 bg-primary/10 rounded-[3rem] blur-2xl -z-10"></div>
                  <Card className="mx-auto max-w-[450px] border-none shadow-[0_20px_50px_rgba(0,0,0,0.1)] ring-1 ring-border bg-background/95 backdrop-blur">
                    <CardHeader className="text-center space-y-2">
                      <CardTitle className="text-3xl font-extrabold tracking-tight">
                        {isLoginView ? "Selamat Datang" : "Mulai Perjalanan Anda"}
                      </CardTitle>
                      <CardDescription className="text-base">
                        {isLoginView 
                          ? "Masuk untuk melanjutkan kontrol finansial Anda." 
                          : "Buat akun gratis dalam hitungan detik."}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <form onSubmit={handleAuth} className="space-y-5">
                        <div className="space-y-2">
                          <Label htmlFor="email">Email</Label>
                          <Input 
                            id="email" 
                            type="email" 
                            placeholder="nama@email.com" 
                            value={email} 
                            onChange={(e) => setEmail(e.target.value)} 
                            required 
                            className="h-12 bg-muted/30 focus:bg-background transition-all border-none focus:ring-2 focus:ring-primary"
                          />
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
                            className="h-12 bg-muted/30 focus:bg-background transition-all border-none focus:ring-2 focus:ring-primary"
                          />
                        </div>
                        <Button type="submit" className="w-full h-14 text-lg font-extrabold shadow-xl shadow-primary/30 transition-all hover:scale-[1.02]" disabled={authLoading}>
                          {authLoading ? (
                            <span className="flex items-center gap-3">
                              <span className="h-5 w-5 animate-spin rounded-full border-2 border-background border-t-transparent"></span>
                              Sedang Memproses...
                            </span>
                          ) : isLoginView ? (
                            <>Masuk ke Akun <LogIn className="ml-2 h-5 w-5" /></>
                          ) : (
                            <>Daftar Akun Gratis <UserPlus className="ml-2 h-5 w-5" /></>
                          )}
                        </Button>
                        <div className="text-center pt-2">
                          <Button variant="link" type="button" onClick={() => setIsLoginView(!isLoginView)} className="text-sm font-semibold text-muted-foreground hover:text-primary transition-colors">
                            {isLoginView ? "Belum punya akun? Daftar Sekarang" : "Sudah punya akun? Masuk di Sini"}
                          </Button>
                        </div>
                      </form>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </div>
          </section>

          {/* How it Works Section */}
          <section id="how-it-works" className="py-24 bg-background">
            <div className="container mx-auto px-4">
              <div className="text-center max-w-[800px] mx-auto mb-20 space-y-4">
                <h2 className="text-4xl font-extrabold tracking-tight">3 Langkah Menuju Bebas Finansial</h2>
                <p className="text-lg text-muted-foreground">Cara kerja myUang sangat sederhana namun memberikan dampak yang luar biasa.</p>
              </div>
              <div className="grid gap-12 md:grid-cols-3 relative">
                <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-border to-transparent -translate-y-1/2 hidden md:block"></div>
                {[
                  { step: "01", icon: MousePointer2, title: "Catat Transaksi", desc: "Masukkan pemasukan dan pengeluaran harian Anda dengan mudah." },
                  { step: "02", icon: PieChart, title: "Visualisasi Otomatis", desc: "Sistem akan mengolah data Anda menjadi grafik yang mudah dipahami." },
                  { step: "03", icon: Sparkles, title: "Dapatkan Insight AI", desc: "AI akan memberikan rekomendasi cara menghemat uang berdasarkan data Anda." },
                ].map((item, i) => (
                  <div key={i} className="relative z-10 flex flex-col items-center text-center space-y-6">
                    <div className="h-16 w-16 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-black text-xl shadow-xl shadow-primary/20">
                      <item.icon className="h-8 w-8" />
                    </div>
                    <div className="space-y-3">
                      <h3 className="text-2xl font-bold">{item.title}</h3>
                      <p className="text-muted-foreground leading-relaxed max-w-[300px]">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Features Section */}
          <section id="features" className="bg-muted/30 py-24">
            <div className="container mx-auto px-4">
              <div className="text-center max-w-[800px] mx-auto mb-16 space-y-4">
                <h2 className="text-4xl font-extrabold tracking-tight">Fitur Utama untuk Kesuksesan Anda</h2>
                <p className="text-lg text-muted-foreground">Didesain dengan fokus pada kemudahan penggunaan dan hasil nyata.</p>
              </div>
              <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
                {[
                  { icon: TrendingUp, title: "Grafik Tren Harian", desc: "Lihat fluktuasi pengeluaran Anda setiap hari untuk mengenali pola belanja yang berlebihan." },
                  { icon: PieChart, title: "Distribusi Kategori", desc: "Pahami ke mana perginya uang Anda setiap bulan melalui diagram kategori yang interaktif." },
                  { icon: Target, title: "Target Tabungan", desc: "Tetapkan mimpi finansial Anda (mobil, rumah, liburan) dan pantau progresnya hingga tercapai." },
                  { icon: Zap, title: "Budget Tracker", desc: "Tetapkan batas anggaran bulanan. Kami akan memberi tahu Anda jika pengeluaran hampir melewati batas." },
                  { icon: Sparkles, title: "AI Voice Assistant", desc: "Dengarkan saran finansial langsung dari AI kami yang ramah melalui fitur Text-to-Speech." },
                  { icon: Lock, title: "Keamanan Firebase", desc: "Data Anda disimpan di infrastruktur Google Cloud yang aman dan terenkripsi secara otomatis." },
                ].map((feature, i) => (
                  <div key={i} className="group p-10 bg-background rounded-[2.5rem] border border-border/50 shadow-sm hover:shadow-2xl hover:-translate-y-2 transition-all duration-500">
                    <div className="h-14 w-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mb-8 group-hover:scale-110 group-hover:bg-primary group-hover:text-primary-foreground transition-all duration-500">
                      <feature.icon className="h-7 w-7" />
                    </div>
                    <h3 className="text-2xl font-extrabold mb-4">{feature.title}</h3>
                    <p className="text-muted-foreground leading-relaxed text-base">{feature.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* CTA Section */}
          <section className="py-32 overflow-hidden">
            <div className="container mx-auto px-4">
              <div className="bg-primary rounded-[4rem] p-12 lg:p-24 relative overflow-hidden shadow-2xl shadow-primary/20">
                <div className="absolute top-0 right-0 -z-0 h-full w-1/2 bg-white/5 skew-x-12 transform translate-x-1/2"></div>
                <div className="grid lg:grid-cols-2 gap-16 items-center relative z-10">
                  <div className="space-y-8 text-primary-foreground">
                    <h2 className="text-4xl lg:text-6xl font-black leading-[1.1]">Berhenti Menebak, Mulai Mengelola.</h2>
                    <p className="text-xl opacity-90 leading-relaxed max-w-[500px]">
                      Ribuan orang telah mengubah kebiasaan belanja mereka dengan myUang. Saatnya Anda mengambil kendali penuh atas masa depan Anda.
                    </p>
                    <div className="flex flex-col sm:flex-row gap-4 pt-4">
                      <Button size="lg" variant="secondary" className="h-16 px-12 text-xl font-black rounded-2xl hover:scale-105 transition-transform" onClick={scrollToAuth}>
                        Mulai Gratis Sekarang <ArrowRight className="ml-2 h-6 w-6" />
                      </Button>
                    </div>
                  </div>
                  <div className="relative aspect-video lg:aspect-square rounded-[3rem] overflow-hidden shadow-2xl rotate-2 hover:rotate-0 transition-transform duration-700">
                    <Image 
                      src={heroImage?.imageUrl || "https://picsum.photos/seed/finance/800/800"} 
                      alt="Modern Financial Dashboard" 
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

        <footer className="border-t py-16 bg-muted/30">
          <div className="container mx-auto px-4">
            <div className="grid gap-12 md:grid-cols-4 mb-16">
              <div className="col-span-2 space-y-6">
                <div className="flex items-center gap-2">
                  <div className="h-10 w-10 rounded-xl bg-primary flex items-center justify-center text-primary-foreground">
                    <Wallet className="h-6 w-6" />
                  </div>
                  <span className="font-black text-2xl tracking-tighter">myUang</span>
                </div>
                <p className="text-muted-foreground max-w-[400px] leading-relaxed">
                  Platform manajemen keuangan pintar berbasis AI yang didesain untuk membantu masyarakat Indonesia mencapai kebebasan finansial lebih cepat.
                </p>
              </div>
              <div className="space-y-6">
                <h4 className="font-bold text-lg">Tautan Cepat</h4>
                <ul className="space-y-4">
                  <li><a href="#features" className="text-muted-foreground hover:text-primary transition-colors">Fitur</a></li>
                  <li><a href="#how-it-works" className="text-muted-foreground hover:text-primary transition-colors">Cara Kerja</a></li>
                  <li><a href="#" className="text-muted-foreground hover:text-primary transition-colors">Testimoni</a></li>
                </ul>
              </div>
              <div className="space-y-6">
                <h4 className="font-bold text-lg">Bantuan</h4>
                <ul className="space-y-4">
                  <li><a href="#" className="text-muted-foreground hover:text-primary transition-colors">Syarat & Ketentuan</a></li>
                  <li><a href="#" className="text-muted-foreground hover:text-primary transition-colors">Kebijakan Privasi</a></li>
                  <li><a href="#" className="text-muted-foreground hover:text-primary transition-colors">Kontak Kami</a></li>
                </ul>
              </div>
            </div>
            <div className="pt-12 border-t flex flex-col md:flex-row justify-between items-center gap-6">
              <p className="text-sm font-semibold text-muted-foreground">© {currentYear} myUang. Dibuat dengan cinta untuk masa depan finansial Indonesia.</p>
              <div className="flex gap-8">
                <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center hover:bg-primary/20 transition-colors cursor-pointer">
                  <span className="text-xs font-bold">In</span>
                </div>
                <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center hover:bg-primary/20 transition-colors cursor-pointer">
                  <span className="text-xs font-bold">Tw</span>
                </div>
                <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center hover:bg-primary/20 transition-colors cursor-pointer">
                  <span className="text-xs font-bold">Ig</span>
                </div>
              </div>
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
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm" className="h-10 gap-2">
                    <Download className="h-4 w-4" /> Ekspor
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-[200px]">
                  <DropdownMenuItem onClick={exportToCSV} className="cursor-pointer">
                    <FileText className="mr-2 h-4 w-4" /> Format CSV (.csv)
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={exportToPDF} className="cursor-pointer">
                    <FileDown className="mr-2 h-4 w-4" /> Format PDF (.pdf)
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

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
