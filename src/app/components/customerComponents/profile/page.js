"use client";
import { useState } from "react";
import axios from "axios";
import { useAuth } from "@/app/context/AuthContext";
import { Field, PasswordField, Problem } from "../../authentication/AuthFrame";
import AccountPage, { day, useAccountData } from "../../account/AccountPage";

const button = "brand-button h-12 rounded-full px-7 font-semibold disabled:bg-[#8a8a86]";
const plain = "h-12 rounded-full border border-[var(--ink)] px-6 font-semibold";
const NEW = { street: "", city: "", state: "", postalCode: "", country: "Pakistan" };

// Saves one part of the page and shows how it went next to that part.
function useSave() {
  const [state, setState] = useState({});
  const save = async (job, message) => {
    setState({ busy: true });
    try {
      await job();
      setState({ message });
      return true;
    } catch (problem) {
      setState({ error: problem.response?.data?.message || "That didn't save. Please try again." });
      return false;
    }
  };
  return { ...state, save, clear: () => setState({}) };
}
const Saved = ({ children }) => (children ? <p role="status" className="font-semibold text-[#0a7a3f]">{children}</p> : null);

function Section({ title, note, children }) {
  return (
    <section className="grid gap-6 border-t border-[var(--line)] py-10 first:border-0 first:pt-0 lg:grid-cols-[1fr_2fr]">
      <div><h2 className="text-2xl font-bold">{title}</h2>{note && <p className="mt-1 text-[var(--ink-soft)]">{note}</p>}</div>
      <div className="max-w-2xl">{children}</div>
    </section>
  );
}

function Details({ user, reload }) {
  const [name, setName] = useState(user.name || "");
  const [number, setNumber] = useState(user.number || "");
  const form = useSave();
  const submit = async (event) => {
    event.preventDefault();
    if (await form.save(() => axios.put("/api/getUser", { name, number }), "Saved.")) reload();
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <Problem>{form.error}</Problem>
      <Field label="Name" autoComplete="name" required maxLength={80} value={name} onChange={(event) => setName(event.target.value)} />
      <Field label="Phone" type="tel" autoComplete="tel" required maxLength={20} value={number} onChange={(event) => setNumber(event.target.value)} />
      <div><p className="font-semibold">Email</p><p className="break-all">{user.email}</p></div>
      <div className="flex flex-wrap items-center gap-4"><button disabled={form.busy || (name === user.name && number === user.number)} className={button}>{form.busy ? "Saving" : "Save details"}</button><Saved>{form.message}</Saved></div>
    </form>
  );
}

function Addresses({ user, reload }) {
  const list = user.addresses.filter((item) => item.street || item.city);
  const [draft, setDraft] = useState(null);
  const [removing, setRemoving] = useState(null);
  const form = useSave();
  const clean = ({ street, city, state, postalCode, country, isDefault }) => ({ street, city, state, postalCode, country, isDefault: Boolean(isDefault) });
  const store = async (next, message) => {
    if (await form.save(() => axios.put("/api/getUser", { addresses: next.map(clean) }), message)) {
      setDraft(null);
      setRemoving(null);
      reload();
    }
  };
  const submit = (event) => {
    event.preventDefault();
    const { index, ...address } = draft;
    store(index === undefined ? [...list, address] : list.map((item, at) => (at === index ? { ...item, ...address } : item)), "Address saved.");
  };
  const bind = (name) => ({ name, value: draft[name] || "", onChange: (event) => setDraft((current) => ({ ...current, [name]: event.target.value })) });

  if (draft) {
    return (
      <form onSubmit={submit} className="grid gap-5 sm:grid-cols-2">
        {form.error && <div className="sm:col-span-2"><Problem>{form.error}</Problem></div>}
        <Field label="Street" autoComplete="street-address" required maxLength={200} className="sm:col-span-2" {...bind("street")} />
        <Field label="City" autoComplete="address-level2" required maxLength={80} {...bind("city")} />
        <Field label="Province" autoComplete="address-level1" maxLength={80} {...bind("state")} />
        <Field label="Postal code" autoComplete="postal-code" maxLength={20} {...bind("postalCode")} />
        <Field label="Country" autoComplete="country-name" required maxLength={60} {...bind("country")} />
        <div className="flex flex-wrap gap-3 sm:col-span-2">
          <button disabled={form.busy} className={button}>{form.busy ? "Saving" : "Save address"}</button>
          <button type="button" onClick={() => { setDraft(null); form.clear(); }} className={plain}>Cancel</button>
        </div>
      </form>
    );
  }
  return (
    <div className="flex flex-col gap-4">
      <Problem>{form.error}</Problem>
      {!list.length && <p>No address saved. Add one to check out faster.</p>}
      {list.map((address, index) => (
        <div key={index} className="rounded-2xl border border-[var(--line)] p-5">
          {address.isDefault && list.length > 1 && <p className="mb-1 font-bold">Main address</p>}
          <p>{[address.street, address.city, address.state, address.postalCode, address.country].filter(Boolean).join(", ")}</p>
          <div className="mt-2 flex flex-wrap items-center gap-x-6 font-semibold">
            {removing === index ? (
              <>
                <button type="button" disabled={form.busy} onClick={() => store(list.filter((_, at) => at !== index), "Address removed.")} className="h-11 text-[var(--sale)] underline underline-offset-4">Remove this address</button>
                <button type="button" onClick={() => setRemoving(null)} className="h-11 underline underline-offset-4">Keep it</button>
              </>
            ) : (
              <>
                <button type="button" onClick={() => { form.clear(); setDraft({ ...clean(address), index }); }} className="h-11 underline underline-offset-4">Edit</button>
                {!address.isDefault && list.length > 1 && <button type="button" disabled={form.busy} onClick={() => store(list.map((item, at) => ({ ...item, isDefault: at === index })), "Main address changed.")} className="h-11 underline underline-offset-4">Make main</button>}
                <button type="button" onClick={() => setRemoving(index)} className="h-11 underline underline-offset-4">Remove</button>
              </>
            )}
          </div>
        </div>
      ))}
      <div className="flex flex-wrap items-center gap-4">
        {list.length < 5 && <button type="button" onClick={() => { form.clear(); setDraft(NEW); }} className={plain}>Add an address</button>}
        <Saved>{form.message}</Saved>
      </div>
    </div>
  );
}

function Password() {
  const [current, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  const form = useSave();
  const submit = async (event) => {
    event.preventDefault();
    if (await form.save(() => axios.post("/api/getUser", { current, password }), "Password changed. Your other devices are signed out.")) {
      setCurrent("");
      setPassword("");
    }
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <Problem>{form.error}</Problem>
      <PasswordField label="Current password" autoComplete="current-password" required value={current} onChange={(event) => setCurrent(event.target.value)} />
      <PasswordField label="New password" autoComplete="new-password" required minLength={8} hint="At least 8 characters." value={password} onChange={(event) => setPassword(event.target.value)} />
      <div className="flex flex-wrap items-center gap-4"><button disabled={form.busy} className={button}>{form.busy ? "Saving" : "Change password"}</button><Saved>{form.message}</Saved></div>
    </form>
  );
}

export default function ProfilePage() {
  const state = useAccountData("/api/getUser");
  const { setAuth } = useAuth();
  const [error, setError] = useState("");
  const user = state.data?.[0].user;
  const logout = async () => {
    try {
      await axios.post("/api/authentication/logout");
      setAuth({ isAuthenticated: false, role: null, isLoading: false, error: null });
      window.location.replace("/");
    } catch {
      setError("You are still signed in. Please try again.");
    }
  };
  return (
    <AccountPage title="Your profile" state={state}>
      {user && (
        <div>
          <Section title="Your details" note={user.createdAt && `Customer since ${day(user.createdAt)}`}><Details user={user} reload={state.load} /></Section>
          <Section title="Delivery addresses" note="Your main address is filled in at checkout."><Addresses user={user} reload={state.load} /></Section>
          <Section title="Password"><Password /></Section>
          <Section title="Sign out"><Problem>{error}</Problem><button type="button" onClick={logout} className={plain}>Sign out</button></Section>
        </div>
      )}
    </AccountPage>
  );
}
