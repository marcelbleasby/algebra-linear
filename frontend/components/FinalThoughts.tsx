"use client";

import { useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";

import type { ModelKind, ModelRun } from "@/lib/store";
import type { MatrixResponse } from "@/lib/types";
import { Term } from "@/components/Term";
import { cn } from "@/lib/utils";

type Props = {
  runs: Partial<Record<ModelKind, ModelRun>>;
  matrix: MatrixResponse | null;
};

const LABEL: Record<ModelKind, string> = {
  svm: "SVM linear",
  logreg: "LogReg",
  xgboost: "XGBoost",
};

export function FinalThoughts({ runs, matrix }: Props) {
  type TabId = "leitura" | "porque" | "limites" | "proximos";
  const [tab, setTab] = useState<TabId>("leitura");

  const stats = useMemo(() => {
    const accs = (Object.keys(runs) as ModelKind[]).map((k) => ({
      kind: k,
      acc: runs[k]!.train.accuracy,
    }));
    const sorted = [...accs].sort((a, b) => b.acc - a.acc);
    const best = sorted[0];
    const worst = sorted[sorted.length - 1];
    const gap = best && worst ? best.acc - worst.acc : 0;

    let svmLogregAgree: number | null = null;
    const svm = runs.svm, lr = runs.logreg, xgb = runs.xgboost;
    if (svm && lr) {
      let a = 0;
      svm.predictions.ids.forEach((id, i) => {
        const j = lr.predictions.ids.indexOf(id);
        if (j >= 0 && svm.predictions.predictions[i] === lr.predictions.predictions[j]) a++;
      });
      svmLogregAgree = a / svm.predictions.ids.length;
    }
    let xgbAgreesLinear: number | null = null;
    if (xgb && svm) {
      let a = 0;
      xgb.predictions.ids.forEach((id, i) => {
        const j = svm.predictions.ids.indexOf(id);
        if (j >= 0 && xgb.predictions.predictions[i] === svm.predictions.predictions[j]) a++;
      });
      xgbAgreesLinear = a / xgb.predictions.ids.length;
    }

    let minorityClass: string | null = null;
    let minorityCount = 0;
    if (matrix) {
      const counts: Record<string, number> = {};
      matrix.labels.forEach((l) => {
        if (l) counts[l] = (counts[l] ?? 0) + 1;
      });
      const entries = Object.entries(counts).sort((a, b) => a[1] - b[1]);
      if (entries.length > 0) {
        minorityClass = entries[0][0];
        minorityCount = entries[0][1];
      }
    }

    let topFeature: { name: string; value: number } | null = null;
    if (xgb?.train.feature_importances && xgb.train.feature_names) {
      const arr = xgb.train.feature_names.map((n, i) => ({
        name: n,
        value: xgb.train.feature_importances![i],
      }));
      arr.sort((a, b) => b.value - a.value);
      topFeature = arr[0] ?? null;
    }

    return {
      best,
      worst,
      gap,
      svmLogregAgree,
      xgbAgreesLinear,
      minorityClass,
      minorityCount,
      topFeature,
    };
  }, [runs, matrix]);

  const tabs: { id: TabId; label: string }[] = [
    { id: "leitura", label: "Leitura dos números" },
    { id: "porque", label: "Por que isso acontece" },
    { id: "limites", label: "Limitações" },
    { id: "proximos", label: "Próximos passos" },
  ];

  return (
    <section className="overflow-hidden rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <header className="border-b border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-900/60">
        <h2 className="text-base font-semibold">Considerações finais</h2>
        <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
          Síntese dos três modelos: o que esperar, o que aprender, o que não confiar.
        </p>
      </header>

      <div className="flex flex-wrap gap-1 border-b border-slate-200 px-2 py-2 dark:border-slate-800">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={cn(
              "rounded-md px-3 py-1.5 text-sm transition-colors",
              tab === t.id
                ? "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900"
                : "text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="space-y-4 p-4 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
        {tab === "leitura" ? (
          <>
            <p>
              {stats.best && stats.worst && stats.best.kind !== stats.worst.kind ? (
                <>
                  Melhor modelo no treino: <strong>{LABEL[stats.best.kind]}</strong> (
                  {(stats.best.acc * 100).toFixed(1)}%). Pior:{" "}
                  <strong>{LABEL[stats.worst.kind]}</strong> ({(stats.worst.acc * 100).toFixed(1)}%).{" "}
                  Diferença = <strong>{(stats.gap * 100).toFixed(1)} pontos percentuais</strong>.
                </>
              ) : null}
            </p>
            {stats.svmLogregAgree !== null ? (
              <p>
                <strong>SVM e LogReg concordam em {(stats.svmLogregAgree * 100).toFixed(1)}%</strong>{" "}
                das predições — esperado, são ambos lineares e veem o mesmo X. Se discordassem
                muito, indicaria diferença de regularização ou margens mal definidas.
              </p>
            ) : null}
            {stats.xgbAgreesLinear !== null ? (
              <p>
                XGBoost concorda com SVM em <strong>{(stats.xgbAgreesLinear * 100).toFixed(1)}%</strong>.
                Quando essa concordância é alta, o problema é &ldquo;quase linear&rdquo;. Quando é
                baixa, há padrões não-lineares que só árvores capturam.
              </p>
            ) : null}
            {stats.minorityClass ? (
              <p>
                Classe minoritária: <code>{stats.minorityClass}</code> com {stats.minorityCount}{" "}
                exemplos. Olhe a matriz de confusão dela primeiro — é onde os lineares costumam
                falhar quando o problema é desbalanceado.
              </p>
            ) : null}
            {stats.topFeature ? (
              <p>
                Feature mais usada pelo XGBoost:{" "}
                <code className="rounded bg-slate-100 px-1 dark:bg-slate-800">
                  {stats.topFeature.name}
                </code>{" "}
                ({(stats.topFeature.value * 100).toFixed(1)}% da importância). Quando 1-2 features
                concentram a importância, suspeite que as demais são constantes ou redundantes.
              </p>
            ) : null}
          </>
        ) : null}

        {tab === "porque" ? (
          <>
            <p>
              <strong>Por que SVM ≈ LogReg?</strong> São duas formas de aprender um{" "}
              <Term slug="hiperplano" />. Mesma família funcional, diferem na função de perda
              (margem máxima vs verossimilhança). Em dados &ldquo;limpos&rdquo; geram fronteiras
              parecidas. Em dados com outliers, LogReg costuma ser mais influenciado.
            </p>
            <p>
              <strong>Por que XGBoost sobe a acurácia?</strong> Cada árvore faz cortes
              eixo-paralelos; somando M árvores, a fronteira ganha cantos, dobras e &ldquo;ilhas&rdquo;.
              Captura interações: regras tipo &ldquo;se feature A &gt; t₁ E feature B &lt; t₂&rdquo;
              que um modelo linear precisa simular indiretamente.
            </p>
            <p>
              <strong>Por que a acurácia do XGBoost no treino é tão alta?</strong> Modelos com
              muitas árvores e profundidade alta <em>memorizam</em> dados de treino. Isso não
              significa generalização — significa capacidade de decorar. Sem holdout (treino × teste
              separados) não dá pra distinguir aprendizado real de memorização.
            </p>
            <p>
              <strong>Por que latitude/longitude dominam aqui?</strong> O arquivo Itumbiara tem só
              Points. As features <code>length_m</code>, <code>area_m2</code>,{" "}
              <code>perimeter_m</code>, <code>sinuosity</code> ficam todas em zero — apenas
              <code>centroid_lat</code> e <code>centroid_lon</code> variam. Por isso PCA mostra só
              2 dimensões ativas e XGBoost concentra importância nelas.
            </p>
          </>
        ) : null}

        {tab === "limites" ? (
          <>
            <p>
              <strong>1. Sem teste, sem confiança.</strong> Toda acurácia mostrada é de treino. Um
              modelo pode acertar 100% no treino e fracassar em produção. Para medir generalização
              real precisaríamos separar holdout (ou cross-validation).
            </p>
            <p>
              <strong>2. Labels artificiais.</strong> Os rótulos <code>ctos_baixo/medio/alto</code>{" "}
              foram derivados do número no <em>nome</em> do placemark — não têm significado físico
              forte. Os modelos estão aprendendo &ldquo;onde fica cada faixa de IDs&rdquo;, não uma
              propriedade real de campo (tipo, fabricante, capacidade).
            </p>
            <p>
              <strong>3. Espaço de features limitado.</strong> Como o arquivo é só Points, 8 das 12
              features são zero/constantes. Em arquivos com linhas e polígonos misturados, ou com
              features categóricas (FABRICANTE, ESTACAO já presentes no SchemaData), os mesmos
              modelos teriam muito mais sinal para usar.
            </p>
            <p>
              <strong>4. Visualização 2D engana.</strong> Os mapas e o scatter PC1×PC2 são{" "}
              <em>projeções</em>. Modelos lineares vivem no espaço d-dim; o contour 2D é um
              recorte. Regiões que parecem mal separadas no plano podem estar bem separadas em
              outras direções.
            </p>
          </>
        ) : null}

        {tab === "proximos" ? (
          <>
            <p>
              <strong>Validar com holdout.</strong> Separar 70/30 treino/teste. Reportar acurácia
              no teste. Diferença grande entre treino e teste = overfitting; XGBoost é o mais
              suscetível.
            </p>
            <p>
              <strong>Enriquecer X com SchemaData.</strong> O parser agora já extrai{" "}
              <code>SimpleData</code>. Bastaria one-hot-encodar <code>FABRICANTE</code> e{" "}
              <code>ESTACAO</code> para dar aos modelos features categóricas reais — provavelmente
              muda muito o veredito.
            </p>
            <p>
              <strong>Trocar a tarefa.</strong> Em vez de inventar buckets por nome, usar uma
              feature de domínio como label: prever <code>FABRICANTE</code> a partir de geografia
              + ESTACAO, por exemplo. Aí o problema tem sentido prático.
            </p>
            <p>
              <strong>Curvas de aprendizado.</strong> Variar <code>n_estimators</code> e{" "}
              <code>max_depth</code> do XGBoost e ver acurácia vs complexidade. Mostraria onde
              memorização começa a dominar.
            </p>
          </>
        ) : null}
      </div>

      <details className="border-t border-slate-200 px-4 py-3 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">
        <summary className="flex cursor-pointer items-center gap-1 font-semibold">
          <ChevronDown className="size-3.5" aria-hidden />
          Resumo em uma linha
        </summary>
        <p className="mt-2">
          Acurácia alta no treino do XGBoost não é vitória, é alerta. SVM ≈ LogReg confirma que o
          problema linear capturável é capturado. A diferença entre eles e o XGBoost mede a
          quantidade de padrão não-linear no dataset — útil saber, mas só é &ldquo;ganho real&rdquo;
          se sobreviver a um conjunto de teste.
        </p>
      </details>
    </section>
  );
}
