import { handleEmployeeAcceptAction } from "./handleAcceptAction.js";
import { handleEmployeeRejectAction } from "./handleRejectAction.js";

export default async function handleEmployeeAction(req, res) {
  const userId = req.user?._id;
  try {
    const {id} = req.params;
    const { action, reason = "" } = req.body;

    if (!userId) return res.status(401).json({ success: false, message: "Unauthorized" });
    if (!id) return res.status(400).json({ success: false, message: "taskId required" });

    if (action === 'ACCEPT') {
      return await handleEmployeeAcceptAction(userId, id, res);
    } else {
      return await handleEmployeeRejectAction(userId, id, reason, res); 
    }
  } catch (err) {
    console.error('error in handleEmployeeAction', err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
}