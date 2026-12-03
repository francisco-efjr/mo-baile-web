import { expect, test } from "@playwright/test";
import { abrir, arquivoCorpus, auditar, conferirResumo, escolherArquivo, gabarito, vigiarRede } from "./apoio";

// F-13: o log também pode ser o CSV da mesma exploração do GA4 (só no site).
// O arquivo de test/corpus-csv é o TSV do caso 24 regravado como CSV, então o
// resultado tem de ser o do gabarito do caso 24.
const CASO = "24-tsv-ga4-pivo";
const CSV = "24-csv-ga4-pivo.csv";

test("F-13 log em CSV do GA4: mesmo resultado do TSV", async ({ page }) => {
  const fora = vigiarRede(page);
  const g = gabarito(CASO);
  await abrir(page);
  await escolherArquivo(page, "Escolher Spec…", arquivoCorpus(CASO, "spec.json"));
  await escolherArquivo(page, "Escolher Log…", arquivoCorpus("../corpus-csv", CSV));
  await expect(page.getByText(/CSV do Google Analytics · 7 combinações/)).toBeVisible();
  await auditar(page);
  await conferirResumo(page, g.summary!);
  await expect(page.getByText("export do GA4 · confere ga_screen, flow_name, flow_step")).toBeVisible();
  expect(fora).toEqual([]);
});
