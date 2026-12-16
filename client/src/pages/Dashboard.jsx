
import { useEffect, useState } from "react";
import {
  Activity,
  TrendingUp,
  TrendingDown,
  ClipboardList,
  CalendarDays,
  RefreshCw,
} from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";

import api from "../services/api";
import "../styles/DashboardHome.css";

const getToday = () => {
  const now = new Date();

  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const Dashboard = () => {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const today = getToday();

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/reports/daily", {
        params: { date: today },
      });

      setReport(response.data);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load your glucose readings."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
  let isActive = true;

  api
    .get("/reports/daily", {
      params: { date: today },
    })
    .then((response) => {
      if (isActive) {
        setReport(response.data);
      }
    })
    .catch((err) => {
      if (isActive) {
        setError(
          err.response?.data?.message ||
            "Unable to load your glucose readings."
        );
      }
    })
    .finally(() => {
      if (isActive) {
        setLoading(false);
      }
    });

  return () => {
    isActive = false;
  };
}, [today]);

  const statistics = report?.statistics || {};

  const statCards = [
    {
      title: "Highest Reading",
      value: statistics.high ?? "--",
      icon: TrendingUp,
      color: "purple",
      description: "Today's highest value",
    },
    {
      title: "Lowest Reading",
      value: statistics.low ?? "--",
      icon: TrendingDown,
      color: "blue",
      description: "Today's lowest value",
    },
    {
      title: "Daily Average",
      value: statistics.average ?? "--",
      icon: Activity,
      color: "green",
      description: "Average glucose level",
    },
    {
      title: "Total Readings",
      value: statistics.count ?? 0,
      icon: ClipboardList,
      color: "orange",
      description: "Readings recorded today",
    },
  ];

  const chartData = (report?.readings || []).map((reading) => ({
    slot: reading.time_slot,
    value: Number(reading.glucose_value),
    shortSlot: {
      "Morning (fasting)": "Morning",
      "After breakfast": "Breakfast",
      "After lunch": "Lunch",
      "After dinner": "Dinner",
    }[reading.time_slot] || reading.time_slot,
  }));

  const formatDate = (date) =>
    new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });

  return (
    <div className="dashboard-home">
      <div className="dashboard-welcome">
        <div>
          <span className="dashboard-eyebrow">YOUR HEALTH OVERVIEW</span>
          <h1>Good day! Welcome to Sweety</h1>
          <p>Keep track of your glucose levels and stay informed.</p>
        </div>

        <button
          className="refresh-button"
          onClick={fetchDashboardData}
          disabled={loading}
        >
          <RefreshCw size={17} />
          {loading ? "Loading..." : "Refresh"}
        </button>
      </div>

      <div className="dashboard-date">
        <CalendarDays size={18} />
        <span>{formatDate(today)}</span>
      </div>

      {error && (
        <div className="dashboard-error" role="alert">
          {error}
          <button onClick={fetchDashboardData}>Try again</button>
        </div>
      )}

      <section className="stats-grid">
        {statCards.map((card) => {
          const Icon = card.icon;

          return (
            <div className="stat-card" key={card.title}>
              <div className="stat-card-top">
                <span>{card.title}</span>
                <div className={`stat-icon ${card.color}`}>
                  <Icon size={21} />
                </div>
              </div>

              <h2>
                {loading ? "..." : card.value}
                {!loading && card.title !== "Total Readings" && card.value !== "--" && (
                  <small> mg/dL</small>
                )}
              </h2>

              <p>{card.description}</p>
            </div>
          );
        })}
      </section>

      <section className="dashboard-panels">
        <div className="dashboard-panel glucose-chart-panel">
          <div className="panel-heading">
            <div>
              <h2>Glucose Trends</h2>
              <p>Your glucose readings throughout today</p>
            </div>
            <Activity size={22} />
          </div>

          {loading ? (
            <div className="dashboard-empty">Loading chart...</div>
          ) : chartData.length === 0 ? (
            <div className="dashboard-empty">
              <Activity size={30} />
              <h3>No readings yet</h3>
              <p>Add your first glucose reading to see your chart.</p>
            </div>
          ) : (
            <div className="glucose-chart">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={chartData}
                  margin={{ top: 15, right: 15, left: 0, bottom: 5 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#eeeaf5"
                  />

                  <XAxis
                    dataKey="shortSlot"
                    tick={{ fill: "#89849a", fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />

                  <YAxis
                    domain={["auto", "auto"]}
                    tick={{ fill: "#89849a", fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                    width={45}
                  />

                  <Tooltip
                    formatter={(value) => [`${value} mg/dL`, "Glucose"]}
                    labelFormatter={(label) => label}
                    contentStyle={{
                      borderRadius: "10px",
                      border: "1px solid #eeeaf5",
                    }}
                  />

                  <Line
                    type="monotone"
                    dataKey="value"
                    stroke="#8060df"
                    strokeWidth={3}
                    dot={{
                      r: 5,
                      fill: "#8060df",
                      strokeWidth: 2,
                      stroke: "#fff",
                    }}
                    activeDot={{ r: 7 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="dashboard-panel readings-panel">
          <div className="panel-heading">
            <div>
              <h2>Today's Readings</h2>
              <p>Your recorded glucose levels</p>
            </div>
            <ClipboardList size={22} />
          </div>

          {loading ? (
            <div className="dashboard-empty">Loading readings...</div>
          ) : !report?.readings?.length ? (
            <div className="dashboard-empty">
              <ClipboardList size={30} />
              <h3>No readings recorded</h3>
              <p>Your readings will appear here.</p>
            </div>
          ) : (
            <div className="reading-list">
              {report.readings.map((reading) => (
                <div className="reading-item" key={reading.id}>
                  <div className="reading-slot">
                    <span className="reading-dot" />
                    <span>{reading.time_slot}</span>
                  </div>

                  <strong>
                    {reading.glucose_value}
                    <small> mg/dL</small>
                  </strong>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default Dashboard;