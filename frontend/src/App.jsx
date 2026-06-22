import { useEffect, useState } from "react";
import axios from "axios";
import jsPDF from "jspdf";
import logo from "./assets/logo.png";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  RadialBarChart,
  RadialBar,
} from "recharts";
import "./App.css";

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [activePage, setActivePage] = useState("Overview");
  const [role, setRole] = useState("Safety Officer");
  const [clock, setClock] = useState(new Date().toLocaleTimeString());
  const [autoMode, setAutoMode] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);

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
  const [notifications, setNotifications] = useState([
    "System online",
    "All sensors connected",
  ]);

  useEffect(() => {
    const timer = setInterval(
      () => setClock(new Date().toLocaleTimeString()),
      1000
    );
    return () => clearInterval(timer);
  }, []);

  const playBeep = () => {
    const audioContext = new (window.AudioContext ||
      window.webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    oscillator.frequency.setValueAtTime(900, audioContext.currentTime);
    gainNode.gain.setValueAtTime(0.35, audioContext.currentTime);

    oscillator.start();
    oscillator.stop(audioContext.currentTime + 0.4);
  };

  const predictRisk = async (customData = formData) => {
    try {
      const res = await axios.post("http://127.0.0.1:5000/predict", customData);

      setResult(res.data);

      const note = `${new Date().toLocaleTimeString()} - ${
        res.data.risk_level
      } risk detected`;
      setNotifications([note, ...notifications]);

      if (res.data.risk_level === "Critical") {
        playBeep();
      }

      setHistory([
        {
          time: new Date().toLocaleTimeString(),
          zone: "Zone C",
          gas: customData.gas_level,
          temp: customData.temperature,
          pressure: customData.pressure,
          permit: customData.permit_type,
          risk: res.data.risk_level,
          score: res.data.risk_score,
          status:
            res.data.risk_level === "Critical"
              ? "Action Required"
              : "Monitoring",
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

  const generateAutoSensorData = () => {
    const randomData = {
      gas_level: String(Math.floor(Math.random() * 90) + 10),
      temperature: String(Math.floor(Math.random() * 65) + 25),
      pressure: String(Math.floor(Math.random() * 10) + 1),
      humidity: String(Math.floor(Math.random() * 45) + 35),
      worker_count: String(Math.floor(Math.random() * 25) + 5),
      permit_type: ["normal", "maintenance", "hot_work", "confined_space"][
        Math.floor(Math.random() * 4)
      ],
    };

    setFormData(randomData);
    predictRisk(randomData);
  };

  useEffect(() => {
    let interval;
    if (autoMode) {
      interval = setInterval(generateAutoSensorData, 5000);
    }
    return () => clearInterval(interval);
  }, [autoMode]);

  const riskClass = (risk) => {
    if (risk === "Low") return "low";
    if (risk === "Medium") return "medium";
    if (risk === "High") return "high";
    if (risk === "Critical") return "critical";
    return "";
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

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
          ? "#facc15"
          : "#22c55e",
    },
  ];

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

  const downloadReport = () => {
    if (!result) {
      alert("Analyze risk first.");
      return;
    }

    const doc = new jsPDF();

    doc.setFontSize(20);
    doc.text("SafeGuard AI Incident Report", 20, 20);

    doc.setFontSize(12);
    doc.text(`Role: ${role}`, 20, 40);
    doc.text(`Risk Score: ${result.risk_score}%`, 20, 50);
    doc.text(`Risk Level: ${result.risk_level}`, 20, 60);
    doc.text(`ML Prediction: ${result.ml_prediction}`, 20, 70);

    doc.text("AI Reasons:", 20, 90);

    let y = 100;
    result.ai_reasons.forEach((reason) => {
      doc.text(`- ${reason}`, 25, y);
      y += 10;
    });

    y += 10;
    doc.text("Emergency Action:", 20, y);
    y += 10;
    doc.text(doc.splitTextToSize(result.recommendation, 160), 20, y);

    doc.save("SafeGuard_AI_Report.pdf");
  };

  if (!isLoggedIn) {
    return (
      <div className="login-page">
        <div className="login-card">
          <h1>SafeGuard AI</h1>
          <p>Industrial Safety Intelligence Platform</p>

          <label>Select Role</label>
          <select value={role} onChange={(e) => setRole(e.target.value)}>
            <option>Admin</option>
            <option>Safety Officer</option>
            <option>Plant Operator</option>
            <option>Emergency Team</option>
          </select>

          <button onClick={() => setIsLoggedIn(true)}>Enter Dashboard</button>
          <small>Prototype login for hackathon demo.</small>
        </div>
      </div>
    );
  }

  const SidebarButton = ({ name, icon }) => (
    <button
      className={activePage === name ? "nav-btn active" : "nav-btn"}
      onClick={() => setActivePage(name)}
    >
      {icon} {name}
    </button>
  );

  return (
    <div className="dashboard">
      {result?.risk_level === "Critical" &&
        (activePage === "AI Risk Engine" || activePage === "Alerts") && (
          <div className="critical-popup">
            🚨 Critical alert detected. Immediate emergency response required.
          </div>
        )}

    <aside className="sidebar">
  <h2 className="sidebar-title">SafeGuard AI</h2>
  <p>{role}</p>
<SidebarButton name="Overview" icon="📊" />
<SidebarButton name="Plant Zones" icon="🏭" />
<SidebarButton name="AI Risk Engine" icon="🧠" />
<SidebarButton name="Alerts" icon="🚨" />
<SidebarButton name="Emergency Contacts" icon="☎️" />
<SidebarButton name="Reports" icon="📄" />
</aside>
      <main className="content">
        <div className="topbar">
          <div>
            <h1>{activePage}</h1>
            <p>Industrial Safety Command Center</p>
          </div>

          <div className="top-actions">
            <button
              className="bell-btn"
              onClick={() => setShowNotifications(!showNotifications)}
            >
              🔔 {notifications.length}
            </button>

            <div className="clock">🕒 {clock}</div>

            <div className="status">
              <span className="pulse"></span> Live
            </div>
          </div>

          {showNotifications && (
            <div className="notification-box">
              <h3>Notifications</h3>
              {notifications.map((note, index) => (
                <p key={index}>{note}</p>
              ))}
            </div>
          )}
        </div>

        {activePage === "Overview" && (
          <>
            <div className="panel wide welcome-card">
              <h2>Welcome, {role}</h2>
              <p>
                AI-powered industrial monitoring system for accident prevention,
                emergency response and predictive safety analysis.
              </p>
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
                <h2>
                  🚨 {history.filter((h) => h.risk === "Critical").length}
                </h2>
                <p>Critical Alerts</p>
              </div>

              <div className="kpi">
                <h2>⚡ 99.2%</h2>
                <p>System Uptime</p>
              </div>
            </section>

            <section className="grid">
              <div className="panel wide">
                <h3>Live Sensor Analytics</h3>
                <div className="panel wide">
  <h3>Recent Activity</h3>

  <div className="reason-list">
    <p>✅ System online and operational</p>
    <p>📡 120 sensors connected</p>
    <p>🤖 AI monitoring active</p>
    <p>🛡️ No critical incidents detected</p>
  </div>
</div>

                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={sensorChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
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
                      stroke="#fb923c"
                      strokeWidth={3}
                    />
                    <Line
                      type="monotone"
                      dataKey="pressure"
                      stroke="#a78bfa"
                      strokeWidth={3}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </section>
          </>
        )}

        {activePage === "AI Risk Engine" && (
          <section className="grid">
            <div className="panel">
              <h3>Sensor Input Console</h3>

              <label>Gas Level</label>
              <input
                name="gas_level"
                value={formData.gas_level}
                onChange={handleChange}
              />

              <label>Temperature</label>
              <input
                name="temperature"
                value={formData.temperature}
                onChange={handleChange}
              />

              <label>Pressure</label>
              <input
                name="pressure"
                value={formData.pressure}
                onChange={handleChange}
              />

              <label>Humidity</label>
              <input
                name="humidity"
                value={formData.humidity}
                onChange={handleChange}
              />

              <label>Worker Count</label>
              <input
                name="worker_count"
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
                Simulate Critical Incident
              </button>

              <button className="gold-btn" onClick={() => setAutoMode(!autoMode)}>
                {autoMode ? "Stop Auto Sensor Stream" : "Start Auto Sensor Stream"}
              </button>
            </div>

            <div className="panel">
              <h3>Risk Intelligence Gauge</h3>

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
                  <h2>{result.risk_level} Risk</h2>
                  <p>ML Prediction: {result.ml_prediction}</p>
                </div>
              )}
            </div>
          </section>
        )}

        {activePage === "Plant Zones" && (
          <section className="panel">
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
          </section>
        )}

        {activePage === "Alerts" && (
          <section className="grid">
            <div className="panel">
              <h3>Explainable AI</h3>

              {result ? (
                <div className="reason-list">
                  {result.ai_reasons.map((reason, index) => (
                    <p key={index}>✅ {reason}</p>
                  ))}
                </div>
              ) : (
                <p className="muted">No alerts yet. Run AI analysis first.</p>
              )}
            </div>

            <div className="panel">
              <h3>Emergency Action Plan</h3>

              <p className="action-text">
                {result
                  ? result.recommendation
                  : "No emergency action required yet."}
              </p>
            </div>

            <div className="panel wide">
              <h3>Alert History</h3>

              <table>
                <thead>
                  <tr>
                    <th>Time</th>
                    <th>Zone</th>
                    <th>Risk</th>
                    <th>Status</th>
                  </tr>
                </thead>

                <tbody>
                  {history.map((item, index) => (
                    <tr key={index}>
                      <td>{item.time}</td>
                      <td>{item.zone}</td>
                      <td>{item.risk}</td>
                      <td>{item.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {activePage === "Emergency Contacts" && (
          <section className="grid">
            <div className="panel contact-card">
              <h3>🚒 Fire Response Team</h3>
              <p>Emergency fire and explosion response unit</p>
              <button>Send Alert</button>
            </div>

            <div className="panel contact-card">
              <h3>🚑 Medical Team</h3>
              <p>First aid and worker evacuation support</p>
              <button>Send Alert</button>
            </div>

            <div className="panel contact-card">
              <h3>👮 Security Control</h3>
              <p>Restrict zone access and manage evacuation routes</p>
              <button>Send Alert</button>
            </div>

            <div className="panel contact-card">
              <h3>👨‍🔧 Maintenance Team</h3>
              <p>Shutdown machinery and isolate energy sources</p>
              <button>Send Alert</button>
            </div>
          </section>
        )}

        {activePage === "Reports" && (
          <section className="panel">
            <h3>Incident Prediction History</h3>

            <button onClick={downloadReport}>Download PDF Report</button>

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
          </section>
        )}

        <footer className="footer">
          SafeGuard AI v1.0 • ET AI Hackathon 2026 • Developed by Chityala
          Varsha Sri
        </footer>
      </main>
    </div>
  );
}

export default App;