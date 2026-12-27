import ErrorBoundary from "./components/ErrorBoundary";
import NotFound from "./pages/NotFound";
import Assistant from "./pages/Assistant";
import Health from "./pages/Health";
import Schedule from "./pages/Schedule";
import { ScheduleProvider } from "./context/Schedule";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  Routes,
  Route,
  Outlet,
  Navigate,
  useLocation,
} from "react-router-dom";
import "@fontsource-variable/inter";
import "./style.css";
import { Provider, useApp } from "./context/App";
import Nav from "./components/Nav";
import Home from "./pages/Home";
import Auth from "./pages/Auth";
import Form from "./pages/Form";
import { Pets, Profile, WithPet } from "./pages/Pets";
function Loading() {
  return (
    <div className="wrap grid gap-5 py-10">
      <div className="shimmer h-16" />
      <div className="shimmer h-72" />
    </div>
  );
}
function Private() {
  const { user, busy, failed, reload } = useApp(),
    location = useLocation();
  if (!user)
    return (
      <Navigate
        replace
        to="/login"
        state={location.pathname + location.search}
      />
    );
  if (busy) return <Loading />;
  return (
    <main className="wrap py-10">
      {failed ? (
        <button onClick={reload} className="btn">
          Retry loading pets
        </button>
      ) : (
        <Outlet />
      )}
    </main>
  );
}
function App() {
  const { user } = useApp();
  if (user === undefined) return <Loading />;
  return (
    <>
      <ScheduleProvider key={user?._id}>
        <Nav />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Auth />} />
          <Route path="/register" element={<Auth register />} />
          <Route element={<Private />}>
            <Route path="/dashboard" element={<Pets dashboard />} />
            <Route path="/pets" element={<Pets />} />
            <Route path="/pets/new" element={<Form />} />
            <Route path="/pets/:id" element={<WithPet component={Profile} />} />
            <Route
              path="/pets/:id/edit"
              element={<WithPet component={Form} />}
            />
            <Route path="/schedule" element={<Schedule />} />
            <Route path="/health" element={<Health />} />
            <Route path="/assistant" element={<Assistant />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
      </ScheduleProvider>
    </>
  );
}
createRoot(document.getElementById("root")).render(
  <ErrorBoundary>
    <BrowserRouter
      future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
    >
      <Provider>
        <App />
      </Provider>
    </BrowserRouter>
  </ErrorBoundary>,
);
