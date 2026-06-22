from flask import Flask, request, jsonify
from flask_cors import CORS
import joblib
import pandas as pd

app = Flask(__name__)
CORS(app)

model = joblib.load("risk_model.pkl")
encoder = joblib.load("permit_encoder.pkl")

@app.route("/", methods=["GET"])
def home():
    return jsonify({"message": "SafeGuard AI Backend is running"})

def calculate_risk_score(data):
    score = 0
    reasons = []

    gas = float(data["gas_level"])
    temp = float(data["temperature"])
    pressure = float(data["pressure"])
    humidity = float(data["humidity"])
    workers = int(data["worker_count"])
    permit = data["permit_type"]

    if gas > 80:
        score += 30
        reasons.append("Gas level is dangerously high")
    elif gas > 50:
        score += 20
        reasons.append("Gas level is above safe limit")
    else:
        score += 5

    if temp > 70:
        score += 25
        reasons.append("Temperature is extremely high")
    elif temp > 45:
        score += 15
        reasons.append("Temperature is rising")

    if pressure > 8:
        score += 20
        reasons.append("Pressure level is critical")
    elif pressure > 5:
        score += 10
        reasons.append("Pressure level is unstable")

    if workers > 20:
        score += 10
        reasons.append("High worker presence in risk zone")

    if permit == "hot_work":
        score += 15
        reasons.append("Hot work permit increases fire/explosion risk")
    elif permit == "confined_space":
        score += 20
        reasons.append("Confined space work increases emergency risk")
    elif permit == "maintenance":
        score += 8
        reasons.append("Maintenance activity detected")

    score = min(score, 100)

    if score >= 80:
        level = "Critical"
        action = "Evacuate the zone immediately, stop all operations, alert emergency response team, and isolate energy sources."
    elif score >= 60:
        level = "High"
        action = "Stop high-risk work, inform safety officer, inspect equipment, and restrict worker movement."
    elif score >= 35:
        level = "Medium"
        action = "Increase supervision, verify permits, and continue close monitoring."
    else:
        level = "Low"
        action = "Conditions are normal. Continue routine monitoring."

    return score, level, reasons, action

@app.route("/predict", methods=["POST"])
def predict():
    data = request.json

    permit_type = data["permit_type"]

    if permit_type not in encoder.classes_:
        return jsonify({"error": "Invalid permit type"}), 400

    input_data = pd.DataFrame([{
        "gas_level": float(data["gas_level"]),
        "temperature": float(data["temperature"]),
        "pressure": float(data["pressure"]),
        "humidity": float(data["humidity"]),
        "worker_count": int(data["worker_count"]),
        "permit_type": encoder.transform([permit_type])[0]
    }])

    ml_prediction = model.predict(input_data)[0]

    risk_score, rule_level, reasons, action = calculate_risk_score(data)

    return jsonify({
        "risk_level": rule_level,
        "ml_prediction": ml_prediction,
        "risk_score": risk_score,
        "ai_reasons": reasons,
        "recommendation": action,
        "status": "Prediction completed successfully"
    })

if __name__ == "__main__":
    app.run(debug=True)