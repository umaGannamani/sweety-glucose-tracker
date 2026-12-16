
import { useCallback, useEffect, useState } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  CalendarDays,
  ClipboardList,
  X,
  Save,
  RefreshCw,
} from "lucide-react";

import api from "../services/api";
import "../styles/Readings.css";

const TIME_SLOTS = [
  "Morning (fasting)",
  "After breakfast",
  "After lunch",
  "After dinner",
];

const getToday = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const initialForm = {
  reading_date: getToday(),
  time_slot: TIME_SLOTS[0],
  glucose_value: "",
};

const Readings = () => {
  const [readings, setReadings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(initialForm);
  const [saving, setSaving] = useState(false);

  const fetchReadings = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/readings");
      setReadings(response.data.readings || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to load readings."
      );
    } finally {
      setLoading(false);
    }
  }, []);

useEffect(() => {
  let isMounted = true;

  const loadReadings = async () => {
    try {
      const response = await api.get("/readings");

      if (isMounted) {
        setReadings(response.data.readings || []);
        setError("");
      }
    } catch (err) {
      if (isMounted) {
        setError(
          err.response?.data?.message || "Failed to load readings."
        );
      }
    } finally {
      if (isMounted) {
        setLoading(false);
      }
    }
  };

  loadReadings();

  return () => {
    isMounted = false;
  };
}, []);

  const openAddModal = () => {
    setEditingId(null);
    setFormData({ ...initialForm, reading_date: getToday() });
    setError("");
    setSuccess("");
    setModalOpen(true);
  };

  const openEditModal = (reading) => {
    setEditingId(reading.id);
    setFormData({
      reading_date: reading.reading_date.slice(0, 10),
      time_slot: reading.time_slot,
      glucose_value: String(reading.glucose_value),
    });
    setError("");
    setSuccess("");
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;

    setModalOpen(false);
    setEditingId(null);
    setFormData({ ...initialForm, reading_date: getToday() });
    setError("");
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    const glucoseValue = Number(formData.glucose_value);

    if (
      !Number.isInteger(glucoseValue) ||
      glucoseValue < 40 ||
      glucoseValue > 600
    ) {
      setError("Glucose value must be an integer between 40 and 600.");
      return;
    }

    if (!formData.reading_date || !formData.time_slot) {
      setError("Please complete all fields.");
      return;
    }

    try {
      setSaving(true);

      const payload = {
        reading_date: formData.reading_date,
        time_slot: formData.time_slot,
        glucose_value: glucoseValue,
      };

      if (editingId) {
        await api.put(`/readings/${editingId}`, payload);
        setSuccess("Reading updated successfully.");
      } else {
        await api.post("/readings", payload);
        setSuccess("Reading added successfully.");
      }

      setModalOpen(false);
      setEditingId(null);
      setFormData({ ...initialForm, reading_date: getToday() });

      await fetchReadings();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to save reading. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (readingId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this glucose reading?"
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      await api.delete(`/readings/${readingId}`);
      setSuccess("Reading deleted successfully.");
      await fetchReadings();
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to delete reading."
      );
    }
  };

  const formatDate = (date) => {
    const [year, month, day] = date.slice(0, 10).split("-");

    return new Date(
      Number(year),
      Number(month) - 1,
      Number(day)
    ).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <div className="readings-page">
      <div className="readings-header">
        <div>
          <span className="dashboard-eyebrow">GLUCOSE MANAGEMENT</span>
          <h1>My Readings</h1>
          <p>Track and manage your blood glucose measurements.</p>
        </div>

        <button className="add-reading-button" onClick={openAddModal}>
          <Plus size={19} />
          Add Reading
        </button>
      </div>

      {success && (
        <div className="reading-alert success-alert" role="status">
          {success}
          <button onClick={() => setSuccess("")} aria-label="Dismiss">
            <X size={17} />
          </button>
        </div>
      )}

      {error && !modalOpen && (
        <div className="reading-alert error-alert" role="alert">
          {error}
          <button onClick={() => setError("")} aria-label="Dismiss">
            <X size={17} />
          </button>
        </div>
      )}

      <div className="readings-summary">
        <div className="summary-icon">
          <ClipboardList size={22} />
        </div>
        <div>
          <span>Total recorded readings</span>
          <strong>{readings.length}</strong>
        </div>
        <button
          className="readings-refresh"
          onClick={fetchReadings}
          disabled={loading}
          aria-label="Refresh readings"
        >
          <RefreshCw size={18} />
        </button>
      </div>

      <div className="readings-table-card">
        <div className="readings-table-heading">
          <div>
            <h2>Reading History</h2>
            <p>Your personal glucose measurement records.</p>
          </div>
          <CalendarDays size={22} />
        </div>

        {loading ? (
          <div className="readings-empty">Loading readings...</div>
        ) : readings.length === 0 ? (
          <div className="readings-empty">
            <ClipboardList size={36} />
            <h3>No readings available</h3>
            <p>Add your first glucose reading to get started.</p>
            <button className="add-reading-button" onClick={openAddModal}>
              <Plus size={17} />
              Add Reading
            </button>
          </div>
        ) : (
          <div className="table-scroll">
            <table className="readings-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Time Slot</th>
                  <th>Glucose Value</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {readings.map((reading) => (
                  <tr key={reading.id}>
                    <td>{formatDate(reading.reading_date)}</td>
                    <td>{reading.time_slot}</td>
                    <td>
                      <strong className="glucose-value">
                        {reading.glucose_value}
                        <small> mg/dL</small>
                      </strong>
                    </td>
                    <td>
                      <div className="reading-actions">
                        <button
                          className="edit-reading"
                          onClick={() => openEditModal(reading)}
                          aria-label="Edit reading"
                          title="Edit reading"
                        >
                          <Pencil size={17} />
                        </button>

                        <button
                          className="delete-reading"
                          onClick={() => handleDelete(reading.id)}
                          aria-label="Delete reading"
                          title="Delete reading"
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalOpen && (
        <div
          className="reading-modal-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeModal();
          }}
        >
          <div
            className="reading-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="reading-modal-title"
          >
            <div className="reading-modal-header">
              <div>
                <h2 id="reading-modal-title">
                  {editingId ? "Edit Reading" : "Add Glucose Reading"}
                </h2>
                <p>Enter your blood glucose measurement details.</p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                aria-label="Close modal"
              >
                <X size={21} />
              </button>
            </div>

            {error && (
              <div className="reading-alert error-alert" role="alert">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <div className="reading-form-group">
                <label htmlFor="reading_date">Reading date</label>
                <input
                  id="reading_date"
                  type="date"
                  name="reading_date"
                  value={formData.reading_date}
                  max={getToday()}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="reading-form-group">
                <label htmlFor="time_slot">Time slot</label>
                <select
                  id="time_slot"
                  name="time_slot"
                  value={formData.time_slot}
                  onChange={handleChange}
                  required
                >
                  {TIME_SLOTS.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>

              <div className="reading-form-group">
                <label htmlFor="glucose_value">
                  Blood glucose value (mg/dL)
                </label>
                <input
                  id="glucose_value"
                  type="number"
                  name="glucose_value"
                  placeholder="Enter value between 40 and 600"
                  min="40"
                  max="600"
                  step="1"
                  value={formData.glucose_value}
                  onChange={handleChange}
                  required
                />
                <small>Accepted range: 40–600 mg/dL.</small>
              </div>

              <div className="reading-modal-actions">
                <button
                  type="button"
                  className="cancel-reading-button"
                  onClick={closeModal}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="save-reading-button"
                  disabled={saving}
                >
                  <Save size={17} />
                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Update Reading"
                      : "Save Reading"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Readings;