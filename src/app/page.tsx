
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
import { BrandLogo } from "@/components/brand-logo";
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { 
  Search, 
  Download, 
  Filter, 
  ArrowUpDown, 
  Sparkles, 
  TrendingUp, 
  ShieldCheck,
  ArrowRight,
  MousePointer2,
  Lock,
  Zap,
  Target,
  FileText,
  FileDown,
  Calendar,
  Languages
} from "lucide-react";
import Image from "next/image";
import { format, parseISO } from "date-fns";
import { id, enUS } from "date-fns/locale";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { useLanguage } from "@/components/language-context";

export default function Home() {
  const { user, loading, login, signup } = useAuth();
  const { t, language, setLanguage } = useLanguage();
  const firestore = useFirestore();
  
  const [selectedMonth, setSelectedMonth] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [sortBy, setSortBy] = useState("date-desc");
  const [currentYear, setCurrentYear] = useState("");

  const dateLocale = language === 'id' ? id : enUS;

  useEffect(() => {
    const now = new Date();
    setSelectedMonth(format(now, "yyyy-MM"));
    setCurrentYear(now.getFullYear().toString());
  }, []);

  const transactionsQuery = useMemoFirebase(() => {
    if (!user || !firestore || !selectedMonth) return null;
    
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
      [language === 'id' ? "Tanggal" : "Date", language === 'id' ? "Tipe" : "Type", language === 'id' ? "Kategori" : "Category", language === 'id' ? "Keterangan" : "Description", language === 'id' ? "Jumlah" : "Amount"],
      ...rawTransactions.map(tx => {
        const category = CATEGORIES.find(c => c.id === tx.category)?.name_id || tx.category;
        return [
          tx.date, 
          tx.type === "income" ? (language === 'id' ? "Pemasukan" : "Income") : (language === 'id' ? "Pengeluaran" : "Expense"), 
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
    link.setAttribute("download", `${t.appName}-Report-${selectedMonth}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportToPDF = async () => {
    if (!rawTransactions) return;
    
    const { jsPDF } = await import("jspdf");
    const autoTable = (await import("jspdf-autotable")).default;

    const doc = new jsPDF();
    const [year, month] = selectedMonth.split("-");
    const monthLabel = format(new Date(parseInt(year), parseInt(month) - 1), "MMMM yyyy", { locale: dateLocale });

    const primaryColor = [40, 116, 182];

    doc.setFont("helvetica", "bold");
    doc.setFontSize(24);
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.text(t.appName, 14, 22);
    
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(100, 100, 100);
    doc.text(t.appTagline, 14, 28);

    doc.setFontSize(14);
    doc.setTextColor(50, 50, 50);
    doc.text(`${language === 'id' ? 'Periode' : 'Period'}: ${monthLabel}`, 14, 45);

    doc.setDrawColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.setFillColor(245, 248, 252);
    doc.roundedRect(14, 50, 182, 35, 3, 3, 'FD');

    doc.setFontSize(11);
    doc.setTextColor(80, 80, 80);
    doc.text(language === 'id' ? "Ringkasan Arus Kas:" : "Cashflow Summary:", 20, 60);
    
    doc.setFontSize(12);
    doc.setTextColor(34, 197, 94);
    doc.text(`${t.totalIncome}: Rp ${stats.income.toLocaleString('id-ID')}`, 20, 70);
    
    doc.setTextColor(239, 68, 68);
    doc.text(`${t.totalExpense}: Rp ${stats.expenses.toLocaleString('id-ID')}`, 20, 78);

    const balance = stats.income - stats.expenses;
    doc.setFont("helvetica", "bold");
    doc.setTextColor(0, 0, 0);
    doc.text(`${t.availableBalance}: Rp ${balance.toLocaleString('id-ID')}`, 120, 70);

    const tableData = rawTransactions.map(tx => {
      const category = CATEGORIES.find(c => c.id === tx.category)?.name_id || tx.category;
      return [
        format(parseISO(tx.date), "dd/MM/yyyy"),
        language === 'id' ? (CATEGORIES.find(c => c.id === tx.category)?.name_id || tx.category) : (CATEGORIES.find(c => c.id === tx.category)?.name_en || tx.category),
        tx.description,
        tx.type === "income" ? (language === 'id' ? "Pemasukan" : "Income") : (language === 'id' ? "Pengeluaran" : "Expense"),
        `Rp ${tx.amount.toLocaleString('id-ID')}`
      ];
    });

    autoTable(doc, {
      startY: 95,
      head: [[language === 'id' ? 'Tanggal' : 'Date', language === 'id' ? 'Kategori' : 'Category', language === 'id' ? 'Keterangan' : 'Description', language === 'id' ? 'Tipe' : 'Type', language === 'id' ? 'Jumlah' : 'Amount']],
      body: tableData,
      theme: 'grid',
      headStyles: { fillColor: primaryColor, textColor: [255, 255, 255] },
    });

    doc.save(`${t.appName}-Report-${selectedMonth}.pdf`);
  };

  const generateMonthOptions = () => {
    const options = [];
    const now = new Date();
    for (let i = 0; i < 12; i++) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      options.push({ value: format(d, "yyyy-MM"), label: format(d, "MMMM yyyy", { locale: dateLocale }) });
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
        <p className="text-sm font-medium animate-pulse">{t.loadingDashboard}</p>
      </div>
    </div>
  );

  if (!user) {
    const heroImage = PlaceHolderImages.find(img => img.id === "hero-finance");
    return (
      <div className="flex min-h-screen flex-col bg-background selection:bg-primary/20">
        <header className="fixed top-0 z-50 w-full border-b bg-background/80 backdrop-blur-md">
          <div className="container mx-auto flex h-16 items-center justify-between px-4">
            <BrandLogo />
            <nav className="hidden lg:flex items-center gap-6">
              <a href="#features" className="text-sm font-semibold text-muted-foreground hover:text-primary transition-colors">{language === 'id' ? 'Fitur' : 'Features'}</a>
              <a href="#how-it-works" className="text-sm font-semibold text-muted-foreground hover:text-primary transition-colors">{language === 'id' ? 'Cara Kerja' : 'How it Works'}</a>
              
              <div className="h-4 w-px bg-border mx-2"></div>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm" className="gap-2 font-bold hover:bg-primary/5 rounded-full px-4">
                    <Languages className="h-4 w-4" />
                    {language === 'id' ? 'Bahasa' : 'Language'}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="rounded-xl border-2">
                  <DropdownMenuItem onClick={() => setLanguage('id')} className={language === 'id' ? 'bg-primary/10 font-bold' : 'font-medium'}>
                    Bahasa Indonesia
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setLanguage('en')} className={language === 'en' ? 'bg-primary/10 font-bold' : 'font-medium'}>
                    English
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              <Button variant="ghost" size="sm" className="font-bold rounded-full px-6" onClick={() => { setIsLoginView(true); scrollToAuth(); }}>{t.login}</Button>
              <Button size="sm" className="rounded-full shadow-lg shadow-primary/20 font-black px-8" onClick={() => { setIsLoginView(false); scrollToAuth(); }}>{language === 'id' ? 'Daftar Gratis' : 'Sign Up Free'}</Button>
            </nav>
            <div className="lg:hidden flex items-center gap-2">
               <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm" className="gap-2 font-bold hover:bg-primary/5 rounded-full px-4">
                    <Languages className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="rounded-xl border-2">
                  <DropdownMenuItem onClick={() => setLanguage('id')} className={language === 'id' ? 'bg-primary/10 font-bold' : 'font-medium'}>
                    Bahasa Indonesia
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setLanguage('en')} className={language === 'en' ? 'bg-primary/10 font-bold' : 'font-medium'}>
                    English
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              <Button size="sm" className="rounded-full font-black px-4" onClick={scrollToAuth}>
                {t.login}
              </Button>
            </div>
          </div>
        </header>

        <main className="flex-1 pt-16">
          <section className="relative overflow-hidden py-12 lg:py-32">
            <div className="absolute top-0 right-0 -z-10 h-[300px] w-[300px] lg:h-[600px] lg:w-[600px] bg-primary/5 blur-[80px] lg:blur-[120px] rounded-full"></div>
            <div className="container mx-auto px-4">
              <div className="grid gap-12 lg:gap-16 lg:grid-cols-2 lg:items-center">
                <div className="space-y-6 lg:space-y-8 animate-in slide-in-from-left duration-700">
                  <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-1.5 text-xs lg:text-sm font-bold text-primary">
                    <Sparkles className="h-3 w-3 lg:h-4 lg:w-4" />
                    <span>AI-Powered Financial Assistant</span>
                  </div>
                  <h1 className="font-headline text-3xl lg:text-5xl font-extrabold tracking-tight sm:text-6xl xl:text-7xl leading-[1.1] text-center lg:text-left">
                    {t.heroTitle}
                  </h1>
                  <p className="max-w-[550px] text-base lg:text-xl text-muted-foreground leading-relaxed text-center lg:text-left mx-auto lg:mx-0">
                    {t.heroSubtitle}
                  </p>
                  
                  <div className="flex flex-wrap justify-center lg:justify-start gap-4 lg:gap-6 pt-2">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 lg:h-12 lg:w-12 items-center justify-center rounded-xl bg-secondary text-primary shrink-0">
                        <ShieldCheck className="h-5 w-5 lg:h-6 lg:w-6" />
                      </div>
                      <div className="flex flex-col">
                        <span className="font-bold text-sm lg:text-base">{t.privacyGuaranteed}</span>
                        <span className="text-[10px] lg:text-xs text-muted-foreground">{t.highEncryption}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 lg:h-12 lg:w-12 items-center justify-center rounded-xl bg-secondary text-primary shrink-0">
                        <Zap className="h-5 w-5 lg:h-6 lg:w-6" />
                      </div>
                      <div className="flex flex-col">
                        <span className="font-bold text-sm lg:text-base">{t.instantAdvice}</span>
                        <span className="text-[10px] lg:text-xs text-muted-foreground">{t.realtimeAI}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="relative animate-in zoom-in duration-700 delay-200">
                  <Card className="mx-auto max-w-[450px] border-none shadow-[0_20px_50px_rgba(0,0,0,0.1)] ring-1 ring-border bg-background/95 backdrop-blur">
                    <CardHeader className="text-center space-y-2 p-6">
                      <CardTitle className="text-2xl lg:text-3xl font-extrabold tracking-tight">
                        {isLoginView ? t.welcome : t.startJourney}
                      </CardTitle>
                      <CardDescription className="text-sm lg:text-base">
                        {isLoginView ? t.loginToContinue : t.createFreeAccount}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="p-6 pt-0">
                      <form onSubmit={handleAuth} className="space-y-4 lg:space-y-5">
                        <div className="space-y-2">
                          <Label htmlFor="email">{t.email}</Label>
                          <Input id="email" type="email" placeholder="name@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="password">{t.password}</Label>
                          <Input id="password" type="password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} required />
                        </div>
                        <Button type="submit" className="w-full h-12 lg:h-14 text-base lg:text-lg font-extrabold shadow-lg shadow-primary/20" disabled={authLoading}>
                          {authLoading ? t.processing : isLoginView ? t.login : t.signup}
                        </Button>
                        <div className="text-center pt-2">
                          <Button variant="link" type="button" className="text-sm" onClick={() => setIsLoginView(!isLoginView)}>
                            {isLoginView ? t.noAccount : t.haveAccount}
                          </Button>
                        </div>
                      </form>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </div>
          </section>

          <section id="how-it-works" className="py-16 lg:py-24 bg-background">
            <div className="container mx-auto px-4">
              <div className="text-center max-w-[800px] mx-auto mb-12 lg:mb-20 space-y-4">
                <h2 className="text-3xl lg:text-4xl font-extrabold tracking-tight">{t.howItWorks}</h2>
                <p className="text-base lg:text-lg text-muted-foreground">{t.howItWorksSubtitle}</p>
              </div>
              <div className="grid gap-12 md:grid-cols-3">
                {[
                  { icon: MousePointer2, title: t.step1Title, desc: t.step1Desc },
                  { icon: TrendingUp, title: t.step2Title, desc: t.step2Desc },
                  { icon: Sparkles, title: t.step3Title, desc: t.step3Desc },
                ].map((item, i) => (
                  <div key={i} className="flex flex-col items-center text-center space-y-4 lg:space-y-6">
                    <div className="h-12 w-12 lg:h-16 lg:w-16 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-xl">
                      <item.icon className="h-6 w-6 lg:h-8 lg:w-8" />
                    </div>
                    <h3 className="text-xl lg:text-2xl font-bold">{item.title}</h3>
                    <p className="text-sm lg:text-base text-muted-foreground">{item.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section id="features" className="py-16 lg:py-24 bg-muted/30 overflow-hidden">
            <div className="container mx-auto px-4">
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                 {[
                  { icon: TrendingUp, title: language === 'id' ? 'Grafik Tren' : 'Trend Charts', desc: t.dailyFluctuation },
                  { icon: Target, title: t.savingsGoals, desc: t.saveConsistently },
                  { icon: Zap, title: t.monthlyBudget, desc: t.budgetAlert },
                  { icon: Sparkles, title: t.aiSmartAdvisor, desc: t.realtimeAI },
                  { icon: Lock, title: t.privacyGuaranteed, desc: t.highEncryption },
                  { icon: BrandLogo, title: t.financialSummary, desc: t.monthlyAnalysis },
                ].map((item, i) => (
                  <Card key={i} className="border-none shadow-sm hover:shadow-md transition-shadow">
                    <CardHeader className="p-6">
                      <div className="h-10 w-10 lg:h-12 lg:w-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center mb-4">
                        <item.icon className="h-5 w-5 lg:h-6 lg:w-6" />
                      </div>
                      <CardTitle className="text-lg lg:text-xl font-bold">{item.title}</CardTitle>
                      <CardDescription className="text-sm">{item.desc}</CardDescription>
                    </CardHeader>
                  </Card>
                ))}
              </div>
            </div>
          </section>

          <section className="py-16 lg:py-32 overflow-hidden">
            <div className="container mx-auto px-4">
              <div className="bg-primary rounded-[2rem] lg:rounded-[4rem] p-8 lg:p-24 text-primary-foreground relative overflow-hidden">
                <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
                  <div className="space-y-6 lg:space-y-8 text-center lg:text-left">
                    <h2 className="text-3xl lg:text-6xl font-black leading-[1.1]">{t.ctaTitle}</h2>
                    <p className="text-lg lg:text-xl opacity-90">{t.ctaDesc}</p>
                    <Button size="lg" variant="secondary" className="h-14 lg:h-16 px-8 lg:px-12 text-lg lg:text-xl font-black rounded-xl lg:rounded-2xl shadow-xl w-full lg:w-auto" onClick={scrollToAuth}>
                      {t.ctaButton} <ArrowRight className="ml-2 h-5 w-5 lg:h-6 lg:w-6" />
                    </Button>
                  </div>
                  <div className="relative aspect-square rounded-[1.5rem] lg:rounded-[3rem] overflow-hidden shadow-2xl hidden lg:block">
                    <Image src={heroImage?.imageUrl || ""} alt="Dashboard" fill className="object-cover" />
                  </div>
                </div>
              </div>
            </div>
          </section>
        </main>

        <footer className="border-t py-12 lg:py-16 bg-muted/30">
          <div className="container mx-auto px-4 text-center lg:text-left">
            <div className="grid gap-8 lg:grid-cols-4">
              <div className="col-span-1 lg:col-span-2 space-y-4 lg:space-y-6">
                <BrandLogo textSize="text-2xl lg:text-3xl" className="justify-center lg:justify-start" />
                <p className="text-sm lg:text-base text-muted-foreground max-w-[400px] mx-auto lg:mx-0">{t.footerDesc}</p>
              </div>
            </div>
            <div className="pt-8 lg:pt-12 border-t mt-8 lg:mt-12">
              <p className="text-xs lg:text-sm font-semibold text-muted-foreground">© {currentYear || "2025"} {t.appName}.</p>
            </div>
          </div>
        </footer>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20">
      <DashboardHeader />
      <main className="container mx-auto px-4 py-6 lg:py-8 max-w-6xl">
        <div className="flex flex-col gap-6 md:gap-10">
          {/* Header Stats & Title */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="text-center lg:text-left">
              <h1 className="text-2xl lg:text-3xl font-black tracking-tight">{t.financialSummary}</h1>
              <p className="text-sm text-muted-foreground mt-1">{t.monthlyAnalysis}</p>
            </div>
            <div className="flex flex-col sm:flex-row items-center gap-3 w-full lg:w-auto">
              <div className="flex items-center gap-3 w-full sm:w-auto justify-center">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" size="sm" className="h-10 lg:h-11 rounded-xl gap-2 font-bold px-4 border-2 w-full sm:w-auto">
                      <Download className="h-4 w-4" /> {t.export}
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="rounded-xl border-2">
                    <DropdownMenuItem onClick={exportToCSV} className="font-bold"><FileText className="mr-2 h-4 w-4" /> CSV</DropdownMenuItem>
                    <DropdownMenuItem onClick={exportToPDF} className="font-bold"><FileDown className="mr-2 h-4 w-4" /> PDF</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>

                <div className="flex items-center gap-2 bg-card px-3 lg:px-4 py-2 lg:py-2.5 rounded-xl border-2 shadow-sm w-full sm:w-auto justify-center">
                  <Calendar className="h-4 w-4 text-primary shrink-0" />
                  <Select key={`month-${language}`} value={selectedMonth} onValueChange={setSelectedMonth}>
                    <SelectTrigger className="w-full sm:w-[140px] lg:w-[160px] bg-transparent border-none shadow-none focus:ring-0 h-auto p-0 font-black text-sm">
                      <SelectValue placeholder={t.chooseMonth} />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl border-2">
                      {generateMonthOptions().map((opt) => (
                        <SelectItem key={opt.value} value={opt.value} className="font-bold">{opt.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
          </div>

          <StatsCards income={stats.income} expenses={stats.expenses} />

          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <SpendingTrendChart transactions={rawTransactions || []} selectedMonth={selectedMonth} />
            </div>
            <div className="lg:col-span-1">
              <ExpenseChart transactions={rawTransactions || []} />
            </div>
          </div>

          <div className="grid gap-6 lg:gap-8 md:grid-cols-3">
            <BudgetTracker currentExpenses={stats.expenses} />
            <SavingsGoals />
            <AIInsights transactions={rawTransactions || []} />
          </div>

          <div className="space-y-6 pt-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="text-center lg:text-left">
                <h2 className="text-xl lg:text-2xl font-black">{t.transactionHistory}</h2>
                <p className="text-xs lg:text-sm text-muted-foreground">{t.manageCashflow}</p>
              </div>
              
              <div className="flex flex-col sm:flex-row items-center gap-3 w-full lg:w-auto">
                <div className="relative group w-full lg:w-auto">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors" />
                  <Input 
                    placeholder={t.searchPlaceholder} 
                    className="pl-9 w-full lg:w-[220px] rounded-xl border-2 h-10" 
                    value={searchQuery} 
                    onChange={(e) => setSearchQuery(e.target.value)} 
                  />
                </div>

                <div className="flex items-center gap-2 w-full lg:w-auto">
                  <Select key={`type-${language}`} value={filterType} onValueChange={setFilterType}>
                    <SelectTrigger className="flex-1 lg:w-[130px] rounded-xl border-2 h-10 font-bold text-xs">
                      <Filter className="h-3 w-3 mr-2 text-primary shrink-0" />
                      <SelectValue placeholder={t.type} />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl border-2">
                      <SelectItem value="all" className="font-bold">{t.all}</SelectItem>
                      <SelectItem value="income" className="font-bold text-green-600">{t.income}</SelectItem>
                      <SelectItem value="expense" className="font-bold text-destructive">{t.expense}</SelectItem>
                    </SelectContent>
                  </Select>

                  <Select key={`sort-${language}`} value={sortBy} onValueChange={setSortBy}>
                    <SelectTrigger className="flex-1 lg:w-[150px] rounded-xl border-2 h-10 font-bold text-xs">
                      <ArrowUpDown className="h-3 w-3 mr-2 text-primary shrink-0" />
                      <SelectValue placeholder={t.sortBy} />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl border-2">
                      <SelectItem value="date-desc" className="font-bold">{t.newest}</SelectItem>
                      <SelectItem value="date-asc" className="font-bold">{t.oldest}</SelectItem>
                      <SelectItem value="amount-desc" className="font-bold">{t.largest}</SelectItem>
                      <SelectItem value="amount-asc" className="font-bold">{t.smallest}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <AddTransactionDialog />
              </div>
            </div>
            
            <div className="rounded-2xl lg:rounded-[2rem] bg-card border-2 shadow-sm p-4 lg:p-6 overflow-hidden">
              {isTransactionsLoading ? (
                <div className="flex flex-col items-center justify-center py-16 lg:py-24 gap-4">
                  <div className="h-10 w-10 md:h-12 md:w-12 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
                  <p className="text-xs md:text-sm font-bold animate-pulse text-muted-foreground">Synchronizing data...</p>
                </div>
              ) : <TransactionList transactions={filteredAndSortedTransactions} />}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
