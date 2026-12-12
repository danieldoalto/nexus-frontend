import type { ReactNode } from "react";

interface DashboardGridProps {
  children: ReactNode;
  title?: string;
  subtitle?: string;
}

export function DashboardGrid({
  children,
  title,
  subtitle,
}: DashboardGridProps) {
  return (
    <div className="w-full">
      {(title || subtitle) && (
        <div className="mb-8">
          {title && (
            <h1 className="text-3xl font-bold text-foreground">{title}</h1>
          )}
          {subtitle && (
            <p className="mt-2 text-muted-foreground">{subtitle}</p>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4 sm:gap-5 lg:gap-6">
        {children}
      </div>
    </div>
  );
}
