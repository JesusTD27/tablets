import { useState, Component, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import FormularioPrestamo from "@/pages/FormularioPrestamo";
import Historial from "@/pages/Historial";
import Usuarios from "@/pages/Usuarios";
import Tablets from "@/pages/Tablets";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 0 },
  },
});

interface EBState { hasError: boolean; message: string }
class ErrorBoundary extends Component<{ children: ReactNode }, EBState> {
  state: EBState = { hasError: false, message: "" };
  static getDerivedStateFromError(e: Error): EBState {
    return { hasError: true, message: e.message };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
          <div className="bg-white rounded-2xl border border-red-200 shadow p-8 max-w-md w-full text-center space-y-4">
            <div className="text-4xl">⚠️</div>
            <h2 className="text-lg font-semibold text-slate-800">Ocurrio un error</h2>
            <p className="text-sm text-slate-500">{this.state.message}</p>
            <button
              onClick={() => { this.setState({ hasError: false, message: "" }); queryClient.clear(); }}
              className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg transition-colors"
            >
              Reintentar
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

type Tab = "prestamo" | "historial" | "usuarios" | "tablets";

const tabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
  {
    id: "prestamo",
    label: "Turno",
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
      </svg>
    ),
  },
  {
    id: "historial",
    label: "Historial",
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
      </svg>
    ),
  },
  {
    id: "usuarios",
    label: "Personas",
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
      </svg>
    ),
  },
  {
    id: "tablets",
    label: "Tablets",
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <rect x="4" y="2" width="16" height="20" rx="2" strokeWidth="2"/>
        <line x1="8" y1="18" x2="16" y2="18" strokeWidth="2"/>
      </svg>
    ),
  },
];

function Layout() {
  const [tab, setTab] = useState<Tab>("prestamo");

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-slate-100 px-4 py-8">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-600 rounded-2xl mb-4 shadow-lg">
            <svg className="w-9 h-9 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <rect x="4" y="2" width="16" height="20" rx="2" strokeWidth="2"/>
              <line x1="8" y1="18" x2="16" y2="18" strokeWidth="2"/>
              <line x1="8" y1="7" x2="16" y2="7" strokeWidth="2"/>
              <line x1="8" y1="11" x2="13" y2="11" strokeWidth="2"/>
            </svg>
          </div>
          <h1 className="text-3xl font-bold text-slate-800">Prestamo de Tablets</h1>
          <p className="text-slate-500 mt-1 text-sm">
            La lista se renueva automaticamente cada dia a las 2:00 AM
          </p>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 bg-slate-200/60 rounded-xl p-1">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-lg text-xs font-semibold transition-all duration-150 ${
                tab === t.id
                  ? "bg-white text-blue-600 shadow-sm"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              {t.icon}
              <span className="hidden sm:inline">{t.label}</span>
            </button>
          ))}
        </div>

        {/* Content */}
        {tab === "prestamo" && <FormularioPrestamo />}
        {tab === "historial" && <Historial />}
        {tab === "usuarios" && <Usuarios />}
        {tab === "tablets" && <Tablets />}
      </div>
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ErrorBoundary>
        <Layout />
      </ErrorBoundary>
    </QueryClientProvider>
  );
}

export default App;
