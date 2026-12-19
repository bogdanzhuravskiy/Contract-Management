import {
  Route,
  RouterProvider,
  createBrowserRouter,
  createRoutesFromElements,
} from "react-router-dom";
import ErrorMessage from "./components/ErrorMessage";
import Layout from "./components/Layout";
import {
  loadAct,
  loadClient,
  loadContract,
  loadDashboard,
  loadList,
  loadLogin,
  loadUser,
} from "./loaders";
import ClientAct from "./pages/ClientAct";
import Clients from "./pages/Clients";
import ClientDetails from "./pages/ClientDetails";
import Contracts from "./pages/Contracts";
import ContractDetails from "./pages/ContractDetails";
import Dashboard from "./pages/Dashboard";
import History from "./pages/History";
import Login from "./pages/Login";
import NotFound from "./pages/NotFound";
import Payments from "./pages/Payments";
import Users from "./pages/Users";

// Сторінка відкривається після того, як loader отримає її дані
const router = createBrowserRouter(
  createRoutesFromElements(
    <Route errorElement={<ErrorMessage />} hydrateFallbackElement={<></>}>
      <Route path="/login" element={<Login />} loader={loadLogin} />
      <Route id="root" element={<Layout />} loader={loadUser}>
        <Route errorElement={<ErrorMessage />}>
          <Route path="/" element={<Dashboard />} loader={loadDashboard} />
          <Route path="/clients" element={<Clients />} loader={loadList("/clients")} />
          <Route path="/clients/:id" element={<ClientDetails />} loader={loadClient} />
          <Route path="/clients/:id/act" element={<ClientAct />} loader={loadAct} />
          <Route path="/contracts" element={<Contracts />} loader={loadList("/contracts")} />
          <Route path="/contracts/:id" element={<ContractDetails />} loader={loadContract} />
          <Route path="/payments" element={<Payments />} loader={loadList("/payments")} />
          <Route path="/users" element={<Users />} loader={loadList("/users")} />
          <Route path="/history" element={<History />} loader={loadList("/history")} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Route>
    </Route>
  )
);

function App() {
  return <RouterProvider router={router} />;
}

export default App;
