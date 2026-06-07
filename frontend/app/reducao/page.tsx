"use client";

import { useState } from "react";

import { lda, pca, svd } from "@/lib/api";
import { useApp } from "@/lib/store";
import { ScatterProjection } from "@/components/ScatterProjection";
import { StepNarrative } from "@/components/StepNarrative";
import { EmptyHint, ErrorBanner, LoadingPill } from "@/components/Feedback";
import { Term } from "@/components/Term";
import { DataContext } from "@/components/DataContext";
import Plot from "@/components/Plot";

type Tab = "pca" | "svd" | "lda" | "compare";

export default function ReducaoPage() {
  const sessionId = useApp((s) => s.sessionId);
  const matrix = useApp((s) => s.matrix);
  const standardized = useApp((s) => s.standardized);
  const pcaR = useApp((s) => s.pca);
  const svdR = useApp((s) => s.svd);
  const ldaR = useApp((s) => s.lda);
  const setPca = useApp((s) => s.setPca);
  const setSvd = useApp((s) => s.setSvd);
  const setLda = useApp((s) => s.setLda);

  const [tab, setTab] = useState<Tab>("pca");
  const [k, setK] = useState(2);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const useStandardized = !!standardized;

  if (!sessionId) return <EmptyHint>Carregue um arquivo primeiro.</EmptyHint>;

  async function run() {
    if (!sessionId) return;
    setBusy(true);
    setError(null);
    try {
      if (tab === "pca") setPca(await pca(sessionId, k, useStandardized));
      else if (tab === "svd") setSvd(await svd(sessionId, k, useStandardized));
      else if (tab === "lda") setLda(await lda(sessionId, k, useStandardized));
      else if (tab === "compare") {
        const [p, l] = await Promise.all([
          pca(sessionId, 2, useStandardized),
          lda(sessionId, 2, useStandardized).catch(() => null),
        ]);
        setPca(p);
        if (l) setLda(l);
      }
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }

  const classes = uniqueLabels(matrix?.labels);

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">Redução de dimensionalidade</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Compara <Term slug="pca" />, <Term slug="svd" /> e <Term slug="lda" /> sobre{" "}
            {useStandardized ? "X padronizado" : <span className="text-amber-700">X bruto (recomendo padronizar antes)</span>}.
          </p>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <label>
            k:
            <input
              type="number"
              min={1}
              max={6}
              value={k}
              onChange={(e) => setK(Math.max(1, parseInt(e.target.value || "1", 10)))}
              className="ml-1 w-14 rounded border border-slate-300 px-2 py-1 dark:border-slate-700 dark:bg-slate-900"
            />
          </label>
          <button
            onClick={run}
            disabled={busy}
            className="rounded-md bg-slate-900 px-3 py-1.5 text-white hover:bg-slate-700 disabled:opacity-50 dark:bg-slate-100 dark:text-slate-900"
          >
            {busy ? "Calculando…" : "Calcular"}
          </button>
        </div>
      </header>

      <div className="flex gap-2 border-b border-slate-200 dark:border-slate-800">
        {(["pca", "svd", "lda", "compare"] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-3 py-2 text-sm uppercase tracking-wide ${
              tab === t ? "border-b-2 border-slate-900 font-semibold dark:border-slate-100" : "text-slate-500"
            }`}
          >
            {t === "compare" ? "PCA × LDA" : t}
          </button>
        ))}
      </div>

      {busy ? <LoadingPill /> : null}
      <ErrorBanner error={error} />

      {tab === "pca" ? (
        <div className="space-y-6">
          <StepNarrative
            title="PCA — decomposição espectral da covariância"
            formula="\Sigma = \tfrac{1}{n-1} X_c^\top X_c, \quad \Sigma\mathbf{v}_i = \lambda_i \mathbf{v}_i"
            intuition={
              <>
                Calculamos a <Term slug="covariancia" /> Σ (d×d) e pegamos seus{" "}
                <Term slug="autovetor">autovetores</Term>. Cada autovetor v<sub>i</sub> é uma{" "}
                direção; cada autovalor λ<sub>i</sub> é a variância capturada nessa direção. Pegando
                os k maiores λ ficamos com o melhor subespaço de dimensão k.
              </>
            }
            example={
              <>
                Numa nuvem 2D alongada na diagonal, Σ tem 2 autovalores com λ₁ ≫ λ₂. v₁ aponta na
                diagonal (onde os dados se espalham); v₂ é perpendicular. Reduzindo para k=1
                projetamos tudo na diagonal e mantemos a maior parte da informação.
              </>
            }
            readHint={
              <>
                <strong>Scree plot</strong>: barras altas no início significam que poucas dims já
                capturam quase tudo. <strong>Scatter PC1×PC2</strong>: se as classes se separam
                aqui, o problema é &ldquo;quase&rdquo; linearmente separável em 2D.
              </>
            }
          />
          {pcaR ? (
            <>
              <PcaInsight ratio={pcaR.explained_variance_ratio} />
              <Plot
                data={[
                  {
                    type: "bar",
                    x: pcaR.explained_variance_ratio.map((_, i) => `PC${i + 1}`),
                    y: pcaR.explained_variance_ratio,
                    marker: { color: "#2563eb" },
                  },
                ]}
                layout={{
                  title: { text: "Scree plot — variância explicada por componente" },
                  height: 280,
                  margin: { l: 60, r: 20, t: 40, b: 40 },
                  yaxis: { tickformat: ".0%" },
                }}
                useResizeHandler
                style={{ width: "100%" }}
                config={{ displayModeBar: false, responsive: true }}
              />
              {pcaR.X_proj[0]?.length >= 2 ? (
                <ScatterProjection
                  X={pcaR.X_proj.map((r) => [r[0], r[1]])}
                  labels={matrix?.labels ?? undefined}
                  classes={classes}
                  axisLabels={["PC1", "PC2"]}
                  title="X projetado em PC1 × PC2"
                />
              ) : null}
            </>
          ) : (
            <EmptyHint>Clique em <strong>Calcular</strong> para rodar PCA.</EmptyHint>
          )}
        </div>
      ) : null}

      {tab === "svd" ? (
        <div className="space-y-6">
          <StepNarrative
            title="SVD — X = U Σ Vᵀ"
            formula="X = U \Sigma V^\top, \quad X_k = U_{:,1:k} \Sigma_{1:k} V_{1:k,:}^\top"
            intuition={
              <>
                Toda matriz se fatora em rotação (V), escalonamento (Σ) e rotação (U). Os mesmos
                vetores do PCA aparecem em V<sup>T</sup>, e σ<sub>i</sub> = √((n−1)·λ<sub>i</sub>).
                Truncar para k componentes dá a melhor aproximação de posto k em norma Frobenius
                (Eckart-Young).
              </>
            }
            example={
              <>
                Numa imagem (matriz de pixels), reter só os 50 maiores σ comprime a imagem
                preservando o essencial. É o mesmo princípio: descartar dimensões de baixa energia.
              </>
            }
            readHint={
              <>
                O <strong>erro Frobenius</strong> é ‖X − X<sub>k</sub>‖<sub>F</sub>. Aumente k →
                erro cai. Quando os primeiros σ são muito maiores que os demais, k pequeno já
                aproxima X muito bem.
              </>
            }
          />
          {svdR ? (
            <Plot
              data={[
                {
                  type: "bar",
                  x: svdR.S.map((_, i) => `σ${i + 1}`),
                  y: svdR.S,
                  marker: { color: "#7c3aed" },
                },
              ]}
              layout={{
                title: { text: `Valores singulares (erro Frobenius = ${svdR.reconstruction_error.toFixed(3)})` },
                height: 280,
                margin: { l: 60, r: 20, t: 40, b: 40 },
              }}
              useResizeHandler
              style={{ width: "100%" }}
              config={{ displayModeBar: false, responsive: true }}
            />
          ) : (
            <EmptyHint>Clique em <strong>Calcular</strong> para rodar SVD.</EmptyHint>
          )}
        </div>
      ) : null}

      {tab === "lda" ? (
        <div className="space-y-6">
          <StepNarrative
            title="LDA — maximizar separação entre classes"
            formula="\max_{\mathbf{w}} \frac{\mathbf{w}^\top S_b \mathbf{w}}{\mathbf{w}^\top S_w \mathbf{w}}"
            intuition={
              <>
                Diferente do PCA, LDA usa os rótulos: encontra direções que afastam as médias das
                classes (S<sub>b</sub>) enquanto mantêm pontos da mesma classe juntos (S<sub>w</sub>).
                Resolve um problema de <Term slug="autovetor">autovalores generalizados</Term> em
                S<sub>w</sub><sup>−1</sup>S<sub>b</sub>.
              </>
            }
            example={
              <>
                Imagine 2 classes em 2D que se sobrepõem no eixo x mas se separam no eixo y. PCA,
                que ignora rótulos, talvez escolha o eixo x (mais variância total). LDA escolhe o
                eixo y — o que efetivamente separa.
              </>
            }
            readHint={
              <>
                Para K classes, LDA dá até K−1 direções. Se as classes formam clusters bem
                definidos no scatter LD1×LD2, classificação linear deve funcionar bem em seguida.
              </>
            }
          />
          {ldaR ? (
            <ScatterProjection
              X={ldaR.X_proj.map((r) => [r[0], r[1] ?? 0])}
              labels={matrix?.labels ?? undefined}
              classes={ldaR.classes}
              axisLabels={["LD1", "LD2"]}
              title="Projeção LDA"
            />
          ) : (
            <EmptyHint>
              Clique em <strong>Calcular</strong>. Precisa de ao menos 2 classes rotuladas.
            </EmptyHint>
          )}
        </div>
      ) : null}

      {tab === "compare" ? (
        <div className="space-y-6">
          <StepNarrative
            title="PCA × LDA lado a lado"
            intuition={
              <>
                Mesmo dado, duas projeções 2D. PCA prioriza variância total (não-supervisionado);
                LDA prioriza separação de classes (supervisionado). Compare visualmente: onde os
                clusters de classes ficam mais distintos?
              </>
            }
            readHint={
              <>
                Se LDA separa melhor que PCA, o sinal de classe está em direções de variância
                baixa — comum quando geografia/escala dominam X e a classe está num eixo
                secundário.
              </>
            }
          />
          <div className="grid gap-4 lg:grid-cols-2">
            {pcaR ? (
              <ScatterProjection
                X={pcaR.X_proj.map((r) => [r[0], r[1] ?? 0])}
                labels={matrix?.labels ?? undefined}
                classes={classes}
                axisLabels={["PC1", "PC2"]}
                title="PCA"
              />
            ) : (
              <EmptyHint>PCA pendente — clique em Calcular.</EmptyHint>
            )}
            {ldaR ? (
              <ScatterProjection
                X={ldaR.X_proj.map((r) => [r[0], r[1] ?? 0])}
                labels={matrix?.labels ?? undefined}
                classes={ldaR.classes}
                axisLabels={["LD1", "LD2"]}
                title="LDA"
              />
            ) : (
              <EmptyHint>LDA pendente — precisa de classes rotuladas.</EmptyHint>
            )}
          </div>
        </div>
      ) : null}
    </>
  );
}

function PcaInsight({ ratio }: { ratio: number[] }) {
  if (ratio.length === 0) return null;
  const cum: number[] = [];
  let acc = 0;
  for (const v of ratio) {
    acc += v;
    cum.push(acc);
  }
  const top2 = cum[Math.min(1, cum.length - 1)] ?? 0;
  const effectiveRank = ratio.filter((v) => v > 1e-6).length;
  const isLowRank = effectiveRank <= 2 && top2 > 0.99;
  return (
    <DataContext title="Sobre a estrutura intrínseca">
      <ul className="space-y-1.5">
        <li>
          As 2 primeiras componentes explicam <strong>{(top2 * 100).toFixed(1)}%</strong> da
          variância total.
        </li>
        <li>
          Posto efetivo (autovalores &gt; 0) ≈ <strong>{effectiveRank}</strong> de {ratio.length}{" "}
          dimensões pedidas.
        </li>
        {isLowRank ? (
          <li>
            Seus dados moram essencialmente num plano 2D — sinal típico de KML <em>só com Points</em>,
            onde as features não-geográficas são constantes. Visualizar PC1×PC2 não perde quase nada.
          </li>
        ) : (
          <li>
            Estrutura genuinamente multidimensional. Cortar para 2D perde informação — considere
            usar k=3 ou olhar a soma cumulativa antes de reduzir.
          </li>
        )}
      </ul>
    </DataContext>
  );
}

function uniqueLabels(labels: (string | null)[] | undefined): string[] | undefined {
  if (!labels) return undefined;
  const set = new Set<string>();
  labels.forEach((l) => l && set.add(l));
  return Array.from(set).sort();
}
