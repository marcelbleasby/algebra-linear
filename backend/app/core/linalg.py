"""Operações de álgebra linear "from scratch" com numpy — propósito didático.

Cada função expõe os passos intermediários (média, desvio, covariância,
autovalores, autovetores, U/S/Vᵀ) que o frontend usa para construir as
visualizações. Para PCA/LDA também produzimos a projeção `X_proj` no novo espaço.
"""

from __future__ import annotations

from dataclasses import dataclass

import numpy as np


@dataclass
class StandardizeResult:
    X_std: np.ndarray
    mean: np.ndarray
    scale: np.ndarray  # desvio-padrão (com epsilon para colunas constantes)


def standardize(X: np.ndarray) -> StandardizeResult:
    mean = X.mean(axis=0)
    scale = X.std(axis=0)
    scale_safe = np.where(scale < 1e-12, 1.0, scale)
    return StandardizeResult(X_std=(X - mean) / scale_safe, mean=mean, scale=scale)


@dataclass
class PCAResult:
    components: np.ndarray  # (k, d) — linhas são autovetores ordenados por λ desc
    explained_variance: np.ndarray  # (k,)
    explained_variance_ratio: np.ndarray  # (k,)
    mean: np.ndarray  # (d,)
    X_proj: np.ndarray  # (n, k)
    covariance: np.ndarray  # (d, d)


def pca(X: np.ndarray, k: int | None = None) -> PCAResult:
    """PCA via decomposição espectral da covariância. Centraliza X internamente."""
    n, d = X.shape
    mean = X.mean(axis=0)
    Xc = X - mean
    cov = (Xc.T @ Xc) / max(n - 1, 1)
    eigvals, eigvecs = np.linalg.eigh(cov)  # ordem ascendente
    order = np.argsort(eigvals)[::-1]
    eigvals = eigvals[order]
    eigvecs = eigvecs[:, order]
    if k is None or k > d:
        k = d
    components = eigvecs[:, :k].T  # (k, d)
    explained = eigvals[:k]
    total = eigvals.sum()
    ratio = explained / total if total > 0 else np.zeros_like(explained)
    X_proj = Xc @ components.T
    return PCAResult(
        components=components,
        explained_variance=explained,
        explained_variance_ratio=ratio,
        mean=mean,
        X_proj=X_proj,
        covariance=cov,
    )


@dataclass
class SVDResult:
    U: np.ndarray  # (n, k)
    S: np.ndarray  # (k,)
    Vt: np.ndarray  # (k, d)
    reconstruction_error: float


def svd_truncated(X: np.ndarray, k: int | None = None) -> SVDResult:
    """SVD truncada. Centraliza X (para casar com PCA)."""
    Xc = X - X.mean(axis=0)
    U, S, Vt = np.linalg.svd(Xc, full_matrices=False)
    if k is None or k > len(S):
        k = len(S)
    Uk, Sk, Vtk = U[:, :k], S[:k], Vt[:k, :]
    Xk = Uk @ np.diag(Sk) @ Vtk
    err = float(np.linalg.norm(Xc - Xk, ord="fro"))
    return SVDResult(U=Uk, S=Sk, Vt=Vtk, reconstruction_error=err)


@dataclass
class LDAResult:
    scalings: np.ndarray  # (k, d) — linhas são vetores discriminantes
    X_proj: np.ndarray  # (n, k)
    class_means: dict[str, np.ndarray]
    classes: list[str]


def lda(X: np.ndarray, y: list[str], k: int | None = None) -> LDAResult:
    """Fisher LDA multi-classe. Resolve Sw⁻¹ Sb via autovalores generalizados."""
    classes = sorted(set(y))
    if len(classes) < 2:
        raise ValueError("LDA requer pelo menos 2 classes")
    d = X.shape[1]
    overall_mean = X.mean(axis=0)
    Sw = np.zeros((d, d))
    Sb = np.zeros((d, d))
    class_means: dict[str, np.ndarray] = {}
    for c in classes:
        mask = np.array([yi == c for yi in y])
        Xc = X[mask]
        mu_c = Xc.mean(axis=0)
        class_means[c] = mu_c
        diff_w = Xc - mu_c
        Sw += diff_w.T @ diff_w
        diff_b = (mu_c - overall_mean).reshape(-1, 1)
        Sb += Xc.shape[0] * (diff_b @ diff_b.T)

    Sw += np.eye(d) * 1e-6  # regularização leve
    eigvals, eigvecs = np.linalg.eig(np.linalg.pinv(Sw) @ Sb)
    eigvals = np.real(eigvals)
    eigvecs = np.real(eigvecs)
    order = np.argsort(eigvals)[::-1]
    eigvecs = eigvecs[:, order]

    max_k = min(len(classes) - 1, d)
    if k is None or k > max_k:
        k = max_k
    scalings = eigvecs[:, :k].T  # (k, d)
    X_proj = (X - overall_mean) @ scalings.T
    return LDAResult(scalings=scalings, X_proj=X_proj, class_means=class_means, classes=classes)
