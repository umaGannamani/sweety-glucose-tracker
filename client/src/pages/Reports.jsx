
import { useState } from "react";
import { Download } from "lucide-react";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

import api from "../services/api";
import "../styles/Reports.css";

const getToday = () => {
  const now = new Date();

  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const formatDate = (value) => {
  if (!value) return "--";

  return new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};

const Reports = () => {
  const [reportType, setReportType] = useState("daily");
  const [date, setDate] = useState(getToday());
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
        response = await api.get("/reports/daily", {
          params: { date },
        });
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

  // Generate and download PDF
  const downloadPDF = () => {
    if (!report) return;

    try {
      const pdf = new jsPDF();

      const statistics = report.statistics || {};

      const reportTitles = {
        daily: "Daily Glucose Report",
        "month-to-date": "Month-to-Date Glucose Report",
        "previous-month": "Previous Month Glucose Report",
      };

      const reportTitle = reportTitles[reportType];

      let period = "";

      if (reportType === "daily") {
        period = formatDate(date);
      } else if (reportType === "month-to-date") {
        const now = new Date();
        const firstDay = new Date(
          now.getFullYear(),
          now.getMonth(),
          1
        );

        period = `${formatDate(
          `${firstDay.getFullYear()}-${String(
            firstDay.getMonth() + 1
          ).padStart(2, "0")}-01`
        )} - ${formatDate(getToday())}`;
      } else {
        const now = new Date();
        const firstDay = new Date(
          now.getFullYear(),
          now.getMonth() - 1,
          1
        );
        const lastDay = new Date(
          now.getFullYear(),
          now.getMonth(),
          0
        );

        const first = `${firstDay.getFullYear()}-${String(
          firstDay.getMonth() + 1
        ).padStart(2, "0")}-01`;

        const last = `${lastDay.getFullYear()}-${String(
          lastDay.getMonth() + 1
        ).padStart(2, "0")}-${String(
          lastDay.getDate()
        ).padStart(2, "0")}`;

        period = `${formatDate(first)} - ${formatDate(last)}`;
      }

      // Brand header
      pdf.setFillColor(128, 96, 223);
      pdf.rect(0, 0, 210, 42, "F");

      pdf.setTextColor(255, 255, 255);
      pdf.setFontSize(25);
      pdf.setFont("helvetica", "bold");
      pdf.text("SWEETY", 15, 19);

      pdf.setFontSize(11);
      pdf.setFont("helvetica", "normal");
      pdf.text("Blood Glucose Tracker", 15, 28);

      pdf.setFontSize(17);
      pdf.setFont("helvetica", "bold");
      pdf.text(reportTitle, 15, 55);

      pdf.setTextColor(90, 85, 110);
      pdf.setFontSize(10);
      pdf.setFont("helvetica", "normal");
      pdf.text(`Report period: ${period}`, 15, 64);

      pdf.text(
        `Generated on: ${new Date().toLocaleDateString("en-IN")}`,
        15,
        71
      );

      // Statistics table
      autoTable(pdf, {
        startY: 83,
        head: [["Glucose Statistics", "Value"]],
        body: [
          ["Highest Reading", `${statistics.high ?? "--"} mg/dL`],
          ["Lowest Reading", `${statistics.low ?? "--"} mg/dL`],
          ["Average Reading", `${statistics.average ?? "--"} mg/dL`],
          ["Total Readings", String(statistics.count ?? 0)],
        ],
        theme: "grid",
        headStyles: {
          fillColor: [128, 96, 223],
          textColor: 255,
          fontStyle: "bold",
        },
        styles: {
          fontSize: 10,
          cellPadding: 5,
        },
      });

      // Daily reading details
      if (reportType === "daily") {
        const readings = report.readings || [];

        const tableRows = readings.map((reading) => [
          reading.time_slot,
          `${reading.glucose_value} mg/dL`,
        ]);

        const startY = pdf.lastAutoTable.finalY + 14;

        pdf.setTextColor(40, 35, 60);
        pdf.setFontSize(13);
        pdf.setFont("helvetica", "bold");
        pdf.text("Daily Reading Details", 15, startY);

        if (tableRows.length > 0) {
          autoTable(pdf, {
            startY: startY + 5,
            head: [["Time Slot", "Glucose Value"]],
            body: tableRows,
            theme: "striped",
            headStyles: {
              fillColor: [128, 96, 223],
              textColor: 255,
            },
            styles: {
              fontSize: 10,
              cellPadding: 5,
            },
          });
        } else {
          pdf.setFontSize(10);
          pdf.setFont("helvetica", "normal");
          pdf.text(
            "No readings recorded for this date.",
            15,
            startY + 10
          );
        }
      }

      // Footer on every page
      const pageCount = pdf.internal.getNumberOfPages();

      for (let page = 1; page <= pageCount; page++) {
        pdf.setPage(page);

        const pageHeight = pdf.internal.pageSize.height;

        pdf.setDrawColor(225, 220, 240);
        pdf.line(15, pageHeight - 17, 195, pageHeight - 17);

        pdf.setFontSize(8);
        pdf.setTextColor(130, 125, 145);
        pdf.text(
          "Sweety Blood Glucose Tracker | Personal Health Report",
          15,
          pageHeight - 10
        );

        pdf.text(
          `Page ${page} of ${pageCount}`,
          195,
          pageHeight - 10,
          { align: "right" }
        );
      }

      // Download filename
      const filename = `Sweety_${reportType.replace(
        /-/g,
        "_"
      )}_Report_${getToday()}.pdf`;

      pdf.save(filename);
    } catch (err) {
      console.error("PDF generation error:", err);
      setError("Unable to generate PDF. Please try again.");
    }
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
            max={getToday()}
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
          <div className="report-export">
            <div>
              <h3>Report ready</h3>
              <p>Download your glucose report as a PDF document.</p>
            </div>

            <button
              type="button"
              className="download-pdf-button"
              onClick={downloadPDF}
            >
              <Download size={17} />
              Download PDF
            </button>
          </div>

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
