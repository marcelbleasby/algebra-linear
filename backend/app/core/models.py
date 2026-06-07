"""Wrappers de classificadores expondo informação útil para visualização.

- SVM linear / LogReg: ``weights`` e ``bias`` permitem desenhar hiperplano.
- XGBoost: não há hiperplano. Em vez disso expomos ``feature_importances`` e a UI
  desenha a fronteira amostrando uma grade 2D no plano PCA.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Literal

import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.svm import LinearSVC
from xgboost import XGBClassifier


@dataclass
class TrainResult:
    model_kind: str
    classes: list[str]
    weights: np.ndarray  # (n_classes_effective, d) para lineares; vazia p/ não-lineares
    bias: np.ndarray  # (n_classes_effective,); vazia p/ não-lineares
    accuracy: float
    support_vectors_idx: list[int] | None = None  # apenas SVM
    feature_importances: np.ndarray | None = None  # apenas árvores
    is_linear: bool = True
    _estimator: object = None  # uso interno p/ predict subsequente
    _label_to_idx: dict[str, int] | None = None  # XGBoost usa ints internamente


def train(
    X: np.ndarray,
    y: list[str],
    kind: Literal["svm", "logreg", "xgboost"] = "svm",
    C: float = 1.0,
    n_estimators: int = 200,
    max_depth: int = 4,
    learning_rate: float = 0.1,
) -> TrainResult:
    classes = sorted(set(y))
    if len(classes) < 2:
        raise ValueError("Treinamento requer pelo menos 2 classes")

    if kind == "svm":
        est = LinearSVC(C=C, dual="auto", max_iter=5000)
        est.fit(X, y)
        w = est.coef_
        b = est.intercept_
        # vetores de suporte aproximados: pontos com |decision_function| <= 1 + eps
        df = est.decision_function(X)
        if df.ndim == 1:
            margin = np.abs(df)
        else:
            margin = np.abs(df).min(axis=1)
        sv_idx = [int(i) for i in np.where(margin <= 1.05)[0]]
        acc = float(est.score(X, y))
        return TrainResult(
            model_kind="svm",
            classes=list(est.classes_),
            weights=w,
            bias=b,
            accuracy=acc,
            support_vectors_idx=sv_idx,
            _estimator=est,
        )

    elif kind == "logreg":
        est = LogisticRegression(C=C, max_iter=5000)
        est.fit(X, y)
        return TrainResult(
            model_kind="logreg",
            classes=list(est.classes_),
            weights=est.coef_,
            bias=est.intercept_,
            accuracy=float(est.score(X, y)),
            _estimator=est,
        )

    elif kind == "xgboost":
        classes = sorted(set(y))
        label_to_idx = {c: i for i, c in enumerate(classes)}
        y_int = np.array([label_to_idx[v] for v in y], dtype=int)
        est = XGBClassifier(
            n_estimators=n_estimators,
            max_depth=max_depth,
            learning_rate=learning_rate,
            objective="multi:softprob" if len(classes) > 2 else "binary:logistic",
            num_class=len(classes) if len(classes) > 2 else None,
            tree_method="hist",
            eval_metric="mlogloss" if len(classes) > 2 else "logloss",
            verbosity=0,
        )
        est.fit(X, y_int)
        preds_int = est.predict(X)
        acc = float((preds_int == y_int).mean())
        return TrainResult(
            model_kind="xgboost",
            classes=classes,
            weights=np.zeros((0, X.shape[1])),
            bias=np.zeros((0,)),
            accuracy=acc,
            feature_importances=np.asarray(est.feature_importances_),
            is_linear=False,
            _estimator=est,
            _label_to_idx=label_to_idx,
        )

    raise ValueError(f"kind desconhecido: {kind}")


def predict(result: TrainResult, X: np.ndarray) -> tuple[list[str], np.ndarray | None]:
    est = result._estimator
    raw = est.predict(X)
    proba: np.ndarray | None = None
    if hasattr(est, "predict_proba"):
        proba = est.predict_proba(X)
    if result.model_kind == "xgboost" and result._label_to_idx is not None:
        idx_to_label = {i: c for c, i in result._label_to_idx.items()}
        preds = [idx_to_label[int(v)] for v in raw]
    else:
        preds = [str(p) for p in raw]
    return preds, proba
