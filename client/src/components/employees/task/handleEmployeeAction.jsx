import React, { useEffect, useState } from "react";
import api from "../../auth/api";
import { motion } from "framer-motion";
import { useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";

export default function EmployeeTaskAction({ taskId, initialStatus, initialRejectionReason }) {
  const [task, setTask] = useState(null);
  const [status, setStatus] = useState(initialStatus || "PENDING");
  const [reason, setReason] = useState(initialRejectionReason || "");
  const [showReason, setShowReason] = useState(false);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");
  const [detailsOpen, setDetailsOpen] = useState(false);

  const user = useSelector((state) => state.auth.userDetails);
  const navigate = useNavigate();
  const params = useParams();
  const routeTaskId = params.id || params.taskId || null;
  // helper to check debug flag from URL
  const isDebug = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('debug') === 'true';

  useEffect(() => {
    const fetchTask = async () => {
    try {
      const url = routeTaskId ? `/task/${routeTaskId}` : "/task/latest";
        const res = await api.get(url);
        // if /task/:id returns { task } or /task/latest returns { task }
        setTask(res.data.task || res.data);
        setStatus((res.data.task || res.data).status || status);
      } catch (err) {
        setMsg("Could not fetch task.");
      } finally {
        setLoading(false);
      }
    };

    fetchTask();
  }, []);

  useEffect(() => {
    setStatus(initialStatus || "PENDING");
    setReason(initialRejectionReason || "");
  }, [initialStatus, initialRejectionReason]);

  const handleAccept = async () => {
    setLoading(true);
    setMsg("");
    try {
      const id = taskId || task?._id;
  // server route expects POST /task/action/:taskId with body { action: 'ACCEPT' }
  const res = await api.post(`/task/action/${id}`, { action: 'ACCEPT' });
      const updated = res.data.task || res.data || {};
      setStatus(updated.status || "IN_PROGRESS");
      setMsg("Task accepted successfully.");
      navigate(`/employee/task/${id}`, {
        state: { task: updated },
      });
    } catch (err) {
      setMsg(err?.response?.data?.message || "Failed to accept task.");
    } finally {
      setLoading(false);
    }
  };

  const handleReject = async () => {
    if (!reason.trim()) {
      setMsg("Please provide a reason for rejection.");
      return;
    }
    setLoading(true);
    setMsg("");
    try {
      const id = taskId || task?._id;
  // server route expects POST /task/action/:taskId with body { action: 'REJECT', reason }
  const res = await api.post(`/task/action/${id}`, { action: 'REJECT', reason });
      const updated = res.data.task || res.data || {};
      setStatus(updated.status || "DECLINED_BY_EMPLOYEE");
      setMsg("Task rejected.");
      navigate("/");
    } catch (err) {
      setMsg(err?.response?.data?.message || "Failed to reject task.");
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <p>Loading...</p>;
  if (!task) return <p className="text-red-600">No task found.</p>;

  // Positive statuses from the server where task details should be visible
  const positiveStatuses = new Set([
    "ASSIGNED",
    "REASSIGNED",
    "IN_PROGRESS",
    "READY_FOR_REVIEW",
    "DONE",
    "ON_HOLD",
  ]);

  const rejectedStatuses = new Set(["DECLINED_BY_EMPLOYEE"]);

  // Prefer the server-provided task.status when available. Normalize to uppercase string.
  const effectiveStatus = (task?.status || status || "").toString().trim().toUpperCase();

  if (rejectedStatuses.has(effectiveStatus))
    return (
      <div className="p-4 rounded bg-red-50 border border-red-200 text-red-700 max-w-3xl mx-auto mt-10">
        <h2 className="text-xl font-bold mb-2">Task Not Accepted</h2>
        <p>You have declined this task.<br />
        <span className="font-semibold">Reason:</span> {reason}</p>
      </div>
    );

  return (
    <div className="min-h-[80vh] bg-gray-50 py-10 px-2">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-3xl mx-auto p-8 bg-white rounded-2xl shadow-lg border border-gray-200"
      >
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-bold text-black">{task.title}</h1>
            <div className="flex items-center gap-4 text-gray-700 mt-2">
              <span className="text-sm font-semibold">Due Date:</span>
              <span className="bg-gray-100 text-black px-3 py-1 rounded-lg">
                {task.dueDate ? new Date(task.dueDate).toLocaleDateString() : "N/A"}
              </span>
            </div>
          </div>
          <div className="flex flex-col items-start gap-2">
            <span className="text-xs text-gray-500">Assigned by: <span className="font-semibold">{task.assignedBy?.name || "HR"}</span></span>
            <span className="text-xs text-gray-500">Task ID: <span className="font-mono">{task._id?.slice(-6) || "N/A"}</span></span>
            {/* Right-side action: show full details button when task is in a positive/work status */}
            {positiveStatuses.has(effectiveStatus) && (
              <div className="mt-3">
                <button
                  onClick={() => navigate(`/employee/task/${routeTaskId || task?._id}`)}
                  className="px-4 py-2 bg-black text-white rounded-lg font-semibold hover:bg-gray-800 transition"
                >
                  View Task Details
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Divider */}
        <hr className="my-4 border-gray-200" />

        {/* Instructions/Context */}
        <div className="mb-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-1">Instructions</h2>
          <ul className="list-disc list-inside text-gray-600 text-sm space-y-1">
            <li>Review the task details carefully before taking action.</li>
            <li>Once you accept or reject, you cannot change your decision.</li>
            <li>If you reject, please provide a clear reason for transparency.</li>
            <li>Download the attached file for full task details if available.</li>
          </ul>
        </div>

        {/* OPEN BUTTON */}
        {/* Collapsed 'Open Task Details' when not a positive/work status */}
        {!detailsOpen && !positiveStatuses.has(effectiveStatus) && (
          <button
            className="mt-4 px-6 py-2 rounded-lg bg-black text-white font-semibold hover:bg-gray-800 transition"
            onClick={() => setDetailsOpen(true)}
          >
            Open Task Details
          </button>
        )}

        {/* DETAILS */}
        {detailsOpen && (
          <>
            {/* PRIORITY */}
            <div className="flex items-center gap-4 text-gray-700 mb-2">
              <span className="text-sm font-semibold">Priority:</span>
              <span className="bg-gray-200 text-black px-3 py-1 rounded-lg uppercase">
                {task.priority}
              </span>
            </div>

            {/* ATTACHED FILE */}
            {task.pdfUrl && (
              <div className="mb-2">
                {/* pdfUrl may be an object with view/download or a string URL */}
                {typeof task.pdfUrl === "string" ? (
                  <a
                    href={task.pdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block px-4 py-2 bg-gray-900 text-white rounded-lg hover:bg-black transition"
                  >
                    📄 View Attached File
                  </a>
                ) : (
                  <>
                    {task.pdfUrl.view && (
                      <a
                        href={task.pdfUrl.view}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-block px-4 py-2 bg-gray-900 text-white rounded-lg hover:bg-black transition mr-3"
                      >
                        📄 View Attachment
                      </a>
                    )}
                    {task.pdfUrl.download && (
                      <a
                        href={task.pdfUrl.download}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-block px-4 py-2 bg-gray-700 text-white rounded-lg hover:bg-black transition"
                      >
                        ⬇️ Download
                      </a>
                    )}
                  </>
                )}
              </div>
            )}

            {/* DESCRIPTION */}
            <div className="mb-4">
              <h3 className="text-md font-semibold text-gray-800 mb-1">Description</h3>
              <p className="text-gray-800">{task.description}</p>
            </div>

            {/* ACTION BUTTONS - conditional by task status */}
            <div className="flex flex-col md:flex-row justify-between gap-4 mt-8">
              {(() => {
                const s = effectiveStatus;
                // show accept/reject when freshly assigned or TODO
                if (s === "TODO" || s === "ASSIGNED" || s === "REASSIGNMENT_PENDING") {
                  return (
                    <>
                      <button
                        onClick={handleAccept}
                        className="flex-1 px-6 py-2 rounded-lg bg-black text-white font-semibold hover:bg-gray-800 transition"
                        disabled={loading}
                      >
                        Accept
                      </button>
                      <button
                        onClick={() => setShowReason(true)}
                        className="flex-1 px-6 py-2 rounded-lg bg-gray-700 text-white font-semibold hover:bg-black transition"
                        disabled={loading}
                      >
                        Reject
                      </button>
                    </>
                  );
                }

                // show view attachment + details for work-in-progress and completed states
                if (
                  s === "IN_PROGRESS" ||
                  s === "READY_FOR_REVIEW" ||
                  s === "DONE" ||
                  s === "ON_HOLD" ||
                  s === "REASSIGNED"
                ) {
                  // Details button moved to header right column; nothing to render here in the action area
                  return null;
                }

                // default fallback: allow accept/reject
                return (
                  <>
                    <button
                      onClick={handleAccept}
                      className="flex-1 px-6 py-2 rounded-lg bg-black text-white font-semibold hover:bg-gray-800 transition"
                      disabled={loading}
                    >
                      Accept
                    </button>
                    <button
                      onClick={() => setShowReason(true)}
                      className="flex-1 px-6 py-2 rounded-lg bg-gray-700 text-white font-semibold hover:bg-black transition"
                      disabled={loading}
                    >
                      Reject
                    </button>
                  </>
                );
              })()}
            </div>
          </>
        )}

        {/* REJECT REASON INPUT */}
        {showReason && (
          <div className="mt-6 p-4 bg-gray-50 rounded-xl shadow border border-gray-200">
            <h2 className="text-lg font-semibold mb-2 text-black">Reason for Rejection</h2>
            <textarea
              className="w-full border border-gray-300 rounded-lg p-2 mt-3"
              rows="4"
              placeholder="Write your reason..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              disabled={loading}
            />
            <div className="flex justify-end gap-3 mt-4">
              <button
                className="px-4 py-2 bg-gray-300 text-black rounded-lg"
                onClick={() => setShowReason(false)}
                disabled={loading}
              >
                Cancel
              </button>
              <button
                onClick={handleReject}
                className="px-4 py-2 bg-gray-900 text-white rounded-lg hover:bg-black"
                disabled={loading}
              >
                Submit Rejection
              </button>
            </div>
          </div>
        )}

        {/* Error/Info Message */}
        {msg && (
          <div className="mt-4 text-sm text-red-600">{msg}</div>
        )}
        {/* Debug panel (enable with ?debug=true) */}
        {isDebug && (
          <div className="mt-4 p-4 bg-yellow-50 border border-yellow-200 text-yellow-800 rounded">
            <h4 className="font-semibold">Debug</h4>
            <pre className="text-xs mt-2 max-h-48 overflow-auto">{JSON.stringify({ effectiveStatus, task }, null, 2)}</pre>
          </div>
        )}
      </motion.div>
    </div>
  );
}
