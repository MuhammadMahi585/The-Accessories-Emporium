"use client";
import { useEffect, useState } from "react";
import axios from "axios";

export default function AdminsPanel() {
  const [admins, setAdmins] = useState(null);
  const [error, setError] = useState("");
  const [asking, setAsking] = useState(null);

  const load = () => axios.get("/api/admins").then(({ data }) => setAdmins(data.admins)).catch(() => setError("The list didn't load. Refresh the page to try again."));
  useEffect(() => { load(); }, []);

  const remove = async (id) => {
    setError("");
    try {
      await axios.delete("/api/admins", { data: { id } });
      setAsking(null);
      load();
    } catch (problem) {
      setError(problem.response?.data?.message || "That didn't work. Please try again.");
    }
  };

  return (
    <div className="bg-white rounded-2xl p-6 sm:p-8">
      <h2 className="text-2xl font-bold">Who can use this admin area</h2>
      <p className="mt-2 max-w-2xl text-[var(--ink-soft)]">Remove anyone you don't recognise. They become a normal customer straight away.</p>
      {error && <p role="alert" className="mt-4 font-semibold text-[var(--sale)]">{error}</p>}
      {!admins && !error && <p role="status" className="mt-6">Loading</p>}
      <ul className="mt-6 border-t border-[var(--line)]">
        {admins?.map((admin) => (
          <li key={admin.id} className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--line)] py-4">
            <div className="min-w-0">
              <p className="font-semibold">{admin.name}{admin.you && " (you)"}</p>
              <p className="break-all text-[15px] text-[var(--ink-soft)]">{admin.email}{admin.createdAt && `, joined ${new Date(admin.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}`}</p>
            </div>
            {!admin.you && (asking === admin.id ? (
              <div className="flex gap-2">
                <button type="button" onClick={() => remove(admin.id)} className="h-11 rounded-md bg-[var(--sale)] px-4 font-semibold text-white">Remove access</button>
                <button type="button" onClick={() => setAsking(null)} className="h-11 rounded-md border border-[var(--ink)] px-4 font-semibold">Keep</button>
              </div>
            ) : <button type="button" onClick={() => setAsking(admin.id)} className="h-11 rounded-md border border-[var(--ink)] px-4 font-semibold">Remove</button>)}
          </li>
        ))}
      </ul>
    </div>
  );
}
