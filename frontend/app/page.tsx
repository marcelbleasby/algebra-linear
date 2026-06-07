"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { UploadCloud } from "lucide-react";
import Link from "next/link";

import { uploadFile } from "@/lib/api";
import { useApp } from "@/lib/store";
import { StepNarrative } from "@/components/StepNarrative";
import { ErrorBanner } from "@/components/Feedback";
import { Term } from "@/components/Term";

export default function HomePage() {
  const router = useRouter();
  const setUpload = useApp((s) => s.setUpload);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);

  async function onFile(file: File) {
    setBusy(true);
    setError(null);
    try {
      const r = await uploadFile(file);
      setUpload(r.session_id, r.geojson, r.feature_names, r.has_labels, r.n_objects);
      router.push("/matriz");
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-3xl font-bold tracking-tight">Álgebra Linear aplicada a KML/KMZ</h1>
        <p className="mt-2 max-w-3xl text-base text-slate-600 dark:text-slate-400">
          Carregue um arquivo de placemarks geográficos. Cada Placemark (ponto, linha ou polígono) vira
          uma linha de uma <Term slug="matriz" /> X que você verá ser padronizada, decomposta
          (<Term slug="pca" /> / <Term slug="svd" /> / <Term slug="lda" />) e classificada por{" "}
          <Term slug="svm" /> ou <Term slug="logreg" />.
        </p>
      </header>

      <label
        className={`flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-slate-300 bg-white p-10 text-center transition-colors hover:border-slate-400 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-slate-500 ${
          busy ? "opacity-60" : ""
        }`}
      >
        <UploadCloud className="size-10 text-slate-500" aria-hidden />
        <span className="text-sm font-medium">
          {busy ? "Processando arquivo…" : "Clique ou arraste um .kml / .kmz aqui"}
        </span>
        <span className="text-xs text-slate-500">
          Suporta ExtendedData (Data e SimpleData/Schema). Rótulo é detectado em{" "}
          <code>class</code>, <code>label</code>, <code>category</code> ou nome da pasta.
        </span>
        <input
          type="file"
          accept=".kml,.kmz,application/vnd.google-earth.kml+xml,application/vnd.google-earth.kmz"
          className="hidden"
          disabled={busy}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onFile(f);
          }}
        />
      </label>

      <ErrorBanner error={error} />

      <div className="grid gap-4 md:grid-cols-2">
        <StepNarrative
          title="O que vai acontecer"
          formula="X \in \mathbb{R}^{n \times d}, \quad y \in \{c_1, \dots, c_K\}^n"
          intuition={
            <>
              Cada um dos <em>n</em> placemarks vira um vetor de <em>d</em>{" "}
              <Term slug="feature">features</Term> numéricas (área, perímetro, comprimento,
              sinuosidade…). Se o KML tiver <code>class</code>/<code>label</code> em{" "}
              <code>ExtendedData</code>, usamos isso como rótulo y.
            </>
          }
        />
        <StepNarrative
          title="Roteiro"
          intuition={
            <ol className="list-decimal space-y-1 pl-5">
              <li><strong>Matriz</strong> — vê X cru</li>
              <li><strong>Padronizar</strong> — z-score por coluna</li>
              <li><strong>Reduzir</strong> — PCA, SVD, LDA (com PCA × LDA lado a lado)</li>
              <li><strong>Classificar</strong> — SVM ou LogReg, com fronteira no plano PCA</li>
              <li><strong>Mapa</strong> — placemarks coloridos pela classe predita</li>
            </ol>
          }
        >
          Tem dúvida em algum termo? Hover qualquer <em>palavra sublinhada</em> para uma definição
          curta, ou abra o{" "}
          <Link href="/glossario" className="text-blue-600 hover:underline dark:text-blue-400">
            glossário completo
          </Link>
          .
        </StepNarrative>
      </div>
    </div>
  );
}
