/**
 * Fuente en memoria con ítems v2: la misma conversión que DynamoDB, sin red.
 * La usan las pruebas para comprobar que guardar en v2 y leer de vuelta da los mismos números.
 */
import { salaryToV2, v2ToLegacy } from '../schema/v2.js'

export function createMemoryRepo(itemsByUser = new Map()) {
  const itemsOf = (userId) => itemsByUser.get(userId) ?? []
  return {
    source: 'memory',
    async loadUser(userId) {
      return v2ToLegacy(itemsOf(userId))
    },
    async saveSalary(userId, inputs) {
      const rest = itemsOf(userId).filter((it) => it.entidad !== 'salario')
      const prev = itemsOf(userId).find((it) => it.entidad === 'salario')
      itemsByUser.set(userId, [...rest, salaryToV2({ ...inputs, creado: prev?.creado })])
    },
    async listItems(userId) {
      return itemsOf(userId)
    },
    async getItem(userId, sk) {
      return itemsOf(userId).find((it) => it.sk === sk) ?? null
    },
    async putItem(userId, item) {
      const rest = itemsOf(userId).filter((it) => it.sk !== item.sk)
      itemsByUser.set(userId, [...rest, item])
    },
    async deleteItem(userId, sk) {
      itemsByUser.set(userId, itemsOf(userId).filter((it) => it.sk !== sk))
    },
    async status() {
      return { ok: true, source: 'memory', detail: { users: itemsByUser.size } }
    },
    putItems(userId, items) {
      itemsByUser.set(userId, items)
    },
  }
}
