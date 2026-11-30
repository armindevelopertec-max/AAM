/**
 * Aislamiento de documentos por usuario.
 *
 * Cada cotización/venta pertenece a quien la creó. Los usuarios con rol
 * "root" ven todos los documentos de la tienda; el resto solo los suyos.
 */

export type DocumentOwner = {
  id: string;
  role: string;
};

/** true si el usuario puede ver documentos de otros usuarios. */
export function canSeeAllDocuments(owner?: DocumentOwner | null): boolean {
  return owner?.role === 'root';
}

/**
 * Filtro de Prisma para_scope de documentos del usuario.
 * Para root devuelve {} (sin restricción).
 */
export function documentScope(
  owner?: DocumentOwner | null,
): { createdById?: string } {
  if (!owner || canSeeAllDocuments(owner)) return {};
  return { createdById: owner.id };
}
