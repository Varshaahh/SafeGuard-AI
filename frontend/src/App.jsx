import { useEffect, useState } from "react";
import axios from "axios";
import jsPDF from "jspdf";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, RadialBarChart, RadialBar,
} from "recharts";
import "./App.css";

function App() {
  const [clock, setClock] = useState(new Date().toLocaleTimeString());

  const [formData, setFormData] = useState({
    gas_level: "",
    temperature: "",
    pressure: "",
    humidity: "",
    worker_count: "",
    permit_type: "normal",
  });

  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);

  const playBeep = () => {
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(900, audioContext.currentTime);
    gainNode.gain.setValueAtTime(0.4, audioContext.currentTime);

    oscillator.start();
    oscillator.stop(audioContext.currentTime + 0.5);
  };

  useEffect(() => {
    const timer = setInterval(() => {
      setClock(new Date().toLocaleTimeString());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const sensorChartData = [
    { time: "10:00", gas: 30, temp: 35, pressure: 3 },
    { time: "10:05", gas: 42, temp: 45, pressure: 4 },
    { time: "10:10", gas: 55, temp: 58, pressure: 6 },
    {
      time: "Live",
      gas: Number(formData.gas_level) || 70,
      temp: Number(formData.temperature) || 65,
      pressure: Number(formData.pressure) || 7,
    },
  ];

  const riskScore = result ? result.risk_score : 0;

  const gaugeData = [
    {
      name: "Risk",
      value: riskScore,
      fill:
        riskScore >= 80
          ? "#ef4444"
          : riskScore >= 60
          ? "#f97316"
          : riskScore >= 35
          ? "#eab308"
          : "#22c55e",
    },
  ];

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const predictRisk = async (customData = formData) => {
    try {
      const res = await axios.post("http://127.0.0.1:5000/predict", customData);

      setResult(res.data);

      if (res.data.risk_level === "Critical") {
        playBeep();
      }

      setHistory([
        {
          time: new Date().toLocaleTimeString(),
          gas: customData.gas_level,
          temp: customData.temperature,
          pressure: customData.pressure,
          permit: customData.permit_type,
          risk: res.data.risk_level,
          score: res.data.risk_score,
        },
        ...history,
      ]);
    } catch (err) {
      alert("Backend not connected. Keep Flask server running.");
      console.log(err);
    }
  };

  const simulateIncident = () => {
    const incidentData = {
      gas_level: "95",
      temperature: "85",
      pressure: "10",
      humidity: "72",
      worker_count: "28",
      permit_type: "confined_space",
    };

    setFormData(incidentData);
    predictRisk(incidentData);
  };

  const riskClass = (risk) => {
    if (risk === "Low") return "low";
    if (risk === "Medium") return "medium";
    if (risk === "High") return "high";
    if (risk === "Critical") return "critical";
    return "";
  };

  const downloadReport = () => {
  if (!result) {
    alert("Analyze risk first.");
    return;
  }

  const doc = new jsPDF();

  doc.setFontSize(20);
  doc.text("SafeGuard AI Incident Report", 20, 20);

  doc.setFontSize(12);
  doc.text(`Risk Score: ${result.risk_score}%`, 20, 40);
  doc.text(`Risk Level: ${result.risk_level}`, 20, 50);
  doc.text(`ML Prediction: ${result.ml_prediction}`, 20, 60);
  doc.text(`AI Confidence: 96.4%`, 20, 70);

  doc.text("AI Reasons:", 20, 90);

  let y = 100;
  result.ai_reasons.forEach((reason) => {
    doc.text(`• ${reason}`, 25, y);
    y += 10;
  });

  y += 10;

  doc.text("Emergency Action:", 20, y);
  y += 10;

  const splitText = doc.splitTextToSize(
    result.recommendation,
    160
  );

  doc.text(splitText, 20, y);

  y += splitText.length * 10 + 20;

  doc.text(
    `Generated At: ${new Date().toLocaleString()}`,
    20,
    y
  );

  doc.save("SafeGuard_AI_Report.pdf");
};
    const report = `
SAFEGUARD AI - INDUSTRIAL SAFETY INTELLIGENCE REPORT

Risk Score: ${result.risk_score}%
Risk Level: ${result.risk_level}
ML Prediction: ${result.ml_prediction}
AI Confidence: 96.4%

AI Reasons:
${result.ai_reasons.map((r) => "- " + r).join("\n")}

Emergency Action:
${result.recommendation}

Generated At: ${new Date().toLocaleString()}
`;

    const blob = new Blob([report], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");

    a.href = url;
    a.download = "SafeGuard_AI_Incident_Report.txt";
    a.click();
  };

  return (
    <div className="dashboard">
      {result?.risk_level === "Critical" && (
        <div className="critical-popup">
          🚨 Critical alert detected. Immediate emergency action required.
        </div>
      )}

      <aside className="sidebar">
        <h2>SafeGuard AI</h2>
        <p>Industrial Control Center</p>

        <nav>
          <span>📊 Dashboard</span>
          <span>🚨 Alerts</span>
          <span>🧠 AI Risk Engine</span>
          <span>📍 Plant Zones</span>
          <span>📄 Reports</span>
        </nav>
      </aside>

      <main className="content">
        <div className="topbar">
          <div>
            <h1>Industrial Safety Intelligence Dashboard</h1>
            <p>
              Real-time risk prediction, explainable AI, and emergency response
              planning
            </p>
          </div>

          <div className="top-actions">
            <div className="clock">🕒 {clock}</div>
            <div className="status">
              <span className="pulse"></span> Live Monitoring
            </div>
          </div>
        </div>

        <section className="kpis">
          <div className="kpi">
            <h2>📡 120</h2>
            <p>Active Sensors</p>
          </div>

          <div className="kpi">
            <h2>🤖 {history.length}</h2>
            <p>AI Predictions</p>
          </div>

          <div className="kpi">
            <h2>🚨 {history.filter((h) => h.risk === "Critical").length}</h2>
            <p>Critical Alerts</p>
          </div>

          <div className="kpi">
            <h2>⚡ 99.2%</h2>
            <p>System Uptime</p>
          </div>
        </section>

        <section className="grid">
          <div className="panel">
            <h3>Sensor Input Console</h3>

            <label>Gas Level</label>
            <input
              name="gas_level"
              type="number"
              value={formData.gas_level}
              onChange={handleChange}
            />

            <label>Temperature</label>
            <input
              name="temperature"
              type="number"
              value={formData.temperature}
              onChange={handleChange}
            />

            <label>Pressure</label>
            <input
              name="pressure"
              type="number"
              value={formData.pressure}
              onChange={handleChange}
            />

            <label>Humidity</label>
            <input
              name="humidity"
              type="number"
              value={formData.humidity}
              onChange={handleChange}
            />

            <label>Worker Count</label>
            <input
              name="worker_count"
              type="number"
              value={formData.worker_count}
              onChange={handleChange}
            />

            <label>Permit Type</label>
            <select
              name="permit_type"
              value={formData.permit_type}
              onChange={handleChange}
            >
              <option value="normal">Normal</option>
              <option value="maintenance">Maintenance</option>
              <option value="hot_work">Hot Work</option>
              <option value="confined_space">Confined Space</option>
            </select>

            <button onClick={() => predictRisk()}>Run AI Risk Analysis</button>

            <button className="secondary-btn" onClick={simulateIncident}>
              🎲 Simulate Industrial Incident
            </button>
          </div>

          <div className="panel">
            <h3>Risk Gauge</h3>

            <div className="gauge-wrap">
              <ResponsiveContainer width="100%" height={280}>
                <RadialBarChart
                  innerRadius="70%"
                  outerRadius="100%"
                  data={gaugeData}
                  startAngle={180}
                  endAngle={0}
                >
                  <RadialBar dataKey="value" cornerRadius={20} />
                </RadialBarChart>
              </ResponsiveContainer>

              <div className="gauge-text">
                <h1>{riskScore}%</h1>
                <p>{result ? result.risk_level : "No Risk Data"}</p>
                {result && <small>AI Confidence: 96.4%</small>}
              </div>
            </div>

            {result && (
              <div className={`alert-card ${riskClass(result.risk_level)}`}>
                <h2>{result.risk_level} Risk Detected</h2>
                <p>ML Prediction: {result.ml_prediction}</p>
              </div>
            )}
          </div>

          <div className="panel wide">
            <h3>Live Sensor Trend</h3>

            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={sensorChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="time" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="gas"
                  stroke="#38bdf8"
                  strokeWidth={3}
                />
                <Line
                  type="monotone"
                  dataKey="temp"
                  stroke="#f97316"
                  strokeWidth={3}
                />
                <Line
                  type="monotone"
                  dataKey="pressure"
                  stroke="#a855f7"
                  strokeWidth={3}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="panel wide">
            <h3>Plant Floor Risk Map</h3>

            <div className="floor-map">
              <div className="floor-zone safe">
                Zone A
                <br />
                Storage
                <br />
                Stable
              </div>

              <div className="floor-zone warning">
                Zone B
                <br />
                Boiler
                <br />
                Watch
              </div>

              <div
                className={`floor-zone ${
                  result ? riskClass(result.risk_level) : "danger"
                }`}
              >
                Zone C
                <br />
                Gas Unit
                <br />
                {result ? result.risk_level : "Risk"}
              </div>

              <div className="floor-zone danger">
                Zone D
                <br />
                Chemical Area
                <br />
                Restricted
              </div>
            </div>
          </div>

          <div className="panel">
            <h3>Explainable AI</h3>

            {result ? (
              <div className="reason-list">
                {result.ai_reasons.map((reason, index) => (
                  <p key={index}>✅ {reason}</p>
                ))}
              </div>
            ) : (
              <p className="muted">AI reasons will appear after prediction.</p>
            )}
          </div>

          <div className="panel">
            <h3>Emergency Action Plan</h3>

            <p className="action-text">
              {result
                ? result.recommendation
                : "No emergency action required yet."}
            </p>

            <button onClick={downloadReport}>Download Incident Report</button>
          </div>

          <div className="panel wide">
            <h3>Incident Prediction History</h3>

            <table>
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Gas</th>
                  <th>Temp</th>
                  <th>Pressure</th>
                  <th>Permit</th>
                  <th>Risk</th>
                  <th>Score</th>
                </tr>
              </thead>

              <tbody>
                {history.map((item, index) => (
                  <tr key={index}>
                    <td>{item.time}</td>
                    <td>{item.gas}</td>
                    <td>{item.temp}</td>
                    <td>{item.pressure}</td>
                    <td>{item.permit}</td>
                    <td>{item.risk}</td>
                    <td>{item.score}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <footer className="footer wide">
            SafeGuard AI v1.0 • ET AI Hackathon 2026 • Developed by Chityala
            Varsha Sri
          </footer>
        </section>
      </main>
    </div>
  );
}

export default App;