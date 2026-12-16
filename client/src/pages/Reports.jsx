
import { useState } from "react";
import api from "../services/api";
import "../styles/Reports.css";

const Reports = () => {
  const [reportType, setReportType] = useState("daily");
  const [date, setDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const fetchReport = async (type = reportType) => {
    try {
      setLoading(true);
      setError("");
      setReport(null);

      let response;

      if (type === "daily") {
        response = await api.get(
          `/reports/daily?date=${date}`
        );
      } else if (type === "month-to-date") {
        response = await api.get("/reports/month-to-date");
      } else {
        response = await api.get("/reports/previous-month");
      }

      setReport(response.data);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to generate report. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleReportChange = (type) => {
    setReportType(type);
    fetchReport(type);
  };

  const statistics = report?.statistics || {};

  return (
    <div className="reports-page">
      <div className="reports-heading">
        <div>
          <span className="reports-eyebrow">HEALTH ANALYTICS</span>
          <h1>Glucose Reports</h1>
          <p>Track and understand your glucose measurements.</p>
        </div>
      </div>

      <div className="report-tabs">
        <button
          className={reportType === "daily" ? "active" : ""}
          onClick={() => handleReportChange("daily")}
        >
          Daily Report
        </button>

        <button
          className={reportType === "month-to-date" ? "active" : ""}
          onClick={() => handleReportChange("month-to-date")}
        >
          Month to Date
        </button>

        <button
          className={reportType === "previous-month" ? "active" : ""}
          onClick={() => handleReportChange("previous-month")}
        >
          Previous Month
        </button>
      </div>

      {reportType === "daily" && (
        <div className="report-date">
          <label htmlFor="report-date">Select date</label>
          <input
            id="report-date"
            type="date"
            value={date}
            max={new Date().toISOString().slice(0, 10)}
            onChange={(e) => setDate(e.target.value)}
          />

          <button
            onClick={() => fetchReport("daily")}
            disabled={loading}
          >
            Generate Report
          </button>
        </div>
      )}

      {error && <div className="report-error">{error}</div>}

      {!report && !loading && !error && (
        <div className="report-empty">
          <h3>Generate your glucose report</h3>
          <p>Select a report period to view your statistics.</p>
          <button onClick={() => fetchReport()}>
            Generate Report
          </button>
        </div>
      )}

      {loading && <p className="report-loading">Loading report...</p>}

      {report && !loading && (
        <>
          <div className="report-summary">
            <div className="report-card">
              <span>Highest Reading</span>
              <h2>{statistics.high ?? "--"}</h2>
              <small>mg/dL</small>
            </div>

            <div className="report-card">
              <span>Lowest Reading</span>
              <h2>{statistics.low ?? "--"}</h2>
              <small>mg/dL</small>
            </div>

            <div className="report-card">
              <span>Average Reading</span>
              <h2>{statistics.average ?? "--"}</h2>
              <small>mg/dL</small>
            </div>

            <div className="report-card">
              <span>Total Readings</span>
              <h2>{statistics.count ?? 0}</h2>
              <small>Readings recorded</small>
            </div>
          </div>

          {reportType === "daily" && (
            <div className="daily-report-table">
              <h3>Daily Reading Details</h3>

              {report.readings?.length > 0 ? (
                <div className="report-table-wrapper">
                  <table>
                    <thead>
                      <tr>
                        <th>Time Slot</th>
                        <th>Glucose Value</th>
                      </tr>
                    </thead>
                    <tbody>
                      {report.readings.map((reading) => (
                        <tr key={reading.id}>
                          <td>{reading.time_slot}</td>
                          <td>{reading.glucose_value} mg/dL</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p>No readings recorded for this date.</p>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default Reports;
