/**
 * Keluar dari sesi Supabase di browser lalu navigasi penuh ke beranda
 * agar cookie sesi yang dihapus langsung terbaca server.
 */
export async function signOutClient(destination = "/"): Promise<void> {
  try {
    const { createClient } = await import("@/lib/supabase/client");
    const supabase = createClient();
    await supabase.auth.signOut();
  } catch {
    // Tetap arahkan ke beranda; middleware akan memaksa login bila sesi masih tersisa.
  }
  window.location.assign(destination);
}
