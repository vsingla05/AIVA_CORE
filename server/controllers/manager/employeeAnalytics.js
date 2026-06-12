import Task from "../../models/employees/taskModel.js";
import Employee from "../../models/employees/employeeModel.js";

export const getEmployeeAnalytics = async (req, res) => {
  try {
    /* ==========================
       GLOBAL TASK STATS
    ========================== */

    const totalTasks = await Task.countDocuments();

    const completedTasks = await Task.countDocuments({
      status: "DONE",
    });

    const delayedTasks = await Task.countDocuments({
      "taskDelay.isDelayed": true,
    });

    const successRate =
      totalTasks > 0
        ? Math.round(
            (completedTasks / totalTasks) * 100
          )
        : 0;

    /* ==========================
       RELIABILITY
    ========================== */

    const minorDelays = await Task.countDocuments({
      "taskDelay.delayDays": {
        $gt: 0,
        $lte: 2,
      },
    });

    const majorDelays = await Task.countDocuments({
      "taskDelay.delayDays": {
        $gte: 3,
      },
    });

    const onTimeTasks =
      totalTasks - minorDelays - majorDelays;

    const reliability = {
      onTimePercent:
        totalTasks > 0
          ? Math.round(
              (onTimeTasks / totalTasks) * 100
            )
          : 0,

      minorPercent:
        totalTasks > 0
          ? Math.round(
              (minorDelays / totalTasks) * 100
            )
          : 0,

      majorPercent:
        totalTasks > 0
          ? Math.round(
              (majorDelays / totalTasks) * 100
            )
          : 0,
    };

    /* ==========================
       ACTIVE EMPLOYEES
    ========================== */

    const employees = await Employee.find({
      isActive: true,
    }).select("name performance");

    /* ==========================
       LEADERBOARD
    ========================== */

    const leaderboard = await Promise.all(
      employees.map(async (employee) => {
        const tasks = await Task.find({
          employeeId: employee._id,
        }).select(
          "status taskDelay estimatedHours"
        );

        const totalEmployeeTasks =
          tasks.length;

        const completedEmployeeTasks =
          tasks.filter(
            (task) => task.status === "DONE"
          ).length;

        const completionRate =
          totalEmployeeTasks > 0
            ? Math.round(
                (completedEmployeeTasks /
                  totalEmployeeTasks) *
                  100
              )
            : 0;

        const onTimeCompleted =
          tasks.filter(
            (task) =>
              task.status === "DONE" &&
              (!task.taskDelay ||
                task.taskDelay.delayDays === 0)
          ).length;

        const onTimeRate =
          completedEmployeeTasks > 0
            ? Math.round(
                (onTimeCompleted /
                  completedEmployeeTasks) *
                  100
              )
            : 0;

        const efficiency =
          employee.performance?.efficiency || 0;

        const activeLoadHours =
          tasks
            .filter(
              (task) =>
                task.status !== "DONE"
            )
            .reduce(
              (sum, task) =>
                sum +
                (task.estimatedHours || 0),
              0
            );

        const volumeScore = Math.min(
          100,
          totalEmployeeTasks * 5
        );

        /*
          Score Formula
          40% completion
          30% on-time delivery
          20% efficiency
          10% workload volume
        */

        const performanceScore =
          Math.round(
            completionRate * 0.4 +
              onTimeRate * 0.3 +
              efficiency * 0.2 +
              volumeScore * 0.1
          );

        return {
          _id: employee._id,
          name: employee.name,

          totalTasks:
            totalEmployeeTasks,

          completedTasks:
            completedEmployeeTasks,

          completionRate,

          onTimeRate,

          efficiency,

          activeLoadHours,

          performanceScore,
        };
      })
    );

    leaderboard.sort(
      (a, b) =>
        b.performanceScore -
        a.performanceScore
    );

    const topLeaderboard =
      leaderboard.slice(0, 6);

    /* ==========================
       AVERAGES
    ========================== */

    const avgPerformance =
      leaderboard.length > 0
        ? Math.round(
            leaderboard.reduce(
              (sum, emp) =>
                sum +
                emp.performanceScore,
              0
            ) / leaderboard.length
          )
        : 0;

    const avgEfficiency =
      leaderboard.length > 0
        ? Math.round(
            leaderboard.reduce(
              (sum, emp) =>
                sum + emp.efficiency,
              0
            ) / leaderboard.length
          )
        : 0;

    const totalActiveHours =
      leaderboard.reduce(
        (sum, emp) =>
          sum + emp.activeLoadHours,
        0
      );

    const topPerformer =
      topLeaderboard[0]?.name ||
      "No Data";

    /* ==========================
       WEEKLY LOAD
    ========================== */

    const now = new Date();

    const day = now.getDay();

    const monday = new Date(now);

    monday.setDate(
      now.getDate() -
        ((day + 6) % 7)
    );

    monday.setHours(0, 0, 0, 0);

    const weekDays = Array.from({
      length: 7,
    }).map((_, i) => {
      const start = new Date(monday);

      start.setDate(
        monday.getDate() + i
      );

      const end = new Date(start);

      end.setDate(
        start.getDate() + 1
      );

      return {
        start,
        end,
      };
    });

    const weeklyLoad = await Promise.all(
      weekDays.map(async ({ start, end }) => {
        const tasks = await Task.find({
          dueDate: {
            $gte: start,
            $lt: end,
          },
        }).select("estimatedHours");

        return tasks.reduce(
          (sum, task) =>
            sum +
            (task.estimatedHours || 0),
          0
        );
      })
    );

    /* ==========================
       RESPONSE
    ========================== */

    res.status(200).json({
      success: true,

      stats: {
        avgPerformance,
        avgEfficiency,
        delayedTasks,
        successRate,
        totalActiveHours,
        topPerformer,
      },

      reliability,

      leaderboard: topLeaderboard,

      weeklyLoad,
    });
  } catch (error) {
    console.error(
      "Employee analytics error:",
      error
    );

    res.status(500).json({
      success: false,
      message:
        "Failed to load analytics",
    });
  }
};