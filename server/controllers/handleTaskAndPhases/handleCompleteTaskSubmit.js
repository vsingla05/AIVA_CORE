import Task from "../../models/employees/taskModel.js";
import Employee from "../../models/employees/employeeModel.js";
import { sendAlertEmail } from "../mails/alertMail.js";
import { sendTaskProof } from "./sendTaskProof.js";

export async function handleFinalTaskSubmit(req, res) {
  try {
    const employeeId = req.user._id;
    const { taskId } = req.params;
    // multer-cloudinary may provide file metadata in different places.
    // Accept req.file.path (local/multer), req.file?.secure_url (cloudinary direct), or req.file?.url
    let file = null;
    if (req.file) {
      file = req.file.path || req.file.secure_url || req.file.url || null;
    }
  console.log("[FinalSubmit] incoming file meta:", req.file);
  console.log("taskID", taskId);

    const now = new Date();

    /* -----------------------------------------------------
       1) Fetch Task (must be assigned & in progress)
    ----------------------------------------------------- */
    const task = await Task.findOne({
      _id: taskId,
      employeeId,
      status: "IN_PROGRESS",
    }).populate("employeeId assignedBy");

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found or not in IN_PROGRESS state.",
      });
    }

    /* -----------------------------------------------------
       2) Update Proof Object
    ----------------------------------------------------- */
    task.proof.file = file;
    task.proof.status = "READY_FOR_REVIEW";
    task.proof.message = "Employee submitted final proof.";
    task.proof.reviewedBy = null;
    task.proof.reviewedAt = null;

    /* -----------------------------------------------------
       3) Store Employee Submission Time (VERY IMPORTANT)
    ----------------------------------------------------- */
    task.completedAt = now; // <—— IMPORTANT FIX

    /* -----------------------------------------------------
       4) Update Task Status
    ----------------------------------------------------- */
    task.status = "READY_FOR_REVIEW";

    task.alerts.push({
      message: `Final proof submitted by ${task.employeeId.name}. Waiting for manager review.`,
      level: "INFO",
      createdAt: now,
    });

    // const result = await sendTaskProof(task, employeeId)
    

    //--------------------------------------------------------
    // 🔥 SOCKET EVENT — send full task object to manager
    //--------------------------------------------------------
    // const managerRoom = task.assignedBy._id.toString(); // manager ID
    // global.io.to(managerRoom).emit("taskProofSubmitted", task);

    /* -----------------------------------------------------
       5) Notify Manager (email)
    ----------------------------------------------------- */
    await sendAlertEmail({
      to: task.assignedBy.email,
      subject: `Task Ready for Review: ${task.title}`,
      message: `
Employee ${task.employeeId.name} has submitted final proof for:

Task: "${task.title}"

Please review and approve/reject the submission in your dashboard.
      `,
    });

    /* -----------------------------------------------------
       5b) Notify Manager (in-app notification + realtime)
    ----------------------------------------------------- */
    try {
      const manager = task.assignedBy;
      if (manager && manager._id) {
        // Push to manager.notifications
        const managerDoc = await Employee.findById(manager._id);
        if (managerDoc) {
          managerDoc.notifications.push({
            message: `Final proof submitted by ${task.employeeId.name} for "${task.title}".`,
            createdAt: now,
            taskId: task._id,
            isRead: false,
          });
          await managerDoc.save();
        }

        // Emit realtime notification if socket server is present
        try {
          if (global?.io) {
            const room = manager._id.toString();
            global.io.to(room).emit("notification", {
              type: "taskProofSubmitted",
              message: `Final proof submitted by ${task.employeeId.name} for \"${task.title}\".`,
              taskId: task._id,
              createdAt: now,
            });
          }
        } catch (emitErr) {
          console.warn("Realtime notify failed:", emitErr.message || emitErr);
        }
      }
    } catch (notifyErr) {
      console.error("Failed to push manager notification for final submit:", notifyErr);
    }

    /* -----------------------------------------------------
       6) Save Task Only (no employee updates)
    ----------------------------------------------------- */
    await task.save();

    return res.json({
      success: true,
      message: "Final proof submitted. Waiting for manager review.",
      status: task.status,
      task
    });
  } catch (err) {
    console.error("❌ Final task submit error:", err);
    return res.status(500).json({
      success: false,
      message: "Failed to submit final proof",
      error: err.message,
    });
  }
}
