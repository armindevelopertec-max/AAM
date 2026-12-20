"use client";

import { useEffect, useState } from "react";
import { getClients, getUsers, type Client, type SystemUser } from "../lib/api";
import { useAuth } from "./AuthProvider";
import UsuariosSection from "./users/UsuariosSection";
import ClientesSection from "./users/ClientesSection";

type Tab = "usuarios" | "clientes";

export default function UsersManager() {
  const { user } = useAuth();
  const isRoot = user?.role === "root";

  const [tab, setTab] = useState<Tab>(isRoot ? "usuarios" : "clientes");
  const [users, setUsers] = useState<SystemUser[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [userModal, setUserModal] = useState<
    | { mode: "create" }
    | { mode: "edit"; user: SystemUser }
    | null
  >(null);
  const [clientModal, setClientModal] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const [u, c] = isRoot
          ? await Promise.all([getUsers(), getClients()])
          : [null, await getClients()];
        if (!active) return;
        if (u) setUsers(u);
        setClients(c);
      } catch (err) {
        if (active)
          setError(err instanceof Error ? err.message : "Error desconocido");
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [isRoot]);

  function switchTab(next: Tab) {
    setTab(next);
  }

  return (
    <div className="flex w-full flex-col gap-8">
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {isRoot && (
            <button
              type="button"
              onClick={() => switchTab("usuarios")}
              className={`rounded-md px-4 py-2 text-sm font-medium transition ${
                tab === "usuarios"
                  ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
                  : "border border-neutral-300 text-neutral-600 hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800"
              }`}
            >
              Usuarios del sistema
            </button>
          )}
          <button
            type="button"
            onClick={() => switchTab("clientes")}
            className={`rounded-md px-4 py-2 text-sm font-medium transition ${
              tab === "clientes"
                ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
                : "border border-neutral-300 text-neutral-600 hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800"
            }`}
          >
            Clientes
          </button>
        </div>
        <p className="text-sm text-neutral-600 dark:text-neutral-400">
          {tab === "usuarios"
            ? "Personas que inician sesión en el sistema para operar la tienda, con su rol y contraseña."
            : "Compradores registrados de la tienda. No tienen acceso al sistema."}
        </p>
      </div>

      {loading ? (
        <p className="text-neutral-500 dark:text-neutral-400">Cargando…</p>
      ) : error ? (
        <p className="text-red-600 dark:text-red-400">{error}</p>
      ) : tab === "usuarios" ? (
        <UsuariosSection
          users={users}
          isRoot={isRoot}
          modal={userModal}
          setModal={setUserModal}
          onUsersChange={setUsers}
          onError={setError}
        />
      ) : (
        <ClientesSection
          clients={clients}
          modal={clientModal}
          setModal={setClientModal}
          onClientsChange={setClients}
          onError={setError}
        />
      )}
    </div>
  );
}

