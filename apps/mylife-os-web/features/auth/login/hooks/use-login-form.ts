"use client";

import trpc from "@/lib/trpc/client";
import { zodResolver } from "@hookform/resolvers/zod";
import { TRPCClientError } from "@trpc/client";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { useT } from "next-i18next/client";
import {
  getBrowserDeviceName,
  getOrCreateDeviceKeyPair,
  setStoredDeviceId,
  signLoginProof,
} from "@/lib/device/device-crypto";
import { clearPendingRememberMe, savePendingRememberMe } from "@/lib/auth/remember-me";
import { useStartSession } from "@/lib/auth/use-start-session";
import { useAppLocale } from "@/lib/i18n/use-app-locale";
import {
  getAuthSignInValidation,
  type ZodValidationSignIn,
} from "@workspace/shared/schema/auth";
import { LOGIN_NS } from "../login.constants";

const extractBackendErrorMessage = (
  error: unknown,
  fallbackMessage: string
): string => {
  if (error instanceof TRPCClientError || error instanceof Error) {
    return error.message || fallbackMessage;
  }

  return fallbackMessage;
};

export const useLoginForm = () => {
  const { t } = useT(LOGIN_NS);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();
  const utils = trpc.useUtils();
  const startSession = useStartSession();
  const locale = useAppLocale();
  // Same rules the server checks; only the messages follow the page language.
  const schema = useMemo(() => getAuthSignInValidation(locale).zodValidationSignIn, [locale]);

  const signInMutation = trpc.app.auth.signIn.useMutation();
  const form = useForm<ZodValidationSignIn>({
    resolver: zodResolver(schema),
    defaultValues: {
      email: "",
      password: "",
      rememberMe: true,
    },
  });

  const onSubmit = async (values: ZodValidationSignIn) => {
    setIsSubmitting(true);
    form.clearErrors("root");

    try {
      // Step 1: Get or create device key pair for trusted device authentication
      const deviceRecord = await getOrCreateDeviceKeyPair();

      // Step 2: Attempt to get login proof only if device key pair is available
      let loginProof;
      if (deviceRecord && deviceRecord.keyPair?.privateKey) {
        loginProof = await signLoginProof(values.email);
      }

      // Step 3: Build payload based on auth mode
      // If we have device proof, include device fields; otherwise just email/password
      const payload = loginProof
        ? {
          ...values,
          ...loginProof,
          deviceName: getBrowserDeviceName(),
        }
        : {
          ...values,
          deviceName: getBrowserDeviceName(),
        };

      const result = await signInMutation.mutateAsync(payload);

      if (!result.success) {
        form.setError("root", {
          type: "server",
          message: result.message || t("error.signInFailed"),
        });
        return;
      }

      if ("requiresOtp" in result.data && result.data.requiresOtp) {
        // The session is created after the code on /login-otp: keep the choice until then.
        savePendingRememberMe(values.rememberMe ?? true);
        router.push("/login-otp");
        return;
      }

      clearPendingRememberMe();

      if ("deviceId" in result.data && typeof result.data.deviceId === "string") {
        await setStoredDeviceId(result.data.deviceId);
      }

      await startSession();

      toast.success(t("toast.signedIn"));
      router.replace("/dashboard");
      router.refresh();
    } catch (error) {
      // "Already signed in" (BAD_REQUEST from the guest check): if this browser
      // really has a valid session, go to the dashboard instead of showing the error.
      if (error instanceof TRPCClientError && error.data?.code === "BAD_REQUEST") {
        const session = await utils.app.auth.getSession
          .fetch(undefined, { staleTime: 0 })
          .catch(() => null);
        if (session?.success) {
          await startSession();
          router.replace("/dashboard");
          return;
        }
      }

      form.setError("root", {
        type: "server",
        message: extractBackendErrorMessage(error, t("error.requestFailed")),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const isLoading = isSubmitting || signInMutation.isPending;

  return { form, onSubmit, isLoading };
};