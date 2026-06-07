export type TermDef = {
  slug: string;
  title: string;
  short: string; // 1-2 frases, tooltip
  long: string; // página completa
  formula?: string;
  related?: string[];
};

export const TERMS: Record<string, TermDef> = {
  vetor: {
    slug: "vetor",
    title: "Vetor",
    short:
      "Lista ordenada de números. Cada placemark vira um vetor de d features.",
    long: "Em ℝ^d, um vetor é uma lista ordenada de d números reais. Aqui, cada placemark do KML vira um vetor cujas entradas são features numéricas (área, perímetro, lat, lon, etc.). A coleção de n vetores empilhados forma a matriz X ∈ ℝ^{n×d}.",
    formula: "\\mathbf{x} = (x_1, x_2, \\dots, x_d)^\\top \\in \\mathbb{R}^d",
    related: ["matriz", "feature"],
  },
  matriz: {
    slug: "matriz",
    title: "Matriz",
    short:
      "Tabela n×d. Cada linha é um objeto, cada coluna uma feature.",
    long: "Uma matriz X ∈ ℝ^{n×d} reúne n vetores-linha (objetos). Operações de álgebra linear (multiplicação por matriz, decomposições) atuam sobre todos os objetos simultaneamente — é o que permite vetorizar cálculos em NumPy.",
    formula: "X = \\begin{bmatrix} \\mathbf{x}_1^\\top \\\\ \\vdots \\\\ \\mathbf{x}_n^\\top \\end{bmatrix} \\in \\mathbb{R}^{n \\times d}",
    related: ["vetor"],
  },
  feature: {
    slug: "feature",
    title: "Feature",
    short: "Coluna da matriz X. Atributo numérico extraído de cada objeto.",
    long: "Cada coluna de X é uma feature: uma medida única (área, sinuosidade, longitude…) que aplicamos a todo objeto. Modelos lineares assumem que combinações lineares ponderadas das features bastam para predizer a classe.",
    related: ["vetor", "matriz"],
  },
  padronizacao: {
    slug: "padronizacao",
    title: "Padronização (z-score)",
    short:
      "Subtrai média e divide pelo desvio. Coluna passa a ter μ=0 e σ=1.",
    long: "Sem padronização, features em escalas diferentes (área em m² vs sinuosidade adimensional) confundem o cálculo da covariância e distorcem distâncias. Após z-score, cada coluna fica em pé de igualdade.",
    formula: "z_{i,j} = \\frac{x_{i,j} - \\mu_j}{\\sigma_j}",
    related: ["media", "desvio", "covariancia"],
  },
  media: {
    slug: "media",
    title: "Média (μ)",
    short: "Centro da nuvem de pontos em cada coluna.",
    long: "μ_j = (1/n) Σ_i X_{i,j}. Subtrair a média de cada coluna centraliza a nuvem na origem — pré-requisito do PCA.",
    formula: "\\mu_j = \\frac{1}{n}\\sum_{i=1}^{n} X_{i,j}",
  },
  desvio: {
    slug: "desvio",
    title: "Desvio-padrão (σ)",
    short: "Espalhamento da coluna em torno da média.",
    long: "σ_j é a raiz quadrada da variância da coluna j. Dividir por σ_j coloca todas as colunas na mesma escala adimensional.",
    formula: "\\sigma_j = \\sqrt{\\frac{1}{n}\\sum_{i=1}^{n} (X_{i,j} - \\mu_j)^2}",
  },
  covariancia: {
    slug: "covariancia",
    title: "Matriz de covariância (Σ)",
    short: "Σ ∈ ℝ^{d×d}. Entrada (i,j) mede como features i e j variam juntas.",
    long: "A covariância entre duas features é positiva se elas crescem juntas, negativa se uma cresce enquanto a outra cai, zero se são independentes. A diagonal contém as variâncias. PCA decompõe essa matriz para achar direções de máxima variância.",
    formula: "\\Sigma = \\frac{1}{n-1} X_c^\\top X_c",
    related: ["padronizacao", "autovetor", "pca"],
  },
  autovetor: {
    slug: "autovetor",
    title: "Autovetor / Autovalor",
    short:
      "Direção que a matriz só estica: Av = λv. λ é quanto estica.",
    long: "Se Av = λv, v é autovetor e λ autovalor de A. PCA usa os autovetores da matriz de covariância: cada um é uma direção no espaço de features, e o autovalor associado é a variância capturada naquela direção. Os k maiores λ definem o melhor subespaço k-dimensional para representar X.",
    formula: "A\\mathbf{v} = \\lambda \\mathbf{v}",
    related: ["covariancia", "pca", "svd"],
  },
  pca: {
    slug: "pca",
    title: "PCA — Análise de Componentes Principais",
    short:
      "Acha eixos ortogonais que maximizam variância. Reduz d para k preservando informação.",
    long: "PCA decompõe Σ em autovetores ortonormais ordenados por autovalor decrescente. Projetando X nos k maiores, retemos a maior fração possível de variância em k dimensões. Útil para visualizar (k=2 ou 3) e para remover ruído (descartar dims de baixa variância).",
    formula: "\\Sigma\\mathbf{v}_i = \\lambda_i \\mathbf{v}_i,\\quad X_\\text{proj} = X_c V_k",
    related: ["covariancia", "autovetor", "svd"],
  },
  svd: {
    slug: "svd",
    title: "SVD — Decomposição em Valores Singulares",
    short: "Fatora X em U Σ Vᵀ. Generaliza PCA para matrizes não-quadradas.",
    long: "Toda matriz X ∈ ℝ^{n×d} pode ser escrita como X = U Σ Vᵀ, com U,V ortogonais e Σ diagonal não-negativa. Os valores singulares σ_i = √λ_i da covariância de X. Truncar para k componentes dá X_k = U_k Σ_k V_k^T, a melhor aproximação de posto k segundo a norma de Frobenius (teorema de Eckart-Young).",
    formula: "X = U \\Sigma V^\\top",
    related: ["pca", "autovetor"],
  },
  lda: {
    slug: "lda",
    title: "LDA — Análise Discriminante Linear",
    short:
      "Acha direções que separam classes ao máximo, em vez de só maximizar variância.",
    long: "Enquanto PCA ignora rótulos, LDA usa-os: maximiza a razão de dispersão entre classes (S_b) sobre dispersão dentro de classes (S_w). Resolve o problema de autovalores generalizados S_w^{-1} S_b. Para K classes, dá até K-1 direções discriminantes.",
    formula: "\\max_{\\mathbf{w}} \\frac{\\mathbf{w}^\\top S_b \\mathbf{w}}{\\mathbf{w}^\\top S_w \\mathbf{w}}",
    related: ["pca", "covariancia"],
  },
  hiperplano: {
    slug: "hiperplano",
    title: "Hiperplano",
    short:
      "Subespaço de dimensão d−1 que divide ℝ^d em dois lados. Equação: w·x + b = 0.",
    long: "Em 2D é uma reta, em 3D um plano. Classificadores lineares (SVM, LogReg) aprendem o vetor normal w e o deslocamento b que melhor separam as classes. O sinal de w·x + b decide o lado.",
    formula: "\\mathbf{w} \\cdot \\mathbf{x} + b = 0",
    related: ["svm", "logreg"],
  },
  svm: {
    slug: "svm",
    title: "SVM — Support Vector Machine",
    short:
      "Acha o hiperplano que maximiza a margem entre classes. Robusto a outliers fora da margem.",
    long: "SVM linear procura w, b que separem as classes com a maior distância possível entre o hiperplano e os pontos mais próximos (os vetores de suporte). O parâmetro C controla o trade-off entre largura da margem e tolerância a erros.",
    formula: "\\min_{\\mathbf{w},b} \\tfrac{1}{2}\\|\\mathbf{w}\\|^2 + C \\sum_i \\xi_i",
    related: ["hiperplano", "logreg"],
  },
  logreg: {
    slug: "logreg",
    title: "Regressão Logística",
    short:
      "Modela P(classe | x) via sigmoide aplicada a w·x + b. Probabilidades calibradas.",
    long: "LogReg estima a probabilidade de cada classe usando σ(w·x + b). Treina minimizando entropia cruzada (verossimilhança). Como retorna probabilidades, é útil quando você precisa de confiança da predição, não só do rótulo.",
    formula: "P(y=1 \\mid \\mathbf{x}) = \\sigma(\\mathbf{w}\\cdot\\mathbf{x} + b),\\quad \\sigma(z)=\\tfrac{1}{1+e^{-z}}",
    related: ["hiperplano", "svm"],
  },
  xgboost: {
    slug: "xgboost",
    title: "XGBoost",
    short:
      "Gradient boosting de árvores. Modelo não-linear, captura interações entre features.",
    long: "XGBoost (Extreme Gradient Boosting) treina uma sequência de árvores de decisão pequenas, cada uma corrigindo os erros das anteriores via gradiente da função de perda. Diferente de SVM/LogReg, a fronteira de decisão não é um hiperplano único — é a soma de cortes-eixo-paralelos das árvores, o que produz contornos irregulares. Não dá pra ler 'w·x + b'; em vez disso analisamos qual feature cada árvore mais consultou (feature importance).",
    formula: "F_M(\\mathbf{x}) = \\sum_{m=1}^{M} \\eta\\, h_m(\\mathbf{x})",
    related: ["importancia", "svm", "logreg"],
  },
  importancia: {
    slug: "importancia",
    title: "Importância de feature",
    short:
      "Quanto cada feature contribuiu para reduzir o erro durante o treinamento das árvores.",
    long: "Para modelos baseados em árvores, contamos quantas vezes (e quão útil) cada feature foi usada para dividir os dados. Soma 1 entre todas as features. Útil para entender quais features carregam o sinal — mas não é causalidade.",
    related: ["xgboost"],
  },
  acuracia: {
    slug: "acuracia",
    title: "Acurácia",
    short: "Fração de predições corretas. Boa só quando classes balanceadas.",
    long: "acc = (predições corretas) / n. Em classes desbalanceadas (ex.: 90% A, 10% B), prever sempre A dá 90% — alto mas inútil. Olhe matriz de confusão e métricas por classe (precisão, recall, F1) nesses casos.",
    related: ["confusao"],
  },
  confusao: {
    slug: "confusao",
    title: "Matriz de confusão",
    short: "Tabela K×K: linha = classe real, coluna = predita.",
    long: "Diagonal alta = bom. Off-diagonal mostra quais classes o modelo está trocando entre si. Revela vieses que a acurácia esconde.",
    related: ["acuracia"],
  },
};

export function getTerm(slug: string): TermDef | undefined {
  return TERMS[slug];
}

export const ALL_TERMS = Object.values(TERMS).sort((a, b) =>
  a.title.localeCompare(b.title, "pt-BR"),
);
