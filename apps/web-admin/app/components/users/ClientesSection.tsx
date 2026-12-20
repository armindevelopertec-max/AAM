"use client";

import { useState } from "react";
import {
  createClient,
  deleteClient,
  getClients,
  updateClient,
  type Client,
} from "../../lib/api";
import Modal from "../ui/Modal";
import { btnDanger, btnGold, btnSecondary } from "../ui/buttons";
import { PencilIcon, TrashIcon } from "../ui/icons";
import { inputClass, labelClass } from "./shared";

export default function ClientesSection(props: {
  clients: Client[];
  modal: boolean;
  setModal: (v: boolean) => void;
  onClientsChange: (clients: Client[]) => void;
  onError: (e: string | null) => void;
}) {
  const { clients, modal, setModal, onClientsChange, onError } = props;
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [ci, setCi] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editCi, setEditCi] = useState("");

  function openModal() {
    onError(null);
    setName("");
    setEmail("");
    setPhone("");
    setCi("");
    setModal(true);
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    onError(null);
    setSubmitting(true);
    try {
      await createClient({
        name: name.trim(),
        email: email.trim() || undefined,
        phone: phone.trim() || undefined,
        ci: ci.trim() || undefined,
      });
      setModal(false);
      onClientsChange(await getClients());
    } catch (err) {
      onError(err instanceof Error ? err.message : "Error desconocido");
    } finally {
      setSubmitting(false);
    }
  }

  function startEdit(client: Client) {
    setEditingId(client.id);
    setEditName(client.name);
    setEditEmail(client.email ?? "");
    setEditPhone(client.phone ?? "");
    setEditCi(client.ci ?? "");
  }

  async function handleSave(id: string) {
    onError(null);
    try {
      await updateClient(id, {
        name: editName,
        email: editEmail,
        phone: editPhone,
        ci: editCi || undefined,
      });
      setEditingId(null);
      onClientsChange(await getClients());
    } catch (err) {
      onError(err instanceof Error ? err.message : "Error desconocido");
    }
  }

  async function handleDelete(id: string) {
    onError(null);
    try {
      await deleteClient(id);
      onClientsChange(await getClients());
    } catch (err) {
      onError(err instanceof Error ? err.message : "Error desconocido");
    }
  }

  return (
    <section className="rounded-lg border border-neutral-200 bg-white p-4 sm:p-6 dark:border-neutral-800 dark:bg-neutral-900">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h3 className="text-base font-semibold">Clientes de la tienda</h3>
        <button
          onClick={openModal}
          className="w-full rounded-md bg-neutral-900 px-4 py-2.5 text-white transition hover:bg-neutral-700 sm:w-auto sm:py-2 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
        >
          Agregar cliente
        </button>
      </div>

      {modal && (
        <Modal
          onClose={() => setModal(false)}
          panelClassName="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-lg border border-neutral-200 bg-white p-4 shadow-xl sm:p-6 dark:border-neutral-800 dark:bg-neutral-900"
        >
            <h2 className="mb-4 text-lg font-semibold">Agregar cliente</h2>
            <form onSubmit={handleCreate} className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1">
                <label htmlFor="client-name" className={labelClass}>
                  Nombre *
                </label>
                <input
                  id="client-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className={inputClass}
                />
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor="client-email" className={labelClass}>
                  Email
                </label>
                <input
                  id="client-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor="client-phone" className={labelClass}>
                  Teléfono
                </label>
                <input
                  id="client-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor="client-ci" className={labelClass}>
                  CI
                </label>
                <input
                  id="client-ci"
                  type="text"
                  value={ci}
                  onChange={(e) => setCi(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div className="flex gap-3 sm:col-span-2 sm:justify-end [&>button]:flex-1 sm:[&>button]:flex-none">
                <button
                  type="button"
                  onClick={() => setModal(false)}
                  className="rounded-md border border-neutral-300 px-4 py-2 text-neutral-700 transition hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-md bg-neutral-900 px-4 py-2 text-white transition hover:bg-neutral-700 disabled:opacity-50 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
                >
                  {submitting ? "Guardando…" : "Agregar"}
                </button>
              </div>
            </form>
        </Modal>
      )}

      {clients.length === 0 ? (
        <p className="text-sm text-neutral-500 dark:text-neutral-400">
          No hay clientes.</p>
      ) : (
        <>
          {/* Móvil: tarjetas */}
          <div className="flex flex-col gap-2 sm:hidden">
            {clients.map((client) => (
              <div
                key={client.id}
                className="rounded-lg border border-neutral-200 bg-neutral-50 p-3 dark:border-neutral-800 dark:bg-neutral-800/50"
              >
                {editingId === client.id ? (
                  <div className="flex flex-col gap-2">
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      placeholder="Nombre"
                      className="w-full rounded-md border border-neutral-300 px-2 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900"
                    />
                    <input
                      type="email"
                      value={editEmail}
                      onChange={(e) => setEditEmail(e.target.value)}
                      placeholder="Email"
                      className="w-full rounded-md border border-neutral-300 px-2 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900"
                    />
                    <input
                      type="tel"
                      value={editPhone}
                      onChange={(e) => setEditPhone(e.target.value)}
                      placeholder="Teléfono"
                      className="w-full rounded-md border border-neutral-300 px-2 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900"
                    />
                    <input
                      type="text"
                      value={editCi}
                      onChange={(e) => setEditCi(e.target.value)}
                      placeholder="CI"
                      className="w-full rounded-md border border-neutral-300 px-2 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900"
                    />
                    <div className="flex flex-wrap justify-end gap-2">
                      <button
                        onClick={() => handleSave(client.id)}
                        className={`${btnGold} px-3 py-1.5`}
                      >
                        Guardar
                      </button>
                      <button
                        onClick={() => setEditingId(null)}
                        className={`${btnSecondary} px-3 py-1.5`}
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <p className="truncate text-sm font-medium">
                      {client.name}
                    </p>
                    <p className="truncate text-xs text-neutral-500 dark:text-neutral-400">
                      {client.email || "—"}
                    </p>
                    <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                      Tel: {client.phone || "—"} · CI: {client.ci || "—"}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2 border-t border-neutral-200 pt-3 dark:border-neutral-700">
                      <button
                        onClick={() => startEdit(client)}
                        className={`${btnSecondary} px-3 py-1.5`}
                      >
                        <PencilIcon className="h-3.5 w-3.5" />
                        Editar
                      </button>
                      <button
                        onClick={() => handleDelete(client.id)}
                        className={`${btnDanger} px-3 py-1.5`}
                      >
                        <TrashIcon className="h-3.5 w-3.5" />
                        Eliminar
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>

          {/* Tablet / escritorio: tabla */}
          <div className="hidden overflow-x-auto sm:block">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-neutral-200 dark:border-neutral-800">
                  <th className="hidden py-2 pr-4 font-medium lg:table-cell">ID</th>
                  <th className="py-2 pr-4 font-medium">Nombre</th>
                  <th className="py-2 pr-4 font-medium">Email</th>
                  <th className="py-2 pr-4 font-medium">Teléfono</th>
                  <th className="py-2 pr-4 font-medium">CI</th>
                  <th className="py-2 text-right font-medium">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {clients.map((client) => (
                  <tr
                    key={client.id}
                    className="border-b border-neutral-100 last:border-0 dark:border-neutral-800"
                  >
                    <td className="hidden py-3 pr-4 text-neutral-500 lg:table-cell dark:text-neutral-400">
                      {client.id}
                    </td>
                  <td className="py-3 pr-4">
                    {editingId === client.id ? (
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="w-full rounded-md border border-neutral-300 px-2 py-1 dark:border-neutral-700 dark:bg-neutral-800"
                      />
                    ) : (
                      client.name
                    )}
                  </td>
                  <td className="py-3 pr-4">
                    {editingId === client.id ? (
                      <input
                        type="email"
                        value={editEmail}
                        onChange={(e) => setEditEmail(e.target.value)}
                        className="w-full rounded-md border border-neutral-300 px-2 py-1 dark:border-neutral-700 dark:bg-neutral-800"
                      />
                    ) : (
                      client.email || "—"
                    )}
                  </td>
                  <td className="py-3 pr-4">
                    {editingId === client.id ? (
                      <input
                        type="tel"
                        value={editPhone}
                        onChange={(e) => setEditPhone(e.target.value)}
                        className="w-full rounded-md border border-neutral-300 px-2 py-1 dark:border-neutral-700 dark:bg-neutral-800"
                      />
                    ) : (
                      client.phone || "—"
                    )}
                  </td>
                  <td className="py-3 pr-4">
                    {editingId === client.id ? (
                      <input
                        type="text"
                        value={editCi}
                        onChange={(e) => setEditCi(e.target.value)}
                        className="w-full rounded-md border border-neutral-300 px-2 py-1 dark:border-neutral-700 dark:bg-neutral-800"
                      />
                    ) : (
                      client.ci || "—"
                    )}
                  </td>
                  <td className="py-3 text-right">
                    {editingId === client.id ? (
                      <div className="flex flex-wrap justify-end gap-2">
                        <button
                          onClick={() => handleSave(client.id)}
                          className={`${btnGold} px-3 py-1.5`}
                        >
                          Guardar
                        </button>
                        <button
                          onClick={() => setEditingId(null)}
                          className={`${btnSecondary} px-3 py-1.5`}
                        >
                          Cancelar
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-wrap justify-end gap-2">
                        <button
                          onClick={() => startEdit(client)}
                          className={`${btnSecondary} px-3 py-1.5`}
                        >
                          <PencilIcon className="h-3.5 w-3.5" />
                          Editar
                        </button>
                        <button
                          onClick={() => handleDelete(client.id)}
                          className={`${btnDanger} px-3 py-1.5`}
                        >
                          <TrashIcon className="h-3.5 w-3.5" />
                          Eliminar
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </>
      )}
    </section>
  );
}