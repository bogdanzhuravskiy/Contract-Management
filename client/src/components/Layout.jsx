import { Outlet, ScrollRestoration } from "react-router-dom";
import Navbar from "./Navbar";
import ProgressBar from "./ProgressBar";

const Layout = () => {
  return (
    <>
      <ProgressBar />
      <Navbar />
      <main className="page">
        <Outlet />
      </main>
      <ScrollRestoration />
    </>
  );
};

export default Layout;
