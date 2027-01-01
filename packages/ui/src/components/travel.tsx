import type { ComponentProps } from "react";
import { cn } from "../lib/utils";

export function Card({ className, ...props }: ComponentProps<"article">) {
  return <article className={cn("overflow-hidden rounded-2xl border border-white/10 bg-card", className)} {...props} />;
}

export function Badge({ className, ...props }: ComponentProps<"span">) {
  return <span className={cn("inline-flex rounded-full border border-current/25 px-3 py-1 text-xs font-semibold", className)} {...props} />;
}

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn("min-h-12 w-full min-w-0 rounded-lg border border-white/20 bg-background px-3 text-foreground", className)} {...props} />;
}

export function Select({ className, ...props }: ComponentProps<"select">) {
  return <select className={cn("min-h-12 w-full min-w-0 rounded-lg border border-white/20 bg-background px-3 text-foreground", className)} {...props} />;
}

export function SectionHeading({ title, description, id }: { title: string; description?: string; id?: string }) {
  return <header className="mb-8 max-w-2xl">
    <h2 id={id} className="text-balance text-3xl font-semibold tracking-tight md:text-5xl">{title}</h2>
    {description && <p className="mt-3 text-base leading-relaxed text-sparo-gray">{description}</p>}
  </header>;
}

export function EmptyState({ children }: Pick<ComponentProps<"p">, "children">) {
  return <p className="rounded-xl border border-dashed border-white/25 p-6 text-sparo-gray">{children}</p>;
}

export function Skeleton({ className, ...props }: ComponentProps<"div">) {
  return <div aria-hidden="true" className={cn("rounded-xl bg-white/10 motion-safe:animate-pulse", className)} {...props} />;
}
