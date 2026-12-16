import AppHeader from "@/components/AppHeader";
import Md5Demo from "@/components/Md5Demo";

export default function Md5LearningPage() {
  return <><AppHeader /><main className="mx-auto max-w-4xl px-6 py-16">
    <p className="text-sm uppercase tracking-[.25em] text-gold">Security database · classroom demonstration</p><h1 className="h2 mt-4">MD5 & <em>hashing.</em></h1>
    <p className="my-7 max-w-3xl leading-8">A hash maps input to a fixed-size digest. This demonstration computes an MD5 digest on the server. MD5 is cryptographically broken and must never protect application passwords; this project uses bcrypt for account passwords.</p>
    <Md5Demo /><aside className="mt-8 border-l-2 border-gold pl-5 text-sm leading-7">A digest is not encryption: it is not designed to be decrypted. MD5 is fast and vulnerable to collision and guessing attacks; real password storage uses a slow password-hashing algorithm such as bcrypt or Argon2id.</aside>
  </main></>;
}
