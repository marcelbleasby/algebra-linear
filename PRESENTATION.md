# Apresentação — Álgebra Linear aplicada a KML/KMZ

**Duração alvo:** 15–20 min · **Público:** acadêmico (professor + turma) · **Formato:** roteiro slide-a-slide

Cada slide traz: **título**, **bullets** (o que aparece no slide) e **notas** (o que o apresentador fala). Fórmulas em LaTeX inline.

---

## Slide 1 — Capa

**Bullets**
- Álgebra Linear em ação: classificando geometrias de KML/KMZ
- Pipeline interativo: Upload → Matriz → Padronizar → Reduzir → Classificar → Mapa
- Autor / disciplina / data

**Notas**
- Abrir contextualizando: KML é o formato do Google Earth — pontos, linhas e polígonos georreferenciados. Vamos extrair *features* numéricas dessas geometrias e usar álgebra linear para classificá-las.
- Promessa: ao final, cada conceito da disciplina (matriz, autovalor, projeção, hiperplano) aparece com uma operação numérica concreta na tela.

---

## Slide 2 — Problema e motivação

**Bullets**
- Dado um KML real (postes, rotas, terrenos), prever a classe de cada placemark
- Geometria heterogênea (Point / LineString / Polygon) → mesmo espaço vetorial $\mathbb{R}^d$
- Por que álgebra linear? toda a pipeline (padronização, PCA, SVM linear) é multiplicação matricial

**Notas**
- Recorte didático: rejeitamos modelos não-lineares (RF, MLP) de propósito. Queremos que toda operação seja inspeccionável como produto matriz-vetor.
- "From scratch" com NumPy → o aluno vê $X^\top X$, SVD, autovetores acontecendo, não só `model.fit()`.

---

## Slide 3 — Visão do pipeline

**Bullets**
- 6 etapas, cada uma é uma rota da API e uma página no frontend
- $\text{KML} \to X \in \mathbb{R}^{n\times d} \to Z \to X_{\text{red}} \in \mathbb{R}^{n\times k} \to \hat{y} \to \text{mapa}$
- Em cada etapa: fórmula em KaTeX + valor numérico equivalente

**Notas**
- Diagrama horizontal do fluxo. Cada caixa = um conceito de álgebra linear materializado.
- Stack: Next.js 16 + FastAPI + NumPy. Frontend e backend conversam por JSON; estado por sessão no servidor.

---

## Slide 4 — Extração de features por geometria

**Bullets**
- **Point:** `centroid_lon`, `centroid_lat`, `is_point`
- **LineString:** `length_m`, `n_vertices`, `bearing_mean_deg`, `sinuosity`, `is_line`
- **Polygon:** `area_m2`, `perimeter_m`, `compactness` $= 4\pi A / P^2$, `n_vertices`, `is_polygon`
- União produz vetor $x_i \in \mathbb{R}^d$ por placemark

**Notas**
- Compactness ∈ (0, 1]: 1 = círculo perfeito. Mostra como uma propriedade geométrica vira coordenada num espaço vetorial.
- Flags `is_point` / `is_line` / `is_polygon` codificam tipo como one-hot — ainda álgebra linear.

---

## Slide 5 — A matriz de dados $X$

**Bullets**
- Empilhando todos os $x_i$: $X \in \mathbb{R}^{n \times d}$
- Linhas = placemarks, colunas = features
- Visualização: heatmap interativo (Plotly)

**Notas**
- Aqui o aluno já vê *matriz* concreta — não é abstração, são números do KML dele.
- Discutir escala: `area_m2` pode ser $10^6$, `compactness` $\le 1$. Motiva o próximo slide.

---

## Slide 6 — Padronização (z-score)

**Bullets**
- $\mu_j = \frac{1}{n}\sum_i X_{ij}$, $\sigma_j^2 = \frac{1}{n}\sum_i (X_{ij} - \mu_j)^2$
- $Z_{ij} = \dfrac{X_{ij} - \mu_j}{\sigma_j}$
- Resultado: $\mathbb{E}[Z_{:,j}] = 0$, $\text{Var}(Z_{:,j}) = 1$

**Notas**
- Sem padronizar, PCA é dominado pela feature de maior variância bruta (área em m²).
- Mostrar heatmap antes/depois — colunas ganham mesma "intensidade" visual.

---

## Slide 7 — Redução: PCA via decomposição espectral

**Bullets**
- Matriz de covariância: $C = \frac{1}{n-1} Z^\top Z$
- Autovalores/autovetores: $C v_j = \lambda_j v_j$
- Projeção: $X_{\text{PCA}} = Z V_k$ onde $V_k$ = top-$k$ autovetores
- Variância explicada: $\dfrac{\lambda_j}{\sum_l \lambda_l}$

**Notas**
- Conexão direta com a aula de autovalores: aqui eles "aparecem" classificando direções de máxima variância.
- Mostrar scree plot — quantas componentes capturam 95% da variância.

---

## Slide 8 — Redução: SVD

**Bullets**
- $Z = U \Sigma V^\top$ com $U \in \mathbb{R}^{n\times n}$, $\Sigma$ diagonal, $V \in \mathbb{R}^{d\times d}$
- Truncar: $Z_k = U_k \Sigma_k V_k^\top$ → aproximação ótima de posto $k$ (Eckart–Young)
- Relação com PCA: $V$ da SVD = autovetores de $Z^\top Z$; $\sigma_j^2 = (n-1)\lambda_j$

**Notas**
- Vender SVD como "PCA sem precisar formar $Z^\top Z$" — numericamente mais estável.
- Demonstrar reconstrução $X_k$ com $k$ pequeno: heatmap "borrado" preservando estrutura.

---

## Slide 9 — Redução: LDA (supervisionada)

**Bullets**
- Espalhamento entre-classes $S_B$ e dentro-de-classe $S_W$
- Maximizar $J(w) = \dfrac{w^\top S_B w}{w^\top S_W w}$
- Solução: autovetores de $S_W^{-1} S_B$
- Diferença vs PCA: LDA usa $y$, projeta para separar classes — não para preservar variância

**Notas**
- Contrastar visualmente: scatter PCA vs LDA no mesmo dataset. LDA "abre" as classes.
- Limite: no máximo $C - 1$ componentes ($C$ = nº de classes).

---

## Slide 10 — Classificação: SVM linear

**Bullets**
- Hiperplano: $w \cdot x + b = 0$
- Margem máxima: $\min_{w,b} \tfrac{1}{2}\|w\|^2$ s.a. $y_i(w \cdot x_i + b) \ge 1$
- Predição: $\hat{y} = \operatorname{sign}(w \cdot x + b)$
- Vetor $w$ é combinação linear dos vetores de suporte

**Notas**
- Mostrar no scatter 2D (após PCA/LDA) a reta com margem. Pontos sobre a margem = vetores de suporte.
- Linear de propósito: $w$ é interpretável — coeficientes nos eixos PCA/LDA.

---

## Slide 11 — Classificação: Regressão Logística

**Bullets**
- $P(y=1 \mid x) = \sigma(w \cdot x + b)$, $\sigma(z) = \dfrac{1}{1 + e^{-z}}$
- Loss (cross-entropy): $\mathcal{L} = -\sum_i [y_i \log p_i + (1-y_i)\log(1-p_i)]$
- Otimização: gradiente descendente sobre $w$, $b$
- Fronteira de decisão também é linear

**Notas**
- Comparar com SVM: mesmo hiperplano, função-objetivo diferente. LogReg dá *probabilidade*, SVM dá *margem*.
- Toda atualização é $w \leftarrow w - \eta \nabla_w \mathcal{L}$ — produto matriz-vetor.

---

## Slide 12 — Mapa: voltando ao espaço geográfico

**Bullets**
- Cada placemark recebe cor = classe predita $\hat{y}_i$
- Mapbox GL JS desenha pontos, linhas e polígonos com `paint` por classe
- Confronto visual: predito × rótulo verdadeiro

**Notas**
- Fecha o ciclo: saímos de geometria, fomos a $\mathbb{R}^d$, fizemos álgebra, voltamos ao mapa.
- Erros geralmente aparecem em regiões onde features se sobrepõem — discutir com a turma.

---

## Slide 13 — Demo ao vivo

**Bullets**
- Fixture: `backend/tests/fixtures/sample.kml` (3 postes, 3 rotas, 3 terrenos)
- Percurso: upload → matriz → padronizar → PCA(k=2) → SVM → mapa
- Métrica esperada no fixture: accuracy = 1.0 (caso trivialmente separável)

**Notas**
- Se internet/Mapbox falhar, ter screenshots de cada etapa em backup.
- Mostrar Swagger (`/docs`) rapidamente — todo passo é uma rota REST inspecionável.

---

## Slide 14 — Validação e testes

**Bullets**
- 24 testes pytest: parser KML/KMZ, extratores de feature, álgebra linear, rotas
- `core/linalg.py` (PCA/SVD/LDA from scratch) cruzado com `sklearn.decomposition`
- Smoke test via curl no README

**Notas**
- A garantia de correção vem de comparar nossa implementação NumPy com sklearn — diferença abaixo de tolerância numérica.
- Isso permite usar a versão "didática" sem medo de estar ensinando errado.

---

## Slide 15 — Decisões, limitações, próximos passos

**Bullets**
- **Decisões:** modelos lineares + redução, NumPy puro, in-memory store
- **Limitações:** sem MultiGeometry recursivo, sem persistência multi-usuário, sem rotulagem interativa
- **Futuro:** rotular pelo mapa, animação do gradiente da LogReg, slider $k$ ao vivo na SVD, tour guiado

**Notas**
- Limitar escopo foi pedagógico, não técnico — trocar in-memory por Redis é trivial.
- Próximos passos abrem ganchos para trabalhos da turma / TCC.

---

## Slide 16 — Encerramento

**Bullets**
- Toda etapa do app = um conceito de álgebra linear visível e tocável
- Repositório, README, fixture e testes disponíveis
- Perguntas?

**Notas**
- Reforçar mensagem: álgebra linear não é abstração, é o motor de pipelines de ML que rodam em produção.
- Convidar para abrir `core/linalg.py` e ler — são ~150 linhas de NumPy.

---

## Anexo A — Mapeamento conceito → arquivo

| Conceito | Arquivo |
| --- | --- |
| Parse KML/KMZ | `backend/app/core/kml_parser.py` |
| Features por geometria | `backend/app/core/features.py` |
| PCA / SVD / LDA (NumPy) | `backend/app/core/linalg.py` |
| SVM / LogReg | `backend/app/core/models.py` |
| Rotas FastAPI | `backend/app/routes/` |
| Heatmap da matriz | `frontend/components/MatrixView.tsx` |
| Scatter projeção | `frontend/components/ScatterProjection.tsx` |
| Mapa Mapbox | `frontend/components/MapView.tsx` |

## Anexo B — Comandos rápidos para a demo

```bash
# Backend
cd backend && uv run uvicorn app.main:app --reload --port 8000

# Frontend (outro terminal)
cd frontend && npm run dev

# Smoke test
SID=$(curl -fsS -X POST http://127.0.0.1:8000/api/upload \
  -F "file=@backend/tests/fixtures/sample.kml" | jq -r .session_id)
curl -fsS -X POST http://127.0.0.1:8000/api/session/$SID/standardize > /dev/null
curl -fsS -X POST http://127.0.0.1:8000/api/session/$SID/pca \
  -H 'content-type: application/json' -d '{"k":2}' | jq .explained_variance_ratio
curl -fsS -X POST http://127.0.0.1:8000/api/session/$SID/train \
  -H 'content-type: application/json' -d '{"model":"logreg"}' | jq .accuracy
```
