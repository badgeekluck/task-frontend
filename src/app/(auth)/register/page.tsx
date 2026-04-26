"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { registerRequest, type RegisterResult } from "@/lib/api/auth";
import { applyApiErrorsToForm } from "@/lib/form-utils";

const schema = z
  .object({
    name: z.string().min(2, "Ad en az 2 karakter olmalı"),
    email: z.string().email("Geçerli bir e-posta adresi girin"),
    password: z.string().min(8, "Parola en az 8 karakter olmalı"),
    password_confirmation: z.string(),
  })
  .refine((d) => d.password === d.password_confirmation, {
    path: ["password_confirmation"],
    message: "Parolalar eşleşmiyor",
  });

type FormValues = z.infer<typeof schema>;
const FIELDS: Array<keyof FormValues> = [
  "name",
  "email",
  "password",
  "password_confirmation",
];

export default function RegisterPage() {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      password_confirmation: "",
    },
  });

  const mutation = useMutation<RegisterResult, unknown, FormValues>({
    mutationFn: registerRequest,
    onSuccess: (data) => {
      if (data.autoLogin) {
        toast.success("Kayıt başarılı, giriş yapıldı");
        router.replace("/tasks");
        router.refresh();
      } else {
        toast.success("Kayıt başarılı, lütfen giriş yapın");
        router.replace("/login");
      }
    },
    onError: (err) => {
      const summary = applyApiErrorsToForm(err, form.setError, FIELDS);
      setServerError(summary || null);
      if (summary) toast.error(summary);
    },
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Kayıt Ol</CardTitle>
        <CardDescription>Yeni bir hesap oluşturun.</CardDescription>
      </CardHeader>
      <form
        onSubmit={form.handleSubmit((values) => {
          setServerError(null);
          mutation.mutate(values);
        })}
      >
        <CardContent className="space-y-4">
          {serverError ? (
            <div className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {serverError}
            </div>
          ) : null}

          <div className="space-y-2">
            <Label htmlFor="name">Ad</Label>
            <Input
              id="name"
              autoComplete="name"
              {...form.register("name")}
              aria-invalid={Boolean(form.formState.errors.name)}
            />
            {form.formState.errors.name ? (
              <p className="text-xs text-destructive">
                {form.formState.errors.name.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">E-posta</Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              {...form.register("email")}
              aria-invalid={Boolean(form.formState.errors.email)}
            />
            {form.formState.errors.email ? (
              <p className="text-xs text-destructive">
                {form.formState.errors.email.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Parola</Label>
            <Input
              id="password"
              type="password"
              autoComplete="new-password"
              {...form.register("password")}
              aria-invalid={Boolean(form.formState.errors.password)}
            />
            {form.formState.errors.password ? (
              <p className="text-xs text-destructive">
                {form.formState.errors.password.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="password_confirmation">Parola (Tekrar)</Label>
            <Input
              id="password_confirmation"
              type="password"
              autoComplete="new-password"
              {...form.register("password_confirmation")}
              aria-invalid={Boolean(form.formState.errors.password_confirmation)}
            />
            {form.formState.errors.password_confirmation ? (
              <p className="text-xs text-destructive">
                {form.formState.errors.password_confirmation.message}
              </p>
            ) : null}
          </div>
        </CardContent>
        <CardFooter className="flex flex-col gap-3">
          <Button type="submit" className="w-full" disabled={mutation.isPending}>
            {mutation.isPending ? "Kayıt yapılıyor..." : "Kayıt Ol"}
          </Button>
          <p className="text-center text-sm text-muted-foreground">
            Zaten hesabınız var mı?{" "}
            <Link href="/login" className="font-medium text-primary hover:underline">
              Giriş yapın
            </Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  );
}
