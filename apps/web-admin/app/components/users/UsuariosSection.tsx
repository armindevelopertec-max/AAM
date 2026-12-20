"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  createUser,
  deleteUser,
  getUsers,
  updateUser,
  USER_ROLES,
  type SystemUser,
  type UserRole,
} from "../../lib/api";
import Modal from "../ui/Modal";
import { useConfirmDialog } from "../ui/ConfirmDialog";
import { btnDanger, btnSecondary, btnView } from "../ui/buttons";
import { EyeIcon, PencilIcon, TrashIcon } from "../ui/icons";
import { inputClass, labelClass, roleLabels } from "./shared";

export default function UsuariosSection(props: {
  users: SystemUser[];
  isRoot: boolean;
  modal: { mode: "create" } | { mode: "edit"; user: SystemUser } | null;
  setModal: (m: { mode: "create" } | { mode: "edit"; user: SystemUser } | null) => void;
  onUsersChange: (users: SystemUser[]) => void;
  onError: (e: string | null) => void;
}) {
  const { users, isRoot, modal, setModal, onUsersChange, onError } = props;
  const { confirm, dialog } = useConfirmDialog();
  const router = useRouter();

  return (
    <section className="rounded-lg border border-neutral-200 bg-white p-4 sm:p-6 dark:border-neutral-800 dark:bg-neutral-900">
      {dialog}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h3 className="text-base font-semibold">Usuarios del sistema</h3>
        <button
          onClick={() => setModal({ mode: "create" })}
          className="w-full rounded-md bg-neutral-900 px-4 py-2.5 text-white transition hover:bg-neutral-700 sm:w-auto sm:py-2 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
        >
          Agregar usuario
        </button>
      </div>

      {modal && (
        <UserModal
          modal={modal}
          onClose={() => setModal(null)}
          onSaved={(next) => {
            onUsersChange(next);
            setModal(null);
          }}
          onError={onError}
        />
      )}

      {users.length === 0 ? (
        <p className="text-sm text-neutral-500 dark:text-neutral-400">
          No hay usuarios del sistema.
        </p>
      ) : (
        <>
          {/* Móvil: tarjetas */}
          <div className="flex flex-col gap-2 sm:hidden">
            {users.map((u) => (
              <div
                key={u.id}
                className="rounded-lg border border-neutral-200 bg-neutral-50 p-3 dark:border-neutral-800 dark:bg-neutral-800/50"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{u.name}</p>
                    <p className="truncate text-xs text-neutral-500 dark:text-neutral-400">
                      {u.email}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${
                      u.role === "root"
                        ? "bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-200"
                        : u.role === "admin"
                          ? "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-200"
                          : "bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200"
                    }`}
                  >
                    {roleLabels[u.role] ?? u.role}
                  </span>
                </div>
                <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                  WhatsApp: {u.phone || "—"}
                </p>
                <div className="mt-3 flex flex-wrap gap-2 border-t border-neutral-200 pt-3 dark:border-neutral-700">
                  {isRoot && (
                    <button
                      onClick={() => router.push(`/admin/usuarios/${u.id}`)}
                      className={`${btnView} px-3 py-1.5`}
                    >
                      <EyeIcon className="h-3.5 w-3.5" />
                      Ver cuenta
                    </button>
                  )}
                  <button
                    onClick={() => setModal({ mode: "edit", user: u })}
                    className={`${btnSecondary} px-3 py-1.5`}
                  >
                    <PencilIcon className="h-3.5 w-3.5" />
                    Editar
                  </button>
                  {isRoot && (
                    <button
                      onClick={async () => {
                        if (!(await confirm(`¿Eliminar al usuario "${u.name}"?`, "Eliminar", true))) return;
                        try {
                          await deleteUser(u.id);
                          onUsersChange(await getUsers());
                        } catch (err) {
                          onError(
                            err instanceof Error
                              ? err.message
                              : "Error desconocido",
                          );
                        }
                      }}
                      className={`${btnDanger} px-3 py-1.5`}
                    >
                      <TrashIcon className="h-3.5 w-3.5" />
                      Eliminar
                    </button>
                  )}
                </div>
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
                  <th className="py-2 pr-4 font-medium">Rol</th>
                  <th className="py-2 pr-4 font-medium">WhatsApp</th>
                  <th className="py-2 text-right font-medium">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr
                    key={u.id}
                    className="border-b border-neutral-100 last:border-0 dark:border-neutral-800"
                  >
                    <td className="hidden py-3 pr-4 text-neutral-500 lg:table-cell dark:text-neutral-400">
                      {u.id}
                    </td>
                    <td className="py-3 pr-4">{u.name}</td>
                    <td className="py-3 pr-4">{u.email}</td>
                    <td className="py-3 pr-4">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                          u.role === "root"
                            ? "bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-200"
                            : u.role === "admin"
                              ? "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-200"
                              : "bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200"
                        }`}
                      >
                        {roleLabels[u.role] ?? u.role}
                      </span>
                    </td>
                    <td className="py-3 pr-4">{u.phone || "—"}</td>
                    <td className="py-3 text-right">
                      <div className="flex flex-wrap justify-end gap-2">
                        {isRoot && (
                          <button
                            onClick={() => router.push(`/admin/usuarios/${u.id}`)}
                            className={`${btnView} px-3 py-1.5`}
                          >
                            <EyeIcon className="h-3.5 w-3.5" />
                            Ver cuenta
                          </button>
                        )}
                        <button
                          onClick={() => setModal({ mode: "edit", user: u })}
                          className={`${btnSecondary} px-3 py-1.5`}
                        >
                          <PencilIcon className="h-3.5 w-3.5" />
                          Editar
                        </button>
                        {isRoot && (
                          <button
                            onClick={async () => {
                              if (!(await confirm(`¿Eliminar al usuario "${u.name}"?`, "Eliminar", true))) return;
                              try {
                                await deleteUser(u.id);
                                onUsersChange(await getUsers());
                              } catch (err) {
                                onError(
                                  err instanceof Error
                                    ? err.message
                                    : "Error desconocido",
                                );
                              }
                            }}
                            className={`${btnDanger} px-3 py-1.5`}
                          >
                            <TrashIcon className="h-3.5 w-3.5" />
                            Eliminar
                          </button>
                        )}
                      </div>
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

function UserModal(props: {
  modal: { mode: "create" } | { mode: "edit"; user: SystemUser };
  onClose: () => void;
  onSaved: (users: SystemUser[]) => void;
  onError: (e: string | null) => void;
}) {
  const { modal, onClose, onSaved, onError } = props;
  const editing = modal.mode === "edit" ? modal.user : null;

  const [name, setName] = useState(editing?.name ?? "");
  const [email, setEmail] = useState(editing?.email ?? "");
  const [role, setRole] = useState<UserRole>(editing?.role ?? "admin");
  const [alias, setAlias] = useState(editing?.alias ?? "");
  const [phone, setPhone] = useState(editing?.phone ?? "");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onError(null);
    setSubmitting(true);
    try {
      if (editing) {
        await updateUser(editing.id, {
          name: name.trim(),
          email: email.trim(),
          role,
          alias: alias.trim() || undefined,
          phone: phone.trim() || undefined,
          ...(password ? { password } : {}),
        });
      } else {
        await createUser({
          name: name.trim(),
          email: email.trim(),
          role,
          alias: alias.trim() || undefined,
          phone: phone.trim() || undefined,
          password,
        });
      }
      onSaved(await getUsers());
    } catch (err) {
      onError(err instanceof Error ? err.message : "Error desconocido");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      onClose={onClose}
      panelClassName="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-lg border border-neutral-200 bg-white p-4 shadow-xl sm:p-6 dark:border-neutral-800 dark:bg-neutral-900"
    >
        <h2 className="mb-4 text-lg font-semibold">
          {editing ? "Editar usuario" : "Agregar usuario"}
        </h2>
        <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1">
            <label htmlFor="user-name" className={labelClass}>
              Nombre *
            </label>
            <input
              id="user-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className={inputClass}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="user-email" className={labelClass}>
              Email *
            </label>
            <input
              id="user-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className={inputClass}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="user-role" className={labelClass}>
              Rol *
            </label>
            <select
              id="user-role"
              value={role}
              onChange={(e) => setRole(e.target.value as UserRole)}
              className={inputClass}
            >
              {USER_ROLES.map((r) => (
                <option key={r} value={r}>
                  {roleLabels[r]}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="user-password" className={labelClass}>
              Contraseña {editing ? "(dejar vacío = no cambiar)" : "*"}
            </label>
            <input
              id="user-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              {...(!editing ? { required: true } : {})}
              minLength={6}
              className={inputClass}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="user-alias" className={labelClass}>
              Alias
            </label>
            <input
              id="user-alias"
              type="text"
              value={alias}
              onChange={(e) => setAlias(e.target.value)}
              className={inputClass}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="user-phone" className={labelClass}>
              WhatsApp
            </label>
            <input
              id="user-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className={inputClass}
            />
          </div>
          <div className="flex gap-3 sm:col-span-2 sm:justify-end [&>button]:flex-1 sm:[&>button]:flex-none">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-neutral-300 px-4 py-2 text-neutral-700 transition hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-md bg-neutral-900 px-4 py-2 text-white transition hover:bg-neutral-700 disabled:opacity-50 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
            >
              {submitting ? "Guardando…" : editing ? "Guardar" : "Agregar"}
            </button>
          </div>
        </form>
    </Modal>
  );
}
