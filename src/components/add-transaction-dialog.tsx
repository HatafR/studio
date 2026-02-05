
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

export const CATEGORIES = [
  { id: "food", name: "Makanan & Minuman", icon: Utensils },
  { id: "transport", name: "Transportasi", icon: Car },
  { id: "salary", name: "Gaji", icon: Banknote },
  { id: "shopping", name: "Belanja", icon: ShoppingBag },
  { id: "entertainment", name: "Hiburan", icon: Gamepad2 },
  { id: "utilities", name: "Tagihan", icon: Zap },
  { id: "other", name: "Lainnya", icon: MoreHorizontal },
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
      toast({ title: "Jumlah Tidak Valid", description: "Harap masukkan jumlah yang benar.", variant: "destructive" });
      return;
    }

    setLoading(true);
    const docData = {
      userId: user.uid,
      type: formData.type,
      amount: parseFloat(formData.amount),
      category: formData.category,
      description: formData.description || CATEGORIES.find(c => c.id === formData.category)?.name || "Transaksi",
      date: formData.date,
      updatedAt: serverTimestamp(),
    };

    try {
      if (transaction) {
        await updateDoc(doc(db, "users", user.uid, "transactions", transaction.id), docData);
        toast({ title: "Transaksi Diperbarui", description: "Perubahan telah disimpan." });
      } else {
        await addDoc(collection(db, "users", user.uid, "transactions"), { ...docData, createdAt: serverTimestamp() });
        toast({ title: "Transaksi Ditambahkan", description: "Transaksi baru berhasil disimpan." });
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
            <Plus className="mr-2 h-4 w-4" /> Tambah Transaksi
          </Button>
        </DialogTrigger>
      )}
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>{transaction ? "Edit Transaksi" : "Transaksi Baru"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 py-4">
          <div className="space-y-2">
            <Label>Tipe</Label>
            <Select value={formData.type} onValueChange={(v) => setFormData({ ...formData, type: v })}>
              <SelectTrigger>
                <SelectValue placeholder="Pilih tipe" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="income">Pemasukan</SelectItem>
                <SelectItem value="expense">Pengeluaran</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="amount">Jumlah (Rp)</Label>
            <Input id="amount" type="number" placeholder="0" value={formData.amount} onChange={(e) => setFormData({ ...formData, amount: e.target.value })} required />
          </div>
          <div className="space-y-2">
            <Label>Kategori</Label>
            <Select value={formData.category} onValueChange={(v) => setFormData({ ...formData, category: v })}>
              <SelectTrigger>
                <SelectValue placeholder="Pilih kategori" />
              </SelectTrigger>
              <SelectContent>
                {CATEGORIES.map((cat) => (
                  <SelectItem key={cat.id} value={cat.id}>
                    <div className="flex items-center gap-2">
                      <cat.icon className="h-4 w-4" />
                      {cat.name}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="description">Keterangan</Label>
            <Input id="description" placeholder="Contoh: Makan siang" value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="date">Tanggal</Label>
            <Input id="date" type="date" value={formData.date} onChange={(e) => setFormData({ ...formData, date: e.target.value })} required />
          </div>
          <DialogFooter className="pt-4">
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Memproses..." : transaction ? "Simpan Perubahan" : "Simpan Transaksi"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
