import { useEffect } from "react";
import { useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom";

export default function Home() {
    const { user, isLoggedIn } = useSelector((state) => state.auth);
    const navigate = useNavigate();

    // If user already logged in, redirect to appropriate dashboard
    useEffect(() => {
        if (isLoggedIn && user) {
            const role = user.role || "EMPLOYEE";
            if (role === "MANAGER" || role === "HR" || role === "ADMIN") {
                navigate("/manager-dashboard", { replace: true });
            } else {
                navigate("/dashboard", { replace: true });
            }
        }
    }, [isLoggedIn, user, navigate]);

    return (
        <div className="min-h-screen bg-gradient-to-b from-white via-slate-50 to-slate-100 flex items-center">
            <div className="container mx-auto px-6 py-24">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
                    {/* HERO */}
                    <div className="space-y-6">
                        <div className="inline-flex items-center gap-3 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 font-semibold w-max">
                            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none">
                                <path d="M12 2l3 7h7l-5.5 4 2 7L12 16l-6.5 4 2-7L2 9h7l3-7z" fill="#6366F1" />
                            </svg>
                            AIVA • Task Intelligence
                        </div>

                        <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-slate-900">
                            Make work predictable. Deliver with confidence.
                        </h1>

                        <p className="text-lg text-slate-600 max-w-xl">
                            AIVA helps teams plan, assign and review tasks with AI-powered
                            recommendations — built for employees and managers.
                        </p>

                        <div className="flex flex-col sm:flex-row sm:items-center sm:gap-4 gap-3">
                            <Link
                                to="/auth/login"
                                className="inline-flex items-center justify-center px-6 py-3 rounded-lg bg-indigo-600 text-white font-bold shadow hover:bg-indigo-700 transition"
                            >
                                Sign in
                            </Link>

                            <Link
                                to="/user/signup"
                                className="inline-flex items-center justify-center px-6 py-3 rounded-lg border border-slate-200 bg-white text-slate-800 font-semibold hover:shadow transition"
                            >
                                Create account
                            </Link>
                        </div>

                        <div className="mt-6 text-sm text-slate-500">
                            <strong className="text-slate-700">Quick tip:</strong> Managers
                            can view approvals, projects and analytics from their manager
                            dashboard. Employees get a focused workspace for tasks and
                            notifications.
                        </div>
                    </div>

                    {/* FEATURE CARD / LOGIN PREVIEW */}
                    <div className="bg-white rounded-2xl shadow-lg p-8 border border-slate-50">
                        <h3 className="text-lg font-bold text-slate-900 mb-4">Sign in preview</h3>

                        <p className="text-sm text-slate-500 mb-6">
                            Use the sign in button to access your workspace. If you already
                            signed in, you'll be redirected automatically to your dashboard.
                        </p>

                        <div className="grid grid-cols-1 gap-4">
                            <div className="px-4 py-3 rounded-lg border border-slate-100 bg-slate-50">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-sm font-semibold text-slate-800">Employee</p>
                                        <p className="text-xs text-slate-500">Workspace for task execution</p>
                                    </div>
                                    <div className="text-xs font-bold text-indigo-600">/dashboard</div>
                                </div>
                            </div>

                            <div className="px-4 py-3 rounded-lg border border-slate-100 bg-slate-50">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-sm font-semibold text-slate-800">Manager</p>
                                        <p className="text-xs text-slate-500">Approvals, analytics and projects</p>
                                    </div>
                                    <div className="text-xs font-bold text-teal-600">/manager-dashboard</div>
                                </div>
                            </div>
                        </div>

                        <div className="mt-6 text-xs text-slate-400">
                            Built with Tailwind and the same visual language as the
                            dashboards for smooth transitions.
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}