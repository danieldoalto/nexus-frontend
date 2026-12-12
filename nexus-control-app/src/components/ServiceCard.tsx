import type React from "react";
import { ExternalLink } from "lucide-react";
import type { ServiceSummary } from "../types";
import { cn } from "../lib/utils";

interface ServiceCardProps {
  service: ServiceSummary;
  onSelect: (id: string) => void;
}

export const ServiceCard: React.FC<ServiceCardProps> = ({ service, onSelect }) => (
    <div
      onClick={() => onSelect(service.id)}
      className={cn(
        "group relative h-full rounded-lg border border-border bg-card p-5 sm:p-6",
        "hover:shadow-lg transition-all duration-300 cursor-pointer",
        "hover:border-primary/50"
      )}
    >
      <div className="space-y-3">
        <div>
          <p className="text-xs text-muted-foreground font-mono mb-2">
            ID: {service.id}
          </p>
          <h3 className="text-base sm:text-lg font-semibold text-card-foreground group-hover:text-primary transition-colors truncate">
            {service.name}
          </h3>
        </div>

        <p className="text-sm text-muted-foreground line-clamp-3">
          {service.description || "No description provided."}
        </p>

        {service.tags && service.tags.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-2">
            {service.tags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium text-secondary-foreground"
              >
                {tag}
              </span>
            ))}
          </div>
        )}

        {service.links && service.links.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-3 border-t border-border">
            {service.links.slice(0, 2).map((link) => (
              <a
                key={link.id}
                href={link.url}
                target={link.open_mode === "external" ? "_blank" : undefined}
                rel={
                  link.open_mode === "external"
                    ? "noopener noreferrer"
                    : undefined
                }
                onClick={(e) => e.stopPropagation()}
                className="inline-flex items-center gap-1.5 text-xs text-primary hover:text-primary/80 transition-colors"
              >
                {link.name}
                <ExternalLink className="w-3 h-3" />
              </a>
            ))}
          </div>
        )}
      </div>
    </div>
);