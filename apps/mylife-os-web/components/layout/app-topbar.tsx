"use client"

import {
    Activity,
    CircleUserRound,
    Loader2,
    LogOut,
    Menu,
    Plus,
    Settings,
} from "lucide-react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useContext, useState, type RefObject } from "react"
import toast from "react-hot-toast"
import { useT } from "next-i18next/client"
import trpc from "@/lib/trpc/client"
import { UserRoleDto } from "@/types/common.types"
import { AppearanceControls } from "@/components/theme/appearance-controls"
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
import { stopPlayer } from "@/features/music/player"
import { TopbarNotifications } from "./topbar-notifications"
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
    /** The button that does it: it gets the focus back when the sidebar closes */
    menuButtonRef: RefObject<HTMLButtonElement | null>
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

export function AppTopbar({ userRole, onOpenSidebar, menuButtonRef }: AppTopbarProps) {
    const userAuthContext = useContext(UserAuthContext)
    const userData = userAuthContext?.userData as UserData | undefined
    const fullName = userData ? `${userData.firstName} ${userData.lastName}` : ""
    const pathname = usePathname()
    const router = useRouter()
    const { t } = useT("translation")
    const { t: tSidebar } = useT("layout/sidebar")
    const { t: tTopbar } = useT("layout/topbar")
    const [signOutDialogOpen, setSignOutDialogOpen] = useState(false)
    const signOutMutation = trpc.app.auth.signOut.useMutation()
    const titleKey = pageTitleKeys[pathname]
    const pageTitle = titleKey ? tSidebar(titleKey) : "MyLife OS"

    const signOut = async () => {
        try {
            // First: without a session the last listen could not be saved.
            await stopPlayer()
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
                        ref={menuButtonRef}
                        type="button"
                        onClick={onOpenSidebar}
                        className="grid size-10 shrink-0 place-items-center rounded-xl border border-border bg-surface transition-colors hover:bg-brand-soft md:hidden"
                        aria-label={tTopbar("topbar.openNavigation")}
                    >
                        <Menu className="size-[18px]" aria-hidden="true" />
                    </button>
                    <div className="min-w-0 hidden md:block">
                        {/* No heading: each page has its own title in <h1>. */}
                        <p className="font-display truncate text-base font-bold leading-5 sm:text-lg">
                            {pageTitle}
                        </p>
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
                            <span className="hidden xl:inline text-nowrap">
                                {tTopbar("topbar.newTransaction")}
                            </span>
                        </Link>

                        {/* Palette + light/dark/auto + ລາວ/EN. Icons only below 2xl: the bar shares
                            its row with the page title (and the sidebar from md), so the labels only
                            fit on wide screens. The palette is hidden on phones. The triggers get the
                            topbar's 40px height and rounded corners (square while icon-only). */}
                        <AppearanceControls
                            hidePaletteOnMobile
                            labelsFrom="2xl"
                            className="[&>button]:h-10 [&>button]:rounded-xl max-2xl:[&>button]:min-w-10"
                        />
                    </div>

                    <div className="flex items-center gap-2.5">
                        <TopbarNotifications />

                        <DropdownMenu>
                            <DropdownMenuTrigger
                                render={
                                    <Button
                                        type="button"
                                        // Not "outline": its dark background would replace the accent color.
                                        variant="default"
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