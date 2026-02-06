
"use client";

import React, { useState, useEffect } from "react";
import { useAuth } from "@/components/auth-context";
import { db } from "@/lib/firebase";
import { collection, addDoc, doc, updateDoc, serverTimestamp } from "firebase/firestore";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Utensils, Car, Banknote, ShoppingBag, Gamepad2, Zap, MoreHorizontal } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Transaction } from "./transaction-list";
import { useLanguage } from "./language-context";

export const CATEGORIES = [
  { id: "food", name_id: "Makanan & Minuman", name_en: "Food & Drinks", icon: Utensils, color: "hsl(var(--chart-1))", bg: "bg-orange-500/10", text: "text-orange-600" },
  { id: "transport", name_id: "Transportasi", name_en: "Transportation", icon: Car, color: "hsl(var(--chart-2))", bg: "bg-blue-500/10", text: "text-blue-600" },
  { id: "salary", name_id: "Gaji", name_en: "Salary", icon: Banknote, color: "hsl(var(--chart-3))", bg: "bg-green-500/10", text: "text-green-600" },
  { id: "shopping", name_id: "Belanja", name_en: "Shopping", icon: ShoppingBag, color: "hsl(var(--chart-4))", bg: "bg-purple-500/10", text: "text-purple-600" },
  { id: "entertainment", name_id: "Hiburan", name_en: "Entertainment", icon: Gamepad2, color: "hsl(var(--chart-5))", bg: "bg-pink-500/10", text: "text-pink-600" },
  { id: "utilities", name_id: "Tagihan", name_en: "Bills", icon: Zap, color: "hsl(200, 70%, 50%)", bg: "bg-yellow-500/10", text: "text-yellow-600" },
  { id: "other", name_id: "Lainnya", name_en: "Others", icon: MoreHorizontal, color: "hsl(0, 0%, 50%)", bg: "bg-gray-500/10", text: "text-gray-600" },
];

interface AddTransactionDialogProps {
  transaction?: Transaction | null;
  onClose?: () => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function AddTransactionDialog({ transaction, onClose, open: controlledOpen, onOpenChange: controlledOnOpenChange }: AddTransactionDialogProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const { t, language } = useLanguage();
  const [internalOpen, setInternalOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  
  const open = controlledOpen !== undefined ? controlledOpen : internalOpen;
  const setOpen = controlledOnOpenChange !== undefined ? controlledOnOpenChange : setInternalOpen;

  const [formData, setFormData] = useState({
    type: "expense",
    amount: "",
    category: "food",
    description: "",
    date: new Date().toISOString().split("T")[0],
  });

  useEffect(() => {
    if (transaction) {
      setFormData({
        type: transaction.type,
        amount: transaction.amount.toString(),
        category: transaction.category,
        description: transaction.description,
        date: transaction.date,
      });
    } else {
      setFormData({
        type: "expense",
        amount: "",
        category: "food",
        description: "",
        date: new Date().toISOString().split("T")[0],
      });
    }
  }, [transaction, open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    if (!formData.amount || parseFloat(formData.amount) <= 0) {
      toast({ title: t.invalidAmount, description: t.validAmountDesc, variant: "destructive" });
      return;
    }

    setLoading(true);
    const docData = {
      userId: user.uid,
      type: formData.type,
      amount: parseFloat(formData.amount),
      category: formData.category,
      description: formData.description || (language === 'id' ? CATEGORIES.find(c => c.id === formData.category)?.name_id : CATEGORIES.find(c => c.id === formData.category)?.name_en) || "Transaction",
      date: formData.date,
      updatedAt: serverTimestamp(),
    };

    try {
      if (transaction) {
        await updateDoc(doc(db, "users", user.uid, "transactions", transaction.id), docData);
        toast({ title: t.transactionUpdated, description: t.transactionUpdatedDesc });
      } else {
        await addDoc(collection(db, "users", user.uid, "transactions"), { ...docData, createdAt: serverTimestamp() });
        toast({ title: t.transactionAdded, description: t.transactionAddedDesc });
      }
      setOpen(false);
      onClose?.();
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(val) => { setOpen(val); if(!val) onClose?.(); }}>
      {!controlledOpen && (
        <DialogTrigger asChild>
          <Button className="rounded-full px-6 shadow-md">
            <Plus className="mr-2 h-4 w-4" /> {t.addTransaction}
          </Button>
        </DialogTrigger>
      )}
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>{transaction ? t.editTransaction : t.newTransaction}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 py-4">
          <div className="space-y-2">
            <Label>{t.type}</Label>
            <Select value={formData.type} onValueChange={(v) => setFormData({ ...formData, type: v })}>
              <SelectTrigger>
                <SelectValue placeholder={t.type} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="income">{t.income}</SelectItem>
                <SelectItem value="expense">{t.expense}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="amount">{t.amountLabel}</Label>
            <Input id="amount" type="number" placeholder="0" value={formData.amount} onChange={(e) => setFormData({ ...formData, amount: e.target.value })} required />
          </div>
          <div className="space-y-2">
            <Label>{t.category}</Label>
            <Select value={formData.category} onValueChange={(v) => setFormData({ ...formData, category: v })}>
              <SelectTrigger>
                <SelectValue placeholder={t.category} />
              </SelectTrigger>
              <SelectContent>
                {CATEGORIES.map((cat) => (
                  <SelectItem key={cat.id} value={cat.id}>
                    <div className="flex items-center gap-2">
                      <cat.icon className="h-4 w-4" />
                      {language === 'id' ? cat.name_id : cat.name_en}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="description">{t.description}</Label>
            <Input id="description" placeholder={language === 'id' ? "Contoh: Makan siang" : "Example: Lunch"} value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="date">{t.date}</Label>
            <Input id="date" type="date" value={formData.date} onChange={(e) => setFormData({ ...formData, date: e.target.value })} required />
          </div>
          <DialogFooter className="pt-4">
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? t.processing : transaction ? t.saveChanges : t.saveTransaction}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
