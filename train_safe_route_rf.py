"""
Random Forest Model — TN Roadside Crime Safe Route Prediction
=============================================================
Input  : TN_Roadside_Crime_SafeRoute.xlsx
Targets:
  1. Safety_Rating classifier  → RELATIVELY SAFE / MODERATE RISK / HIGH RISK
     (derived from Danger Index bins: 0-5 / 5-15 / 15-100)
  2. Danger_Index  regressor   → continuous danger score (0-100)

Usage:
  pip install pandas scikit-learn openpyxl matplotlib seaborn joblib
  python train_safe_route_rf.py
"""

import pandas as pd
import numpy as np
import matplotlib.pyplot as plt
import seaborn as sns
import warnings
warnings.filterwarnings("ignore")

from sklearn.ensemble import RandomForestClassifier, RandomForestRegressor
from sklearn.model_selection import train_test_split, cross_val_score, StratifiedKFold, KFold
from sklearn.preprocessing import LabelEncoder
from sklearn.metrics import (
    classification_report, confusion_matrix, accuracy_score,
    mean_absolute_error, mean_squared_error, r2_score
)
import joblib

# ─────────────────────────────────────────────
# 1. LOAD DATA
# ─────────────────────────────────────────────
EXCEL_PATH = "TN_Roadside_Crime_SafeRoute.xlsx"

df_crime    = pd.read_excel(EXCEL_PATH, sheet_name="Roadside Crime Data",    header=2)
df_district = pd.read_excel(EXCEL_PATH, sheet_name="District Safety Ratings", header=2)

df_crime.columns = [
    "SNO", "Crime_Type", "Crime_Short_Name", "Location",
    "Latitude", "Longitude", "Crime_Count", "Risk_Level", "Road_Relevance_Note"
]
df_district.columns = [
    "Danger_Rank", "District", "Latitude", "Longitude",
    "Total_Roadside_Crimes", "Danger_Index", "Safety_Rating"
]

print("=" * 60)
print("   TN ROADSIDE CRIME — RANDOM FOREST TRAINING")
print("=" * 60)
print(f"\nData loaded")
print(f"   Crime sheet    : {df_crime.shape[0]} rows, {df_crime.shape[1]} cols")
print(f"   District sheet : {df_district.shape[0]} districts\n")


# ─────────────────────────────────────────────
# 2. FEATURE ENGINEERING
# ─────────────────────────────────────────────

# Pivot: one row per district, each crime type becomes a column
pivot = df_crime.pivot_table(
    index=["Location", "Latitude", "Longitude"],
    columns="Crime_Type",
    values="Crime_Count",
    aggfunc="sum",
    fill_value=0
).reset_index()

pivot.columns.name = None
pivot.columns = [
    c.strip()
     .replace(" ", "_")
     .replace("&", "AND")
     .replace("/", "_")
     .replace("(", "")
     .replace(")", "")
    for c in pivot.columns
]

# Merge district-level targets
df_dist = df_district[["District", "Total_Roadside_Crimes", "Danger_Index"]].copy()
df_dist.columns = ["Location", "Total_Roadside_Crimes", "Danger_Index"]
data = pivot.merge(df_dist, on="Location", how="left")

# Crime feature columns
crime_cols = [c for c in data.columns if c not in
              ["Location", "Latitude", "Longitude",
               "Total_Roadside_Crimes", "Danger_Index"]]

# Risk weights (CRITICAL=3, HIGH=2, MEDIUM=1)
risk_weight_map = {
    "RAPE": 3, "OTHER_RAPE": 3, "CUSTODIAL_RAPE": 3,
    "MURDER": 3, "ATTEMPT_TO_MURDER": 3,
    "KIDNAPPING_AND_ABDUCTION": 3,
    "KIDNAPPING_AND_ABDUCTION_OF_WOMEN_AND_GIRLS": 3,
    "KIDNAPPING_AND_ABDUCTION_OF_OTHERS": 3,
    "ASSAULT_ON_WOMEN_WITH_INTENT_TO_OUTRAGE_HER_MODESTY": 2,
    "INSULT_TO_MODESTY_OF_WOMEN": 1,
    "WOMEN_COMPLAINTS_TO_POLICE": 1,
}

# Derived features
data["Weighted_Risk_Score"] = sum(
    data[c] * risk_weight_map.get(c.upper(), 1)
    for c in crime_cols if c in data.columns
)
data["Crime_Diversity"]  = (data[crime_cols] > 0).sum(axis=1)
data["Max_Single_Crime"] = data[crime_cols].max(axis=1)
data["Log_Total_Crimes"] = np.log1p(data["Total_Roadside_Crimes"])

feature_cols = crime_cols + [
    "Latitude", "Longitude",
    "Total_Roadside_Crimes", "Weighted_Risk_Score",
    "Crime_Diversity", "Max_Single_Crime", "Log_Total_Crimes"
]

data[feature_cols] = data[feature_cols].fillna(0)

# Classifier target: bin Danger_Index into 3 classes based on data distribution
# 0-5   → RELATIVELY SAFE  (52 districts)
# 5-15  → MODERATE RISK    (31 districts)
# 15+   → HIGH RISK         (5 districts)
bins   = [0, 5, 15, 101]
labels = ["RELATIVELY SAFE", "MODERATE RISK", "HIGH RISK"]
data["Safety_Class"] = pd.cut(
    data["Danger_Index"], bins=bins, labels=labels, include_lowest=True
).astype(str)

print(f"Features built : {len(feature_cols)} features across {len(data)} districts")
print(f"\nSafety class distribution (Danger Index binned):")
print(f"  Bins: 0-5 = RELATIVELY SAFE | 5-15 = MODERATE RISK | 15-100 = HIGH RISK")
print(data["Safety_Class"].value_counts().to_string())
print()

X = data[feature_cols]


# ─────────────────────────────────────────────
# 3A. CLASSIFIER — Predict Safety_Class
# ─────────────────────────────────────────────
print("=" * 60)
print("MODEL 1 — Random Forest CLASSIFIER (Safety Rating)")
print("=" * 60)

le = LabelEncoder()
y_clf = le.fit_transform(data["Safety_Class"])
class_names = le.classes_

X_tr, X_te, y_tr, y_te = train_test_split(
    X, y_clf, test_size=0.2, random_state=42, stratify=y_clf
)

rf_clf = RandomForestClassifier(
    n_estimators=300,
    max_depth=10,
    min_samples_split=2,
    min_samples_leaf=1,
    max_features="sqrt",
    class_weight="balanced",
    random_state=42,
    n_jobs=-1
)
rf_clf.fit(X_tr, y_tr)
y_pred_clf = rf_clf.predict(X_te)

print(f"\n  Train size : {len(X_tr)}  |  Test size : {len(X_te)}")
print(f"  Accuracy   : {accuracy_score(y_te, y_pred_clf):.4f}")
print("\n  Classification Report:")
print(classification_report(y_te, y_pred_clf, target_names=class_names, zero_division=0))

cv_skf    = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
cv_scores = cross_val_score(rf_clf, X, y_clf, cv=cv_skf, scoring="accuracy")
print(f"  5-Fold CV Accuracy : {cv_scores.mean():.4f} +/- {cv_scores.std():.4f}")


# ─────────────────────────────────────────────
# 3B. REGRESSOR — Predict Danger_Index
# ─────────────────────────────────────────────
print("\n" + "=" * 60)
print("MODEL 2 — Random Forest REGRESSOR (Danger Index 0-100)")
print("=" * 60)

y_reg = data["Danger_Index"].values

X_tr_r, X_te_r, y_tr_r, y_te_r = train_test_split(
    X, y_reg, test_size=0.2, random_state=42
)

rf_reg = RandomForestRegressor(
    n_estimators=300,
    max_depth=10,
    min_samples_split=2,
    min_samples_leaf=1,
    max_features="sqrt",
    random_state=42,
    n_jobs=-1
)
rf_reg.fit(X_tr_r, y_tr_r)
y_pred_reg = rf_reg.predict(X_te_r)

mae  = mean_absolute_error(y_te_r, y_pred_reg)
rmse = np.sqrt(mean_squared_error(y_te_r, y_pred_reg))
r2   = r2_score(y_te_r, y_pred_reg)

print(f"\n  Train size : {len(X_tr_r)}  |  Test size : {len(X_te_r)}")
print(f"  MAE        : {mae:.4f}")
print(f"  RMSE       : {rmse:.4f}")
print(f"  R2         : {r2:.4f}")

cv_kf = KFold(n_splits=5, shuffle=True, random_state=42)
cv_r2 = cross_val_score(rf_reg, X, y_reg, cv=cv_kf, scoring="r2")
print(f"  5-Fold CV R2 : {cv_r2.mean():.4f} +/- {cv_r2.std():.4f}")


# ─────────────────────────────────────────────
# 4. FEATURE IMPORTANCE
# ─────────────────────────────────────────────
fi_clf = pd.Series(rf_clf.feature_importances_, index=feature_cols).sort_values(ascending=False)
fi_reg = pd.Series(rf_reg.feature_importances_, index=feature_cols).sort_values(ascending=False)

print("\n  Top 10 Features — Classifier:")
for f, v in fi_clf.head(10).items():
    print(f"     {f:<55} {v:.4f}")

print("\n  Top 10 Features — Regressor:")
for f, v in fi_reg.head(10).items():
    print(f"     {f:<55} {v:.4f}")


# ─────────────────────────────────────────────
# 5. VISUALISATIONS
# ─────────────────────────────────────────────
fig, axes = plt.subplots(2, 2, figsize=(16, 12))
fig.suptitle(
    "Random Forest — TN Roadside Crime Safe Route Model",
    fontsize=15, fontweight="bold", y=1.01
)

CRIT_COLOR = "#C00000"
SAFE_COLOR = "#375623"
BLUE_COLOR = "#2E75B6"

def bar_color(name):
    n = name.upper()
    if any(k in n for k in ["RAPE", "MURDER", "KIDNAP"]): return CRIT_COLOR
    if any(k in n for k in ["WEIGHTED", "LOG", "TOTAL"]): return "#7030A0"
    return BLUE_COLOR

# (a) Feature Importance — Classifier
ax = axes[0, 0]
top = fi_clf.head(12)
ax.barh(top.index[::-1], top.values[::-1],
        color=[bar_color(f) for f in top.index[::-1]], edgecolor="white")
ax.set_title("Feature Importance — Classifier", fontweight="bold")
ax.set_xlabel("Importance Score")
ax.tick_params(axis="y", labelsize=8)
ax.spines[["top", "right"]].set_visible(False)

# (b) Feature Importance — Regressor
ax = axes[0, 1]
top2 = fi_reg.head(12)
ax.barh(top2.index[::-1], top2.values[::-1],
        color=[bar_color(f) for f in top2.index[::-1]], edgecolor="white")
ax.set_title("Feature Importance — Regressor", fontweight="bold")
ax.set_xlabel("Importance Score")
ax.tick_params(axis="y", labelsize=8)
ax.spines[["top", "right"]].set_visible(False)

# (c) Confusion Matrix
ax = axes[1, 0]
cm = confusion_matrix(y_te, y_pred_clf)
sns.heatmap(
    cm, annot=True, fmt="d", cmap="YlOrRd",
    xticklabels=class_names, yticklabels=class_names,
    ax=ax, linewidths=0.5, linecolor="white"
)
ax.set_title("Confusion Matrix — Safety Classifier", fontweight="bold")
ax.set_xlabel("Predicted", fontsize=9)
ax.set_ylabel("Actual", fontsize=9)
ax.tick_params(axis="both", labelsize=8)

# (d) Actual vs Predicted — Regressor
ax = axes[1, 1]
scatter_c = [CRIT_COLOR if y > 15 else (BLUE_COLOR if y > 5 else SAFE_COLOR) for y in y_te_r]
ax.scatter(y_te_r, y_pred_reg, c=scatter_c, alpha=0.8, edgecolors="white", s=70, zorder=3)
mn = min(y_te_r.min(), y_pred_reg.min())
mx = max(y_te_r.max(), y_pred_reg.max())
ax.plot([mn, mx], [mn, mx], "k--", linewidth=1.2, label="Perfect fit", zorder=2)
ax.set_title("Actual vs Predicted — Danger Index", fontweight="bold")
ax.set_xlabel("Actual Danger Index")
ax.set_ylabel("Predicted Danger Index")
ax.text(0.05, 0.88,
        f"R2   = {r2:.3f}\nMAE  = {mae:.2f}\nRMSE = {rmse:.2f}",
        transform=ax.transAxes, fontsize=9,
        bbox=dict(boxstyle="round,pad=0.4", facecolor="lightyellow", alpha=0.9))
ax.legend(fontsize=8)
ax.spines[["top", "right"]].set_visible(False)

plt.tight_layout()
plt.savefig("rf_model_results.png", dpi=150, bbox_inches="tight")
plt.close()
print("\n\nPlot saved: rf_model_results.png")


# ─────────────────────────────────────────────
# 6. PREDICTIONS ON ALL DISTRICTS
# ─────────────────────────────────────────────
data["Predicted_Safety_Rating"] = le.inverse_transform(rf_clf.predict(X))
data["Predicted_Danger_Index"]  = rf_reg.predict(X).round(2)

out_cols = [
    "Location", "Latitude", "Longitude",
    "Total_Roadside_Crimes", "Danger_Index", "Safety_Class",
    "Predicted_Danger_Index", "Predicted_Safety_Rating"
]
predictions = data[out_cols].sort_values("Predicted_Danger_Index", ascending=False)

print("\nAll District Predictions (Top 15 Most Dangerous):")
print(predictions.head(15).to_string(index=False))

predictions.to_csv("district_safe_route_predictions.csv", index=False)
print("\nFull predictions saved: district_safe_route_predictions.csv")


# ─────────────────────────────────────────────
# 7. SAVE MODELS & ARTIFACTS
# ─────────────────────────────────────────────
joblib.dump(rf_clf,       "rf_classifier_safety_rating.pkl")
joblib.dump(rf_reg,       "rf_regressor_danger_index.pkl")
joblib.dump(le,           "label_encoder_safety_rating.pkl")
joblib.dump(feature_cols, "feature_columns.pkl")

print("\nModels saved:")
print("   rf_classifier_safety_rating.pkl  <- Safety class predictor")
print("   rf_regressor_danger_index.pkl    <- Danger score predictor")
print("   label_encoder_safety_rating.pkl  <- Class label encoder")
print("   feature_columns.pkl              <- Feature list for inference")


# ─────────────────────────────────────────────
# 8. INFERENCE HELPER
# ─────────────────────────────────────────────
def predict_district_safety(crime_counts: dict, latitude: float, longitude: float) -> dict:
    """
    Predict safety rating and danger index for a new district.

    Parameters
    ----------
    crime_counts : dict  {feature_col_name: count}
                   e.g. {"RAPE": 80, "MURDER": 20, "KIDNAPPING_AND_ABDUCTION": 50}
    latitude     : float
    longitude    : float

    Returns
    -------
    dict {"Safety_Rating": str, "Danger_Index": float}
    """
    clf_m = joblib.load("rf_classifier_safety_rating.pkl")
    reg_m = joblib.load("rf_regressor_danger_index.pkl")
    enc   = joblib.load("label_encoder_safety_rating.pkl")
    feats = joblib.load("feature_columns.pkl")

    row = {f: 0.0 for f in feats}
    row["Latitude"]  = latitude
    row["Longitude"] = longitude

    for k, v in crime_counts.items():
        if k in row:
            row[k] = v

    total = sum(crime_counts.values())
    row["Total_Roadside_Crimes"] = total
    row["Log_Total_Crimes"]      = np.log1p(total)
    row["Crime_Diversity"]       = sum(1 for v in crime_counts.values() if v > 0)
    row["Max_Single_Crime"]      = max(crime_counts.values()) if crime_counts else 0
    row["Weighted_Risk_Score"]   = sum(
        v * risk_weight_map.get(k.upper(), 1) for k, v in crime_counts.items()
    )

    X_new  = pd.DataFrame([row])[feats].fillna(0)
    safety = enc.inverse_transform(clf_m.predict(X_new))[0]
    danger = round(float(reg_m.predict(X_new)[0]), 2)
    return {"Safety_Rating": safety, "Danger_Index": danger}


# Demo calls
print("\n" + "-" * 60)
print("INFERENCE DEMO")
print("-" * 60)

demo_cases = [
    ("High-crime urban",
     {"RAPE": 300, "MURDER": 100, "KIDNAPPING_AND_ABDUCTION": 200,
      "ASSAULT_ON_WOMEN_WITH_INTENT_TO_OUTRAGE_HER_MODESTY": 800,
      "WOMEN_COMPLAINTS_TO_POLICE": 50000}, 13.08, 80.27),
    ("Moderate district",
     {"RAPE": 50,  "MURDER": 20,  "KIDNAPPING_AND_ABDUCTION": 40,
      "ASSAULT_ON_WOMEN_WITH_INTENT_TO_OUTRAGE_HER_MODESTY": 150,
      "WOMEN_COMPLAINTS_TO_POLICE": 5000}, 11.02, 76.96),
    ("Low-risk rural",
     {"RAPE": 5,   "MURDER": 3,   "KIDNAPPING_AND_ABDUCTION": 8,
      "ASSAULT_ON_WOMEN_WITH_INTENT_TO_OUTRAGE_HER_MODESTY": 20,
      "WOMEN_COMPLAINTS_TO_POLICE": 500}, 10.36, 77.97),
]

for label, crimes, lat, lon in demo_cases:
    result = predict_district_safety(crimes, lat, lon)
    print(f"  [{label:22s}] -> Safety: {result['Safety_Rating']:16s} | Danger Index: {result['Danger_Index']}")

print("\nTraining complete.")
