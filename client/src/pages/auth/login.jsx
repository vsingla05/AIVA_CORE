import { useState } from "react";
import { useDispatch } from "react-redux";
import { useForm } from "react-hook-form";
import { login } from '../../store/authSlice'
import api from '../../components/auth/api'
import { useNavigate, Link } from "react-router-dom";

export default function LoginPage() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const dispatch = useDispatch();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm();

  const onSubmit = async (data) => {
    try {
      setIsLoading(true);
      setError("");
      const res = await api.post("/auth/login", data);

      if (res.status === 200) {
        console.log("login successfully");
        dispatch(login(res.data.user));
        // Redirect based on role
        const role = res.data.user?.role || "EMPLOYEE";
        if (role === "MANAGER" || role === "HR" || role === "ADMIN") {
          navigate("/manager-dashboard", { replace: true });
        } else {
          navigate("/dashboard", { replace: true });
        }
      }
    } catch (err) {
      console.error("Errorrr in login:", err);
      setError(err.response?.data?.msg || "Login failed. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-white to-slate-50 flex items-center">
      <div className="container mx-auto px-6 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          {/* Left: Visual / Pitch */}
          <div className="space-y-6">
            <div className="w-max inline-flex items-center gap-3 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 font-semibold">
              AIVA • Smart Workflows
            </div>

            <h2 className="text-4xl font-extrabold text-slate-900">
              Welcome back
            </h2>

            <p className="text-lg text-slate-600 max-w-lg">
              Sign in to manage your tasks, collaborate with your team and use
              AI-powered suggestions to make decisions faster.
            </p>

            <div className="flex items-center gap-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-indigo-600 flex items-center justify-center text-white font-bold">AI</div>
                <div>
                  <p className="text-sm font-semibold">AI Assistant</p>
                  <p className="text-xs text-slate-500">Smart recommendations & summaries</p>
                </div>
              </div>

              <div className="hidden sm:block w-px h-8 bg-slate-100" />

              <Link to="/signup" className="text-sm font-semibold text-indigo-600">Create an account</Link>
            </div>
          </div>

          {/* Right: Form Card */}
          <div className="bg-white rounded-2xl shadow-lg p-8 border border-slate-100">
            <h3 className="text-xl font-bold text-slate-900 mb-4">Sign in to your account</h3>

            {error && (
              <div className="bg-rose-50 border-l-4 border-rose-400 p-4 mb-4">
                <p className="text-sm text-rose-700">{error}</p>
              </div>
            )}

            <form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
              <div>
                <label className="text-xs font-bold text-slate-600">Email</label>
                <input
                  {...register("email", {
                    required: "Email is required",
                    pattern: {
                      value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                      message: "Invalid email address",
                    },
                  })}
                  type="email"
                  className="mt-2 block w-full px-4 py-2 border border-slate-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-200"
                  placeholder="you@company.com"
                />
                {errors.email && (
                  <p className="mt-1 text-sm text-rose-600">{errors.email.message}</p>
                )}
              </div>

              <div>
                <label className="text-xs font-bold text-slate-600">Password</label>
                <input
                  {...register("password", {
                    required: "Password is required",
                    minLength: { value: 5, message: "Password must be at least 5 characters" },
                  })}
                  type="password"
                  className="mt-2 block w-full px-4 py-2 border border-slate-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-200"
                  placeholder="Enter your password"
                />
                {errors.password && (
                  <p className="mt-1 text-sm text-rose-600">{errors.password.message}</p>
                )}
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <input id="remember" type="checkbox" className="w-4 h-4" />
                  <label htmlFor="remember" className="text-sm text-slate-500">Remember me</label>
                </div>

                <Link to="/auth/login" className="text-sm font-semibold text-indigo-600">Forgot password?</Link>
              </div>

              <div>
                <button
                  type="submit"
                  disabled={isLoading}
                  className={`w-full inline-flex items-center justify-center gap-3 px-4 py-3 rounded-lg text-white font-bold ${isLoading ? "bg-indigo-400 cursor-not-allowed" : "bg-indigo-600 hover:bg-indigo-700"}`}
                >
                  {isLoading ? (
                    <svg className="animate-spin h-5 w-5 text-indigo-200" viewBox="0 0 24 24" fill="none">
                      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" className="opacity-25" />
                      <path d="M4 12a8 8 0 018-8" fill="currentColor" className="opacity-75" />
                    </svg>
                  ) : null}
                  {isLoading ? "Signing in..." : "Sign in"}
                </button>
              </div>
            </form>

            <div className="mt-4 text-center text-sm text-slate-500">
              Don't have an account? <Link to="/signup" className="text-indigo-600 font-semibold">Create one</Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
