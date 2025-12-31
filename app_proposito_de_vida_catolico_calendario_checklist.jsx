import React, { useEffect, useMemo, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  HeartHandshake,
  Home,
  Moon,
  Plus,
  ScrollText,
  Settings,
  Sparkles,
  Trash2,
} from "lucide-react";

/**
 * App: Propósito de vida (Católico) + Calendario & checklist diario
 * - 100% local (localStorage)
 * - Calendario mensual con porcentaje de cumplimiento
 * - Checklist diario editable
 * - Biblioteca: misión, examen de conciencia, oración, plan 30 días, principios
 */

// ---------- Utils ----------
const pad2 = (n) => String(n).padStart(2, "0");
const toISODate = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const fromISODate = (s) => {
  const [y, m, d] = s.split("-").map((x) => parseInt(x, 10));
  return new Date(y, m - 1, d);
};
const startOfMonth = (d) => new Date(d.getFullYear(), d.getMonth(), 1);
const endOfMonth = (d) => new Date(d.getFullYear(), d.getMonth() + 1, 0);
const addMonths = (d, n) => new Date(d.getFullYear(), d.getMonth() + n, 1);
const weekdayMon0 = (d) => (d.getDay() + 6) % 7; // Monday=0

function safeJSONParse(str, fallback) {
  try {
    return JSON.parse(str);
  } catch {
    return fallback;
  }
}

// ---------- Default content (personalizado) ----------
const USER_PROFILE = {
  name: "Pepe",
  birthday: "1979-06-16",
  faith: "Católico",
};

const DEFAULT_MISSION_3_LINES = [
  "Vivir unido a Cristo, buscando Su voluntad cada día.",
  "Amar y servir con fidelidad a mi familia y a los demás con obras concretas.",
  "Crecer en virtud (fe, esperanza y caridad) y usar mis talentos para el bien.",
];

// Basado en tu fecha (16-jun-1979): lectura HUMANA (no determinista) + orientación cristiana
// Idea: usar tu fecha solo como disparador para mirar rasgos y retos comunes, y traducirlos a virtudes y hábitos.
const BIRTHDATE_6_POINTS = {
  title: "Tu fecha (16 de junio de 1979): 6 puntos prácticos, sin misticismo",
  intro:
    "Tu propósito, para un católico, no lo define una fecha sino Dios: amarle y amar al prójimo. Pero tu historia y temperamento sí influyen en cómo vivirlo. Estos 6 puntos son una guía práctica (no etiqueta).",
  points: [
    {
      h: "1) Don de comunicación: estás hecho para ‘conectar’",
      why:
        "Muchos nacidos a mitad de junio tienden a procesar hablando, preguntando y entendiendo rápido. Eso puede ser un regalo enorme para unir, consolar y guiar.",
      risk: "Riesgo: dispersión, sobrepensar, saltar de tema/proyecto.",
      virtue: "Virtud a entrenar: **prudencia** (elegir lo importante) + **fortaleza** (terminar lo que empiezas).",
      practice: [
        "Cada mañana: 1 intención + 3 prioridades (no más).",
        "Antes de responder con impulso: pausa 3 segundos + ‘Señor, dame prudencia’.",
      ],
    },
    {
      h: "2) Necesidad real de sentido: no te basta ‘trabajar’, quieres servir",
      why:
        "Cuando tu trabajo tiene propósito, floreces. Si no lo tiene, te pesa y te drena.",
      risk: "Riesgo: sentir vacío aunque ‘todo vaya bien’ por fuera.",
      virtue: "Virtud: **caridad** aplicada al trabajo (hacer del trabajo un servicio).",
      practice: [
        "Define: ¿a quién ayuda mi trabajo esta semana? (1 persona o grupo).",
        "Termina el día con ‘¿hoy mi talento fue un puente o un ego?’",
      ],
    },
    {
      h: "3) Mente rápida: tu batalla es el ruido interior",
      why:
        "Cuando la mente va a 1000, el corazón se inquieta. Tu camino espiritual se fortalece con silencio y ritmo.",
      risk: "Riesgo: ansiedad, insomnio, vivir en modo ‘alerta’.",
      virtue: "Virtud: **templanza** (regular estímulos) + **confianza** (abandono en Dios).",
      practice: [
        "Regla simple: 30 min sin pantalla antes de dormir.",
        "Respiración 4-4-6 + jaculatoria: ‘Jesús, en Ti confío’.",
      ],
    },
    {
      h: "4) Afecto leal: tu propósito incluye cuidar relaciones (familia primero)",
      why:
        "Tu identidad se consolida cuando amas de forma concreta: presencia, escucha y paciencia.",
      risk: "Riesgo: cargar demasiado solo, o protegerte cerrándote.",
      virtue: "Virtud: **mansedumbre** (firmeza sin dureza) + **humildad** (pedir perdón).",
      practice: [
        "Un gesto diario: 10 minutos de presencia total con un ser querido.",
        "Si te equivocas: pide perdón en menos de 24 horas.",
      ],
    },
    {
      h: "5) Corazón emprendedor: estás llamado a construir (con orden)",
      why:
        "Tienes impulso creativo y ganas de iniciar. Bien encauzado, eso edifica y da fruto.",
      risk: "Riesgo: iniciar mucho y sostener poco; vivir agotado.",
      virtue: "Virtud: **orden** + **perseverancia** (disciplina amable).",
      practice: [
        "Sistema: un solo proyecto principal por trimestre.",
        "Cada día: 45 min de ‘bloque sagrado’ sin interrupciones.",
      ],
    },
    {
      h: "6) Llamado a la reconciliación: sanar, perdonar, y empezar de nuevo",
      why:
        "Muchos hombres de tu etapa descubren que su mayor misión es aprender a amar mejor: perdonar, pedir perdón, y sostener la paz interior.",
      risk: "Riesgo: quedarte atrapado en culpa o nostalgia.",
      virtue: "Virtud: **misericordia** (con otros y contigo) + **esperanza**.",
      practice: [
        "Examen breve por la noche + acto de contrición.",
        "Confesión regular (por ejemplo cada 4–6 semanas) para reiniciar con paz.",
      ],
    },
  ],
  cierre:
    "En resumen: tu fecha no manda tu destino. Solo te ayuda a mirar tendencias. Tu propósito cristiano se verifica por frutos: más paz, más caridad, más fidelidad en lo cotidiano.",
};

const THREE_PILLARS = {
  title: "Tus 3 puntos (claros y alineados con la fe)",
  intro:
    "Si quieres una brújula simple: **Dios – Familia – Servicio**. Todo lo demás se ordena alrededor de eso.",
  pillars: [
    {
      h: "1) Dios: vivir en amistad con Cristo",
      what:
        "Tu propósito comienza aquí: poner a Dios primero no como teoría, sino como relación real.",
      how: [
        "Oración diaria (10–15 min): hablar con Dios + escuchar en silencio.",
        "Eucaristía: si no puedes diario, al menos dominical; ideal agregar una misa entre semana.",
        "Confesión regular: no por miedo, sino por libertad.",
      ],
      measure: "Señal de que vas bien: más paz y más paciencia, incluso en días difíciles.",
    },
    {
      h: "2) Familia: amar con obras (presencia y responsabilidad)",
      what:
        "Dios te pide amar de forma concreta. No se trata de ‘sentir bonito’, sino de elegir el bien del otro.",
      how: [
        "Presencia intencional: 10–20 min diarios de atención total (sin teléfono).",
        "Escucha humilde: preguntar ‘¿qué necesitas de mí?’",
        "Liderazgo sereno: firmeza sin dureza; pedir perdón rápido.",
      ],
      measure: "Señal: tu casa se siente más segura y estable por tu manera de estar.",
    },
    {
      h: "3) Servicio: usar tus talentos para el bien (trabajo con sentido)",
      what:
        "Tu trabajo y creatividad pueden ser vocación cuando sirven: elevar, unir, sanar, educar, inspirar.",
      how: [
        "Excelencia: hacer lo correcto aunque nadie mire.",
        "Caridad semanal: una acción que cueste (tiempo, esfuerzo, generosidad).",
        "Discernimiento: elegir proyectos que produzcan fruto y paz, no solo dinero o ego.",
      ],
      measure: "Señal: sientes propósito y gratitud, no solo presión.",
    },
  ],
};

const EXPANDED_MISSION = {
  title: "Misión de vida (ampliada y concreta para tu etapa actual)",
  bullets: [
    "**Prioridad 1: Dios** → oración diaria, sacramentos con regularidad, y decisiones alineadas al Evangelio.",
    "**Prioridad 2: Familia** → presencia real (tiempo, escucha, paciencia), liderazgo humilde y ejemplo.",
    "**Prioridad 3: Trabajo con sentido** → excelencia + servicio: que tu creatividad sea un puente para elevar, unir y sanar.",
    "**Prioridad 4: Salud integral** → cuerpo fuerte, mente clara, alma en paz: disciplina amable y sostenida.",
    "**Prioridad 5: Caridad** → cada semana una acción concreta: ayudar, compartir, acompañar, perdonar.",
  ],
  note:
    "Tu propósito no es una sola ‘frase mágica’. Es una dirección. Se confirma con paz, frutos y constancia.",
};

const ANXIETY_PRAYER = {
  title: "Oración corta para ansiedad o insomnio",
  text:
    "Jesús, en Ti confío.\n\nTe entrego este miedo y esta noche.\nDame Tu paz, calma mi mente, y cuida mi corazón.\n\nMaría, cúbreme con tu manto.\nSeñor, en Tus manos descanso. Amén.",
  breath:
    "Respira 4-4-6 (inhala 4, sostén 4, exhala 6) por 3 minutos mientras repites: ‘Jesús, en Ti confío’.",
};

const EXAMEN_CONCIENCIA = {
  title: "Examen de conciencia (personalizado)",
  sections: [
    {
      h: "1) Dios (fe y confianza)",
      qs: [
        "¿Hoy oré aunque fuera 5 minutos, con sinceridad?",
        "¿Busqué a Dios cuando me sentí ansioso, o me fui directo a la evasión?",
        "¿Confié o quise controlarlo todo?",
      ],
    },
    {
      h: "2) Familia y relaciones (amor práctico)",
      qs: [
        "¿Fui paciente, o respondí con dureza/ironía?",
        "¿Escuché de verdad o solo esperé mi turno para hablar?",
        "¿Pedí perdón si fallé?",
      ],
    },
    {
      h: "3) Trabajo y propósito (servicio + excelencia)",
      qs: [
        "¿Hice lo importante primero o me fui por lo urgente?",
        "¿Trabajé con honestidad, orden y humildad?",
        "¿Mis talentos hoy sirvieron a alguien, aunque sea en algo pequeño?",
      ],
    },
    {
      h: "4) Interior (virtudes y hábitos)",
      qs: [
        "¿Cuidé mi cuerpo (comida, movimiento, descanso) o lo descuidé?",
        "¿Qué tentación me ganó hoy (impaciencia, comparación, ansiedad, distracción)?",
        "¿Qué virtud practiqué aunque me costó (templanza, fortaleza, caridad)?",
      ],
    },
  ],
  cierre:
    "Señor, muéstrame dónde me alejé de Ti. Perdóname y dame fuerza para empezar de nuevo mañana. Amén.",
};

const LIFE_PRINCIPLES = {
  title: "Puntos importantes: cómo vivir tu vida (guía rápida)",
  bullets: [
    "**Oración diaria** (mínimo 10 min): presencia, no perfección.",
    "**Sacramentos**: Eucaristía frecuente (ideal semanal) y Confesión regular.",
    "**Familia primero**: calidad de presencia > cantidad de actividades.",
    "**Trabajo con sentido**: excelencia, servicio, honestidad, orden.",
    "**Cuerpo como templo**: fuerza + descanso + alimentación sencilla.",
    "**Caridad semanal**: una acción concreta que te cueste un poquito.",
    "**Mente en paz**: menos pantallas, más silencio, más caminar.",
    "**Humildad**: pedir perdón rápido, agradecer rápido.",
    "**Discernimiento**: lo que te da paz y frutos suele venir de Dios.",
  ],
};

// 30-day path: weekly themes + daily checklist template
const DEFAULT_DAILY_HABITS = [
  { id: "pray_am", text: "Oración mañana (10 min): ‘Señor, guíame hoy’", done: false },
  { id: "gospel", text: "Evangelio / lectura espiritual (10 min)", done: false },
  { id: "move", text: "Movimiento / ejercicio (30 min)", done: false },
  { id: "charity", text: "Un acto de caridad (mensaje, ayuda, paciencia)", done: false },
  { id: "silence", text: "5 min de silencio (sin pantalla)", done: false },
  { id: "exam_pm", text: "Examen breve de conciencia (5 min)", done: false },
  { id: "gratitude", text: "Gratitud: 3 cosas del día", done: false },
  { id: "sleep", text: "Rutina de sueño: sin pantalla 30 min antes", done: false },
];

const PLAN_30_DAYS = {
  title: "Plan de 30 días (sencillo) para afianzar el camino",
  weeks: [
    {
      w: "Días 1–7: Fundamentos",
      focus: [
        "Oración diaria fija (misma hora).",
        "Evangelio 10 min al día.",
        "Dormir mejor: horario estable.",
      ],
    },
    {
      w: "Días 8–14: Orden y templanza",
      focus: [
        "Reducir pantallas 20%.",
        "Movimiento 30 min (caminar cuenta).",
        "Una comida al día simple y consciente.",
      ],
    },
    {
      w: "Días 15–21: Familia y caridad",
      focus: [
        "Un acto concreto de servicio diario (en casa o fuera).",
        "Una conversación significativa con alguien (escucha real).",
        "Perdonar/soltar un resentimiento pequeño.",
      ],
    },
    {
      w: "Días 22–30: Discernimiento y misión",
      focus: [
        "Revisar tu misión 3 líneas cada mañana.",
        "Elegir 1 proyecto con sentido y dar un paso diario.",
        "Misa (si puedes) y Confesión al final de la semana.",
      ],
    },
  ],
  tip:
    "La clave es constancia: si fallas un día, solo vuelve al checklist al día siguiente. Sin culpa, con humildad.",
};

// ---------- Storage schema ----------
const LS_KEY = "purpose_app_v1";

function loadState() {
  const raw = localStorage.getItem(LS_KEY);
  const fallback = {
    profile: USER_PROFILE,
    mission3: DEFAULT_MISSION_3_LINES,
    missionExpanded: EXPANDED_MISSION,
    anxietyPrayer: ANXIETY_PRAYER,
    examen: EXAMEN_CONCIENCIA,
    principles: LIFE_PRINCIPLES,
    plan30: PLAN_30_DAYS,
    checklistByDate: {}, // { 'YYYY-MM-DD': { items: [{id,text,done}], notes: '' } }
    customTemplate: DEFAULT_DAILY_HABITS,
  };
  if (!raw) return fallback;
  const parsed = safeJSONParse(raw, fallback);
  return {
    ...fallback,
    ...parsed,
  };
}

function saveState(state) {
  localStorage.setItem(LS_KEY, JSON.stringify(state));
}

// ---------- UI Components ----------
function NavItem({ icon: Icon, label, active, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl transition ${
        active ? "bg-black text-white" : "hover:bg-black/5 text-black"
      }`}
    >
      <Icon className={`h-5 w-5 ${active ? "text-white" : "text-black"}`} />
      <span className="text-sm font-medium">{label}</span>
    </button>
  );
}

function SectionTitle({ icon: Icon, title, subtitle }) {
  return (
    <div className="flex items-start gap-3">
      <div className="mt-1">
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {subtitle ? <p className="text-sm text-black/60 mt-1">{subtitle}</p> : null}
      </div>
    </div>
  );
}

function ProgressPill({ pct }) {
  const label = pct === null ? "—" : `${pct}%`;
  return (
    <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs bg-black/5">
      <CheckCircle2 className="h-4 w-4" />
      {label}
    </span>
  );
}

function MarkdownLite({ text }) {
  // Minimal: bold **text** and line breaks
  const parts = useMemo(() => {
    const lines = (text || "").split("\n");
    return lines.map((line, i) => {
      const chunks = [];
      let rest = line;
      while (rest.includes("**")) {
        const a = rest.indexOf("**");
        const b = rest.indexOf("**", a + 2);
        if (b === -1) break;
        if (a > 0) chunks.push({ t: rest.slice(0, a), bold: false });
        chunks.push({ t: rest.slice(a + 2, b), bold: true });
        rest = rest.slice(b + 2);
      }
      if (rest) chunks.push({ t: rest, bold: false });
      return (
        <p key={i} className="text-sm leading-6 text-black/80">
          {chunks.map((c, j) =>
            c.bold ? (
              <strong key={j} className="text-black">
                {c.t}
              </strong>
            ) : (
              <span key={j}>{c.t}</span>
            )
          )}
        </p>
      );
    });
  }, [text]);

  return <div className="space-y-2">{parts}</div>;
}

// ---------- Calendar ----------
function MonthCalendar({ monthDate, getDayPct, selectedISO, onSelectISO }) {
  const start = startOfMonth(monthDate);
  const end = endOfMonth(monthDate);
  const startPad = weekdayMon0(start);
  const daysInMonth = end.getDate();
  const cells = [];

  for (let i = 0; i < startPad; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(monthDate.getFullYear(), monthDate.getMonth(), d));

  const weeks = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));

  const todayISO = toISODate(new Date());
  const monthLabel = monthDate.toLocaleDateString("es-US", { month: "long", year: "numeric" });

  return (
    <Card className="rounded-2xl shadow-sm">
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div className="text-sm font-semibold capitalize">{monthLabel}</div>
          <div className="text-xs text-black/60">Lun · Mar · Mié · Jue · Vie · Sáb · Dom</div>
        </div>
        <div className="mt-3 grid grid-cols-7 gap-2">
          {weeks.flat().map((cell, idx) => {
            if (!cell)
              return <div key={idx} className="h-12 rounded-xl bg-black/3" />;
            const iso = toISODate(cell);
            const pct = getDayPct(iso);
            const isToday = iso === todayISO;
            const isSelected = iso === selectedISO;

            return (
              <button
                key={idx}
                onClick={() => onSelectISO(iso)}
                className={`h-12 rounded-xl px-2 text-left transition border ${
                  isSelected ? "border-black" : "border-transparent"
                } ${isToday ? "bg-black/5" : "bg-black/3 hover:bg-black/5"}`}
              >
                <div className="flex items-center justify-between">
                  <div className="text-xs font-semibold">{cell.getDate()}</div>
                  <div className="text-[11px] text-black/60">{pct === null ? "" : `${pct}%`}</div>
                </div>
                <div className="mt-1 h-1.5 rounded-full bg-black/10 overflow-hidden">
                  <div
                    className="h-full bg-black"
                    style={{ width: pct === null ? "0%" : `${pct}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

// ---------- Main App ----------
export default function PurposeLifeApp() {
  const [app, setApp] = useState(() => ({
    loaded: false,
    ...({})
  }));

  const [tab, setTab] = useState("home");
  const [monthDate, setMonthDate] = useState(() => startOfMonth(new Date()));
  const [selectedISO, setSelectedISO] = useState(() => toISODate(new Date()));

  useEffect(() => {
    const s = loadState();
    setApp({ loaded: true, ...s });
  }, []);

  useEffect(() => {
    if (!app.loaded) return;
    saveState(app);
  }, [app]);

  const dayData = useMemo(() => {
    if (!app.loaded) return null;
    const existing = app.checklistByDate?.[selectedISO];
    if (existing) return existing;
    // Initialize from template
    return {
      items: (app.customTemplate || DEFAULT_DAILY_HABITS).map((x) => ({ ...x, done: false })),
      notes: "",
    };
  }, [app, selectedISO]);

  const ensureDay = () => {
    if (!app.loaded) return;
    setApp((prev) => {
      const byDate = { ...(prev.checklistByDate || {}) };
      if (!byDate[selectedISO]) {
        byDate[selectedISO] = {
          items: (prev.customTemplate || DEFAULT_DAILY_HABITS).map((x) => ({ ...x, done: false })),
          notes: "",
        };
      }
      return { ...prev, checklistByDate: byDate };
    });
  };

  const toggleItem = (id) => {
    ensureDay();
    setApp((prev) => {
      const byDate = { ...(prev.checklistByDate || {}) };
      const d = byDate[selectedISO] || {
        items: (prev.customTemplate || DEFAULT_DAILY_HABITS).map((x) => ({ ...x, done: false })),
        notes: "",
      };
      byDate[selectedISO] = {
        ...d,
        items: d.items.map((it) => (it.id === id ? { ...it, done: !it.done } : it)),
      };
      return { ...prev, checklistByDate: byDate };
    });
  };

  const setNotes = (value) => {
    ensureDay();
    setApp((prev) => {
      const byDate = { ...(prev.checklistByDate || {}) };
      const d = byDate[selectedISO] || { items: [], notes: "" };
      byDate[selectedISO] = { ...d, notes: value };
      return { ...prev, checklistByDate: byDate };
    });
  };

  const getDayPct = (iso) => {
    const d = app.checklistByDate?.[iso];
    if (!d || !d.items || d.items.length === 0) return null;
    const done = d.items.filter((x) => x.done).length;
    return Math.round((done / d.items.length) * 100);
  };

  const selectedPct = useMemo(() => getDayPct(selectedISO), [app, selectedISO]);

  // Template editor
  const [newTemplateText, setNewTemplateText] = useState("");

  const addTemplateItem = () => {
    const text = newTemplateText.trim();
    if (!text) return;
    setApp((prev) => {
      const next = [...(prev.customTemplate || DEFAULT_DAILY_HABITS)];
      const id = `c_${Date.now()}`;
      next.push({ id, text, done: false });
      return { ...prev, customTemplate: next };
    });
    setNewTemplateText("");
  };

  const removeTemplateItem = (id) => {
    setApp((prev) => {
      const next = (prev.customTemplate || DEFAULT_DAILY_HABITS).filter((x) => x.id !== id);
      return { ...prev, customTemplate: next };
    });
  };

  const resetAll = () => {
    localStorage.removeItem(LS_KEY);
    const s = loadState();
    setApp({ loaded: true, ...s });
    setSelectedISO(toISODate(new Date()));
    setMonthDate(startOfMonth(new Date()));
    setTab("home");
  };

  if (!app.loaded) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-sm text-black/70">Cargando…</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-6xl mx-auto p-4 md:p-6">
        <div className="flex flex-col md:flex-row gap-4">
          {/* Sidebar */}
          <div className="md:w-72">
            <Card className="rounded-2xl shadow-sm">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-2xl bg-black text-white flex items-center justify-center">
                    <Sparkles className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold">Propósito & Camino</div>
                    <div className="text-xs text-black/60">
                      {app.profile?.name || "Usuario"} · {app.profile?.faith || ""}
                    </div>
                  </div>
                </div>

                <div className="mt-4 space-y-2">
                  <NavItem icon={Home} label="Inicio" active={tab === "home"} onClick={() => setTab("home")} />
                  <NavItem
                    icon={CalendarDays}
                    label="Calendario & Checklist"
                    active={tab === "calendar"}
                    onClick={() => setTab("calendar")}
                  />
                  <NavItem
                    icon={ScrollText}
                    label="Misión de vida"
                    active={tab === "mission"}
                    onClick={() => setTab("mission")}
                  />
                  <NavItem
                    icon={ClipboardList}
                    label="Examen de conciencia"
                    active={tab === "examen"}
                    onClick={() => setTab("examen")}
                  />
                  <NavItem icon={Moon} label="Oración (ansiedad)" active={tab === "prayer"} onClick={() => setTab("prayer")} />
                  <NavItem
                    icon={HeartHandshake}
                    label="Plan 30 días"
                    active={tab === "plan"}
                    onClick={() => setTab("plan")}
                  />
                  <NavItem
                    icon={CheckCircle2}
                    label="Cómo vivir tu vida"
                    active={tab === "principles"}
                    onClick={() => setTab("principles")}
                  />
                  <NavItem
                    icon={CheckCircle2}
                    label="Cómo vivir tu vida"
                    active={tab === "principles"}
                    onClick={() => setTab("principles")}
                  />
                  <NavItem
                    icon={Sparkles}
                    label="Tu fecha (6 puntos)"
                    active={tab === "birth"}
                    onClick={() => setTab("birth")}
                  />
                  <NavItem
                    icon={ScrollText}
                    label="Tus 3 puntos"
                    active={tab === "pillars"}
                    onClick={() => setTab("pillars")}
                  />
                  <NavItem
                    icon={Settings}
                    label="Ajustes"
                    active={tab === "settings"}
                    onClick={() => setTab("settings")}
                  />
                </div>

                <div className="mt-4 rounded-2xl bg-black/5 p-3">
                  <div className="text-xs font-semibold">Hoy</div>
                  <div className="mt-1 flex items-center justify-between">
                    <div className="text-xs text-black/70">{toISODate(new Date())}</div>
                    <ProgressPill pct={getDayPct(toISODate(new Date()))} />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Main */}
          <div className="flex-1">
            {tab === "home" ? (
              <div className="space-y-4">
                <Card className="rounded-2xl shadow-sm">
                  <CardContent className="p-5">
                    <SectionTitle
                      icon={Sparkles}
                      title="Tu propósito se vive día con día"
                      subtitle="Una app sencilla para sostener oración, disciplina amable y caridad concreta."
                    />
                    <div className="mt-4 grid md:grid-cols-3 gap-3">
                      <Card className="rounded-2xl shadow-sm">
                        <CardContent className="p-4">
                          <div className="text-xs font-semibold">Tu misión (3 líneas)</div>
                          <div className="mt-2 space-y-1">
                            {app.mission3.map((l, i) => (
                              <p key={i} className="text-sm text-black/80 leading-6">
                                • {l}
                              </p>
                            ))}
                          </div>
                        </CardContent>
                      </Card>
                      <Card className="rounded-2xl shadow-sm">
                        <CardContent className="p-4">
                          <div className="text-xs font-semibold">Oración rápida</div>
                          <p className="mt-2 text-sm text-black/80 leading-6">
                            “Jesús, en Ti confío… Señor, en Tus manos descanso. Amén.”
                          </p>
                          <div className="mt-3">
                            <Button className="rounded-2xl" onClick={() => setTab("prayer")}>Ver completa</Button>
                          </div>
                        </CardContent>
                      </Card>
                      <Card className="rounded-2xl shadow-sm">
                        <CardContent className="p-4">
                          <div className="text-xs font-semibold">Checklist de hoy</div>
                          <div className="mt-2 flex items-center justify-between">
                            <div className="text-sm text-black/70">{selectedISO}</div>
                            <ProgressPill pct={selectedPct} />
                          </div>
                          <div className="mt-3">
                            <Button className="rounded-2xl" onClick={() => setTab("calendar")}>Abrir calendario</Button>
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  </CardContent>
                </Card>

                <Card className="rounded-2xl shadow-sm">
                  <CardContent className="p-5">
                    <SectionTitle
                      icon={HeartHandshake}
                      title="Tu oración personal (en 1 frase)"
                      subtitle="Convertimos tu misión en una oración que puedas repetir cada mañana."
                    />
                    <div className="mt-3 rounded-2xl bg-black/5 p-4">
                      <p className="text-sm leading-6 text-black/80">
                        Señor Jesús, hoy quiero vivir unido a Ti, amar y servir con fidelidad a mi familia y a los demás,
                        y crecer en virtud usando mis talentos para el bien. Amén.
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </div>
            ) : null}

            {tab === "calendar" ? (
              <div className="space-y-4">
                <Card className="rounded-2xl shadow-sm">
                  <CardContent className="p-5">
                    <div className="flex items-center justify-between gap-3 flex-wrap">
                      <SectionTitle
                        icon={CalendarDays}
                        title="Calendario & checklist"
                        subtitle="Marca tu día. Pequeños pasos. Mucha constancia."
                      />
                      <div className="flex items-center gap-2">
                        <Button
                          variant="secondary"
                          className="rounded-2xl"
                          onClick={() => setMonthDate((d) => addMonths(d, -1))}
                        >
                          ←
                        </Button>
                        <Button
                          variant="secondary"
                          className="rounded-2xl"
                          onClick={() => setMonthDate((d) => addMonths(d, 1))}
                        >
                          →
                        </Button>
                        <Button
                          className="rounded-2xl"
                          onClick={() => {
                            const t = new Date();
                            setMonthDate(startOfMonth(t));
                            setSelectedISO(toISODate(t));
                          }}
                        >
                          Hoy
                        </Button>
                      </div>
                    </div>

                    <div className="mt-4 grid md:grid-cols-2 gap-4">
                      <MonthCalendar
                        monthDate={monthDate}
                        getDayPct={getDayPct}
                        selectedISO={selectedISO}
                        onSelectISO={(iso) => setSelectedISO(iso)}
                      />

                      <Card className="rounded-2xl shadow-sm">
                        <CardContent className="p-4">
                          <div className="flex items-center justify-between">
                            <div>
                              <div className="text-sm font-semibold">{selectedISO}</div>
                              <div className="text-xs text-black/60">Checklist del día</div>
                            </div>
                            <ProgressPill pct={selectedPct} />
                          </div>

                          <div className="mt-3 space-y-2">
                            {(dayData?.items || []).map((it) => (
                              <button
                                key={it.id}
                                onClick={() => toggleItem(it.id)}
                                className={`w-full text-left px-3 py-2 rounded-2xl border transition flex items-center justify-between gap-3 ${
                                  it.done ? "bg-black text-white border-black" : "bg-white hover:bg-black/5 border-black/10"
                                }`}
                              >
                                <span className={`text-sm ${it.done ? "text-white" : "text-black/80"}`}>{it.text}</span>
                                <CheckCircle2 className={`h-5 w-5 ${it.done ? "text-white" : "text-black/30"}`} />
                              </button>
                            ))}
                          </div>

                          <div className="mt-4">
                            <div className="text-xs font-semibold">Notas del día</div>
                            <Textarea
                              className="mt-2 rounded-2xl min-h-[110px]"
                              value={dayData?.notes || ""}
                              onChange={(e) => setNotes(e.target.value)}
                              placeholder="¿Qué aprendiste hoy? ¿Qué quieres mejorar mañana?"
                            />
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  </CardContent>
                </Card>

                <Card className="rounded-2xl shadow-sm">
                  <CardContent className="p-5">
                    <SectionTitle
                      icon={ClipboardList}
                      title="Plantilla del checklist"
                      subtitle="Edita los hábitos base que aparecerán cada día."
                    />
                    <div className="mt-3 grid md:grid-cols-2 gap-4">
                      <Card className="rounded-2xl shadow-sm">
                        <CardContent className="p-4">
                          <div className="text-xs font-semibold">Agregar hábito</div>
                          <div className="mt-2 flex gap-2">
                            <Input
                              className="rounded-2xl"
                              value={newTemplateText}
                              onChange={(e) => setNewTemplateText(e.target.value)}
                              placeholder="Ej: Rosario (1 decena)"
                            />
                            <Button className="rounded-2xl" onClick={addTemplateItem}>
                              <Plus className="h-4 w-4" />
                            </Button>
                          </div>
                          <p className="mt-2 text-xs text-black/60">
                            Tip: mantén la plantilla con 6–10 hábitos. Más que eso suele cansar.
                          </p>
                        </CardContent>
                      </Card>

                      <Card className="rounded-2xl shadow-sm">
                        <CardContent className="p-4">
                          <div className="text-xs font-semibold">Tus hábitos</div>
                          <div className="mt-2 space-y-2">
                            {(app.customTemplate || DEFAULT_DAILY_HABITS).map((it) => (
                              <div
                                key={it.id}
                                className="flex items-center justify-between gap-2 px-3 py-2 rounded-2xl bg-black/5"
                              >
                                <div className="text-sm text-black/80">{it.text}</div>
                                <Button
                                  variant="secondary"
                                  className="rounded-2xl"
                                  onClick={() => removeTemplateItem(it.id)}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            ))}
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  </CardContent>
                </Card>
              </div>
            ) : null}

            {tab === "mission" ? (
              <div className="space-y-4">
                <Card className="rounded-2xl shadow-sm">
                  <CardContent className="p-5">
                    <SectionTitle
                      icon={ScrollText}
                      title="Tu misión de vida"
                      subtitle="Una brújula: Dios → familia → trabajo con sentido → salud → caridad."
                    />
                    <div className="mt-4 grid md:grid-cols-2 gap-4">
                      <Card className="rounded-2xl shadow-sm">
                        <CardContent className="p-4">
                          <div className="text-xs font-semibold">Misión en 3 líneas</div>
                          <div className="mt-2 space-y-2">
                            {app.mission3.map((l, i) => (
                              <div key={i} className="rounded-2xl bg-black/5 p-3">
                                <div className="text-sm text-black/80">{l}</div>
                              </div>
                            ))}
                          </div>
                          <div className="mt-3 text-xs text-black/60">
                            Úsala así: léela cada mañana. Repite una frase antes de decisiones importantes.
                          </div>
                        </CardContent>
                      </Card>

                      <Card className="rounded-2xl shadow-sm">
                        <CardContent className="p-4">
                          <div className="text-xs font-semibold">Oración personal (1 frase)</div>
                          <div className="mt-2 rounded-2xl bg-black/5 p-4">
                            <p className="text-sm leading-6 text-black/80">
                              Señor Jesús, hoy quiero vivir unido a Ti, amar y servir con fidelidad a mi familia y a los demás,
                              y crecer en virtud usando mis talentos para el bien. Amén.
                            </p>
                          </div>
                          <div className="mt-3 text-xs text-black/60">
                            Si lo quieres más breve: “Señor, guíame a amarte y servirte hoy.”
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  </CardContent>
                </Card>

                <Card className="rounded-2xl shadow-sm">
                  <CardContent className="p-5">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <SectionTitle
                        icon={Sparkles}
                        title={app.missionExpanded.title}
                        subtitle="Con acciones claras que puedes medir."
                      />
                    </div>
                    <div className="mt-4 grid md:grid-cols-2 gap-3">
                      {app.missionExpanded.bullets.map((b, i) => (
                        <div key={i} className="rounded-2xl bg-black/5 p-4">
                          <MarkdownLite text={b} />
                        </div>
                      ))}
                    </div>
                    <div className="mt-4 rounded-2xl border border-black/10 p-4">
                      <p className="text-sm text-black/70 leading-6">{app.missionExpanded.note}</p>
                    </div>
                  </CardContent>
                </Card>
              </div>
            ) : null}

            {tab === "examen" ? (
              <div className="space-y-4">
                <Card className="rounded-2xl shadow-sm">
                  <CardContent className="p-5">
                    <SectionTitle
                      icon={ClipboardList}
                      title="Examen de conciencia"
                      subtitle="5–10 minutos por la noche. Con verdad y con misericordia."
                    />
                    <div className="mt-4 space-y-3">
                      {app.examen.sections.map((s, idx) => (
                        <Card key={idx} className="rounded-2xl shadow-sm">
                          <CardContent className="p-4">
                            <div className="text-sm font-semibold">{s.h}</div>
                            <ul className="mt-2 space-y-1">
                              {s.qs.map((q, i) => (
                                <li key={i} className="text-sm text-black/80 leading-6">
                                  • {q}
                                </li>
                              ))}
                            </ul>
                          </CardContent>
                        </Card>
                      ))}
                      <div className="rounded-2xl bg-black/5 p-4">
                        <p className="text-sm text-black/80 leading-6">{app.examen.cierre}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            ) : null}

            {tab === "prayer" ? (
              <div className="space-y-4">
                <Card className="rounded-2xl shadow-sm">
                  <CardContent className="p-5">
                    <SectionTitle
                      icon={Moon}
                      title={app.anxietyPrayer.title}
                      subtitle="Para repetir cuando la mente se acelera o el cuerpo no se relaja."
                    />
                    <div className="mt-4 grid md:grid-cols-2 gap-4">
                      <div className="rounded-2xl bg-black/5 p-4">
                        {(app.anxietyPrayer.text || "").split("\n").map((line, i) => (
                          <p key={i} className="text-sm leading-6 text-black/80">
                            {line || "\u00A0"}
                          </p>
                        ))}
                      </div>
                      <div className="rounded-2xl border border-black/10 p-4">
                        <div className="text-xs font-semibold">Respiración + frase</div>
                        <p className="mt-2 text-sm text-black/80 leading-6">{app.anxietyPrayer.breath}</p>
                        <div className="mt-4 text-xs font-semibold">Tip rápido</div>
                        <p className="mt-2 text-sm text-black/70 leading-6">
                          Si te despiertas: no luches con el sueño. Baja la luz, respira, y repite la oración sin prisa.
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            ) : null}

            {tab === "plan" ? (
              <div className="space-y-4">
                <Card className="rounded-2xl shadow-sm">
                  <CardContent className="p-5">
                    <SectionTitle
                      icon={HeartHandshake}
                      title={app.plan30.title}
                      subtitle="No necesitas hacerlo perfecto. Solo hacerlo."
                    />
                    <div className="mt-4 grid md:grid-cols-2 gap-3">
                      {app.plan30.weeks.map((w, i) => (
                        <Card key={i} className="rounded-2xl shadow-sm">
                          <CardContent className="p-4">
                            <div className="text-sm font-semibold">{w.w}</div>
                            <ul className="mt-2 space-y-1">
                              {w.focus.map((f, j) => (
                                <li key={j} className="text-sm text-black/80 leading-6">
                                  • {f}
                                </li>
                              ))}
                            </ul>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                    <div className="mt-4 rounded-2xl bg-black/5 p-4">
                      <p className="text-sm text-black/80 leading-6">{app.plan30.tip}</p>
                    </div>
                  </CardContent>
                </Card>
              </div>
            ) : null}

            {tab === "principles" ? (
              <div className="space-y-4">
                <Card className="rounded-2xl shadow-sm">
                  <CardContent className="p-5">
                    <SectionTitle
                      icon={CheckCircle2}
                      title={app.principles.title}
                      subtitle="Puntos clave para mantener dirección y paz."
                    />
                    <div className="mt-4 grid md:grid-cols-2 gap-3">
                      {app.principles.bullets.map((b, i) => (
                        <div key={i} className="rounded-2xl bg-black/5 p-4">
                          <MarkdownLite text={b} />
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
            ) : null}

            {tab === "birth" ? (
              <div className="space-y-4">
                <Card className="rounded-2xl shadow-sm">
                  <CardContent className="p-5">
                    <SectionTitle
                      icon={Sparkles}
                      title={BIRTHDATE_6_POINTS.title}
                      subtitle="Lectura práctica para orientar virtudes y hábitos."
                    />
                    <div className="mt-4 rounded-2xl bg-black/5 p-4">
                      <p className="text-sm text-black/80 leading-6">{BIRTHDATE_6_POINTS.intro}</p>
                    </div>

                    <div className="mt-4 space-y-3">
                      {BIRTHDATE_6_POINTS.points.map((p, i) => (
                        <Card key={i} className="rounded-2xl shadow-sm">
                          <CardContent className="p-4">
                            <div className="text-sm font-semibold">{p.h}</div>
                            <div className="mt-2 grid md:grid-cols-3 gap-3">
                              <div className="rounded-2xl bg-black/5 p-3">
                                <div className="text-xs font-semibold">Por qué</div>
                                <p className="mt-1 text-sm text-black/80 leading-6">{p.why}</p>
                              </div>
                              <div className="rounded-2xl bg-black/5 p-3">
                                <div className="text-xs font-semibold">Riesgo</div>
                                <p className="mt-1 text-sm text-black/80 leading-6">{p.risk}</p>
                              </div>
                              <div className="rounded-2xl bg-black/5 p-3">
                                <div className="text-xs font-semibold">Virtud</div>
                                <p className="mt-1 text-sm text-black/80 leading-6">{p.virtue}</p>
                              </div>
                            </div>
                            <div className="mt-3 rounded-2xl border border-black/10 p-3">
                              <div className="text-xs font-semibold">Práctica concreta</div>
                              <ul className="mt-2 space-y-1">
                                {p.practice.map((x, j) => (
                                  <li key={j} className="text-sm text-black/80 leading-6">• {x}</li>
                                ))}
                              </ul>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>

                    <div className="mt-4 rounded-2xl border border-black/10 p-4">
                      <p className="text-sm text-black/70 leading-6">{BIRTHDATE_6_POINTS.cierre}</p>
                    </div>
                  </CardContent>
                </Card>
              </div>
            ) : null}

            {tab === "pillars" ? (
              <div className="space-y-4">
                <Card className="rounded-2xl shadow-sm">
                  <CardContent className="p-5">
                    <SectionTitle
                      icon={ScrollText}
                      title={THREE_PILLARS.title}
                      subtitle="Dios – Familia – Servicio: una brújula para decisiones reales."
                    />
                    <div className="mt-4 rounded-2xl bg-black/5 p-4">
                      <p className="text-sm text-black/80 leading-6">{THREE_PILLARS.intro}</p>
                    </div>

                    <div className="mt-4 space-y-3">
                      {THREE_PILLARS.pillars.map((p, i) => (
                        <Card key={i} className="rounded-2xl shadow-sm">
                          <CardContent className="p-4">
                            <div className="text-sm font-semibold">{p.h}</div>
                            <div className="mt-2 grid md:grid-cols-2 gap-3">
                              <div className="rounded-2xl bg-black/5 p-3">
                                <div className="text-xs font-semibold">Qué significa</div>
                                <p className="mt-1 text-sm text-black/80 leading-6">{p.what}</p>
                              </div>
                              <div className="rounded-2xl bg-black/5 p-3">
                                <div className="text-xs font-semibold">Cómo vivirlo</div>
                                <ul className="mt-2 space-y-1">
                                  {p.how.map((x, j) => (
                                    <li key={j} className="text-sm text-black/80 leading-6">• {x}</li>
                                  ))}
                                </ul>
                              </div>
                            </div>
                            <div className="mt-3 rounded-2xl border border-black/10 p-3">
                              <div className="text-xs font-semibold">Cómo medirlo</div>
                              <p className="mt-1 text-sm text-black/80 leading-6">{p.measure}</p>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
            ) : null}

            {tab === "settings" ? (
              <div className="space-y-4">
                <Card className="rounded-2xl shadow-sm">
                  <CardContent className="p-5">
                    <SectionTitle
                      icon={Settings}
                      title="Ajustes"
                      subtitle="Personaliza tu app y reinicia cuando quieras."
                    />
                    <div className="mt-4 grid md:grid-cols-2 gap-4">
                      <Card className="rounded-2xl shadow-sm">
                        <CardContent className="p-4">
                          <div className="text-xs font-semibold">Perfil</div>
                          <div className="mt-3 space-y-2">
                            <div>
                              <div className="text-xs text-black/60">Nombre</div>
                              <Input
                                className="rounded-2xl"
                                value={app.profile?.name || ""}
                                onChange={(e) => setApp((p) => ({ ...p, profile: { ...(p.profile || {}), name: e.target.value } }))}
                              />
                            </div>
                            <div>
                              <div className="text-xs text-black/60">Fecha de nacimiento</div>
                              <Input
                                className="rounded-2xl"
                                value={app.profile?.birthday || ""}
                                onChange={(e) => setApp((p) => ({ ...p, profile: { ...(p.profile || {}), birthday: e.target.value } }))}
                                placeholder="YYYY-MM-DD"
                              />
                            </div>
                            <div>
                              <div className="text-xs text-black/60">Fe</div>
                              <Input
                                className="rounded-2xl"
                                value={app.profile?.faith || ""}
                                onChange={(e) => setApp((p) => ({ ...p, profile: { ...(p.profile || {}), faith: e.target.value } }))}
                              />
                            </div>
                          </div>
                        </CardContent>
                      </Card>

                      <Card className="rounded-2xl shadow-sm">
                        <CardContent className="p-4">
                          <div className="text-xs font-semibold">Herramientas</div>
                          <div className="mt-3 space-y-2">
                            <Button
                              variant="secondary"
                              className="w-full rounded-2xl"
                              onClick={() => {
                                const iso = toISODate(new Date());
                                setSelectedISO(iso);
                                setTab("calendar");
                              }}
                            >
                              Ir a hoy
                            </Button>
                            <Button
                              variant="secondary"
                              className="w-full rounded-2xl"
                              onClick={() => {
                                // Export JSON (download via clipboard)
                                const payload = JSON.stringify(app, null, 2);
                                navigator.clipboard.writeText(payload);
                              }}
                            >
                              Copiar respaldo (JSON) al portapapeles
                            </Button>
                            <Button className="w-full rounded-2xl" onClick={resetAll}>
                              Reiniciar app (borra datos locales)
                            </Button>
                            <p className="text-xs text-black/60">
                              Nota: todo se guarda en tu navegador (localStorage). Si cambias de navegador o borras datos,
                              se pierde.
                            </p>
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  </CardContent>
                </Card>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
