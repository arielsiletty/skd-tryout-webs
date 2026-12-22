import {
  BookOpenCheck,
  KeyRound,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Swords,
  UserRound,
} from "lucide-react";
import type { AuthAsideProps } from "@/components/auth/auth-frame";

/**
 * Konfigurasi panel samping halaman auth (modul server-safe - jangan taruh di
 * file "use client" karena nilainya dibaca server component saat render).
 */

export const LOGIN_ASIDE: AuthAsideProps = {
  badge: "Bank soal privat",
  badgeIcon: LockKeyhole,
  title: "Satu akun, satu ruang belajar yang rapi.",
  description:
    "Soal nggak lagi berserakan. Semua tersusun dalam paket tema - pelajari yang lemah, lalu buktikan di battle.",
  benefits: [
    {
      icon: LockKeyhole,
      title: "Bank soal privat",
      text: "Soal & pembahasan hanya terbuka untuk anggota yang sudah masuk.",
    },
    {
      icon: BookOpenCheck,
      title: "Belajar per paket",
      text: "Pilih paket tema, kerjakan tanpa tekanan waktu, lalu cek pembahasannya.",
    },
    {
      icon: Swords,
      title: "Battle paket yang sama",
      text: "Bawa paket yang baru kamu pelajari ke arena 1v1 melawan pemain lain.",
    },
  ],
  stepsTitle: "Alur belajar per paket",
  handNote: "belajar dulu, baru gas!",
  steps: [
    { no: "01", label: "Pilih paket" },
    { no: "02", label: "Pelajari & cek pembahasan" },
    { no: "03", label: "Battle paket itu" },
  ],
};

export const DAFTAR_ASIDE: AuthAsideProps = {
  badge: "Gratis & cepat",
  badgeIcon: ShieldCheck,
  title: "Mulai dari satu akun, lawan jadi nyata.",
  description:
    "Cukup email dan kata sandi. Setelah itu pilih avatar doodle dan username unikmu - siap belajar sekaligus duel 1v1.",
  benefits: [
    {
      icon: UserRound,
      title: "Identitas unik",
      text: "Username dan avatar ilustrasi jadi wajahmu di papan peringkat dan riwayat duel.",
    },
    {
      icon: BookOpenCheck,
      title: "Materi & arena terbuka",
      text: "Ringkasan kisi-kisi SKD 2026 dan arena battle langsung bisa diakses setelah masuk.",
    },
    {
      icon: Swords,
      title: "Siap battle 1v1",
      text: "Bawa paket yang sudah kamu pelajari ke arena dan tantang pemain sungguhan.",
    },
  ],
  stepsTitle: "Tiga langkah pertama",
  handNote: "gampang, kan?",
  steps: [
    { no: "01", label: "Daftar dengan email" },
    { no: "02", label: "Pilih avatar & username" },
    { no: "03", label: "Belajar, lalu battle" },
  ],
};

export const LUPA_ASIDE: AuthAsideProps = {
  badge: "Atur ulang sandi",
  badgeIcon: KeyRound,
  title: "Lupa kata sandi? Tenang, ada jalan balik.",
  description:
    "Masukkan email akunmu, lalu buka tautan yang kami kirim untuk membuat kata sandi baru. Progres belajarmu tetap aman.",
  benefits: [
    {
      icon: Mail,
      title: "Satu email, satu tautan",
      text: "Tautan atur ulang hanya berlaku untuk akun dengan email yang kamu masukkan.",
    },
    {
      icon: KeyRound,
      title: "Sandi baru, akun sama",
      text: "Username, avatar, dan riwayat pertandinganmu tidak berubah.",
    },
  ],
  stepsTitle: "Alur atur ulang",
  handNote: "jangan sampai lupa lagi!",
  steps: [
    { no: "01", label: "Kirim email atur ulang" },
    { no: "02", label: "Buka tautan di email" },
    { no: "03", label: "Buat kata sandi baru" },
  ],
};
