import { useEffect, useRef } from "react";
import * as echarts from "echarts";
import { Download, Maximize2 } from "lucide-react";
import type { Analysis, Concept } from "../types";

interface KnowledgeGraphProps {
  analysis: Analysis;
  layout?: "force" | "circular";
  onSelectConcept?: (concept: Concept) => void;
  compact?: boolean;
}

const typeColors: Record<Concept["type"], string> = {
  核心概念: "#6b5ce7",
  方法: "#e07656",
  原理: "#258f83",
  工具: "#c28a2c",
  应用: "#4d86b5",
};

export default function KnowledgeGraph({
  analysis,
  layout = "force",
  onSelectConcept,
  compact = false,
}: KnowledgeGraphProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<echarts.ECharts | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const chart = echarts.init(containerRef.current, undefined, {
      renderer: "canvas",
    });
    chartRef.current = chart;

    const conceptMap = new Map(analysis.concepts.map((concept) => [concept.id, concept]));
    const categories = [...new Set(analysis.concepts.map((concept) => concept.type))].map(
      (name) => ({
        name,
        itemStyle: { color: typeColors[name] },
      }),
    );

    chart.setOption({
      animationDuration: 700,
      animationEasingUpdate: "quinticInOut",
      backgroundColor: "transparent",
      tooltip: {
        trigger: "item",
        confine: true,
        backgroundColor: "#252826",
        borderWidth: 0,
        padding: [10, 13],
        textStyle: { color: "#fff", fontSize: 12, lineHeight: 20 },
        formatter: (params: { dataType?: string; data?: Record<string, unknown> }) => {
          if (params.dataType === "edge") {
            return String(params.data?.label ?? "知识关联");
          }
          const concept = conceptMap.get(String(params.data?.id ?? ""));
          if (!concept) return "";
          return `<strong>${concept.name}</strong><br/><span style="opacity:.7">${concept.type} · 重要度 ${concept.importance}</span>`;
        },
      },
      series: [
        {
          type: "graph",
          layout,
          circular: layout === "circular" ? { rotateLabel: true } : undefined,
          roam: true,
          draggable: true,
          zoom: compact ? 0.72 : 0.86,
          center: ["50%", "50%"],
          data: analysis.concepts.map((concept) => ({
            id: concept.id,
            name: concept.name,
            value: concept.importance,
            category: categories.findIndex((category) => category.name === concept.type),
            symbolSize: compact
              ? 30 + concept.importance * 0.13
              : 34 + concept.importance * 0.25,
            itemStyle: {
              color: typeColors[concept.type],
              borderColor: "#ffffff",
              borderWidth: compact ? 2 : 3,
              shadowBorder: 0,
              shadowBlur: 10,
              shadowColor: "rgba(40, 42, 40, .14)",
            },
            label: {
              show: true,
              position: "bottom",
              distance: compact ? 5 : 8,
              color: "#343633",
              fontSize: compact ? 10 : 12,
              fontWeight: concept.importance > 85 ? 700 : 500,
              formatter: `{name|${concept.name}}`,
              rich: {
                name: {
                  backgroundColor: "rgba(255,255,255,.82)",
                  padding: [2, 5],
                  borderRadius: 4,
                  fontSize: compact ? 10 : 12,
                },
              },
            },
          })),
          links: analysis.relations.map((relation) => ({
            source: relation.source,
            target: relation.target,
            label: {
              show: !compact && relation.confidence > 87,
              formatter: relation.label,
              color: "#777871",
              fontSize: 10,
              backgroundColor: "rgba(249,248,244,.9)",
              padding: [2, 4],
              borderRadius: 3,
            },
          })),
          categories,
          edgeSymbol: ["none", "arrow"],
          edgeSymbolSize: [0, compact ? 5 : 7],
          lineStyle: {
            color: "#bcb9b0",
            width: compact ? 1 : 1.4,
            opacity: 0.78,
            curveness: 0.08,
          },
          emphasis: {
            focus: "adjacency",
            scale: 1.08,
            lineStyle: { width: 2.2, opacity: 1, color: "#6258bf" },
            label: { fontWeight: 800 },
          },
          force: {
            repulsion: compact ? 120 : 260,
            gravity: 0.08,
            edgeLength: compact ? [52, 90] : [85, 150],
            friction: 0.55,
          },
        },
      ],
    });

    chart.on("click", (params) => {
      if (params.dataType !== "node" || !onSelectConcept) return;
      const concept = conceptMap.get(String((params.data as { id?: string })?.id ?? ""));
      if (concept) onSelectConcept(concept);
    });

    const resizeObserver = new ResizeObserver(() => chart.resize());
    resizeObserver.observe(containerRef.current);

    return () => {
      resizeObserver.disconnect();
      chart.dispose();
      chartRef.current = null;
    };
  }, [analysis, compact, layout, onSelectConcept]);

  function exportGraph() {
    const chart = chartRef.current;
    if (!chart) return;
    const link = document.createElement("a");
    link.download = "知序-知识图谱.png";
    link.href = chart.getDataURL({
      type: "png",
      pixelRatio: 2,
      backgroundColor: "#fbfaf7",
    });
    link.click();
  }

  return (
    <div className={`graph-canvas-wrap ${compact ? "is-compact" : ""}`}>
      <div ref={containerRef} className="graph-canvas" />
      {!compact && (
        <div className="graph-floating-actions">
          <button className="icon-button graph-action" title="导出图片" onClick={exportGraph}>
            <Download size={16} />
          </button>
          <button
            className="icon-button graph-action"
            title="重置视图"
            onClick={() => chartRef.current?.dispatchAction({ type: "restore" })}
          >
            <Maximize2 size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
