"use client";

import React, { useEffect, useState } from "react";
import { useAuth } from "@/components/auth-context";
import { DashboardHeader } from "@/components/dashboard-header";
import { StatsCards } from "@/components/stats-cards";
import { TransactionList, Transaction } from "@/components/transaction-list";
import { AddTransactionDialog } from "@/components/add-transaction-dialog";
import { ExpenseChart } from "@/components/expense-chart";
import { AIInsights } from "@/components/ai-insights";
import { db } from "@/lib/firebase";
import { collection, query, onSnapshot, orderBy } from "firebase/firestore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Wallet, LogIn, CheckCircle2, UserPlus } from "lucide-react";
import Image from "next/image";

export default function Home() {
  const { user, loading, login, signup } = useAuth();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [stats, setStats] = useState({ income: 0, expenses: 0 });
  const [isLoginView, setIsLoginView] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  useEffect(() => {
    if (!user) {
      setTransactions([]);
      setStats({ income: 0, expenses: 0 });
      return;
    }

    const q = query(
      collection(db, "users", user.uid, "transactions"),
      orderBy("date", "desc")
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const txs: Transaction[] = [];
      let totalIncome = 0;
      let totalExpenses = 0;

      snapshot.forEach((doc) => {
        const data = doc.data();
        const tx = { id: doc.id, ...data } as Transaction;
        txs.push(tx);

        if (tx.type === "income") {
          totalIncome += tx.amount;
        } else {
          totalExpenses += tx.amount;
        }
      });

      setTransactions(txs);
      setStats({ income: totalIncome, expenses: totalExpenses });
    }, (error) => {
      console.error("Error fetching transactions:", error);
    });

    return () => unsubscribe();
  }, [user]);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    try {
      if (isLoginView) {
        await login(email, password);
      } else {
        await signup(email, password);
      }
    } catch (err) {
      // Error handled in context with toast
    } finally {
      setAuthLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-screen flex-col bg-background">
        <header className="container mx-auto flex h-16 items-center justify-between px-4">
          <div className="flex items-center gap-2">
            <Wallet className="h-6 w-6 text-primary" />
            <span className="font-headline text-xl font-bold text-primary">myUang</span>
          </div>
        </header>

        <main className="flex-1">
          <section className="container mx-auto grid gap-12 px-4 py-16 md:grid-cols-2 md:py-24 items-center">
            <div className="space-y-6">
              <h1 className="font-headline text-5xl font-extrabold tracking-tight lg:text-6xl text-primary">
                Smart Money Management <br />
                <span className="text-foreground">Made Simple.</span>
              </h1>
              <p className="text-xl text-muted-foreground">
                Track your spending, monitor your income, and achieve your financial goals with our clean and minimalist dashboard.
              </p>
              
              <Card className="border-none bg-secondary/20 shadow-none">
                <CardHeader>
                  <CardTitle>{isLoginView ? "Sign In" : "Create Account"}</CardTitle>
                  <CardDescription>
                    {isLoginView ? "Access your financial dashboard" : "Start managing your finances today"}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleAuth} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="email">Email</Label>
                      <Input 
                        id="email" 
                        type="email" 
                        placeholder="name@example.com" 
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required 
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="password">Password</Label>
                      <Input 
                        id="password" 
                        type="password" 
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required 
                      />
                    </div>
                    <Button type="submit" className="w-full" disabled={authLoading}>
                      {authLoading ? (
                        <span className="animate-pulse">Processing...</span>
                      ) : isLoginView ? (
                        <>Log In <LogIn className="ml-2 h-4 w-4" /></>
                      ) : (
                        <>Create Account <UserPlus className="ml-2 h-4 w-4" /></>
                      )}
                    </Button>
                    <div className="text-center">
                      <Button 
                        variant="link" 
                        type="button" 
                        onClick={() => setIsLoginView(!isLoginView)}
                        className="text-sm"
                      >
                        {isLoginView ? "Don't have an account? Sign up" : "Already have an account? Sign in"}
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </Card>

              <ul className="space-y-3">
                <li className="flex items-center gap-2 text-muted-foreground">
                  <CheckCircle2 className="h-5 w-5 text-green-500" /> Real-time updates
                </li>
                <li className="flex items-center gap-2 text-muted-foreground">
                  <CheckCircle2 className="h-5 w-5 text-green-500" /> Secure Email Authentication
                </li>
                <li className="flex items-center gap-2 text-muted-foreground">
                  <CheckCircle2 className="h-5 w-5 text-green-500" /> Secure Cloud Storage
                </li>
              </ul>
            </div>
            <div className="relative aspect-square overflow-hidden rounded-3xl bg-secondary shadow-2xl">
              <Image 
                src="https://picsum.photos/seed/finance1/1200/800" 
                alt="myUang Dashboard Preview" 
                fill 
                className="object-cover"
                data-ai-hint="minimalist finance"
              />
            </div>
          </section>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <DashboardHeader />
      
      <main className="container mx-auto px-4 py-8 max-w-5xl">
        <div className="flex flex-col gap-10">
          <section className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-muted-foreground">Ringkasan Keuangan</h2>
            </div>
            
            <div className="grid gap-8">
              <div className="grid gap-8 md:grid-cols-2">
                <ExpenseChart transactions={transactions} />
                <AIInsights transactions={transactions} />
              </div>
              
              <div className="w-full">
                <StatsCards income={stats.income} expenses={stats.expenses} />
              </div>
            </div>
          </section>

          <section>
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-xl font-bold text-muted-foreground">Transaksi Terakhir</h2>
              <AddTransactionDialog />
            </div>
            <div className="rounded-2xl bg-secondary/10 p-2 sm:p-4">
              <TransactionList transactions={transactions} />
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
