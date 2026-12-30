// `backstop test` and then resultados.json, also when a pair goes over its threshold (the test fails):
// the same shape as screenshots/reporte/resultados.json in the project (see the README), one element
// per pair of BackstopJS's JSON report, with the paths relative to backstop_data/json_report/.
const fs = require("fs");
const path = require("path");
const backstop = require("backstopjs");

const REPORT_DIR = path.join(__dirname, "backstop_data", "json_report");

function writeResults() {
  const reportFile = path.join(REPORT_DIR, "jsonReport.json");
  if (!fs.existsSync(reportFile)) return;
  const { tests } = JSON.parse(fs.readFileSync(reportFile, "utf8"));
  const results = tests.map(({ pair }, index) => ({
    herramienta: "ejemplo",
    escenario: pair.label,
    paso: index + 1,
    porcentaje: Number(pair.diff?.misMatchPercentage ?? 0),
    base: pair.reference,
    rc: pair.test,
    // BackstopJS writes the difference image only for a pair over its threshold.
    diferencias: pair.diffImage ?? null,
  }));
  fs.writeFileSync(path.join(REPORT_DIR, "resultados.json"), JSON.stringify(results, null, 2));
  console.log(`Resultados: ${path.join(REPORT_DIR, "resultados.json")}`);
}

backstop("test", { config: "backstop.js" })
  .catch(() => {
    process.exitCode = 1;
  })
  .finally(writeResults);
