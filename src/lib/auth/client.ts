import { api } from "@/lib/api";

export type User = {
  id: string;
  email: string;
  displayName: string;
  role: "customer" | "admin";
  phoneNumber?: string;
};

type Listener = (user: User | null) => void;

const listeners = new Set<Listener>();

function publish(user: User | null) {
  listeners.forEach((listener) => listener(user));
}

export function fetchSession() {
  return api<{ user: User | null }>("auth/me");
}

export async function logoutUser() {
  await api("auth/logout", "POST", {});
  publish(null);
}

export function onAuthChange(listener: Listener) {
  listeners.add(listener);
  fetchSession().then(
    (session) => listener(session.user),
    () => listener(null),
  );
  return () => {
    listeners.delete(listener);
  };
}
