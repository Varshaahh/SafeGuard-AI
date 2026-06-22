import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.preprocessing import LabelEncoder
import joblib

data = {
    "gas_level": [10, 20, 35, 60, 80, 90, 15, 45, 70, 95],
    "temperature": [30, 35, 40, 55, 65, 80, 32, 50, 70, 85],
    "pressure": [1, 2, 3, 5, 7, 9, 1, 4, 8, 10],
    "humidity": [40, 45, 50, 55, 60, 65, 42, 58, 62, 70],
    "worker_count": [5, 8, 10, 15, 20, 25, 6, 14, 22, 28],
    "permit_type": ["normal", "normal", "maintenance", "hot_work", "hot_work", "confined_space", "normal", "maintenance", "hot_work", "confined_space"],
    "risk_level": ["Low", "Low", "Medium", "High", "Critical", "Critical", "Low", "Medium", "High", "Critical"]
}

df = pd.DataFrame(data)

encoder = LabelEncoder()
df["permit_type"] = encoder.fit_transform(df["permit_type"])

X = df.drop("risk_level", axis=1)
y = df["risk_level"]

model = RandomForestClassifier(n_estimators=100, random_state=42)
model.fit(X, y)

joblib.dump(model, "risk_model.pkl")
joblib.dump(encoder, "permit_encoder.pkl")

print("AI model trained and saved successfully!")