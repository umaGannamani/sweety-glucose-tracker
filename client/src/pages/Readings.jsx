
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
  ChevronLeft,
  ChevronRight,
  Filter,
  RotateCcw,
} from "lucide-react";

import api from "../services/api";
import "../styles/Readings.css";

const TIME_SLOTS = [
  "Morning (fasting)",
  "After breakfast",
  "After lunch",
  "After dinner",
];

const PAGE_SIZES = [5, 10, 20, 50];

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

const initialFilters = {
  startDate: "",
  endDate: "",
  time_slot: "",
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

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalRecords, setTotalRecords] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  // Filter state
  const [filters, setFilters] = useState(initialFilters);
  const [appliedFilters, setAppliedFilters] = useState(initialFilters);

  // Fetch readings with pagination and filters
  const fetchReadings = useCallback(
    async (page = currentPage, limit = pageSize, activeFilters = appliedFilters) => {
      try {
        setLoading(true);
        setError("");

        const params = {
          page,
          limit,
          ...(activeFilters.startDate && {
            startDate: activeFilters.startDate,
          }),
          ...(activeFilters.endDate && {
            endDate: activeFilters.endDate,
          }),
          ...(activeFilters.time_slot && {
            time_slot: activeFilters.time_slot,
          }),
        };

        const response = await api.get("/readings", { params });

        let data = response.data;

        // If the last record on the current page was deleted,
        // move back to the previous page automatically.
        if (
          data.readings.length === 0 &&
          page > 1 &&
          data.pagination.totalPages > 0
        ) {
          const previousPage = Math.min(
            page - 1,
            data.pagination.totalPages
          );

          const previousResponse = await api.get("/readings", {
            params: {
              ...params,
              page: previousPage,
            },
          });

          data = previousResponse.data;
          setCurrentPage(previousPage);
        }

        setReadings(data.readings || []);
        setTotalRecords(data.pagination.totalRecords);
        setTotalPages(data.pagination.totalPages);
        setCurrentPage(data.pagination.currentPage);
      } catch (err) {
        setError(
          err.response?.data?.message || "Failed to load readings."
        );
      } finally {
        setLoading(false);
      }
    },
    [currentPage, pageSize, appliedFilters]
  );

  // Initial loading
  useEffect(() => {
    let isMounted = true;

    const loadReadings = async () => {
      try {
        const response = await api.get("/readings", {
          params: {
            page: 1,
            limit: 10,
          },
        });

        if (isMounted) {
          setReadings(response.data.readings || []);
          setTotalRecords(response.data.pagination.totalRecords);
          setTotalPages(response.data.pagination.totalPages);
          setCurrentPage(response.data.pagination.currentPage);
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

      await fetchReadings(currentPage, pageSize, appliedFilters);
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

      await fetchReadings(currentPage, pageSize, appliedFilters);
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to delete reading."
      );
    }
  };

  // Update filter input values
  const handleFilterChange = (e) => {
    const { name, value } = e.target;

    setFilters((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Apply filters
  const handleApplyFilters = () => {
    if (
      filters.startDate &&
      filters.endDate &&
      filters.startDate > filters.endDate
    ) {
      setError("Start date cannot be after end date.");
      return;
    }

    setError("");
    setAppliedFilters({ ...filters });
    setCurrentPage(1);

    fetchReadings(1, pageSize, filters);
  };

  // Reset filters
  const handleResetFilters = () => {
    setFilters(initialFilters);
    setAppliedFilters(initialFilters);
    setCurrentPage(1);
    setError("");

    fetchReadings(1, pageSize, initialFilters);
  };

  // Change page size
  const handlePageSizeChange = (e) => {
    const newSize = Number(e.target.value);

    setPageSize(newSize);
    setCurrentPage(1);

    fetchReadings(1, newSize, appliedFilters);
  };

  // Navigate between pages
  const handlePageChange = (newPage) => {
    if (newPage < 1 || newPage > totalPages || loading) return;

    setCurrentPage(newPage);
    fetchReadings(newPage, pageSize, appliedFilters);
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

  const startRecord =
    totalRecords === 0 ? 0 : (currentPage - 1) * pageSize + 1;

  const endRecord = Math.min(currentPage * pageSize, totalRecords);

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
          <strong>{totalRecords}</strong>
        </div>

        <button
          className="readings-refresh"
          onClick={() => fetchReadings()}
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
            <p>Filter and manage your personal glucose records.</p>
          </div>
          <CalendarDays size={22} />
        </div>

        {/* FILTER SECTION */}
        <div className="reading-filters">
          <div className="reading-filter-heading">
            <Filter size={18} />
            <h3>Filter Readings</h3>
          </div>

          <div className="reading-filter-grid">
            <div className="reading-filter-group">
              <label htmlFor="startDate">From Date</label>
              <input
                id="startDate"
                type="date"
                name="startDate"
                value={filters.startDate}
                max={getToday()}
                onChange={handleFilterChange}
              />
            </div>

            <div className="reading-filter-group">
              <label htmlFor="endDate">To Date</label>
              <input
                id="endDate"
                type="date"
                name="endDate"
                value={filters.endDate}
                max={getToday()}
                onChange={handleFilterChange}
              />
            </div>

            <div className="reading-filter-group">
              <label htmlFor="filterTimeSlot">Time Slot</label>
              <select
                id="filterTimeSlot"
                name="time_slot"
                value={filters.time_slot}
                onChange={handleFilterChange}
              >
                <option value="">All time slots</option>
                {TIME_SLOTS.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="reading-filter-actions">
            <button
              className="apply-filter-button"
              onClick={handleApplyFilters}
              disabled={loading}
            >
              <Filter size={16} />
              Apply Filters
            </button>

            <button
              className="reset-filter-button"
              onClick={handleResetFilters}
              disabled={loading}
            >
              <RotateCcw size={16} />
              Reset
            </button>
          </div>
        </div>

        {/* READING TABLE */}
        {loading ? (
          <div className="readings-empty">Loading readings...</div>
        ) : readings.length === 0 ? (
          <div className="readings-empty">
            <ClipboardList size={36} />
            <h3>No readings available</h3>
            <p>
              {totalRecords === 0 && (
                <>
                  No readings match your filters. Try resetting filters or
                  add a new glucose reading.
                </>
              )}
            </p>
            <button className="add-reading-button" onClick={openAddModal}>
              <Plus size={17} />
              Add Reading
            </button>
          </div>
        ) : (
          <>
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

            {/* PAGINATION CONTROLS */}
            <div className="reading-pagination">
              <div className="pagination-info">
                <span>
                  Showing <strong>{startRecord}–{endRecord}</strong> of{" "}
                  <strong>{totalRecords}</strong> readings
                </span>
              </div>

              <div className="pagination-controls">
                <label htmlFor="pageSize">Rows per page</label>

                <select
                  id="pageSize"
                  value={pageSize}
                  onChange={handlePageSizeChange}
                  disabled={loading}
                >
                  {PAGE_SIZES.map((size) => (
                    <option key={size} value={size}>
                      {size}
                    </option>
                  ))}
                </select>

                <button
                  className="pagination-button"
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage <= 1 || loading}
                  aria-label="Previous page"
                >
                  <ChevronLeft size={18} />
                  Previous
                </button>

                <span className="pagination-current">
                  {currentPage} / {totalPages}
                </span>

                <button
                  className="pagination-button"
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage >= totalPages || loading}
                  aria-label="Next page"
                >
                  Next
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* ADD / EDIT MODAL */}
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
