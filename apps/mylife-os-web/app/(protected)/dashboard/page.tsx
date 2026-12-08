"use client";

import {
  ArrowUpRight,
  BriefcaseBusiness,
  Flame,
  Fuel,
  Utensils,
  Wifi,
} from "lucide-react";
import Link from "next/link";
import { createElement } from "react";

const money = (amount: string) => `₭ ${amount}`;

const categories = [
  { label: "Food & dining", amount: "1,820,000", percent: 70, color: "bg-expense" },
  { label: "Transport", amount: "940,000", percent: 48, color: "bg-needs" },
  { label: "Bills & utilities", amount: "780,000", percent: 39, color: "bg-health" },
  { label: "Personal", amount: "620,000", percent: 32, color: "bg-wants" },
];

const transactions = [
  { title: "Lunch at Khop Chai Deu", detail: "Food · Cash", amount: "-185,000", icon: Utensils, positive: false },
  { title: "Freelance project", detail: "Income · BCEL One", amount: "+4,500,000", icon: BriefcaseBusiness, positive: true },
  { title: "Fuel", detail: "Transport · Cash", amount: "-240,000", icon: Fuel, positive: false },
  { title: "Internet bill", detail: "Bills · BCEL One", amount: "-220,000", icon: Wifi, positive: false },
];

const balanceBreakdown = [
  ["Income", "9.8M"],
  ["Expenses", "6.1M"],
  ["Saved", "2.9M"],
] as const;

const todaySchedule = [
  ["08:00", "Gym", "Health"],
  ["10:30", "Client call", "Work"],
  ["14:00", "Pay internet bill", "Finance"],
  ["19:00", "Study TypeScript", "Learning · 45 min"],
] as const;

const upcomingItems = [
  ["04", "Dec", "Pay back Noy", "Debt · I owe", "1,500,000"],
  ["10", "Dec", "Phone plan", "Recurring · monthly", "150,000"],
  ["15", "Dec", "Savings transfer", "Recurring · monthly", "2,000,000"],
] as const;

const heatmap = [0, 1, 2, 3, 1, 0, 2, 3, 2, 1, 3, 2, 2, 3, 0, 1, 2, 3, 3, 2, 1, 1, 2, 0, 3, 2, 1, 3, 2, 3, 1, 2, 3, 2, 0];
const firstChartGridLine = 40;
const secondChartGridLine = 100;
const thirdChartGridLine = 160;
const chartGridLines = [firstChartGridLine, secondChartGridLine, thirdChartGridLine];
const chartLabelStart = 30;
const chartLabelSpacing = 137;
const todayHeatmapIndex = 32;

const heatmapColor = (level: number) => {
  const colors = ["bg-border", "bg-heatmap-1", "bg-heatmap-2", "bg-heatmap-3"];
  return colors[level] ?? "bg-border";
};

function Panel({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={`rounded-[16px] bg-surface p-4 shadow-[0_1px_0_rgba(18,48,45,0.04)] ${className}`}>{children}</section>;
}

function PanelTitle({ children, href }: { children: string; href: string }) {
  return <h2 className="mb-4 flex items-center justify-between text-sm font-semibold tracking-tight text-ink">{children}<Link className="text-xs font-medium text-brand hover:underline" href={href}>View all</Link></h2>;
}

export default function DashboardPage() {
  return (
    <div>
      <section className="relative mb-4 overflow-hidden rounded-[18px] bg-sidebar px-5 py-6 text-white md:px-7 md:py-6">
        <svg className="pointer-events-none absolute inset-x-0 bottom-0 h-3/5 w-full opacity-80" viewBox="0 0 800 160" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 70 C130 20 260 120 400 70 S670 20 800 70 V160 H0Z" fill="var(--p-w1)" />
          <path d="M0 100 C140 60 270 140 410 100 S680 60 800 105 V160 H0Z" fill="var(--p-w2)" />
        </svg>
        <div className="relative flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="text-sm text-white opacity-75">Sabaidee Mengva · total balance across 4 accounts</p>
            <p className="mt-1 text-4xl font-semibold tracking-tight md:text-5xl">{money("18,450,000")}</p>
            <span className="mt-2 inline-flex rounded-full bg-income/15 px-2.5 py-0.5 text-xs text-income">+8.2% vs October</span>
          </div>
          <div className="flex gap-5 sm:gap-8">
            {balanceBreakdown.map(([label, value]) => <div key={label}><p className="text-xs text-white opacity-75">{label}</p><p className="mt-1 text-lg font-semibold text-white">{money(value)}</p></div>)}
          </div>
        </div>
        <div className="relative mt-6 flex h-4 gap-0.5 overflow-hidden rounded-full" aria-label="Needs 42%, wants 28%, savings 30%">
          <span className="w-[42%] bg-needs" /><span className="w-[28%] bg-wants" /><span className="w-[30%] bg-savings" />
        </div>
        <div className="relative mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-sidebar-foreground">
          <span><i className="mr-1.5 inline-block size-2 rounded-full bg-needs" />Needs 42% (plan 40%)</span>
          <span><i className="mr-1.5 inline-block size-2 rounded-full bg-wants" />Wants 28% (plan 30%)</span>
          <span><i className="mr-1.5 inline-block size-2 rounded-full bg-savings" />Savings 30% (plan 30%)</span>
        </div>
      </section>

      <div className="mb-4 grid gap-4 xl:grid-cols-[1.7fr_1fr]">
        <Panel>
          <PanelTitle href="/reports">Cash flow, last 30 days</PanelTitle>
          <svg viewBox="0 0 600 220" className="h-[190px] w-full" preserveAspectRatio="none" aria-label="Income and expense chart" role="img">
            {chartGridLines.map((y) => <line key={y} x1="30" x2="600" y1={y} y2={y} stroke="var(--p-line)" />)}
            <path d="M30 150 L80 135 L130 143 L180 66 L230 124 L280 138 L330 122 L380 125 L430 115 L480 125 L530 112 L580 98 L580 180 L30 180Z" fill="color-mix(in srgb, var(--income) 12%, transparent)" />
            <path d="M30 150 L80 135 L130 143 L180 66 L230 124 L280 138 L330 122 L380 125 L430 115 L480 125 L530 112 L580 98" fill="none" stroke="var(--income)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M30 165 L80 151 L130 157 L180 145 L230 151 L280 137 L330 146 L380 129 L430 142 L480 127 L530 139 L580 121" fill="none" stroke="var(--p-expense)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            {['Nov 1', 'Nov 8', 'Nov 15', 'Nov 22', 'Today'].map((label, index) => <text key={label} x={chartLabelStart + index * chartLabelSpacing} y="210" fill="var(--p-muted)" fontSize="11">{label}</text>)}
          </svg>
          <div className="mt-2 flex gap-5 text-xs text-muted-foreground"><span><i className="mr-1.5 inline-block h-0.5 w-3 bg-income align-middle" />Income</span><span><i className="mr-1.5 inline-block h-0.5 w-3 bg-expense align-middle" />Expenses</span></div>
        </Panel>
        <Panel className="border border-border bg-tint shadow-none">
          <PanelTitle href="/finance/categories">Where money went</PanelTitle>
          <div className="space-y-4">{categories.map((category) => <div key={category.label}><div className="mb-1.5 flex justify-between text-sm"><span>{category.label}</span><b className="font-semibold">{money(category.amount)}</b></div><div className="h-2 overflow-hidden rounded-full bg-border"><span className={`block h-full rounded-full ${category.color}`} style={{ width: `${category.percent}%` }} /></div></div>)}</div>
        </Panel>
      </div>

      <div className="mb-4 grid gap-4 lg:grid-cols-3">
        <Panel><PanelTitle href="/daily-life/activities">Today</PanelTitle><ul className="space-y-3">{todaySchedule.map(([time, title, category]) => <li key={time} className="grid grid-cols-[48px_1fr] gap-2.5"><time className="text-sm text-muted-foreground">{time}</time><div className="border-l-[3px] border-brand pl-3 text-sm font-medium">{title}<small className="mt-0.5 block text-xs font-normal text-muted-foreground">{category}</small></div></li>)}</ul></Panel>
        <Panel><PanelTitle href="/personal-growth/habits">Habits</PanelTitle><div className="mb-4 flex items-center gap-2"><Flame className="size-7 text-wants" /><b className="text-3xl font-semibold">12</b><span className="text-sm text-muted-foreground">day streak · 3 of 5 done today</span></div><div className="mb-1 grid grid-cols-7 gap-1.5 text-center text-xs text-muted-foreground">{['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((day, index) => <span key={`${day}-${index}`}>{day}</span>)}</div><div className="grid grid-cols-7 gap-1.5">{heatmap.map((level, index) => <span key={index} className={`aspect-square rounded-md ${heatmapColor(level)} ${index === todayHeatmapIndex ? 'ring-2 ring-wants ring-offset-1 ring-offset-surface' : ''}`} />)}</div></Panel>
        <Panel><PanelTitle href="/finance/debts">Coming up</PanelTitle><div className="space-y-3">{upcomingItems.map(([day, month, title, type, amount]) => <div key={title} className="flex items-center gap-3 border-t border-border pt-3 first:border-0 first:pt-0"><div className="w-11 rounded-xl bg-brand-soft py-1.5 text-center"><b className="block text-base leading-4">{day}</b><small className="text-xs text-muted-foreground">{month}</small></div><div className="min-w-0 flex-1 text-sm font-medium">{title}<small className="mt-0.5 block text-xs font-normal text-muted-foreground">{type}</small></div><b className="text-sm">{money(amount)}</b></div>)}</div></Panel>
      </div>

      <Panel>
        <PanelTitle href="/finance/transactions">Recent transactions</PanelTitle>
        <div className="divide-y divide-border">{transactions.map(({ title, detail, amount, icon, positive }) => <div key={title} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"><span className="grid size-9 place-items-center rounded-xl bg-brand-soft text-brand">{createElement(icon, { className: "size-4" })}</span><div className="min-w-0 flex-1 text-sm font-medium">{title}<small className="mt-0.5 block text-xs font-normal text-muted-foreground">{detail}</small></div><b className={positive ? 'text-income' : 'text-ink'}>{amount}</b>{positive && <ArrowUpRight className="size-4 text-income" />}</div>)}</div>
      </Panel>
    </div>
  );
}
