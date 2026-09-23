"use client";

/**
 * shadcn/ui Chart primitive (slim)
 * --------------------------------
 * Wraps a chart in the design system:
 *  • injects per-series CSS variables (--color-<key>) via ChartStyle
 *  • enforces LTR rendering for the SVG plot (Persian UI stays sane)
 *
 * Note: tooltip & legend *content* components live in the analytics layer
 * (`@/components/analytics`) so they can be richer than the shadcn defaults.
 */
import * as React from "react";

import { cn } from "@/lib/utils";

const THEMES = { light: "", dark: ".dark" } as const;

export type ChartConfig = Record<
  string,
  {
    label?: React.ReactNode;
    icon?: React.ComponentType;
    color?: string;
    theme?: Record<keyof typeof THEMES, string>;
  }
>;

export type ChartContextProp = {
  config: ChartConfig;
};

const ChartContext = React.createContext<ChartContextProp | null>(null);

export function useChart(): ChartContextProp {
  const context = React.useContext(ChartContext);
  if (!context) {
    throw new Error("useChart must be used within a <ChartContainer />");
  }
  return context;
}

export interface ChartContainerProps extends React.HTMLAttributes<HTMLDivElement> {
  config: ChartConfig;
  children: React.ReactNode;
}

export function ChartContainer({
  id,
  className,
  children,
  config,
  ...props
}: ChartContainerProps) {
  const uniqueId = React.useId();
  const chartId = `chart-${id ?? uniqueId.replace(/:/g, "")}`;

  return (
    <ChartContext.Provider value={{ config }}>
      <div
        data-chart={chartId}
        dir="ltr"
        className={cn(
          "flex aspect-auto w-full justify-center overflow-visible text-xs [&_svg]:overflow-visible",
          className,
        )}
        {...props}
      >
        <ChartStyle id={chartId} config={config} />
        {children}
      </div>
    </ChartContext.Provider>
  );
}

const ChartStyle = React.memo(function ChartStyle({
  id,
  config,
}: {
  id: string;
  config: ChartConfig;
}) {
  const css = React.useMemo(() => {
    const lines: string[] = [];
    for (const [key, item] of Object.entries(config)) {
      if (!item) continue;
      if (item.theme) {
        for (const [theme, value] of Object.entries(item.theme)) {
          const selector = theme === "light" ? "" : THEMES[theme as keyof typeof THEMES];
          lines.push(`${selector} [data-chart="${id}"] { --color-${key}: ${value}; }`);
        }
      } else if (item.color) {
        lines.push(`[data-chart="${id}"] { --color-${key}: ${item.color}; }`);
      }
    }
    return lines.join("\n");
  }, [id, config]);

  if (!css) return null;

  return <style dangerouslySetInnerHTML={{ __html: css }} />;
});

/**
 * Resolve a config entry from a Recharts payload item.
 * Handles both the `name` and `dataKey` resolution paths used by Recharts.
 */
export function getPayloadConfigFromPayload(
  config: ChartConfig,
  payload: unknown,
  key: string,
): ChartConfig[string] | undefined {
  if (typeof payload !== "object" || payload === null) return undefined;

  const payloadPayload =
    "payload" in payload &&
    typeof (payload as { payload?: unknown }).payload === "object" &&
    (payload as { payload?: unknown }).payload !== null
      ? ((payload as { payload: Record<string, unknown> }).payload)
      : undefined;

  let configLabelKey: string = key;

  if (
    payloadPayload &&
    key in payloadPayload &&
    typeof payloadPayload[key] === "string"
  ) {
    configLabelKey = String(payloadPayload[key]);
  }

  return configLabelKey in config ? config[configLabelKey] : config[key];
}
