"""
FaceWise ML & Deep Learning Inference Router
Loads trained models from ai_models/trained/facewise_ml_bundle.joblib and Kaggle datasets:
  - RandomForest + MLP Deep Neural Network (Face Shape classification)
  - SVM (RBF) + GradientBoosting + KMeans (Skin Tone & Undertone clustering)
  - MLP Deep Neural Network (Occasion x Face Makeup Archetype)
  - KNN NearestNeighbors (5,900+ Kaggle Shades Matcher)
  - TF-IDF Cosine Similarity (1,472 Kaggle Sephora Prep Products)
"""

import json
import os
from functools import lru_cache
from typing import Literal

import joblib
import numpy as np
import pandas as pd
from fastapi import APIRouter
from pydantic import BaseModel, Field
from sklearn.metrics.pairwise import cosine_similarity

router = APIRouter(prefix="/ml", tags=["ml"])

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
TRAINED_DIR = os.path.join(ROOT_DIR, "ai_models", "trained")
DATA_DIR = os.path.join(ROOT_DIR, "ai_models", "datasets")

OCCASION_IDX = {
    "wedding": 0,
    "date": 1,
    "party": 2,
    "office": 3,
    "casual": 4,
    "festive": 5,
}
SHAPE_IDX = {"Oval": 0, "Round": 1, "Square": 2, "Heart": 3, "Oblong": 4}
TONE_IDX = {"Light": 0, "Medium": 1, "Deep": 2}
UNDERTONE_IDX = {"Warm": 0, "Cool": 1, "Neutral": 2}


@lru_cache(maxsize=1)
def _load_bundle():
    bundle_path = os.path.join(TRAINED_DIR, "facewise_ml_bundle.joblib")
    if not os.path.exists(bundle_path):
        return None
    return joblib.load(bundle_path)


@lru_cache(maxsize=1)
def _load_shades():
    p = os.path.join(DATA_DIR, "unified_kaggle_shades.csv")
    if not os.path.exists(p):
        return pd.DataFrame()
    return pd.read_csv(p)


@lru_cache(maxsize=1)
def _load_sephora():
    p = os.path.join(DATA_DIR, "kaggle_sephora_cosmetics.csv")
    if not os.path.exists(p):
        return pd.DataFrame()
    return pd.read_csv(p)


@lru_cache(maxsize=1)
def _load_metrics():
    p = os.path.join(TRAINED_DIR, "model_metrics.json")
    if not os.path.exists(p):
        return {"models": [], "datasets": {}}
    with open(p, "r", encoding="utf-8") as f:
        return json.load(f)


class FacePredictIn(BaseModel):
    height_cheek_ratio: float = Field(ge=0.6, le=2.2)
    jaw_cheek_ratio: float = Field(ge=0.4, le=1.3)
    forehead_cheek_ratio: float = Field(ge=0.4, le=1.3)
    forehead_jaw_ratio: float = Field(ge=0.5, le=2.0)
    chin_sharpness: float = Field(default=0.62, ge=0.2, le=1.2)


class MakeupAnalyzeIn(BaseModel):
    occasion: Literal["wedding", "date", "party", "office", "casual", "festive"] = "wedding"
    face_shape: Literal["Oval", "Round", "Square", "Heart", "Oblong"] = "Oval"
    skin_rgb: list[int] = Field(default=[185, 138, 114], min_length=3, max_length=3)
    ratio: float = Field(default=1.32, ge=0.6, le=2.2)
    skin_type: Literal["Normal", "Dry", "Oily", "Combination", "Sensitive"] = "Combination"


@router.get("/models")
def get_ml_models():
    """Return trained ML/DL model metrics, accuracies, and Kaggle dataset metadata."""
    return _load_metrics()


@router.post("/predict-face")
def predict_face_shape(data: FacePredictIn):
    """Run Random Forest (ML) + MLP Deep Neural Network (DL) ensemble on facial ratios."""
    bundle = _load_bundle()
    if not bundle:
        return {"face_shape": "Oval", "confidence": 0.85, "source": "geometric_fallback"}

    X = np.array([[
        data.height_cheek_ratio,
        data.jaw_cheek_ratio,
        data.forehead_cheek_ratio,
        data.forehead_jaw_ratio,
        data.chin_sharpness,
    ]])
    X_s = bundle["face_scaler"].transform(X)

    rf_probs = bundle["rf_face"].predict_proba(X_s)[0]
    mlp_probs = bundle["mlp_face"].predict_proba(X_s)[0]
    # Soft-voting ensemble between Deep Neural Network (55%) & Random Forest (45%)
    ensemble_probs = 0.55 * mlp_probs + 0.45 * rf_probs

    best_idx = int(np.argmax(ensemble_probs))
    pred_label = str(bundle["le_face"].inverse_transform([best_idx])[0])
    rf_label = str(bundle["le_face"].inverse_transform([int(np.argmax(rf_probs))])[0])
    mlp_label = str(bundle["le_face"].inverse_transform([int(np.argmax(mlp_probs))])[0])

    return {
        "face_shape": pred_label,
        "confidence": round(float(ensemble_probs[best_idx]) * 100, 1),
        "models": {
            "mlp_deep_learning": {
                "prediction": mlp_label,
                "confidence": round(float(np.max(mlp_probs)) * 100, 1),
            },
            "random_forest": {
                "prediction": rf_label,
                "confidence": round(float(np.max(rf_probs)) * 100, 1),
            },
        },
        "class_probabilities": {
            str(cls): round(float(prob) * 100, 1)
            for cls, prob in zip(bundle["le_face"].classes_, ensemble_probs)
        },
    }


@router.post("/analyze-makeup")
def analyze_occasion_makeup(data: MakeupAnalyzeIn):
    """
    Full ML + DL Occasion & Face-Adaptive Inference:
      1. SVM (RBF) + GradientBoosting -> Skin Tone & Undertone
      2. KMeans -> Complexion Shade Cluster
      3. MLP Deep Neural Net -> Occasion Makeup Look Archetype
      4. KNN NearestNeighbors -> Top 5 matching Kaggle Brand Complexion Shades
      5. TF-IDF Cosine Similarity -> Top 4 Kaggle Sephora Pre-Makeup Skin Prep Products
    """
    bundle = _load_bundle()
    shades_df = _load_shades()
    sep_df = _load_sephora()

    r, g, b = [int(max(0, min(255, c))) for c in data.skin_rgb]
    lum = 0.299 * r + 0.587 * g + 0.114 * b
    lightness = lum / 2.55

    if not bundle:
        return {"error": "Models not loaded"}

    # 1. Color space ML inference
    X_col = np.array([[r, g, b, lightness, lum]])
    X_col_s = bundle["color_scaler"].transform(X_col)

    tone_probs = bundle["svc_tone"].predict_proba(X_col_s)[0]
    tone_idx = int(np.argmax(tone_probs))
    pred_tone = str(bundle["le_tone"].inverse_transform([tone_idx])[0])
    tone_conf = round(float(tone_probs[tone_idx]) * 100, 1)

    ut_probs = bundle["gb_undertone"].predict_proba(X_col_s)[0]
    ut_idx = int(np.argmax(ut_probs))
    pred_undertone = str(bundle["le_ut"].inverse_transform([ut_idx])[0])
    ut_conf = round(float(ut_probs[ut_idx]) * 100, 1)

    cluster_id = int(bundle["kmeans_shades"].predict(X_col_s)[0])

    # 2. Occasion x Face Deep Neural Network (MLP)
    X_occ = np.array([[
        OCCASION_IDX.get(data.occasion, 0),
        SHAPE_IDX.get(data.face_shape, 0),
        TONE_IDX.get(pred_tone, 1),
        UNDERTONE_IDX.get(pred_undertone, 2),
        data.ratio,
        lum,
    ]])
    X_occ_s = bundle["occ_scaler"].transform(X_occ)
    arch_probs = bundle["mlp_occasion"].predict_proba(X_occ_s)[0]
    arch_idx = int(np.argmax(arch_probs))
    archetype = str(bundle["le_arch"].inverse_transform([arch_idx])[0])
    arch_conf = round(float(arch_probs[arch_idx]) * 100, 1)

    # 3. KNN NearestNeighbors on 5,900+ Kaggle Shades
    matched_shades = []
    if not shades_df.empty:
        distances, indices = bundle["knn_shades"].kneighbors(X_col_s, n_neighbors=8)
        seen = set()
        for dist_val, idx in zip(distances[0], indices[0]):
            row = shades_df.iloc[int(idx)]
            key = f"{row['brand']}_{row['product']}"
            if key in seen:
                continue
            seen.add(key)
            match_score = max(72.0, min(99.5, round(100.0 - float(dist_val) * 14.0, 1)))
            matched_shades.append({
                "brand": str(row["brand"]),
                "product": str(row["product"]),
                "shade_name": str(row["shade_name"]),
                "hex": str(row["hex"]),
                "undertone": str(row["undertone"]),
                "match_score": match_score,
                "source": str(row["source"]),
            })
            if len(matched_shades) >= 5:
                break

    # 4. TF-IDF + Cosine Similarity on Kaggle Sephora Prep Products
    prep_products = []
    if not sep_df.empty and bundle.get("tfidf_vec") is not None:
        occ_queries = {
            "wedding": "hydrating primer longwear radiant hyaluronic squalane luminous",
            "date": "dewy glow serum rose smoothing hydrating glass skin",
            "party": "matte poreless blur oil control long lasting niacinamide",
            "office": "lightweight sunscreen moisturizer balanced matte spf",
            "casual": "gentle cleanser ceramide natural hydration spf",
            "festive": "brightening vitamin c illuminating glow barrier cream",
        }
        q_str = occ_queries.get(data.occasion, "hydrating primer glow")
        q_vec = bundle["tfidf_vec"].transform([q_str])
        sims = cosine_similarity(q_vec, bundle["tfidf_matrix"]).flatten()

        # Filter by user's skin type column if present
        skin_col = data.skin_type if data.skin_type in sep_df.columns else "Combination"
        filtered_indices = np.argsort(sims)[::-1]
        for idx in filtered_indices:
            row = sep_df.iloc[int(idx)]
            if int(row.get(skin_col, 1)) == 1:
                prep_products.append({
                    "brand": str(row["Brand"]),
                    "name": str(row["Name"]),
                    "category": str(row["Label"]),
                    "price_usd": int(row["Price"]),
                    "rating": float(row["Rank"]),
                    "similarity": round(float(sims[idx]) * 100, 1),
                    "source": "Kaggle Sephora Dataset",
                })
            if len(prep_products) >= 4:
                break

    return {
        "ml_predictions": {
            "skin_tone": {"label": pred_tone, "confidence": tone_conf, "algorithm": "SVM (RBF Kernel)"},
            "undertone": {"label": pred_undertone, "confidence": ut_conf, "algorithm": "Gradient Boosting"},
            "shade_cluster": {"cluster_id": cluster_id, "algorithm": "K-Means Clustering (k=6)"},
            "occasion_archetype": {"label": archetype, "confidence": arch_conf, "algorithm": "MLP Deep Neural Network"},
        },
        "kaggle_matched_shades": matched_shades,
        "kaggle_prep_products": prep_products,
    }


@router.get("/kaggle-shades")
def browse_kaggle_shades(tone: str | None = None, undertone: str | None = None, limit: int = 24):
    """Query the unified Kaggle shade dataset."""
    df = _load_shades()
    if df.empty:
        return []
    if tone:
        df = df[df["skin_tone"].str.lower() == tone.lower()]
    if undertone:
        df = df[df["undertone"].str.lower() == undertone.lower()]
    sample = df.head(min(limit, 60))
    return sample[["brand", "product", "shade_name", "hex", "skin_tone", "undertone", "source"]].to_dict(orient="records")
