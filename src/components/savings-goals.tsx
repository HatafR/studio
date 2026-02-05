
"use client";

import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Target, Plus, Trash2, Edit2 } from "lucide-react";
import { useAuth } from "./auth-context";
import { db } from "@/lib/firebase";
import { collection, addDoc, doc, updateDoc, deleteDoc } from "firebase/firestore";
import { useFirestore, useCollection, useMemoFirebase } from "@/firebase";
import { useToast } from "@/hooks/use-toast";

export interface SavingsGoal {
  id: string;
  userId: string;
  title: string;
  targetAmount: number;
  currentAmount: number;
  deadline?: string;
}

export function SavingsGoals() {
  const { user } = useAuth();
  const firestore = useFirestore();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);
  
  const [formData, setFormData] = useState({
    title: "",
    targetAmount: "",
    currentAmount: "0",
  });

  const goalsQuery = useMemoFirebase(() => {
    if (!user || !firestore) return null;
    return collection(firestore, "users", user.uid, "savings_goals");
  }, [user, firestore]);

  const { data: goals, isLoading } = useCollection<SavingsGoal>(goalsQuery);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const goalData = {
      userId: user.uid,
      title: formData.title,
      targetAmount: parseFloat(formData.targetAmount),
      currentAmount: parseFloat(formData.currentAmount),
    };

    try {
      if (editingGoal) {
        await updateDoc(doc(db, "users", user.uid, "savings_goals", editingGoal.id), goalData);
        toast({ title: "Target Diperbarui", description: "Target tabungan Anda telah berhasil diubah." });
      } else {
        await addDoc(collection(db, "users", user.uid, "savings_goals"), goalData);
        toast({ title: "Target Ditambahkan", description: "Target tabungan baru telah dibuat." });
      }
      setOpen(false);
      resetForm();
    } catch (error) {
      console.error(error);
    }
  };

  const resetForm = () => {
    setFormData({ title: "", targetAmount: "", currentAmount: "0" });
    setEditingGoal(null);
  };

  const handleDelete = async (goalId: string) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, "users", user.uid, "savings_goals", goalId));
      toast({ title: "Target Dihapus", description: "Target tabungan telah dihapus." });
    } catch (error) {
      console.error(error);
    }
  };

  const handleEdit = (goal: SavingsGoal) => {
    setEditingGoal(goal);
    setFormData({
      title: goal.title,
      targetAmount: goal.targetAmount.toString(),
      currentAmount: goal.currentAmount.toString(),
    });
    setOpen(true);
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(value);
  };

  return (
    <Card className="border-none bg-secondary/10 h-full">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Target className="h-5 w-5 text-primary" />
            <CardTitle className="text-lg">Target Tabungan</CardTitle>
          </div>
          <Dialog open={open} onOpenChange={(val) => { setOpen(val); if(!val) resetForm(); }}>
            <DialogTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8">
                <Plus className="h-4 w-4" />
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{editingGoal ? "Edit Target" : "Target Baru"}</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="title">Nama Target</Label>
                  <Input 
                    id="title" 
                    placeholder="Contoh: Beli Laptop Baru" 
                    value={formData.title}
                    onChange={(e) => setFormData({...formData, title: e.target.value})}
                    required 
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="target">Jumlah Target (Rp)</Label>
                  <Input 
                    id="target" 
                    type="number" 
                    placeholder="0" 
                    value={formData.targetAmount}
                    onChange={(e) => setFormData({...formData, targetAmount: e.target.value})}
                    required 
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="current">Tabungan Saat Ini (Rp)</Label>
                  <Input 
                    id="current" 
                    type="number" 
                    placeholder="0" 
                    value={formData.currentAmount}
                    onChange={(e) => setFormData({...formData, currentAmount: e.target.value})}
                    required 
                  />
                </div>
                <DialogFooter>
                  <Button type="submit">{editingGoal ? "Simpan Perubahan" : "Buat Target"}</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>
        <CardDescription>Simpan uang untuk tujuan masa depan Anda.</CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="py-4 text-center text-sm text-muted-foreground">Memuat target...</div>
        ) : goals && goals.length > 0 ? (
          <div className="space-y-6">
            {goals.map((goal) => {
              const percentage = Math.min((goal.currentAmount / goal.targetAmount) * 100, 100);
              return (
                <div key={goal.id} className="space-y-2 group">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold">{goal.title}</span>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => handleEdit(goal)}>
                        <Edit2 className="h-3 w-3" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive" onClick={() => handleDelete(goal.id)}>
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                  <div className="flex justify-between text-[10px] text-muted-foreground uppercase tracking-wider">
                    <span>{formatCurrency(goal.currentAmount)}</span>
                    <span>Target: {formatCurrency(goal.targetAmount)}</span>
                  </div>
                  <Progress value={percentage} className="h-1.5" />
                  <p className="text-right text-[10px] font-medium text-primary">{percentage.toFixed(0)}% Tercapai</p>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="py-8 text-center">
            <p className="text-xs text-muted-foreground">Belum ada target tabungan.</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
