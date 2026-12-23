/* eslint-disable react-hooks/immutability */
/* eslint-disable no-unused-vars */
"use client"

import {
    Activity,
    Bell,
    CircleUserRound,
    Loader2,
    LogOut,
    Menu,
    Moon,
    Plus,
    Settings,
    Sun,
} from "lucide-react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useContext, useState } from "react"
import toast from "react-hot-toast"
import { useT } from "next-i18next/client"
import trpc from "@/lib/trpc/client"
import { UserRoleDto } from "@/types/common.types"
import { usePalette } from "@/components/theme/palette-provider"
import { PalettePicker } from "@/components/theme/palette-picker"
import { useTheme } from "@/components/theme/theme-provider"
import { Button } from "@workspace/ui/components/button"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import { UserAuthContext, type UserData } from "@/lib/auth/user-auth-context"
import { IResources, NavLink, resources } from "@/config/navigation"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@workspace/ui/components/dialog"

type AppTopbarProps = {
    userRole: UserRoleDto
    /** Opens the sidebar on mobile */
    onOpenSidebar: () => void
}

// Build the page title map from `resources` so it never goes out of sync with the menu
const pageTitleKeys: Record<string, string> = resources.reduce<Record<string, string>>(
    (acc, item: IResources) => {
        acc[item.href] = item.title
        item.sub?.forEach((child: NavLink) => {
            acc[child.href] = child.title
        })
        return acc
    },
    {}
)

export function AppTopbar({ userRole, onOpenSidebar }: AppTopbarProps) {
    const userAuthContext = useContext(UserAuthContext)
    const userData = userAuthContext?.userData as UserData | undefined
    const fullName = userData ? `${userData.firstName} ${userData.lastName}` : ""
    const pathname = usePathname()
    const router = useRouter()
    const { t, i18n } = useT("translation")
    const { t: tSidebar } = useT("layout/sidebar")
    const { t: tTopbar } = useT("layout/topbar")
    const language = i18n.language?.startsWith("lo") ? "lo" : "en"
    const { theme, setTheme } = useTheme()
    const { palette, setPalette } = usePalette()
    const [signOutDialogOpen, setSignOutDialogOpen] = useState(false)
    const signOutMutation = trpc.app.auth.signOut.useMutation()
    const isDark = theme === "dark"
    const titleKey = pageTitleKeys[pathname]
    const pageTitle = titleKey ? tSidebar(titleKey) : "MyLife OS"

    const changeLanguage = async (nextLanguage: "lo" | "en") => {
        await i18n.changeLanguage(nextLanguage)
        document.documentElement.lang = nextLanguage
        document.cookie = `NEXT_LOCALE=${nextLanguage};path=/;max-age=${365 * 24 * 60 * 60};SameSite=Lax`
    }

    const signOut = async () => {
        try {
            const result = await signOutMutation.mutateAsync()
            if (!result.success) {
                toast.error(result.message || tTopbar("topbar.signOutError"))
                return
            }

            setSignOutDialogOpen(false)
            toast.success(tTopbar("topbar.signOutSuccess"))
            router.replace("/login")
            router.refresh()
        } catch (error) {
            toast.error(
                error instanceof Error ? error.message : tTopbar("topbar.signOutError")
            )
        }
    }

    const handleDialogOpenChange = (nextOpen: boolean) => {
        if (signOutMutation.isPending && !nextOpen) return
        setSignOutDialogOpen(nextOpen)
    }

    return (
        <>
            <header className="sticky top-0 z-30 flex min-h-[68px] flex-wrap items-center justify-between gap-3 border-b border-border bg-background/88 px-4 py-2 backdrop-blur-md">
                <div className="flex min-w-0 items-center gap-3">
                    <button
                        type="button"
                        onClick={onOpenSidebar}
                        className="grid size-10 shrink-0 place-items-center rounded-xl border border-border bg-surface transition-colors hover:bg-brand-soft md:hidden"
                        aria-label={tTopbar("topbar.openNavigation")}
                    >
                        <Menu className="size-[18px]" aria-hidden="true" />
                    </button>
                    <div className="min-w-0 hidden md:block">
                        <h1 className="font-display truncate text-base font-bold leading-5 sm:text-lg">
                            {pageTitle}
                        </h1>
                        <p className="hidden truncate text-xs text-muted-foreground sm:block">
                            {tTopbar("topbar.tagline")}
                        </p>
                    </div>
                </div>

                <div className="ml-auto flex items-center gap-2.5 max-lg:justify-between">
                    <div className="flex items-center gap-2.5">
                        <Link
                            href="/finance/transactions"
                            className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-3.5 text-sm font-semibold text-primary-foreground transition-all hover:brightness-105 sm:px-4"
                        >
                            <Plus className="size-4" aria-hidden="true" />
                            <span className="hidden lg:inline text-nowrap">
                                {tTopbar("topbar.newTransaction")}
                            </span>
                        </Link>

                        <div
                            className="relative grid h-10 w-[92px] grid-cols-2 rounded-xl border border-border bg-surface p-[3px]"
                            role="group"
                            aria-label={tTopbar("topbar.language")}
                        >
                            <span
                                aria-hidden="true"
                                className={`pointer-events-none absolute bottom-[3px] left-[3px] top-[3px] w-[calc(50%-3px)] rounded-[9px] bg-primary transition-transform duration-200 ${language === "en" ? "translate-x-full" : "translate-x-0"
                                    }`}
                            />
                            {(["lo", "en"] as const).map((nextLanguage) => (
                                <button
                                    key={nextLanguage}
                                    type="button"
                                    lang={nextLanguage}
                                    aria-pressed={language === nextLanguage}
                                    onClick={() => void changeLanguage(nextLanguage)}
                                    className={`relative z-10 h-[34px] min-w-[46px] rounded-[9px] px-2.5 text-xs font-semibold transition-colors ${language === nextLanguage
                                        ? "text-primary-foreground"
                                        : "text-muted-foreground hover:text-foreground"
                                        }`}
                                >
                                    {nextLanguage === "en" ? "EN" : "ລາວ"}
                                </button>
                            ))}
                        </div>

                        {/* <PalettePicker
                            palette={palette}
                            language={language}
                            title={tTopbar("topbar.palette")}
                            groupLabel={tTopbar("topbar.palette")}
                            onChange={setPalette}
                            onCookieSet={(nextPalette) => {
                                document.cookie = `palette=${nextPalette};path=/;max-age=${365 * 24 * 60 * 60};SameSite=Lax`
                            }}
                        /> */}
                    </div>

                    <div className="flex items-center gap-2.5">
                        <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            className="size-10 rounded-xl border-border bg-surface hover:bg-brand-soft"
                            aria-label={tTopbar("topbar.toggleTheme")}
                            onClick={() => setTheme(isDark ? "light" : "dark")}
                        >
                            {isDark ? (
                                <Sun className="size-[18px]" aria-hidden="true" />
                            ) : (
                                <Moon className="size-[18px]" aria-hidden="true" />
                            )}
                        </Button>

                        <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            className="relative size-10 rounded-xl border-border bg-surface hover:bg-brand-soft"
                            aria-label={tTopbar("topbar.notifications")}
                        >
                            <Bell className="size-[18px]" aria-hidden="true" />
                            <span className="absolute right-2 top-2 size-1.5 rounded-full bg-primary" />
                        </Button>

                        <DropdownMenu>
                            <DropdownMenuTrigger
                                render={
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="icon"
                                        className="size-10 rounded-full border-0 bg-accent-2 font-bold text-[#3A2A00] hover:bg-accent-2 hover:brightness-105"
                                        aria-label={tTopbar("topbar.openProfileMenu")}
                                    />
                                }
                            >
                                <CircleUserRound className="size-[18px]" aria-hidden="true" />
                            </DropdownMenuTrigger>
                            <DropdownMenuContent
                                align="end"
                                sideOffset={8}
                                className="w-52 rounded-xl border-border bg-popover text-popover-foreground"
                            >
                                <div className="px-3 py-2">
                                    <p className="truncate text-sm font-semibold">
                                        {tTopbar("topbar.greetingName")} <span> {fullName}</span>
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        {userRole.replace(/_/g, " ")}
                                    </p>
                                </div>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem className={"cursor-pointer"} onClick={() => router.push("/settings/profile")}>
                                    <CircleUserRound className="mr-2 size-4" />
                                    {tTopbar("topbar.personalProfile")}
                                </DropdownMenuItem>
                                <DropdownMenuItem className={"cursor-pointer"} onClick={() => router.push("/settings/activity-history")}>
                                    <Activity className="mr-2 size-4" />
                                    {tTopbar("topbar.activityHistory")}
                                </DropdownMenuItem>
                                <DropdownMenuItem className={"cursor-pointer"} onClick={() => router.push("/settings/preferences")}>
                                    <Settings className="mr-2 size-4" />
                                    {tTopbar("topbar.preferences")}
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                    className={"cursor-pointer"}
                                    disabled={signOutMutation.isPending}
                                    onClick={() => setSignOutDialogOpen(true)}
                                >
                                    <LogOut className="mr-2 size-4" />
                                    {tTopbar("topbar.signOut")}
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                </div>
            </header>

            <Dialog open={signOutDialogOpen} onOpenChange={handleDialogOpenChange}>
                <DialogContent className="max-w-sm rounded-2xl">
                    <DialogHeader>
                        <DialogTitle>{t("signout")}</DialogTitle>
                        <DialogDescription>{t("sure_signout")}</DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="gap-2 sm:gap-0">
                        <Button
                            type="button"
                            variant="outline"
                            disabled={signOutMutation.isPending}
                            onClick={() => handleDialogOpenChange(false)}
                        >
                            {t("buttonCancelDialogLogOut")}
                        </Button>
                        <Button
                            type="button"
                            variant="destructive"
                            disabled={signOutMutation.isPending}
                            onClick={() => void signOut()}
                        >
                            {signOutMutation.isPending && (
                                <Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />
                            )}
                            <span>{t("buttonConfirmDialogLogOut")}</span>
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    )
}