# Álgebra Linear · KML/KMZ

Ferramenta educacional **interativa** para aprender álgebra linear aplicada a
**classificação de objetos geográficos** (pontos, linhas, polígonos) extraídos
de arquivos **KML/KMZ**.

O aluno carrega um KML real e percorre um pipeline passo a passo:

1. **Upload** — parse do KML/KMZ
2. **Matriz X** — features numéricas em heatmap
3. **Padronizar** — z-score (μ, σ por coluna)
4. **Reduzir** — PCA · SVD · LDA (com autovalores, autovetores, valores singulares)
5. **Classificar** — SVM linear ou LogReg (hiperplano `w·x + b = 0`)
6. **Mapa** — placemarks coloridos pela classe predita (Mapbox GL JS)

Cada etapa traz a fórmula em KaTeX e a operação numérica equivalente, para que
a álgebra linear e a visualização andem juntas.

## Stack

| Camada    | Tecnologia                                                          |
| --------- | ------------------------------------------------------------------- |
| Frontend  | Next.js 16 (App Router), TypeScript, Tailwind, Mapbox GL, Plotly, KaTeX, Zustand |
| Backend   | FastAPI, NumPy, scikit-learn, parser KML/KMZ próprio (ElementTree + zipfile) |
| Modelos   | SVM linear, LogReg, PCA / SVD / LDA "from scratch" com NumPy        |

## Estrutura

```
algebra-linear/
├── backend/                  # FastAPI + NumPy + sklearn
│   ├── app/
│   │   ├── main.py           # CORS + routers
│   │   ├── store.py          # estado in-memory por sessão
│   │   ├── schemas.py        # pydantic
│   │   ├── core/
│   │   │   ├── kml_parser.py # KML + KMZ
│   │   │   ├── features.py   # extratores por geometria
│   │   │   ├── linalg.py     # PCA/SVD/LDA com NumPy
│   │   │   └── models.py     # SVM / LogReg wrappers
│   │   └── routes/           # upload, matrix, standardize, reduce, classify
│   └── tests/                # pytest + KML fixture
└── frontend/
    ├── app/                  # rotas App Router (upload, matriz, padronizar, reducao, classificar, mapa)
    ├── components/           # MapView, MatrixView, ScatterProjection, StepNarrative…
    └── lib/                  # api, types, store (zustand), utils
```

## Setup

### Pré-requisitos

- Python ≥ 3.12, [uv](https://github.com/astral-sh/uv)
- Node ≥ 20, npm
- Conta Mapbox + token público (`pk.*`)

### Backend

```bash
cd backend
uv sync
uv run pytest             # 24 testes (parser, features, linalg, API)
uv run uvicorn app.main:app --reload --port 8000
```

API em `http://127.0.0.1:8000` (Swagger em `/docs`).

### Frontend

```bash
cd frontend
cp .env.local.example .env.local
# edite .env.local e preencha NEXT_PUBLIC_MAPBOX_TOKEN
npm install
npm run dev
```

App em `http://localhost:3000`.

## Verificação end-to-end (manual)

1. Inicie backend e frontend (acima).
2. Acesse `http://localhost:3000` e carregue `backend/tests/fixtures/sample.kml`
   (3 postes, 3 rotas, 3 terrenos, todos rotulados via `ExtendedData/class`).
3. Percorra as etapas: matriz → padronizar → redução (PCA/SVD/LDA) → classificar
   (SVM ou LogReg) → mapa. Espere accuracy = 1.0 no fixture trivialmente separável.

Smoke test via curl (com o backend rodando):

```bash
SID=$(curl -fsS -X POST http://127.0.0.1:8000/api/upload \
  -F "file=@backend/tests/fixtures/sample.kml" | jq -r .session_id)
curl -fsS -X POST http://127.0.0.1:8000/api/session/$SID/standardize > /dev/null
curl -fsS -X POST http://127.0.0.1:8000/api/session/$SID/pca \
  -H 'content-type: application/json' -d '{"k":2}' | jq .explained_variance_ratio
curl -fsS -X POST http://127.0.0.1:8000/api/session/$SID/train \
  -H 'content-type: application/json' -d '{"model":"logreg"}' | jq .accuracy
```

## Features extraídas por geometria

| Tipo         | Features                                                         |
| ------------ | ---------------------------------------------------------------- |
| Point        | `centroid_lon`, `centroid_lat`, `is_point`                       |
| LineString   | `length_m`, `n_vertices`, `bearing_mean_deg`, `sinuosity`, `is_line` |
| Polygon      | `area_m2`, `perimeter_m`, `compactness` (4πA/P²), `n_vertices`, `is_polygon` |

Estratégia de rotulagem (em ordem):
1. `ExtendedData/<Data name="class|label|category">`
2. Nome da `Folder` que contém o placemark
3. Sem rótulo → modo guiado (rotular pelo mapa) *(futuro)*

## Decisões / limitações

- **PCA/SVD/LDA "from scratch"** em `core/linalg.py` (NumPy) — propósito didático;
  testes comparam com `sklearn.decomposition` para correção.
- **Storage in-memory** (`app/store.py`): perde estado no restart. Trocar por
  Redis/SQLite quando precisar persistir multi-usuário.
- **Apenas modelos lineares** + redução dimensional — não-lineares (RF/XGBoost/MLP)
  ficaram fora do escopo educacional.
- **Geometria sem MultiGeometry recursivo** — pega a primeira Point/LineString/Polygon
  encontrada dentro de cada `<Placemark>`.

## Próximos passos sugeridos

- Rotulagem manual via clique no mapa quando o KML não traz `class`
- Animação do gradiente descendente da LogReg (épocas × loss)
- Slider `k` ao vivo na SVD reconstruindo `X_k = U_k Σ_k V_k^T` na matriz heatmap
- Tour guiado (popovers) com narrativa estilo "aula"
