// O log em CSV de uma exploração do GA4 (só no site): o mesmo export do TSV,
// com vírgula ou ponto e vírgula. Os CSVs de test/corpus-csv são os TSVs dos
// casos 24 a 26 regravados como CSV (com aspas, CRLF e BOM), então a auditoria
// tem de sair igual, byte a byte, ao gabarito do Python para o TSV.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { audit, decodeText, loadSpec, readLog, reportJson, type Platform } from "../src/engine/index";
import { ga4CsvSeparator, itemsFromGa4Csv } from "../src/engine/ga4Tsv";

const corpus = new URL("./corpus/", import.meta.url);
const corpusCsv = new URL("./corpus-csv/", import.meta.url);
const golden = new URL("./golden/", import.meta.url);

describe.each([
  ["24-tsv-ga4-pivo", "24-csv-ga4-pivo.csv", ","],
  ["25-tsv-ga4-simples", "25-csv-ga4-simples.csv", ";"],
  ["26-tsv-ga4-plataforma-na-linha", "26-csv-ga4-plataforma-na-linha.csv", ","],
] as const)("CSV do caso %s", (caso, arquivo, sep) => {
  const texto = decodeText(readFileSync(new URL(arquivo, corpusCsv)), { label: "log" });
  const tsv = decodeText(readFileSync(new URL(`${caso}/log.tsv`, corpus)), { label: "log" });

  it(`é reconhecido como CSV com '${sep}'`, () => {
    expect(ga4CsvSeparator(texto)).toBe(sep);
    const log = readLog(texto, arquivo);
    expect(log.format).toBe("csv");
    expect(log.items).toEqual(readLog(tsv, "log.tsv").items);
  });

  it("auditoria igual ao gabarito do TSV", () => {
    const meta = JSON.parse(readFileSync(new URL(`${caso}/meta.json`, corpus), "utf8")) as { platform: Platform | null };
    const spec = loadSpec(decodeText(readFileSync(new URL(`${caso}/spec.json`, corpus)), { label: "spec", strict: true }), "spec.json");
    const report = audit(spec, readLog(texto, "log.tsv"), { platform: meta.platform }) // mesmo nome do gabarito;
    expect(reportJson(report)).toBe(readFileSync(new URL(`${caso}.json`, golden), "utf8"));
  });
});

describe("leitura do CSV do GA4", () => {
  it("aspas com separador, aspas dobradas e quebra de linha dentro do campo", () => {
    const csv = 'Nome do evento,detail,Contagem de eventos\r\nclick,"a, ""b""\nc",2\n';
    const [item] = itemsFromGa4Csv(csv, ",");
    expect(item!.get("event_name")).toBe("click");
    expect((item!.get("params") as Map<string, unknown>).get("detail")).toBe('a, "b"\nc');
  });

  it("não confunde logcat, JSON ou texto qualquer com CSV", () => {
    expect(ga4CsvSeparator("11-17 10:00:00.000 I FA-SVC: Logging event: origin=app,name=screen_view,params=Bundle[{}]")).toBeNull();
    expect(ga4CsvSeparator("a,b,c\n1,2,3")).toBeNull();
    expect(ga4CsvSeparator("Nome do evento\tContagem\nx\t1")).toBeNull();
    expect(readLog("Event name,Event count\nscreen_view,3\n").format).toBe("csv");
  });
});
