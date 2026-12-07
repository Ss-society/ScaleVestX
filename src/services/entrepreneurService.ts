import { entrepreneurDashboardMock } from "../data/entrepreneur.mock";

export async function getEntrepreneurDashboard() {
  // Supabase bağlanınca sadece burası değişecek.
  return entrepreneurDashboardMock;
}
