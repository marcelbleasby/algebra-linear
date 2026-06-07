import numpy as np
from sklearn.decomposition import PCA as SKPCA
from sklearn.discriminant_analysis import LinearDiscriminantAnalysis as SKLDA

from app.core.linalg import lda, pca, standardize, svd_truncated


def _toy_data(n=120, d=4, seed=0):
    rng = np.random.default_rng(seed)
    X = rng.normal(size=(n, d))
    X[:, 1] = X[:, 0] * 1.5 + rng.normal(scale=0.1, size=n)
    return X


def test_standardize_mean_zero_unit_std():
    X = _toy_data()
    r = standardize(X)
    assert np.allclose(r.X_std.mean(axis=0), 0.0, atol=1e-9)
    assert np.allclose(r.X_std.std(axis=0), 1.0, atol=1e-9)


def test_pca_explained_variance_matches_sklearn():
    X = _toy_data()
    ours = pca(X, k=4)
    sk = SKPCA(n_components=4).fit(X)
    assert np.allclose(np.sort(ours.explained_variance), np.sort(sk.explained_variance_), atol=1e-6)


def test_pca_projection_shape_and_orthogonality():
    X = _toy_data()
    r = pca(X, k=2)
    assert r.X_proj.shape == (X.shape[0], 2)
    # autovetores ortonormais
    assert np.allclose(r.components @ r.components.T, np.eye(2), atol=1e-8)


def test_svd_reconstruction_decreases_with_k():
    X = _toy_data()
    e1 = svd_truncated(X, k=1).reconstruction_error
    e4 = svd_truncated(X, k=4).reconstruction_error
    assert e4 < e1
    assert e4 < 1e-8  # com k=d reconstrói perfeito (centralizado)


def test_lda_separates_two_classes():
    rng = np.random.default_rng(0)
    n = 50
    a = rng.normal(loc=[0, 0], scale=0.5, size=(n, 2))
    b = rng.normal(loc=[3, 3], scale=0.5, size=(n, 2))
    X = np.vstack([a, b])
    y = ["a"] * n + ["b"] * n
    r = lda(X, y, k=1)
    proj_a = r.X_proj[:n, 0]
    proj_b = r.X_proj[n:, 0]
    # médias dos clusters bem distintas no eixo discriminante
    assert abs(proj_a.mean() - proj_b.mean()) > 2.0


def test_lda_matches_sklearn_separation():
    rng = np.random.default_rng(1)
    n = 80
    a = rng.normal(loc=[0, 0, 0], scale=1.0, size=(n, 3))
    b = rng.normal(loc=[2, -1, 1], scale=1.0, size=(n, 3))
    X = np.vstack([a, b])
    y = np.array([0] * n + [1] * n)
    ours = lda(X, [str(v) for v in y], k=1)
    sk = SKLDA(n_components=1).fit(X, y).transform(X)
    # |corr| alta entre projeções (sinal pode inverter)
    corr = np.corrcoef(ours.X_proj[:, 0], sk[:, 0])[0, 1]
    assert abs(corr) > 0.95
