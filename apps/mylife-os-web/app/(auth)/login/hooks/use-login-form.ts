"use client";

import trpc from "@/app/trpc/client";
import {
  zodValidationSignIn,
  type ZodValidationSignIn,
} from "@/packages/schema/auth/auth.schema";
import { zodResolver } from "@hookform/resolvers/zod";
import { TRPCClientError } from "@trpc/client";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { useState } from "react";
import { useForm } from "react-hook-form";
import {
  getBrowserDeviceName,
  getOrCreateDeviceKeyPair,
  setStoredDeviceId,
  signLoginProof,
} from "@/app/utils/device-crypto";

const extractBackendErrorMessage = (
  error: unknown,
  fallbackMessage?: string
): string => {
  if (error instanceof TRPCClientError) {
    return error.message || fallbackMessage || "Request failed";
  }

  if (error instanceof Error) {
    return error.message || fallbackMessage || "Request failed";
  }

  return fallbackMessage || "Request failed";
};

export const useLoginForm = (language: "en" | "lo") => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();
  const utils = trpc.useUtils();

  const signInMutation = trpc.app.auth.signIn.useMutation();
  const form = useForm<ZodValidationSignIn>({
    resolver: zodResolver(zodValidationSignIn),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = async (values: ZodValidationSignIn) => {
    setIsSubmitting(true);
    form.clearErrors("root");

    try {
      await getOrCreateDeviceKeyPair();
      const loginProof = await signLoginProof(values.email);

      const result = await signInMutation.mutateAsync({
        email: values.email,
        password: values.password,
        deviceName: getBrowserDeviceName(),
        ...(loginProof ?? {}),
      });

      if (!result.success) {
        form.setError("root", {
          type: "server",
          message: result.message || "Sign in failed",
        });
        return;
      }

      if ("requiresOtp" in result.data && result.data.requiresOtp) {
        router.push("/login-otp");
        return;
      }

      if ("deviceId" in result.data && typeof result.data.deviceId === "string") {
        await setStoredDeviceId(result.data.deviceId);
      }

      await utils.app.auth.getSession.invalidate();

      toast.success(
        language === "lo" ? "ເຂົ້າລະບົບສຳເລັດແລ້ວ" : "Signed in successfully."
      );
      router.replace("/dashboard");
      router.refresh();
    } catch (error) {
      form.setError("root", {
        type: "server",
        message: extractBackendErrorMessage(error),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const isLoading = isSubmitting || signInMutation.isPending;

  return { form, onSubmit, isLoading };
};