"use client";

import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { LogOut } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { logoutRequest } from "@/lib/api/auth";

export function LogoutButton() {
  const router = useRouter();

  const mutation = useMutation({
    mutationFn: logoutRequest,
    onSettled: () => {
      // Cookie temizlenmiş olur — login'e yönlendir
      router.replace("/login");
      router.refresh();
    },
    onSuccess: () => toast.success("Çıkış yapıldı"),
    onError: () => toast.error("Çıkış sırasında hata oluştu, oturum kapatıldı"),
  });

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={() => mutation.mutate()}
      disabled={mutation.isPending}
    >
      <LogOut className="h-4 w-4" />
      <span>Çıkış</span>
    </Button>
  );
}
