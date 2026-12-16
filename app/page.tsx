import Navbar from "../components/Navbar";
import Hero from "../components/Hero";
import About from "../components/About";
import Rooms from "../components/Rooms";
import Experiences from "../components/Experiences";
import Gallery from "../components/Gallery";
import Testimonials from "../components/Testimonials";
import Reservation from "../components/Reservation";
import Footer from "../components/Footer";
export const dynamic = "force-dynamic";

export default function Page() {
  return <><Navbar /><main><Hero /><About /><Rooms /><Experiences /><Gallery /><Testimonials /><Reservation /></main><Footer /></>;
}
