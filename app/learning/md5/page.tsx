import AppHeader from "@/components/AppHeader";
import Md5Demo from "@/components/Md5Demo";

export default function Md5LearningPage() {
  return <><AppHeader /><main className="mx-auto max-w-4xl px-6 py-16">
    <p className="text-sm uppercase tracking-[.25em] text-gold">Basis data keamanan · demonstrasi pembelajaran</p><h1 className="h2 mt-4">MD5 & <em>hashing.</em></h1>
    <p className="my-7 max-w-3xl leading-8">Hash mengubah masukan menjadi nilai dengan panjang tetap. Demonstrasi ini menghitung hash MD5 di server. MD5 sudah tidak aman secara kriptografis dan tidak boleh digunakan untuk melindungi kata sandi aplikasi; proyek ini menggunakan bcrypt untuk kata sandi akun.</p>
    <Md5Demo /><aside className="mt-8 border-l-2 border-gold pl-5 text-sm leading-7">Hash bukan enkripsi dan tidak dirancang untuk didekripsi. MD5 cepat serta rentan terhadap tabrakan dan tebakan; penyimpanan kata sandi yang aman menggunakan algoritma lambat seperti bcrypt atau Argon2id.</aside>
  </main></>;
}
