import joblib
import pandas as pd
import numpy as np
import os

MODEL_DIR = os.path.dirname(os.path.dirname(os.path.dirname(__file__)))
CLF_MODEL_PATH = os.path.join(MODEL_DIR, "rf_classifier_safety_rating.pkl")
REG_MODEL_PATH = os.path.join(MODEL_DIR, "rf_regressor_danger_index.pkl")
ENC_PATH = os.path.join(MODEL_DIR, "label_encoder_safety_rating.pkl")
FEATS_PATH = os.path.join(MODEL_DIR, "feature_columns.pkl")

# Risk weights (aligned with training script)
CRIME_WEIGHTS = {
    "RAPE": 3, "OTHER_RAPE": 3, "CUSTODIAL_RAPE": 3,
    "MURDER": 3, "ATTEMPT_TO_MURDER": 3,
    "KIDNAPPING_AND_ABDUCTION": 3,
    "KIDNAPPING_AND_ABDUCTION_OF_WOMEN_AND_GIRLS": 3,
    "KIDNAPPING_AND_ABDUCTION_OF_OTHERS": 3,
    "ASSAULT_ON_WOMEN_WITH_INTENT_TO_OUTRAGE_HER_MODESTY": 2,
    "INSULT_TO_MODESTY_OF_WOMEN": 1,
    "WOMEN_COMPLAINTS_TO_POLICE": 1,
}

def calculate_danger_index(districts: list) -> list:
    if not os.path.exists(CLF_MODEL_PATH):
        # Fallback to simple calculation if models aren't ready
        return calculate_danger_index_simple(districts)

    try:
        clf_m = joblib.load(CLF_MODEL_PATH)
        reg_m = joblib.load(REG_MODEL_PATH)
        enc   = joblib.load(ENC_PATH)
        feats = joblib.load(FEATS_PATH)
    except Exception as e:
        print(f"Error loading models: {e}")
        return calculate_danger_index_simple(districts)

    results = []
    for district in districts:
        crime_counts = district.get("crimes", {})
        lat = district.get("latitude", 13.08)
        lon = district.get("longitude", 80.27)
        
        row = {f: 0.0 for f in feats}
        row["Latitude"]  = lat
        row["Longitude"] = lon

        for k, v in crime_counts.items():
            # Standardize names to match training script (uppercase, underscore)
            k_std = k.upper().replace(" ", "_").replace("&", "AND").replace("/", "_").replace("(", "").replace(")", "")
            if k_std in row:
                row[k_std] = v

        total = sum(crime_counts.values())
        row["Total_Roadside_Crimes"] = total
        row["Log_Total_Crimes"]      = np.log1p(total)
        row["Crime_Diversity"]       = sum(1 for v in crime_counts.values() if v > 0)
        row["Max_Single_Crime"]      = max(crime_counts.values()) if crime_counts else 0
        row["Weighted_Risk_Score"]   = sum(
            v * CRIME_WEIGHTS.get(k.upper().replace(" ", "_"), 1) for k, v in crime_counts.items()
        )

        X_new  = pd.DataFrame([row])[feats].fillna(0)
        safety = enc.inverse_transform(clf_m.predict(X_new))[0]
        danger = round(float(reg_m.predict(X_new)[0]), 2)
        
        results.append({
            "name": district["name"],
            "dangerIndex": danger,
            "riskCategory": safety
        })

    return results

def calculate_danger_index_simple(districts: list) -> list:
    # ... fallback logic ...
    max_score = 0
    temp_results = []
    
    for district in districts:
        score = 0
        for crime, count in district.get("crimes", {}).items():
            score += count * 3 if any(x in crime.upper() for x in ["RAPE", "MURDER", "KIDNAP"]) else count
        if score > max_score: max_score = score
        temp_results.append({"name": district["name"], "score": score})
    
    for res in temp_results:
        idx = (res["score"] / max_score * 100) if max_score > 0 else 0
        res["dangerIndex"] = round(idx, 1)
        res["riskCategory"] = "High" if idx > 50 else "Medium" if idx > 20 else "Low"
        del res["score"]
    
    return temp_results
