"use client";

import React, { useEffect, useMemo, useState } from "react";

type Modality = "enduro" | "velocidad" | "supermotard" | "motocross";

type Rider = {
  name: string;
  weightKg: string;
  heightCm: string;
  age: string;
  birthDate: string; // YYYY-MM-DD
  bikeBrand: string;
  bikeModel: string;
};

type ForkSetup = {
  oilMm: string;
  preloadMm: string;
  springRate: string;
  compression: string;
  rebound: string;
};

type ShockSetup = {
  springRate: string;
  preloadMm: string;
  compression: string; // LS
  highSpeedCompression: string; // HS
  rebound: string;
};

type MaintenanceLog = {
  id: string;
  date: string; // YYYY-MM-DD
  hours: number;
  notes: string;
};

type MaintenanceTask = {
  id: string;
  name: string;
  intervalHours: number;
  warnBeforeHours: number;
  lastDoneHours: number | null;
  history: MaintenanceLog[];
};

type Maintenance = {
  currentHours: number; // manual
  tasks: MaintenanceTask[];
};

type Stint = {
  id: string;
  date: string; // YYYY-MM-DD
  totalLaps: string;
  bestLap: string; // 1:43.256
  notes: string;
  createdAt: string;
};

type Circuit = {
  id: string;
  name: string;
  notes: string;
  stints: Stint[];
  createdAt: string;
  updatedAt: string;
};

type Profile = {
  rider: Rider;
  fork: ForkSetup;
  shock: ShockSetup;
  maintenance: Maintenance;
  circuits: Circuit[];
  updatedAt: string;
};

type ProfilesByModality = Record<Modality, Profile>;

const STORAGE_KEY = "mpgsetup:profilesByModality:v4";

const modalityLabel: Record<Modality, string> = {
  enduro: "Enduro",
  velocidad: "Velocidad",
  supermotard: "Supermotard",
  motocross: "Motocross",
};

function uid() {
  return Math.random().toString(16).slice(2) + Date.now().toString(16);
}

function todayISO() {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return yyyy + "-" + mm + "-" + dd;
}

function defaultTasks(): MaintenanceTask[] {
  const base = [
    { name: "Aceite motor", intervalHours: 42, warnBeforeHours: 5 },
    { name: "Reglaje válvulas", intervalHours: 80, warnBeforeHours: 8 },
    { name: "Aceite horquilla", intervalHours: 30, warnBeforeHours: 5 },
    { name: "Aceite amortiguador", intervalHours: 40, warnBeforeHours: 5 },
  ];

  return base.map((t) => ({
    id: uid(),
    name: t.name,
    intervalHours: t.intervalHours,
    warnBeforeHours: t.warnBeforeHours,
    lastDoneHours: null,
    history: [],
  }));
}

function emptyProfile(): Profile {
  return {
    rider: {
      name: "",
      weightKg: "",
      heightCm: "",
      age: "",
      birthDate: "",
      bikeBrand: "",
      bikeModel: "",
    },
    fork: {
      oilMm: "",
      preloadMm: "",
      springRate: "",
      compression: "",
      rebound: "",
    },
    shock: {
      springRate: "",
      preloadMm: "",
      compression: "",
      highSpeedCompression: "",
      rebound: "",
    },
    maintenance: {
      currentHours: 0,
      tasks: defaultTasks(),
    },
    circuits: [],
    updatedAt: new Date().toISOString(),
  };
}

function emptyStore(): ProfilesByModality {
  return {
    enduro: emptyProfile(),
    velocidad: emptyProfile(),
    supermotard: emptyProfile(),
    motocross: emptyProfile(),
  };
}

function normalizeProfile(p?: Partial<Profile>): Profile {
  const base = emptyProfile();

  const maintenance: Maintenance = {
    currentHours:
      typeof p?.maintenance?.currentHours === "number"
        ? p!.maintenance!.currentHours
        : base.maintenance.currentHours,
    tasks:
      Array.isArray(p?.maintenance?.tasks) && p!.maintenance!.tasks.length > 0
        ? p!.maintenance!.tasks.map((t) => ({
            id: t.id || uid(),
            name: typeof t.name === "string" ? t.name : "Tarea",
            intervalHours: typeof t.intervalHours === "number" ? t.intervalHours : 0,
            warnBeforeHours: typeof t.warnBeforeHours === "number" ? t.warnBeforeHours : 0,
            lastDoneHours: typeof t.lastDoneHours === "number" ? t.lastDoneHours : null,
            history: Array.isArray(t.history)
              ? t.history.map((h) => ({
                  id: h.id || uid(),
                  date: typeof h.date === "string" ? h.date : todayISO(),
                  hours: typeof h.hours === "number" ? h.hours : 0,
                  notes: typeof h.notes === "string" ? h.notes : "",
                }))
              : [],
          }))
        : base.maintenance.tasks,
  };

  const circuits: Circuit[] =
    Array.isArray(p?.circuits) && p!.circuits!.length > 0
      ? p!.circuits!.map((c) => ({
          id: c.id || uid(),
          name: typeof c.name === "string" ? c.name : "Circuito",
          notes: typeof c.notes === "string" ? c.notes : "",
          stints: Array.isArray(c.stints)
            ? c.stints.map((s) => ({
                id: s.id || uid(),
                date: typeof s.date === "string" ? s.date : todayISO(),
                totalLaps: typeof s.totalLaps === "string" ? s.totalLaps : "",
                bestLap: typeof s.bestLap === "string" ? s.bestLap : "",
                notes: typeof s.notes === "string" ? s.notes : "",
                createdAt: typeof s.createdAt === "string" ? s.createdAt : new Date().toISOString(),
              }))
            : [],
          createdAt: typeof c.createdAt === "string" ? c.createdAt : new Date().toISOString(),
          updatedAt: typeof c.updatedAt === "string" ? c.updatedAt : new Date().toISOString(),
        }))
      : [];

  return {
    rider: {
      name: p?.rider?.name ?? base.rider.name,
      weightKg: p?.rider?.weightKg ?? base.rider.weightKg,
      heightCm: p?.rider?.heightCm ?? base.rider.heightCm,
      age: p?.rider?.age ?? base.rider.age,
      birthDate: p?.rider?.birthDate ?? base.rider.birthDate,
      bikeBrand: p?.rider?.bikeBrand ?? base.rider.bikeBrand,
      bikeModel: p?.rider?.bikeModel ?? base.rider.bikeModel,
    },
    fork: {
      oilMm: p?.fork?.oilMm ?? base.fork.oilMm,
      preloadMm: p?.fork?.preloadMm ?? base.fork.preloadMm,
      springRate: p?.fork?.springRate ?? base.fork.springRate,
      compression: p?.fork?.compression ?? base.fork.compression,
      rebound: p?.fork?.rebound ?? base.fork.rebound,
    },
    shock: {
      springRate: p?.shock?.springRate ?? base.shock.springRate,
      preloadMm: p?.shock?.preloadMm ?? base.shock.preloadMm,
      compression: p?.shock?.compression ?? base.shock.compression,
      highSpeedCompression:
        p?.shock?.highSpeedCompression ?? base.shock.highSpeedCompression,
      rebound: p?.shock?.rebound ?? base.shock.rebound,
    },
    maintenance,
    circuits,
    updatedAt: p?.updatedAt ?? base.updatedAt,
  };
}

function safeLoad(): ProfilesByModality {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyStore();
    const parsed = JSON.parse(raw) as Partial<ProfilesByModality>;

    return {
      enduro: normalizeProfile(parsed.enduro),
      velocidad: normalizeProfile(parsed.velocidad),
      supermotard: normalizeProfile(parsed.supermotard),
      motocross: normalizeProfile(parsed.motocross),
    };
  } catch {
    return emptyStore();
  }
}

function safeSave(store: ProfilesByModality) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

type TaskStatus = "ok" | "soon" | "due";

function computeTaskStatus(currentHours: number, task: MaintenanceTask) {
  if (!task.intervalHours || task.intervalHours <= 0) {
    return {
      status: "ok" as TaskStatus,
      nextDueAt: null as number | null,
      remaining: null as number | null,
    };
  }

  const last = task.lastDoneHours ?? 0;
  const nextDueAt = last + task.intervalHours;
  const remaining = nextDueAt - currentHours;

  if (remaining <= 0) return { status: "due" as TaskStatus, nextDueAt, remaining };
  if (remaining <= (task.warnBeforeHours || 0))
    return { status: "soon" as TaskStatus, nextDueAt, remaining };
  return { status: "ok" as TaskStatus, nextDueAt, remaining };
}

export default function Home() {
  const [modality, setModality] = useState<Modality>("enduro");
  const [profiles, setProfiles] = useState<ProfilesByModality>(emptyStore());
  const [savedFlash, setSavedFlash] = useState(false);

  // Maintenance add custom
  const [newTaskName, setNewTaskName] = useState("");
  const [newTaskInterval, setNewTaskInterval] = useState("40");
  const [newTaskWarn, setNewTaskWarn] = useState("5");
  const [markNotes, setMarkNotes] = useState<Record<string, string>>({});

  // Circuits
  const [newCircuitName, setNewCircuitName] = useState("");
  const [activeCircuitId, setActiveCircuitId] = useState<string | null>(null);

  // Stints
  const [stintDate, setStintDate] = useState(todayISO());
  const [stintLaps, setStintLaps] = useState("");
  const [stintBestLap, setStintBestLap] = useState("");
  const [stintNotes, setStintNotes] = useState("");

  useEffect(() => {
    setProfiles(safeLoad());
  }, []);

  const current = profiles[modality];
  const activeCircuit = current.circuits.find((c) => c.id === activeCircuitId) ?? null;

  useEffect(() => {
    // when switching modality, auto-select first circuit
    const first = current.circuits[0]?.id ?? null;
    setActiveCircuitId(first);
    // reset stint form
    setStintDate(todayISO());
    setStintLaps("");
    setStintBestLap("");
    setStintNotes("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modality]);

  function persist(next: ProfilesByModality) {
    setProfiles(next);
    safeSave(next);
    setSavedFlash(true);
    window.setTimeout(() => setSavedFlash(false), 900);
  }

  function updateCurrent(next: Partial<Profile>) {
    const updated: ProfilesByModality = {
      ...profiles,
      [modality]: normalizeProfile({
        ...profiles[modality],
        ...next,
        updatedAt: new Date().toISOString(),
      }),
    };
    persist(updated);
  }

  function updateRider(patch: Partial<Rider>) {
    updateCurrent({ rider: { ...current.rider, ...patch } });
  }

  function updateFork(patch: Partial<ForkSetup>) {
    updateCurrent({ fork: { ...current.fork, ...patch } });
  }

  function updateShock(patch: Partial<ShockSetup>) {
    updateCurrent({ shock: { ...current.shock, ...patch } });
  }

  function updateMaintenance(patch: Partial<Maintenance>) {
    updateCurrent({ maintenance: { ...current.maintenance, ...patch } });
  }

  function updateTask(taskId: string, patch: Partial<MaintenanceTask>) {
    const tasks = current.maintenance.tasks.map((t) => (t.id === taskId ? { ...t, ...patch } : t));
    updateMaintenance({ tasks });
  }

  function resetThisModality() {
    if (!confirm(`¿Borrar datos SOLO de ${modalityLabel[modality]}?`)) return;
    persist({ ...profiles, [modality]: emptyProfile() });
  }

  function addCustomTask() {
    const name = newTaskName.trim();
    if (!name) return alert("Pon un nombre de tarea.");

    const interval = Number(newTaskInterval);
    const warn = Number(newTaskWarn);

    if (!Number.isFinite(interval) || interval <= 0) return alert("Intervalo debe ser un número > 0.");
    if (!Number.isFinite(warn) || warn < 0) return alert("Aviso debe ser un número >= 0.");

    const task: MaintenanceTask = {
      id: uid(),
      name,
      intervalHours: interval,
      warnBeforeHours: warn,
      lastDoneHours: null,
      history: [],
    };

    updateMaintenance({ tasks: [task, ...current.maintenance.tasks] });
    setNewTaskName("");
  }

  function deleteTask(taskId: string) {
    if (!confirm("¿Borrar esta tarea de mantenimiento?")) return;
    updateMaintenance({ tasks: current.maintenance.tasks.filter((t) => t.id !== taskId) });
  }

  function markDone(task: MaintenanceTask) {
    const h = current.maintenance.currentHours;
    if (!Number.isFinite(h) || h < 0) return alert("Horas actuales inválidas.");

    const notes = (markNotes[task.id] || "").trim();
    const log: MaintenanceLog = { id: uid(), date: todayISO(), hours: h, notes };
    updateTask(task.id, { lastDoneHours: h, history: [log, ...task.history] });
    setMarkNotes((prev) => ({ ...prev, [task.id]: "" }));
  }

  // Circuits
  function addCircuit() {
    const name = newCircuitName.trim();
    if (!name) return alert("Pon el nombre del circuito.");

    const c: Circuit = {
      id: uid(),
      name,
      notes: "",
      stints: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    updateCurrent({ circuits: [c, ...current.circuits] });
    setActiveCircuitId(c.id);
    setNewCircuitName("");
  }

  function deleteCircuit(circuitId: string) {
    if (!confirm("¿Borrar este circuito y todas sus tandas?")) return;
    const filtered = current.circuits.filter((c) => c.id !== circuitId);
    updateCurrent({ circuits: filtered });
    setActiveCircuitId(filtered[0]?.id ?? null);
  }

  function updateCircuitNotes(circuitId: string, notes: string) {
    const updated = current.circuits.map((c) =>
      c.id === circuitId ? { ...c, notes, updatedAt: new Date().toISOString() } : c
    );
    updateCurrent({ circuits: updated });
  }

  // Stints
  function addStint() {
    if (!activeCircuit) return alert("Selecciona un circuito.");
    if (!stintLaps.trim() && !stintBestLap.trim()) return alert("Pon al menos vueltas o mejor vuelta.");

    const newStint: Stint = {
      id: uid(),
      date: stintDate || todayISO(),
      totalLaps: stintLaps,
      bestLap: stintBestLap,
      notes: stintNotes,
      createdAt: new Date().toISOString(),
    };

    const updatedCircuits = current.circuits.map((c) =>
      c.id === activeCircuit.id
        ? { ...c, stints: [newStint, ...c.stints], updatedAt: new Date().toISOString() }
        : c
    );

    updateCurrent({ circuits: updatedCircuits });

    setStintDate(todayISO());
    setStintLaps("");
    setStintBestLap("");
    setStintNotes("");
  }

  function deleteStint(stintId: string) {
    if (!activeCircuit) return;
    if (!confirm("¿Borrar esta tanda?")) return;

    const updatedCircuits = current.circuits.map((c) =>
      c.id === activeCircuit.id
        ? { ...c, stints: c.stints.filter((s) => s.id !== stintId), updatedAt: new Date().toISOString() }
        : c
    );
    updateCurrent({ circuits: updatedCircuits });
  }

  const summary = useMemo(() => {
    const r = current.rider;
    const f = current.fork;
    const s = current.shock;
    const m = current.maintenance;

    return {
      modality: modalityLabel[modality],
      riderName: r.name || "—",
      weight: r.weightKg ? r.weightKg + " kg" : "—",
      height: r.heightCm ? r.heightCm + " cm" : "—",
      age: r.age || "—",
      birth: r.birthDate || "—",
      bike:
        r.bikeBrand || r.bikeModel
          ? (r.bikeBrand || "—") + " " + (r.bikeModel || "")
          : "—",
      forkOil: f.oilMm ? f.oilMm + " mm" : "—",
      forkPreload: f.preloadMm ? f.preloadMm + " mm" : "—",
      forkSpring: f.springRate || "—",
      forkComp: f.compression || "—",
      forkReb: f.rebound || "—",
      shockSpring: s.springRate || "—",
      shockPreload: s.preloadMm ? s.preloadMm + " mm" : "—",
      shockComp: s.compression || "—",
      shockHSC: s.highSpeedCompression || "—",
      shockReb: s.rebound || "—",
      currentHours: Number.isFinite(m.currentHours) ? m.currentHours.toFixed(1) : "0.0",
      circuitsCount: current.circuits.length.toString(),
    };
  }, [current, modality]);

  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100 flex items-center justify-center p-6">
      <div className="w-full max-w-2xl space-y-6">
        {/* HEADER */}
        <div className="text-center space-y-1">
          <h1 className="text-3xl font-extrabold tracking-tight">
            <span className="text-yellow-400">MPG</span> SETUP
          </h1>
          <p className="text-sm text-zinc-400">Powered by MPG Suspension</p>
          <p className="text-xs text-zinc-500">
            Guardado local en este dispositivo {savedFlash ? "· Guardado ✓" : ""}
          </p>
        </div>

        {/* SESIÓN / MODALIDAD */}
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-yellow-400 tracking-wide">SESIÓN</h2>
            <button
              onClick={resetThisModality}
              className="text-xs border border-zinc-800 rounded-lg px-3 py-1 hover:bg-zinc-900"
              type="button"
            >
              Reset {modalityLabel[modality]}
            </button>
          </div>

          <label className="text-sm text-zinc-300">Modalidad</label>
          <select
            value={modality}
            onChange={(e) => setModality(e.target.value as Modality)}
            className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2 outline-none"
          >
            <option value="enduro">Enduro</option>
            <option value="velocidad">Velocidad</option>
            <option value="supermotard">Supermotard</option>
            <option value="motocross">Motocross</option>
          </select>

          <div className="rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2 text-sm">
            Modalidad actual:{" "}
            <span className="text-yellow-400 font-semibold">{modalityLabel[modality]}</span>
          </div>
        </section>

        {/* CIRCUITOS + TANDAS */}
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5 space-y-4">
          <h2 className="text-sm font-semibold text-yellow-400 tracking-wide">
            CIRCUITOS ({modalityLabel[modality]})
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="Nuevo circuito"
              value={newCircuitName}
              onChange={setNewCircuitName}
              placeholder="Ej: Cartagena"
            />
            <div className="sm:col-span-2 flex items-end gap-2">
              <button
                type="button"
                onClick={addCircuit}
                className="w-full rounded-xl bg-yellow-400 text-black font-semibold py-2 hover:bg-yellow-300"
              >
                + Añadir circuito
              </button>
              <div className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2 text-sm flex items-center justify-between">
                <span className="text-zinc-400">Total</span>
                <span className="text-zinc-100 font-medium">{summary.circuitsCount}</span>
              </div>
            </div>
          </div>

          {current.circuits.length === 0 ? (
            <div className="text-sm text-zinc-500">
              Aún no hay circuitos. Añade uno para guardar tandas y notas.
            </div>
          ) : (
            <div className="space-y-2">
              {current.circuits.map((c) => {
                const isActive = c.id === activeCircuitId;
                return (
                  <div
                    key={c.id}
                    className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950/60 px-3 py-2"
                  >
                    <button
                      type="button"
                      onClick={() => setActiveCircuitId(c.id)}
                      className="min-w-0 text-left"
                    >
                      <div className="truncate text-sm text-white font-semibold">
                        {c.name} {isActive ? <span className="text-yellow-400">•</span> : null}
                      </div>
                      <div className="truncate text-xs text-zinc-500">
                        {c.stints.length} tandas · notas {c.notes ? "sí" : "no"}
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => deleteCircuit(c.id)}
                      className="text-xs border border-zinc-800 rounded-lg px-3 py-1 hover:bg-zinc-900"
                    >
                      Borrar
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {activeCircuit ? (
            <>
              <div className="rounded-2xl border border-zinc-800 bg-zinc-950/60 p-4 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="text-sm font-semibold">
                    Circuito activo:{" "}
                    <span className="text-yellow-400">{activeCircuit.name}</span>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-zinc-400">Notas del circuito</label>
                  <textarea
                    value={activeCircuit.notes}
                    onChange={(e) => updateCircuitNotes(activeCircuit.id, e.target.value)}
                    placeholder="Ej: asfalto frío, curva 4 baches, presión 1.7..."
                    className="w-full min-h-[90px] rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2 text-sm outline-none focus:border-yellow-400/60"
                  />
                  <div className="text-[11px] text-zinc-500">Se guarda al escribir.</div>
                </div>

                <div className="border-t border-zinc-800 pt-3 space-y-3">
                  <div className="text-sm font-semibold text-white">Añadir tanda</div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Input
                      label="Fecha"
                      value={stintDate}
                      onChange={setStintDate}
                      type="date"
                    />
                    <Input
                      label="Vueltas (tanda)"
                      value={stintLaps}
                      onChange={setStintLaps}
                      placeholder="Ej: 12"
                      inputMode="numeric"
                    />
                  </div>

                  <Input
                    label="Mejor vuelta"
                    value={stintBestLap}
                    onChange={setStintBestLap}
                    placeholder="Ej: 1:43.256"
                  />

                  <div className="space-y-1">
                    <label className="text-xs text-zinc-400">Notas (opcional)</label>
                    <textarea
                      value={stintNotes}
                      onChange={(e) => setStintNotes(e.target.value)}
                      placeholder="Ej: neumático cayó, suspensión dura en entrada..."
                      className="w-full min-h-[70px] rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2 text-sm outline-none focus:border-yellow-400/60"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={addStint}
                    className="w-full rounded-xl bg-yellow-400 text-black font-semibold py-2 hover:bg-yellow-300"
                  >
                    + Guardar tanda
                  </button>
                </div>

                <div className="border-t border-zinc-800 pt-3 space-y-2">
                  <div className="text-sm font-semibold text-white">Tandas</div>

                  {activeCircuit.stints.length === 0 ? (
                    <div className="text-sm text-zinc-500">Aún no hay tandas.</div>
                  ) : (
                    <div className="space-y-2">
                      {activeCircuit.stints.map((s) => (
                        <div key={s.id} className="rounded-xl border border-zinc-800 bg-zinc-950/50 p-3">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <div className="text-sm text-white">
                                {s.date} ·{" "}
                                <span className="text-zinc-300">
                                  {s.totalLaps ? s.totalLaps + " vueltas" : "— vueltas"}
                                </span>
                              </div>
                              <div className="text-xs text-zinc-400">
                                Mejor vuelta:{" "}
                                <span className="text-white font-semibold">{s.bestLap || "—"}</span>
                              </div>
                              {s.notes ? (
                                <div className="text-xs text-zinc-500 mt-2">{s.notes}</div>
                              ) : null}
                            </div>

                            <button
                              type="button"
                              onClick={() => deleteStint(s.id)}
                              className="text-xs border border-zinc-800 rounded-lg px-3 py-1 hover:bg-zinc-900"
                            >
                              Borrar
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          ) : (
            current.circuits.length > 0 ? (
              <div className="text-sm text-zinc-500">
                Selecciona un circuito para ver notas y tandas.
              </div>
            ) : null
          )}
        </section>

        {/* MANTENIMIENTOS */}
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5 space-y-4">
          <h2 className="text-sm font-semibold text-yellow-400 tracking-wide">
            MANTENIMIENTOS ({modalityLabel[modality]})
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Horas actuales"
              value={String(current.maintenance.currentHours)}
              onChange={(v) => {
                const num = Number(v.replace(",", "."));
                updateMaintenance({ currentHours: Number.isFinite(num) ? num : 0 });
              }}
              placeholder="Ej: 42"
              inputMode="decimal"
            />

            <div className="rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2 text-sm flex items-center justify-between">
              <span className="text-zinc-400">Ahora</span>
              <span className="text-zinc-100 font-medium">{summary.currentHours} h</span>
            </div>
          </div>

          <div className="rounded-2xl border border-zinc-800 bg-zinc-950/60 p-4 space-y-3">
            <h3 className="font-semibold">Añadir tarea</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Input
                label="Nombre"
                value={newTaskName}
                onChange={setNewTaskName}
                placeholder="Ej: Filtro aire"
              />
              <Input
                label="Intervalo (h)"
                value={newTaskInterval}
                onChange={setNewTaskInterval}
                placeholder="Ej: 10"
                inputMode="numeric"
              />
              <Input
                label="Aviso (h)"
                value={newTaskWarn}
                onChange={setNewTaskWarn}
                placeholder="Ej: 2"
                inputMode="numeric"
              />
            </div>
            <button
              type="button"
              onClick={addCustomTask}
              className="w-full rounded-xl bg-yellow-400 text-black font-semibold py-2 hover:bg-yellow-300"
            >
              + Añadir tarea
            </button>
          </div>

          <div className="space-y-3">
            {current.maintenance.tasks.map((t) => {
              const info = computeTaskStatus(current.maintenance.currentHours, t);

              let badge = "OK";
              let badgeClass = "bg-zinc-900 border-zinc-800 text-zinc-200";
              if (info.status === "soon") {
                badge = "PRÓXIMO";
                badgeClass = "bg-yellow-400 text-black border-yellow-300";
              }
              if (info.status === "due") {
                badge = "VENCIDO";
                badgeClass = "bg-red-500 text-white border-red-400";
              }

              const nextText = info.nextDueAt === null ? "—" : info.nextDueAt.toFixed(1) + " h";
              const remainingText = info.remaining === null ? "—" : info.remaining.toFixed(1) + " h";

              return (
                <div key={t.id} className="rounded-2xl border border-zinc-800 bg-zinc-950/60 p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-base font-semibold text-white truncate">{t.name}</div>
                      <div className="text-xs text-zinc-400">
                        Intervalo: {t.intervalHours}h · Aviso: {t.warnBeforeHours}h · Último:{" "}
                        {t.lastDoneHours === null ? "—" : t.lastDoneHours.toFixed(1) + "h"}
                      </div>
                    </div>

                    <div className={"px-3 py-1 rounded-full border text-xs font-semibold " + badgeClass}>
                      {badge}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-sm">
                    <Row label="Próximo" value={nextText} />
                    <Row label="Faltan" value={remainingText} />
                    <Row label="Ahora" value={summary.currentHours + " h"} />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <Input
                      label="Intervalo (h)"
                      value={String(t.intervalHours)}
                      onChange={(v) => {
                        const n = Number(v);
                        if (Number.isFinite(n) && n > 0) updateTask(t.id, { intervalHours: n });
                      }}
                      inputMode="numeric"
                    />
                    <Input
                      label="Aviso (h)"
                      value={String(t.warnBeforeHours)}
                      onChange={(v) => {
                        const n = Number(v);
                        if (Number.isFinite(n) && n >= 0) updateTask(t.id, { warnBeforeHours: n });
                      }}
                      inputMode="numeric"
                    />
                    <div className="space-y-1">
                      <label className="text-xs text-zinc-400">Nota al marcar</label>
                      <input
                        value={markNotes[t.id] ?? ""}
                        onChange={(e) => setMarkNotes((prev) => ({ ...prev, [t.id]: e.target.value }))}
                        placeholder="Opcional"
                        className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2 text-sm outline-none focus:border-yellow-400/60"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => markDone(t)}
                      className="w-full rounded-xl bg-yellow-400 text-black font-semibold py-2 hover:bg-yellow-300"
                    >
                      Marcar hecho (a {summary.currentHours}h)
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteTask(t.id)}
                      className="w-full rounded-xl border border-zinc-800 text-zinc-200 py-2 hover:bg-zinc-900"
                    >
                      Borrar tarea
                    </button>
                  </div>

                  {t.history.length > 0 ? (
                    <div className="pt-2 border-t border-zinc-800 space-y-2">
                      <div className="text-xs text-zinc-400">Historial (últimos)</div>
                      {t.history.slice(0, 3).map((h) => (
                        <div key={h.id} className="rounded-xl border border-zinc-800 bg-zinc-950/50 px-3 py-2 text-sm">
                          <div className="flex items-center justify-between gap-3">
                            <span className="text-zinc-200">
                              {h.date} · {h.hours.toFixed(1)}h
                            </span>
                            <span className="text-xs text-zinc-500">OK</span>
                          </div>
                          {h.notes ? <div className="text-xs text-zinc-500 mt-1">{h.notes}</div> : null}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-xs text-zinc-500">Sin historial aún.</div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* PILOTO */}
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5 space-y-4">
          <h2 className="text-sm font-semibold text-yellow-400 tracking-wide">PILOTO</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Nombre del piloto"
              value={current.rider.name}
              onChange={(v) => updateRider({ name: v })}
              placeholder="Ej: Pedro José"
            />
            <Input
              label="Edad"
              value={current.rider.age}
              onChange={(v) => updateRider({ age: v })}
              placeholder="Ej: 32"
              inputMode="numeric"
            />
            <Input
              label="Peso (kg)"
              value={current.rider.weightKg}
              onChange={(v) => updateRider({ weightKg: v })}
              placeholder="Ej: 78"
              inputMode="numeric"
            />
            <Input
              label="Altura (cm)"
              value={current.rider.heightCm}
              onChange={(v) => updateRider({ heightCm: v })}
              placeholder="Ej: 178"
              inputMode="numeric"
            />
            <Input
              label="Fecha de nacimiento"
              value={current.rider.birthDate}
              onChange={(v) => updateRider({ birthDate: v })}
              type="date"
            />
            <div />
            <Input
              label="Marca de la moto"
              value={current.rider.bikeBrand}
              onChange={(v) => updateRider({ bikeBrand: v })}
              placeholder="Ej: KTM"
            />
            <Input
              label="Modelo de la moto"
              value={current.rider.bikeModel}
              onChange={(v) => updateRider({ bikeModel: v })}
              placeholder="Ej: 450 EXC / SMR / R6..."
            />
          </div>
        </section>

        {/* SETUP ACTUAL */}
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5 space-y-4">
          <h2 className="text-sm font-semibold text-yellow-400 tracking-wide">SETUP ACTUAL</h2>

          {/* HORQUILLA */}
          <div className="rounded-2xl border border-zinc-800 bg-zinc-950/60 p-4 space-y-3">
            <h3 className="font-semibold">Horquilla</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Aceite (mm)"
                value={current.fork.oilMm}
                onChange={(v) => updateFork({ oilMm: v })}
                placeholder="Ej: 110"
                inputMode="numeric"
              />
              <Input
                label="Precarga (mm)"
                value={current.fork.preloadMm}
                onChange={(v) => updateFork({ preloadMm: v })}
                placeholder="Ej: 6"
                inputMode="numeric"
              />
              <Input
                label="Muelle (rate)"
                value={current.fork.springRate}
                onChange={(v) => updateFork({ springRate: v })}
                placeholder="Ej: 4.6"
              />
              <Input
                label="Compresión (clicks)"
                value={current.fork.compression}
                onChange={(v) => updateFork({ compression: v })}
                placeholder="Ej: 12"
              />
              <Input
                label="Extensión (clicks)"
                value={current.fork.rebound}
                onChange={(v) => updateFork({ rebound: v })}
                placeholder="Ej: 10"
              />
            </div>
          </div>

          {/* AMORTIGUADOR */}
          <div className="rounded-2xl border border-zinc-800 bg-zinc-950/60 p-4 space-y-3">
            <h3 className="font-semibold">Amortiguador</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Muelle (rate)"
                value={current.shock.springRate}
                onChange={(v) => updateShock({ springRate: v })}
                placeholder="Ej: 5.4"
              />
              <Input
                label="Precarga (mm)"
                value={current.shock.preloadMm}
                onChange={(v) => updateShock({ preloadMm: v })}
                placeholder="Ej: 8"
                inputMode="numeric"
              />
              <Input
                label="Compresión (LS clicks)"
                value={current.shock.compression}
                onChange={(v) => updateShock({ compression: v })}
                placeholder="Ej: 14"
              />
              <Input
                label="Compresión Alta (HS clicks)"
                value={current.shock.highSpeedCompression}
                onChange={(v) => updateShock({ highSpeedCompression: v })}
                placeholder="Ej: 2"
              />
              <Input
                label="Extensión (clicks)"
                value={current.shock.rebound}
                onChange={(v) => updateShock({ rebound: v })}
                placeholder="Ej: 11"
              />
            </div>
          </div>
        </section>

        {/* RESUMEN */}
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5 space-y-2">
          <h2 className="text-sm font-semibold text-yellow-400 tracking-wide">RESUMEN</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-zinc-200">
            <Row label="Piloto" value={summary.riderName} />
            <Row label="Modalidad" value={summary.modality} />
            <Row label="Horas actuales" value={summary.currentHours + " h"} />
            <Row label="Peso" value={summary.weight} />
            <Row label="Altura" value={summary.height} />
            <Row label="Edad" value={summary.age} />
            <Row label="Nacimiento" value={summary.birth} />
            <Row label="Moto" value={summary.bike} />
          </div>

          <div className="mt-3 border-t border-zinc-800 pt-3 grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-zinc-200">
            <div className="space-y-1">
              <div className="font-semibold text-zinc-100">Horquilla</div>
              <Row label="Aceite" value={summary.forkOil} />
              <Row label="Precarga" value={summary.forkPreload} />
              <Row label="Muelle" value={summary.forkSpring} />
              <Row label="Compresión" value={summary.forkComp} />
              <Row label="Extensión" value={summary.forkReb} />
            </div>

            <div className="space-y-1">
              <div className="font-semibold text-zinc-100">Amortiguador</div>
              <Row label="Muelle" value={summary.shockSpring} />
              <Row label="Precarga" value={summary.shockPreload} />
              <Row label="Comp. LS" value={summary.shockComp} />
              <Row label="Comp. HS" value={summary.shockHSC} />
              <Row label="Extensión" value={summary.shockReb} />
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}

function Input(props: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
}) {
  const { label, value, onChange, placeholder, type, inputMode } = props;
  return (
    <div className="space-y-1">
      <label className="text-xs text-zinc-400">{label}</label>
      <input
        type={type ?? "text"}
        value={value}
        inputMode={inputMode}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2 text-sm outline-none focus:border-yellow-400/60"
      />
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg bg-zinc-950/40 border border-zinc-800 px-3 py-2">
      <span className="text-zinc-400">{label}</span>
      <span className="text-zinc-100 font-medium truncate">{value}</span>
    </div>
  );
}

