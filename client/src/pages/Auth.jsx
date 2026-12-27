import { Link, Navigate, useLocation } from "react-router-dom";
import { useState } from "react";
import { useApp } from "../context/App";
import { api } from "../services/api";
export default function Auth({ register }) {
  const { enter, toast, user } = useApp(),
    location = useLocation();
  const [saving, set] = useState(false);
  if (user) {
    const destination =
      typeof location.state === "string" &&
      /^\/(dashboard|pets(\/[a-zA-Z0-9]+){0,2}|schedule|health|assistant(\?petId=[a-f0-9]{24})?)$/.test(
        location.state,
      )
        ? location.state
        : "/dashboard";
    return <Navigate to={destination} replace />;
  }
  async function submit(e) {
    e.preventDefault();
    if (saving) return;
    set(true);
    try {
      const { data } = await api.post(
        register ? "/auth/register" : "/auth/login",
        Object.fromEntries(new FormData(e.target)),
      );
      enter(data);
    } catch (err) {
      toast(err);
    } finally {
      set(false);
    }
  }
  return (
    <main className="wrap py-12">
      <div className="panel grid md:grid-cols-2 max-w-5xl mx-auto overflow-hidden">
        <form className="p-7 lg:p-16 space-y-5" onSubmit={submit}>
          <h2>{register ? "Create your account" : "Welcome back"}</h2>
          <p>
            {register
              ? "Start your pet’s care journal."
              : "Log in to your PlawPlus account."}
          </p>
          {register && (
            <label>
              Name
              <input name="name" required />
            </label>
          )}
          <label>
            Email
            <input type="email" name="email" required />
          </label>
          <label>
            Password
            <input
              type="password"
              name="password"
              placeholder="At least 8 characters"
              required
              minLength={8}
            />
          </label>
          <button className="btn w-full" disabled={saving}>
            {saving ? "Please wait…" : register ? "Sign up" : "Log in"}
          </button>
          <p>
            {register ? "Already a member? " : "New to PlawPlus? "}
            <Link
              state={location.state}
              className="accent"
              to={register ? "/login" : "/register"}
            >
              {register ? "Log in" : "Sign up"}
            </Link>
          </p>
        </form>
        <aside
          className="flex items-end min-h-64 bg-cover bg-center p-10 text-white"
          style={{
            backgroundImage:
              "linear-gradient(transparent 45%,#231b13ba),url(/" +
              (register ? "maple" : "milo") +
              ".jpg)",
          }}
        >
          <h2>More time for the moments you love.</h2>
        </aside>
      </div>
    </main>
  );
}
