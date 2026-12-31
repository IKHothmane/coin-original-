import { api, errorMessage } from "@/lib/api";
import type { Order, OrderInput, OrderStatus } from "./types";

export type OrderRepository = {
  create: (input: OrderInput) => Promise<{ data: Order | null; error: string | null }>;
  fetchAll: () => Promise<Order[]>;
  updateStatus: (id: string, status: OrderStatus) => Promise<{ data: Order | null; error: string | null }>;
};

const repository: OrderRepository = {
  create: async (input) => {
    try {
      const { order } = await api<{ order: Order }>("orders", "POST", input);
      return { data: order, error: null };
    } catch (error) {
      return { data: null, error: errorMessage(error, "Impossible de creer la commande.") };
    }
  },
  fetchAll: async () => {
    try {
      return (await api<{ orders: Order[] }>("orders")).orders;
    } catch (error) {
      console.error("Fetch orders failed:", error);
      return [];
    }
  },
  updateStatus: async (id, status) => {
    try {
      await api(`orders/${encodeURIComponent(id)}`, "PATCH", { status });
      return { data: null, error: null };
    } catch (error) {
      return { data: null, error: errorMessage(error, "Impossible de mettre a jour la commande.") };
    }
  },
};

export function getOrderRepository(): OrderRepository {
  return repository;
}

export async function fetchMyOrders() {
  return (await api<{ orders: Order[] }>("orders/mine")).orders;
}
