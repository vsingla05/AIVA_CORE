import { useForm } from "react-hook-form";
import api from "../../components/auth/api";
import { useNavigate, Link } from "react-router-dom";
import { login } from "../../store/authSlice";
import { useDispatch } from "react-redux";

export default function Signup() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
    watch,
  } = useForm();

  const onSubmit = async (data) => {
    try {
      const res = await api.post("/employee/signup", data);
      if (res.status === 201) {
        dispatch(login(res.data.auth));
        reset();
        const role = res.data.auth?.role || "EMPLOYEE";
        if (role === "MANAGER" || role === "HR" || role === "ADMIN") {
          navigate("/manager-dashboard", { replace: true });
        } else {
          navigate("/dashboard", { replace: true });
        }
      }
    } catch (err) {
      console.error("Error in signup:", err);
      alert(err.response?.data?.msg || "Signup failed");
    }
  };

  const password = watch("password");

  return (
    <div className="min-h-screen bg-gradient-to-b from-white to-slate-50 flex items-center">
      <div className="container mx-auto px-6 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-6">
            <div className="w-max inline-flex items-center gap-3 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 font-semibold">
              Welcome to AIVA
            </div>

            <h2 className="text-4xl font-extrabold text-slate-900">Create your account</h2>

            <p className="text-lg text-slate-600 max-w-lg">
              Join your team's workspace to get tasks, collaborate and use AI
              recommendations to prioritize work.
            </p>
          </div>

          <div className="bg-white rounded-2xl shadow-lg p-8 border border-slate-100">
            <form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
              <div>
                <label className="text-xs font-bold text-slate-600">Full name</label>
                <input
                  {...register("name", { required: "Name is required" })}
                  type="text"
                  className="mt-2 block w-full px-4 py-2 border border-slate-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-200"
                  placeholder="Jane Doe"
                />
                {errors.name && (
                  <p className="mt-1 text-sm text-rose-600">{errors.name.message}</p>
                )}
              </div>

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
                  placeholder="Create a password"
                />
                {errors.password && (
                  <p className="mt-1 text-sm text-rose-600">{errors.password.message}</p>
                )}
              </div>

              <div>
                <label className="text-xs font-bold text-slate-600">Confirm password</label>
                <input
                  {...register("confirmPassword", {
                    required: "Please confirm your password",
                    validate: (value) => value === password || "Passwords do not match",
                  })}
                  type="password"
                  className="mt-2 block w-full px-4 py-2 border border-slate-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-200"
                  placeholder="Confirm password"
                />
                {errors.confirmPassword && (
                  <p className="mt-1 text-sm text-rose-600">{errors.confirmPassword.message}</p>
                )}
              </div>

              <div>
                <label className="text-xs font-bold text-slate-600">Mobile number</label>
                <input
                  {...register("mobileNo", {
                    required: "Mobile number is required",
                    pattern: { value: /^[0-9]{10}$/, message: "Number must be exactly 10 digits" },
                  })}
                  type="tel"
                  className="mt-2 block w-full px-4 py-2 border border-slate-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-200"
                  placeholder="9876543210"
                />
                {errors.mobileNo && (
                  <p className="mt-1 text-sm text-rose-600">{errors.mobileNo.message}</p>
                )}
              </div>

              <div>
                <button type="submit" className="w-full inline-flex items-center justify-center gap-3 px-4 py-3 rounded-lg text-white font-bold bg-indigo-600 hover:bg-indigo-700">
                  Create account
                </button>
              </div>
            </form>

            <div className="mt-4 text-center text-sm text-slate-500">
              Already have an account? <Link to="/login" className="text-indigo-600 font-semibold">Sign in</Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
