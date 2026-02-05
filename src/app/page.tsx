
"use client";

import React, { useEffect, useState } from "react";
import { useAuth } from "@/components/auth-context";
import { DashboardHeader } from "@/components/dashboard-header";
import { StatsCards } from "@/components/stats-cards";
import { TransactionList, Transaction } from "@/components/transaction-list";
import { AddTransactionDialog } from "@/components/add-transaction-dialog";
import { db } from "@/lib/firebase";
import { collection, query, where, onSnapshot, orderBy } from "firebase/firestore";
import { Button } from "@/components/ui/button";
import { Wallet, LogIn, ChevronRight, CheckCircle2 } from "lucide-react";
import Image from "next/image";

export default function Home() {
  const { user, loading, login } = useAuth();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [stats, setStats] = useState({ income: 0, expenses: 0 });

  useEffect(() => {
    if (!user) {
      setTransactions([]);
      return;
    }

    const q = query(
      collection(db, "transactions"),
      where("userId", "==", user.uid),
      orderBy("date", "desc"),
      orderBy("createdAt", "desc")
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
    });

    return () => unsubscribe();
  }, [user]);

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
          <Button variant="outline" onClick={login} className="rounded-full">
            <LogIn className="mr-2 h-4 w-4" /> Sign In
          </Button>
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
              <div className="flex flex-wrap gap-4">
                <Button size="lg" onClick={login} className="rounded-full px-8 h-12 text-lg">
                  Get Started for Free <ChevronRight className="ml-2 h-5 w-5" />
                </Button>
              </div>
              <ul className="space-y-3">
                <li className="flex items-center gap-2 text-muted-foreground">
                  <CheckCircle2 className="h-5 w-5 text-green-500" /> Real-time updates
                </li>
                <li className="flex items-center gap-2 text-muted-foreground">
                  <CheckCircle2 className="h-5 w-5 text-green-500" /> Google Authentication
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
        <div className="flex flex-col gap-8">
          <section>
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-xl font-bold text-muted-foreground">Overview</h2>
            </div>
            <StatsCards income={stats.income} expenses={stats.expenses} />
          </section>

          <section>
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-xl font-bold text-muted-foreground">Recent Transactions</h2>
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
