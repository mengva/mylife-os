"use client"

import { useEffect, useEffectEvent } from "react"
import { useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Check, X } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@workspace/ui/components/dialog"
import { Input } from "@workspace/ui/components/input"
import { NativeSelect, NativeSelectOptGroup, NativeSelectOption } from "@workspace/ui/components/native-select"
import { Textarea } from "@workspace/ui/components/textarea"
import {
  ACCOUNT_CHANNEL_NAME_MAX_LENGTH,
  ACCOUNT_TYPES,
  accountTypeHasChannel,
  accountTypeNeedsChannel,
  BANK_CHANNEL_CODES,
  CURRENCY_CODES,
  getFinanceAccountsValidation,
  isOfferedCurrency,
  OTHER_CHANNEL_CODE,
  WALLET_CHANNEL_CODES,
  type ZodValidationCreateAccount,
} from "@workspace/shared/schema/finance"
import { FormField } from "@/components/finance/form-field"
import { moneyInputProps } from "@/lib/finance/money-input"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { COMMON_NS, CURRENCY_NS, NS } from "../accounts.constants"
import type { FinanceAccount } from "../accounts.types"
import { useDefaultCurrency } from "../hooks/use-default-currency"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  account: FinanceAccount | null
  onSave: (values: ZodValidationCreateAccount) => Promise<unknown>
}

const emptyValues = (currencyCode: string): ZodValidationCreateAccount => ({
  name: "",
  type: "CASH",
  currencyCode,
  channelCode: "",
  channelName: "",
  accountNumber: "",
  openingBalance: 0,
  note: "",
  isDefault: false,
})

export function AccountFormDialog({ open, onOpenChange, account, onSave }: Props) {
  const { t } = useT(NS)
  const { t: tc } = useT(COMMON_NS)
  const { t: tCurrency } = useT(CURRENCY_NS)
  const locale = useAppLocale()
  const defaultCurrency = useDefaultCurrency()

  const schemas = getFinanceAccountsValidation(locale)
  const form = useForm<ZodValidationCreateAccount>({
    resolver: zodResolver(account ? schemas.zodValidationEditAccountForm : schemas.zodValidationCreateAccount),
    defaultValues: emptyValues(defaultCurrency),
  })
  const { register, handleSubmit, reset, resetField, setValue, control, formState } = form
  const errors = formState.errors
  const type = useWatch({ control, name: "type" })
  const channelCode = useWatch({ control, name: "channelCode" })
  const currencyCode = useWatch({ control, name: "currencyCode" })
  const channelRequired = accountTypeNeedsChannel(type)

  // A hidden field is emptied, so a value the user no longer sees is not saved and cannot block the form.
  const clearChannelName = () => setValue("channelName", "")
  const clearChannel = () => {
    setValue("channelCode", "")
    setValue("accountNumber", "")
    clearChannelName()
  }

  // An account saved with a code outside the list keeps it.
  const isListed = !account || isOfferedCurrency(account.currencyCode)

  const fillForm = useEffectEvent(() => {
    reset(
      account
        ? {
            name: account.name,
            type: account.type,
            currencyCode: account.currencyCode,
            channelCode: account.channelCode ?? "",
            channelName: account.channelName ?? "",
            accountNumber: account.accountNumber ?? "",
            openingBalance: account.openingBalance,
            note: account.note ?? "",
            isDefault: account.isDefault,
          }
        : emptyValues(defaultCurrency)
    )
  })
  useEffect(() => {
    if (open) fillForm()
  }, [open, account])

  // The preferences arrived after the dialog opened: change only the currency, and only if untouched.
  const applyDefaultCurrency = useEffectEvent(() => {
    if (open && !account && !formState.dirtyFields.currencyCode) {
      resetField("currencyCode", { defaultValue: defaultCurrency })
    }
  })
  useEffect(() => {
    applyDefaultCurrency()
  }, [defaultCurrency])

  const submit = handleSubmit(async (values) => {
    try {
      await onSave(values)
      onOpenChange(false)
    } catch {
      // The error toast is already shown; keep the dialog open so the user can fix it.
    }
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{account ? t("form.editTitle") : t("form.newTitle")}</DialogTitle>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-4" noValidate>
          <FormField id="acc-name" required label={t("form.name")} error={errors.name?.message}>
            <Input id="acc-name" placeholder={t("form.namePlaceholder")} aria-invalid={!!errors.name} {...register("name")} />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="acc-type" required label={tc("fields.type")} error={errors.type?.message}>
              <NativeSelect
                id="acc-type"
                className="w-full"
                {...register("type", {
                  onChange: (e) => {
                    if (!accountTypeHasChannel(e.target.value)) clearChannel()
                  },
                })}
              >
                {ACCOUNT_TYPES.map((type) => (
                  <NativeSelectOption key={type} value={type}>
                    {tc(`accountType.${type}`)}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </FormField>
            <FormField id="acc-currency" required label={t("form.currency")} error={errors.currencyCode?.message}>
              <NativeSelect id="acc-currency" className="w-full" aria-invalid={!!errors.currencyCode} {...register("currencyCode")}>
                {!isListed && <NativeSelectOption value={account.currencyCode}>{account.currencyCode}</NativeSelectOption>}
                {CURRENCY_CODES.map((code) => (
                  <NativeSelectOption key={code} value={code}>
                    {tCurrency(`currency.${code}`)}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </FormField>
          </div>

          {accountTypeHasChannel(type) && (
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField id="acc-channel" required={channelRequired} label={t("form.channel")} error={errors.channelCode?.message}>
                <NativeSelect
                  id="acc-channel"
                  className="w-full"
                  aria-invalid={!!errors.channelCode}
                  {...register("channelCode", {
                    onChange: (e) => {
                      if (e.target.value !== OTHER_CHANNEL_CODE) clearChannelName()
                    },
                  })}
                >
                  <NativeSelectOption value="">{channelRequired ? t("form.channelChoose") : t("form.channelNone")}</NativeSelectOption>
                  <NativeSelectOptGroup label={t("form.channelBanks")}>
                    {BANK_CHANNEL_CODES.map((code) => (
                      <NativeSelectOption key={code} value={code}>
                        {tc(`accountChannel.${code}`)}
                      </NativeSelectOption>
                    ))}
                  </NativeSelectOptGroup>
                  <NativeSelectOptGroup label={t("form.channelWallets")}>
                    {WALLET_CHANNEL_CODES.map((code) => (
                      <NativeSelectOption key={code} value={code}>
                        {tc(`accountChannel.${code}`)}
                      </NativeSelectOption>
                    ))}
                  </NativeSelectOptGroup>
                  <NativeSelectOption value={OTHER_CHANNEL_CODE}>{tc(`accountChannel.${OTHER_CHANNEL_CODE}`)}</NativeSelectOption>
                </NativeSelect>
              </FormField>
              <FormField
                id="acc-number"
                label={t("form.accountNumber")}
                hint={t("form.accountNumberHint")}
                error={errors.accountNumber?.message}
              >
                <Input
                  id="acc-number"
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder={t("form.accountNumberPlaceholder")}
                  aria-invalid={!!errors.accountNumber}
                  {...register("accountNumber")}
                />
              </FormField>
              {channelCode === OTHER_CHANNEL_CODE && (
                <div className="sm:col-span-2">
                  <FormField id="acc-channel-name" required label={t("form.channelName")} error={errors.channelName?.message}>
                    <Input
                      id="acc-channel-name"
                      maxLength={ACCOUNT_CHANNEL_NAME_MAX_LENGTH}
                      aria-invalid={!!errors.channelName}
                      {...register("channelName")}
                    />
                  </FormField>
                </div>
              )}
            </div>
          )}

          <FormField
            id="acc-opening"
            required
            label={t("form.openingBalance")}
            hint={t("form.openingBalanceHint")}
            error={errors.openingBalance?.message}
          >
            <Input
              id="acc-opening"
              {...moneyInputProps(currencyCode)}
              aria-invalid={!!errors.openingBalance}
              {...register("openingBalance", { valueAsNumber: true })}
            />
          </FormField>

          <FormField id="acc-note" label={tc("fields.note")} error={errors.note?.message}>
            <Textarea id="acc-note" rows={2} placeholder={tc("fields.notePlaceholder")} {...register("note")} />
          </FormField>

          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="size-4 accent-primary" {...register("isDefault")} />
            {t("form.isDefault")}
          </label>

          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={formState.isSubmitting}>
              <X className="size-4" />
              {tc("actions.cancel")}
            </Button>
            <Button type="submit" disabled={formState.isSubmitting}>
              <Check className="size-4" />
              {tc("actions.save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
