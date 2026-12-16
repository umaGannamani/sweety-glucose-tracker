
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
  Legend,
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

const getCurrentMonth = () => getToday().slice(0, 7);

const getPreviousWeekDate = () => {
  const date = new Date();
  date.setDate(date.getDate() - 6);

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const formatChartDate = (date) => {
  return new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  });
};

const formatDate = (date) =>
  new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

const Dashboard = () => {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Trend states
  const [trendType, setTrendType] = useState("weekly");
  const [trendData, setTrendData] = useState([]);
  const [trendLoading, setTrendLoading] = useState(true);
  const [trendError, setTrendError] = useState("");

  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonth());
  const [customStartDate, setCustomStartDate] = useState(
    getPreviousWeekDate()
  );
  const [customEndDate, setCustomEndDate] = useState(getToday());

  const today = getToday();

  // Fetch today's dashboard report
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

  // Initial dashboard data
  useEffect(() => {
    let isActive = true;

    const loadDashboard = async () => {
      try {
        const response = await api.get("/reports/daily", {
          params: { date: today },
        });

        if (isActive) {
          setReport(response.data);
          setError("");
        }
      } catch (err) {
        if (isActive) {
          setError(
            err.response?.data?.message ||
              "Unable to load your glucose readings."
          );
        }
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    };

    loadDashboard();

    return () => {
      isActive = false;
    };
  }, [today]);

  // Fetch glucose trends whenever the selected filter changes
  useEffect(() => {
    let isActive = true;

    const loadTrends = async () => {
      try {
        setTrendLoading(true);
        setTrendError("");
        setTrendData([]);

        let params = { type: trendType };

        if (trendType === "monthly") {
          if (!selectedMonth) {
            setTrendError("Please select a month.");
            return;
          }

          params.month = selectedMonth;
        }

        if (trendType === "custom") {
          if (!customStartDate || !customEndDate) {
            setTrendError("Please select both dates.");
            return;
          }

          if (customStartDate > customEndDate) {
            setTrendError("Start date cannot be after end date.");
            return;
          }

          if (customEndDate > today) {
            setTrendError("Future dates cannot be selected.");
            return;
          }

          params.startDate = customStartDate;
          params.endDate = customEndDate;
        }

        const response = await api.get("/reports/trends", { params });

        if (isActive) {
          setTrendData(response.data.trends || []);
        }
      } catch (err) {
        if (isActive) {
          setTrendError(
            err.response?.data?.message ||
              "Unable to load glucose trends."
          );
        }
      } finally {
        if (isActive) {
          setTrendLoading(false);
        }
      }
    };

    loadTrends();

    return () => {
      isActive = false;
    };
  }, [
    trendType,
    selectedMonth,
    customStartDate,
    customEndDate,
    today,
  ]);

  const handleRefresh = () => {
    fetchDashboardData();
  };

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


  // Trend chart data
  const trendChartData = trendData.map((item) => ({
    ...item,
    dateLabel: formatChartDate(item.date),
    average: Number(item.average),
    high: Number(item.high),
    low: Number(item.low),
  }));

  const trendTitle =
    trendType === "weekly"
      ? "Weekly Glucose Trends"
      : trendType === "monthly"
        ? "Monthly Glucose Trends"
        : "Custom Glucose Trends";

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
          onClick={handleRefresh}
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
                {!loading &&
                  card.title !== "Total Readings" &&
                  card.value !== "--" && <small> mg/dL</small>}
              </h2>

              <p>{card.description}</p>
            </div>
          );
        })}
      </section>

      <section className="dashboard-panels">
        {/* Enhanced glucose trends */}
        <div className="dashboard-panel glucose-chart-panel">
          <div className="panel-heading">
            <div>
              <h2>{trendTitle}</h2>
              <p>Track your average, highest and lowest glucose levels</p>
            </div>
            <Activity size={22} />
          </div>

          {/* Trend filter buttons */}
          <div className="trend-filters">
            <button
              type="button"
              className={trendType === "weekly" ? "active" : ""}
              onClick={() => setTrendType("weekly")}
            >
              Weekly
            </button>

            <button
              type="button"
              className={trendType === "monthly" ? "active" : ""}
              onClick={() => setTrendType("monthly")}
            >
              Monthly
            </button>

            <button
              type="button"
              className={trendType === "custom" ? "active" : ""}
              onClick={() => setTrendType("custom")}
            >
              Custom
            </button>
          </div>

          {/* Month selector */}
          {trendType === "monthly" && (
            <div className="trend-date-filters">
              <label htmlFor="trend-month">Select month</label>
              <input
                id="trend-month"
                type="month"
                value={selectedMonth}
                max={getCurrentMonth()}
                onChange={(event) => setSelectedMonth(event.target.value)}
              />
            </div>
          )}

          {/* Custom date selectors */}
          {trendType === "custom" && (
            <div className="trend-date-filters custom-date-filters">
              <div>
                <label htmlFor="trend-start-date">From</label>
                <input
                  id="trend-start-date"
                  type="date"
                  value={customStartDate}
                  max={today}
                  onChange={(event) =>
                    setCustomStartDate(event.target.value)
                  }
                />
              </div>

              <div>
                <label htmlFor="trend-end-date">To</label>
                <input
                  id="trend-end-date"
                  type="date"
                  value={customEndDate}
                  min={customStartDate || undefined}
                  max={today}
                  onChange={(event) =>
                    setCustomEndDate(event.target.value)
                  }
                />
              </div>
            </div>
          )}

          {trendError && (
            <div className="dashboard-error" role="alert">
              {trendError}
            </div>
          )}

          {trendLoading ? (
            <div className="dashboard-empty">Loading glucose trends...</div>
          ) : trendError ? null : trendChartData.length === 0 ? (
            <div className="dashboard-empty">
              <Activity size={30} />
              <h3>No trend data available</h3>
              <p>
                No glucose readings were found for the selected period.
                Add readings to see your trends here.
              </p>
            </div>
          ) : (
            <>
              <div className="glucose-chart trend-chart">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={trendChartData}
                    margin={{ top: 15, right: 15, left: 0, bottom: 5 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="#eeeaf5"
                    />

                    <XAxis
                      dataKey="dateLabel"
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
                      formatter={(value, name) => [
                        `${value} mg/dL`,
                        name,
                      ]}
                      labelFormatter={(label) => `Date: ${label}`}
                      contentStyle={{
                        borderRadius: "10px",
                        border: "1px solid #eeeaf5",
                      }}
                    />

                    <Legend />

                    <Line
                      type="monotone"
                      dataKey="average"
                      name="Average"
                      stroke="#8060df"
                      strokeWidth={3}
                      dot={{ r: 5 }}
                      activeDot={{ r: 7 }}
                    />

                    <Line
                      type="monotone"
                      dataKey="high"
                      name="Highest"
                      stroke="#e36b75"
                      strokeWidth={2}
                      strokeDasharray="5 5"
                      dot={{ r: 3 }}
                    />

                    <Line
                      type="monotone"
                      dataKey="low"
                      name="Lowest"
                      stroke="#3998cf"
                      strokeWidth={2}
                      strokeDasharray="5 5"
                      dot={{ r: 3 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              <div className="trend-summary">
                <div>
                  <span>Days with readings</span>
                  <strong>{trendData.length}</strong>
                </div>

                <div>
                  <span>Total readings</span>
                  <strong>
                    {trendData.reduce(
                      (total, item) => total + Number(item.count),
                      0
                    )}
                  </strong>
                </div>

                <div>
                  <span>Overall average</span>
                  <strong>
                    {(
                      trendData.reduce(
                        (total, item) =>
                          total +
                          Number(item.average) * Number(item.count),
                        0
                      ) /
                      trendData.reduce(
                        (total, item) => total + Number(item.count),
                        0
                      )
                    ).toFixed(1)}{" "}
                    <small>mg/dL</small>
                  </strong>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Today's readings */}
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