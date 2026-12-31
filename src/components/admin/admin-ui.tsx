"use client";

import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

type AdminPageIntroProps = {
  eyebrow: string;
  title: string;
  description: string;
  badge?: string;
  action?: ReactNode;
};

export function AdminPageIntro({ title, action }: AdminPageIntroProps) {
  return (
    <section className="co-intro">
      <h1>{title}</h1>
      {action}
    </section>
  );
}
type AdminMetricCardProps = {
  label: string;
  value: string;
  detail: string;
  icon: LucideIcon;
  accent?: "orange" | "sand" | "gold";
};

export function AdminMetricCard({
  label,
  value,
  icon: Icon,
}: AdminMetricCardProps) {
  return (
    <article className="co-stat">
      <Icon />
      <strong>{value}</strong>
      <span>{label}</span>
    </article>
  );
}
type AdminPanelProps = {
  title: string;
  eyebrow?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
};

export function AdminPanel({
  title,
  action,
  children,
  className = "",
}: AdminPanelProps) {
  return (
    <section className={"co-box " + className}>
      <div className="co-row">
        <h2>{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}
