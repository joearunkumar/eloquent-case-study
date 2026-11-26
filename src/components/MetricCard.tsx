import type { LucideIcon } from "lucide-react";
import { Card } from "./Card";

interface MetricCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
}

/** KPI tile. A leading "$" is split off and rendered smaller, as in the reference. */
export function MetricCard({ title, value, subtitle, icon: Icon }: MetricCardProps) {
  const text = String(value);
  const isCurrency = text.startsWith("$");
  const display = isCurrency ? text.slice(1) : text;

  return (
    <Card className="flex flex-col h-full hover:shadow-md transition-shadow duration-200">
      <div className="flex items-start justify-between mb-4">
        <div className="p-2.5 bg-[#F9F6F0] rounded-lg">
          <Icon className="w-5 h-5 text-[#57288F]" />
        </div>
      </div>
      <div className="mt-auto">
        <h3 className="text-xs font-medium text-gray-500 mb-1.5">{title}</h3>
        <div className="flex items-baseline mb-1.5">
          {isCurrency && <span className="text-lg font-semibold text-[#57288F] mr-0.5">$</span>}
          <span className="text-2xl font-bold text-[#57288F]">{display}</span>
        </div>
        {subtitle && <p className="text-xs text-gray-400 leading-relaxed">{subtitle}</p>}
      </div>
    </Card>
  );
}
