import "utsuri/styles.css";
import React from "react";
import { createRoot } from "react-dom/client";
import { enableOptics } from "utsuri/optics";
import * as K from "utsuri";
import * as sample from "./chart-data";

function ReactCharts() {
  const stream = K.useLiveSeries(sample.streamOptions);
  return (
    <div className="plots">
      <K.ChartStreamBar stream={stream} />
      <K.LineChart {...sample.latency(stream.data)} />
      <K.BarChart data={sample.bars} unit="%" />
      <K.BarChart data={sample.bars} variant="stem" unit="%" aria-label="Stem chart" />
      <K.MetricTile value={88} label="CPU" sparkline={sample.spark} />
      <K.DualAxesChart data={sample.dual} barLabel="Load" lineLabel="Mean" />
      <K.WaterfallChart data={sample.waterfall} />
      <K.PieChart data={sample.positive} />
      <K.RadarChart axes={["TYO", "SJC", "FRA"]} series={sample.radar} />
      <K.GaugeChart label="CPU" value={88} />
      <K.ScatterChart data={sample.scatter} />
      <K.HeatmapChart data={sample.heat} />
      <K.FunnelChart data={sample.positive} />
      <K.TreemapChart data={sample.tree} />
      <K.SankeyChart nodes={sample.nodes} links={sample.links} />
    </div>
  );
}

createRoot(document.getElementById("charts")!).render(<ReactCharts />);
enableOptics();
